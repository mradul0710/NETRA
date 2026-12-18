from abc import ABC, abstractmethod
from typing import Any, Dict


class SecurityIntegration(ABC):
    """Base contract for authorized NETRA security telemetry connectors."""

    name: str

    @abstractmethod
    def status(self) -> Dict[str, Any]:
        """Return explicit configuration and connectivity status without fabricating data."""
