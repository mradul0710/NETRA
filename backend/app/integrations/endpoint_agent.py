from typing import Any, Dict
from app.integrations.base import SecurityIntegration


class EndpointAgentIntegration(SecurityIntegration):
    """Authorized endpoint telemetry receiver schema & status descriptor."""

    name = "endpoint_agent"

    def status(self) -> Dict[str, Any]:
        return {
            "integration": self.name,
            "enabled": True,
            "ingest_endpoint": "/api/v1/ingest/telemetry",
            "state": "standby",
            "capabilities": ["resource_utilization", "heartbeat_liveness", "approved_process_metadata"],
        }
