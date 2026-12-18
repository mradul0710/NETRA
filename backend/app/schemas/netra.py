from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


AlertStatusLiteral = Literal["New", "Investigating", "Resolved", "False Positive"]


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    database: str
    mode: str
    timestamp: str


class LabPositionSchema(BaseModel):
    row: str
    seat: int
    zone: str
    isDemoMapping: bool = True


class DeviceHistorySchema(BaseModel):
    id: str
    timestamp: str
    event: str
    details: str
    actor: str


class DeviceSchema(BaseModel):
    id: str
    hostname: str
    ipAddress: str
    macAddress: str
    os: str
    osVersion: str
    agentVersion: str
    switchId: str
    vlan: str
    status: str
    securityHealth: str
    cpuUsage: float
    memoryUsage: float
    diskUsage: float
    networkUsageMbps: float
    inboundMbps: float
    outboundMbps: float
    uptimeHours: int
    lastSeen: str
    alertCount: int
    labPosition: LabPositionSchema
    history: List[DeviceHistorySchema] = Field(default_factory=list)
    source: str = "api"


class PaginatedDevicesResponse(BaseModel):
    items: List[DeviceSchema]
    total: int
    offset: int
    limit: int


class AlertNoteSchema(BaseModel):
    id: str
    author: str
    timestamp: str
    content: str


class AlertTimelineSchema(BaseModel):
    id: str
    timestamp: str
    action: str
    actor: str


class AlertSchema(BaseModel):
    id: str
    deviceId: str
    hostname: str
    source: str
    detectionType: str
    severity: str
    timestamp: str
    description: str
    status: AlertStatusLiteral
    assignedAnalyst: str
    sourceIndicator: Optional[str] = None
    notes: List[AlertNoteSchema] = Field(default_factory=list)
    timeline: List[AlertTimelineSchema] = Field(default_factory=list)


class PaginatedAlertsResponse(BaseModel):
    items: List[AlertSchema]
    total: int


class AlertStatusUpdateRequest(BaseModel):
    status: AlertStatusLiteral
    actor: str = Field(default="SOC Analyst", min_length=2, max_length=64)


class AlertNoteCreateRequest(BaseModel):
    author: str = Field(default="SOC Analyst", min_length=2, max_length=64)
    content: str = Field(..., min_length=4, max_length=600)


class EventSchema(BaseModel):
    id: str
    timestamp: str
    deviceId: str
    hostname: str
    category: str
    source: str
    severity: str
    description: str


class PaginatedEventsResponse(BaseModel):
    items: List[EventSchema]
    total: int


class NetworkMetricSchema(BaseModel):
    timestamp: str
    label: str
    inboundMbps: float
    outboundMbps: float
    totalMbps: float
    activeConnections: int
    packetLossPct: float
    anomalyScore: float


class NotificationSchema(BaseModel):
    id: str
    title: str
    message: str
    severity: str
    timestamp: str
    read: bool
    alertId: Optional[str] = None
    route: Optional[str] = None


class TelemetryIngestRequest(BaseModel):
    device_id: str = Field(..., min_length=3, max_length=32)
    cpu_usage: float = Field(..., ge=0, le=100)
    memory_usage: float = Field(..., ge=0, le=100)
    inbound_mbps: float = Field(..., ge=0)
    outbound_mbps: float = Field(..., ge=0)
    timestamp: Optional[datetime] = None
