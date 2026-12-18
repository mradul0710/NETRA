from typing import Any, Dict
from app.core.config import Settings
from app.integrations.base import SecurityIntegration


class WazuhIntegration(SecurityIntegration):
    """Wazuh Manager REST API integration scaffold (requires WAZUH_ENABLED=true and credentials)."""

    name = "wazuh"

    def __init__(self, settings: Settings) -> None:
        self.enabled = settings.wazuh_enabled
        self.api_url = settings.wazuh_api_url
        self.configured = bool(settings.wazuh_api_user and settings.wazuh_api_password)

    def status(self) -> Dict[str, Any]:
        return {
            "integration": self.name,
            "enabled": self.enabled,
            "configured": self.configured,
            "endpoint": self.api_url,
            "state": "not-configured" if not (self.enabled and self.configured) else "ready",
            "capabilities": ["agent_inventory", "agent_status", "security_alerts"],
        }
