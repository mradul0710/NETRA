from pathlib import Path
from typing import Any, Dict
from app.core.config import Settings
from app.integrations.base import SecurityIntegration


class SuricataIntegration(SecurityIntegration):
    """Suricata EVE JSON metadata ingestion connector (SPAN/TAP mirror required)."""

    name = "suricata"

    def __init__(self, settings: Settings) -> None:
        self.enabled = settings.suricata_enabled
        self.eve_path = settings.suricata_eve_log_path

    def status(self) -> Dict[str, Any]:
        file_present = Path(self.eve_path).exists() if self.enabled else False
        return {
            "integration": self.name,
            "enabled": self.enabled,
            "eve_log_path": self.eve_path,
            "log_accessible": file_present,
            "state": "ready" if (self.enabled and file_present) else "not-configured",
            "capabilities": ["eve_json_ingestion", "protocol_metadata", "ids_alert_summaries"],
        }
