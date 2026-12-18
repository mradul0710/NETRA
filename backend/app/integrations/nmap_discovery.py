import ipaddress
from typing import Any, Dict
from app.core.config import Settings
from app.integrations.base import SecurityIntegration


class NmapDiscoveryIntegration(SecurityIntegration):
    """Authorized laboratory asset reconciliation restricted to allowlisted CIDRs."""

    name = "nmap"

    def __init__(self, settings: Settings) -> None:
        self.enabled = settings.nmap_enabled
        self.authorized_cidr = settings.nmap_authorized_cidr

    def is_cidr_valid(self) -> bool:
        try:
            network = ipaddress.ip_network(self.authorized_cidr, strict=False)
            return network.is_private
        except ValueError:
            return False

    def status(self) -> Dict[str, Any]:
        return {
            "integration": self.name,
            "enabled": self.enabled,
            "authorized_cidr": self.authorized_cidr,
            "private_cidr_verified": self.is_cidr_valid(),
            "state": "ready" if (self.enabled and self.is_cidr_valid()) else "not-configured",
            "capabilities": ["authorized_asset_discovery", "inventory_reconciliation"],
        }
