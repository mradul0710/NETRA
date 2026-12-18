import asyncio
from datetime import datetime, timezone
from typing import List
from fastapi import WebSocket


class MonitoringWebSocketManager:
    """Manages active /ws/monitoring subscriber sockets."""

    def __init__(self) -> None:
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, event_type: str, payload: dict) -> None:
        envelope = {
            "type": event_type,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "source": "backend-ws",
            "payload": payload,
        }
        stale: List[WebSocket] = []
        for connection in self.active_connections:
            try:
                await connection.send_json(envelope)
            except Exception:
                stale.append(connection)
        for s in stale:
            self.disconnect(s)

    async def heartbeat_loop(self, websocket: WebSocket) -> None:
        """Emit typed system.health heartbeats while client stays connected."""
        while True:
            await websocket.send_json(
                {
                    "type": "system.health",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "source": "backend-ws",
                    "payload": {
                        "status": "operational",
                        "activeSubscribers": len(self.active_connections),
                    },
                }
            )
            await asyncio.sleep(10)


ws_manager = MonitoringWebSocketManager()
