from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.entities import (
    AlertModel,
    DeviceModel,
    EventLogModel,
    NotificationModel,
)


ROWS = ["A", "B", "C", "D", "E"]
OS_LIST = [
    ("Windows 11 Enterprise", "24H2 (26100.2894)"),
    ("Ubuntu Desktop LTS", "24.04.1 LTS"),
    ("Windows 11 Education", "23H2 (22631.4602)"),
    ("Debian GNU/Linux", "12.8 Bookworm"),
]


def ensure_seed_data(db: Session) -> None:
    """Populate baseline authorized lab inventory if database is empty."""
    existing = db.scalar(select(DeviceModel.id).limit(1))
    if existing is not None:
        return

    now = datetime.now(timezone.utc)
    devices: list[DeviceModel] = []

    for idx in range(50):
        num = idx + 1
        dev_id = f"LAB-PC-{num:02d}"
        row = ROWS[idx // 10]
        seat = (idx % 10) + 1
        os_name, os_ver = OS_LIST[idx % len(OS_LIST)]

        if num in (7, 19, 31, 43, 49):
            status = "offline"
        elif num in (4, 14, 27, 38):
            status = "degraded"
        else:
            status = "online"

        if status == "offline":
            health = "offline"
        elif num in (4, 14, 22):
            health = "critical"
        elif num in (11, 27, 33, 38, 45):
            health = "warning"
        else:
            health = "healthy"

        inbound = 0.0 if status == "offline" else round(12.0 + (num % 9) * 4.7, 1)
        outbound = 0.0 if status == "offline" else round(4.5 + (num % 6) * 2.8, 1)

        devices.append(
            DeviceModel(
                id=dev_id,
                hostname=f"{dev_id.lower()}.lab.netra.local",
                ip_address=f"10.24.10.{100 + num}",
                mac_address=f"3C:7C:3F:A4:{0x10 + (num // 16):02X}:{(num * 7) % 255:02X}",
                os=os_name,
                os_version=os_ver,
                agent_version="netra-agent-2.4.1",
                switch_id="SW-LAB-A" if num <= 25 else "SW-LAB-B",
                vlan="VLAN-10-LAB-NORTH" if row <= "C" else "VLAN-20-LAB-SOUTH",
                status=status,
                security_health=health,
                cpu_usage=0.0 if status == "offline" else float(18 + (num * 3) % 62),
                memory_usage=0.0 if status == "offline" else float(32 + (num * 5) % 52),
                disk_usage=0.0 if status == "offline" else float(38 + (num * 2) % 44),
                network_usage_mbps=round(inbound + outbound, 1),
                inbound_mbps=inbound,
                outbound_mbps=outbound,
                uptime_hours=0 if status == "offline" else 14 + num * 2,
                lab_row=row,
                lab_seat=seat,
                lab_zone="North Wing (Glass Partition)" if row <= "C" else "South Wing (Window Side)",
                last_seen=now - timedelta(minutes=90 if status == "offline" else 1),
                alert_count=1 if num in (4, 14, 22, 11, 27) else 0,
            )
        )

    db.add_all(devices)

    alerts = [
        AlertModel(
            id="ALT-2026-101",
            device_id="LAB-PC-04",
            hostname="lab-pc-04.lab.netra.local",
            source="Suricata IDS",
            detection_type="Suspicious outbound connection",
            severity="critical",
            timestamp=now - timedelta(minutes=12),
            description="Repeated TLS handshakes to uncategorized relay 198.51.100.44:8443.",
            status="Investigating",
            assigned_analyst="Mradul Sharma (SOC)",
            source_indicator="198.51.100.44",
        ),
        AlertModel(
            id="ALT-2026-102",
            device_id="LAB-PC-14",
            hostname="lab-pc-14.lab.netra.local",
            source="NETRA Correlation",
            detection_type="Blacklisted domain",
            severity="critical",
            timestamp=now - timedelta(minutes=26),
            description="DNS query matched watchlist domain relay-node-84.invalid.",
            status="New",
            assigned_analyst="Unassigned",
            source_indicator="relay-node-84.invalid",
        ),
        AlertModel(
            id="ALT-2026-103",
            device_id="LAB-PC-22",
            hostname="lab-pc-22.lab.netra.local",
            source="Wazuh Agent",
            detection_type="Suspicious application",
            severity="high",
            timestamp=now - timedelta(minutes=44),
            description="Unverified executable tmp_sync_agent.exe spawned from temporary user folder.",
            status="New",
            assigned_analyst="Unassigned",
            source_indicator="tmp_sync_agent.exe",
        ),
    ]
    db.add_all(alerts)

    events = [
        EventLogModel(
            id=f"EVT-{9000 + i}",
            timestamp=now - timedelta(minutes=i * 3),
            device_id=f"LAB-PC-{(i % 50) + 1:02d}",
            hostname=f"lab-pc-{(i % 50) + 1:02d}.lab.netra.local",
            category=["Network", "Authentication", "Process", "DNS / Domain", "Endpoint Health"][i % 5],
            source="NETRA Backend Seed",
            severity="high" if i % 9 == 0 else "info",
            description=f"Structured laboratory telemetry record #{i + 1}",
        )
        for i in range(25)
    ]
    db.add_all(events)

    db.add(
        NotificationModel(
            id="NTF-001",
            title="Critical Outbound Anomaly on LAB-PC-04",
            message="Suricata flagged repeated TLS handshakes to 198.51.100.44:8443.",
            severity="critical",
            timestamp=now - timedelta(minutes=12),
            read=False,
            alert_id="ALT-2026-101",
            route="/alerts",
        )
    )
    db.commit()
