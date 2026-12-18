from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.core.security import UserRole, require_role
from app.db.session import get_db
from app.integrations.endpoint_agent import EndpointAgentIntegration
from app.integrations.nmap_discovery import NmapDiscoveryIntegration
from app.integrations.suricata import SuricataIntegration
from app.integrations.wazuh import WazuhIntegration
from app.models.entities import (
    AlertModel,
    AlertNoteModel,
    DeviceModel,
    EventLogModel,
    NotificationModel,
)
from app.schemas.netra import (
    AlertNoteCreateRequest,
    AlertNoteSchema,
    AlertSchema,
    AlertStatusUpdateRequest,
    AlertTimelineSchema,
    DeviceSchema,
    EventSchema,
    HealthResponse,
    LabPositionSchema,
    NetworkMetricSchema,
    NotificationSchema,
    PaginatedAlertsResponse,
    PaginatedDevicesResponse,
    PaginatedEventsResponse,
    TelemetryIngestRequest,
)
from app.websocket.manager import ws_manager

router = APIRouter(prefix="/api/v1", tags=["NETRA API v1"])


def _device_to_schema(d: DeviceModel) -> DeviceSchema:
    return DeviceSchema(
        id=d.id,
        hostname=d.hostname,
        ipAddress=d.ip_address,
        macAddress=d.mac_address,
        os=d.os,
        osVersion=d.os_version,
        agentVersion=d.agent_version,
        switchId=d.switch_id,
        vlan=d.vlan,
        status=d.status,
        securityHealth=d.security_health,
        cpuUsage=d.cpu_usage,
        memoryUsage=d.memory_usage,
        diskUsage=d.disk_usage,
        networkUsageMbps=d.network_usage_mbps,
        inboundMbps=d.inbound_mbps,
        outboundMbps=d.outbound_mbps,
        uptimeHours=d.uptime_hours,
        lastSeen=d.last_seen.isoformat(),
        alertCount=d.alert_count,
        labPosition=LabPositionSchema(
            row=d.lab_row,
            seat=d.lab_seat,
            zone=d.lab_zone,
            isDemoMapping=True,
        ),
        history=[],
        source="api",
    )


def _alert_to_schema(a: AlertModel) -> AlertSchema:
    return AlertSchema(
        id=a.id,
        deviceId=a.device_id,
        hostname=a.hostname,
        source=a.source,
        detectionType=a.detection_type,
        severity=a.severity,
        timestamp=a.timestamp.isoformat(),
        description=a.description,
        status=a.status,  # type: ignore[arg-type]
        assignedAnalyst=a.assigned_analyst,
        sourceIndicator=a.source_indicator,
        notes=[
            AlertNoteSchema(
                id=n.id,
                author=n.author,
                timestamp=n.timestamp.isoformat(),
                content=n.content,
            )
            for n in a.notes
        ],
        timeline=[
            AlertTimelineSchema(
                id=f"TL-{a.id}-1",
                timestamp=a.timestamp.isoformat(),
                action=f"Alert triggered by {a.source}",
                actor="NETRA Backend",
            )
        ],
    )


@router.get("/health", response_model=HealthResponse)
def get_health(db: Session = Depends(get_db)) -> HealthResponse:
    settings = get_settings()
    db.execute(select(1))
    db_kind = "sqlite" if settings.database_url.startswith("sqlite") else "postgresql"
    return HealthResponse(
        status="ok",
        service="NETRA FastAPI Core",
        version="1.0.0",
        database=db_kind,
        mode=settings.netra_env,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@router.get("/devices", response_model=PaginatedDevicesResponse)
def list_devices(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> PaginatedDevicesResponse:
    stmt = select(DeviceModel)
    if status_filter:
        stmt = stmt.where(DeviceModel.status == status_filter)
    if search:
        like = f"%{search}%"
        stmt = stmt.where(
            (DeviceModel.id.ilike(like))
            | (DeviceModel.hostname.ilike(like))
            | (DeviceModel.ip_address.ilike(like))
        )

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(DeviceModel.id).offset(offset).limit(limit)).all()
    return PaginatedDevicesResponse(
        items=[_device_to_schema(d) for d in rows],
        total=total,
        offset=offset,
        limit=limit,
    )


@router.get("/devices/{device_id}", response_model=DeviceSchema)
def get_device(device_id: str, db: Session = Depends(get_db)) -> DeviceSchema:
    device = db.get(DeviceModel, device_id)
    if not device:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Device '{device_id}' not found",
        )
    return _device_to_schema(device)


@router.get("/alerts", response_model=PaginatedAlertsResponse)
def list_alerts(
    severity: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> PaginatedAlertsResponse:
    stmt = select(AlertModel).options(selectinload(AlertModel.notes))
    if severity:
        stmt = stmt.where(AlertModel.severity == severity)
    if status_filter:
        stmt = stmt.where(AlertModel.status == status_filter)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.order_by(AlertModel.timestamp.desc()).offset(offset).limit(limit)
    ).all()
    return PaginatedAlertsResponse(items=[_alert_to_schema(a) for a in rows], total=total)


@router.post("/alerts/{alert_id}/status", response_model=AlertSchema)
async def update_alert_status(
    alert_id: str,
    payload: AlertStatusUpdateRequest,
    db: Session = Depends(get_db),
    _role: UserRole = Depends(
        require_role(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.SOC_ANALYST)
    ),
) -> AlertSchema:
    alert = db.scalar(
        select(AlertModel)
        .options(selectinload(AlertModel.notes))
        .where(AlertModel.id == alert_id)
    )
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert '{alert_id}' not found")

    alert.status = payload.status
    db.commit()
    db.refresh(alert)
    schema = _alert_to_schema(alert)
    await ws_manager.broadcast("security.alert", schema.model_dump())
    return schema


@router.post("/alerts/{alert_id}/notes", response_model=AlertSchema)
def add_alert_note(
    alert_id: str,
    payload: AlertNoteCreateRequest,
    db: Session = Depends(get_db),
    _role: UserRole = Depends(
        require_role(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.SOC_ANALYST)
    ),
) -> AlertSchema:
    alert = db.scalar(
        select(AlertModel)
        .options(selectinload(AlertModel.notes))
        .where(AlertModel.id == alert_id)
    )
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert '{alert_id}' not found")

    note = AlertNoteModel(
        id=f"NOTE-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        alert_id=alert.id,
        author=payload.author,
        content=payload.content,
    )
    db.add(note)
    db.commit()
    db.refresh(alert)
    return _alert_to_schema(alert)


@router.get("/events", response_model=PaginatedEventsResponse)
def list_events(
    device_id: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
) -> PaginatedEventsResponse:
    stmt = select(EventLogModel)
    if device_id:
        stmt = stmt.where(EventLogModel.device_id == device_id)
    if category:
        stmt = stmt.where(EventLogModel.category == category)
    if severity:
        stmt = stmt.where(EventLogModel.severity == severity)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.order_by(EventLogModel.timestamp.desc()).offset(offset).limit(limit)
    ).all()
    items = [
        EventSchema(
            id=r.id,
            timestamp=r.timestamp.isoformat(),
            deviceId=r.device_id,
            hostname=r.hostname,
            category=r.category,
            source=r.source,
            severity=r.severity,
            description=r.description,
        )
        for r in rows
    ]
    return PaginatedEventsResponse(items=items, total=total)


@router.get("/network/metrics")
def get_network_metrics(db: Session = Depends(get_db)) -> dict:
    devices = db.scalars(select(DeviceModel)).all()
    inbound = round(sum(d.inbound_mbps for d in devices), 1)
    outbound = round(sum(d.outbound_mbps for d in devices), 1)
    now = datetime.now(timezone.utc)
    point = NetworkMetricSchema(
        timestamp=now.isoformat(),
        label=now.strftime("%H:%M:%S"),
        inboundMbps=inbound,
        outboundMbps=outbound,
        totalMbps=round(inbound + outbound, 1),
        activeConnections=sum(18 for d in devices if d.status != "offline"),
        packetLossPct=0.04,
        anomalyScore=0.12,
    )
    return {"items": [point]}


@router.get("/network/topology")
def get_network_topology(db: Session = Depends(get_db)) -> dict:
    devices = db.scalars(select(DeviceModel).order_by(DeviceModel.id)).all()
    return {
        "server": {"id": "NETRA-CORE-SRV", "ip": "10.24.0.10"},
        "switches": [
            {"id": "SW-LAB-A", "vlan": "VLAN-10-LAB-NORTH"},
            {"id": "SW-LAB-B", "vlan": "VLAN-20-LAB-SOUTH"},
        ],
        "endpoints": [
            {
                "id": d.id,
                "switchId": d.switch_id,
                "status": d.status,
                "securityHealth": d.security_health,
            }
            for d in devices
        ],
    }


@router.get("/applications")
def get_applications() -> dict:
    return {
        "items": [],
        "note": "Awaiting live endpoint agent process telemetry; Demo Mode provides simulated records.",
    }


@router.get("/websites")
def get_websites() -> dict:
    return {
        "items": [],
        "note": "Awaiting Suricata DNS/TLS SNI metadata ingestion; HTTPS payloads are never decrypted.",
    }


@router.get("/reports")
def get_reports_summary(db: Session = Depends(get_db)) -> dict:
    total_devices = db.scalar(select(func.count(DeviceModel.id))) or 0
    open_alerts = db.scalar(
        select(func.count(AlertModel.id)).where(AlertModel.status.in_(["New", "Investigating"]))
    ) or 0
    return {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "totalEndpoints": total_devices,
        "openAlerts": open_alerts,
    }


@router.get("/notifications")
def list_notifications(db: Session = Depends(get_db)) -> dict:
    rows = db.scalars(select(NotificationModel).order_by(NotificationModel.timestamp.desc())).all()
    return {
        "items": [
            NotificationSchema(
                id=n.id,
                title=n.title,
                message=n.message,
                severity=n.severity,
                timestamp=n.timestamp.isoformat(),
                read=n.read,
                alertId=n.alert_id,
                route=n.route,
            )
            for n in rows
        ]
    }


@router.post("/ingest/telemetry")
async def ingest_endpoint_telemetry(
    payload: TelemetryIngestRequest,
    db: Session = Depends(get_db),
) -> dict:
    device = db.get(DeviceModel, payload.device_id)
    if not device:
        raise HTTPException(status_code=404, detail=f"Registered endpoint '{payload.device_id}' not found")

    device.cpu_usage = payload.cpu_usage
    device.memory_usage = payload.memory_usage
    device.inbound_mbps = payload.inbound_mbps
    device.outbound_mbps = payload.outbound_mbps
    device.network_usage_mbps = round(payload.inbound_mbps + payload.outbound_mbps, 1)
    device.last_seen = payload.timestamp or datetime.now(timezone.utc)
    device.status = "online"
    db.commit()

    await ws_manager.broadcast(
        "device.status",
        {"deviceId": device.id, "cpuUsage": device.cpu_usage, "networkUsageMbps": device.network_usage_mbps},
    )
    return {"accepted": True, "device_id": device.id}


@router.get("/integrations/status")
def get_integrations_status() -> dict:
    settings = get_settings()
    return {
        "integrations": [
            WazuhIntegration(settings).status(),
            SuricataIntegration(settings).status(),
            NmapDiscoveryIntegration(settings).status(),
            EndpointAgentIntegration().status(),
        ]
    }
