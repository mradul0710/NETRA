# NETRA REST & WebSocket API Documentation

Base URL (local development): `http://localhost:8000/api/v1`  
Interactive Swagger UI: `http://localhost:8000/docs`

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Service health, database dialect, and timestamp |
| `GET` | `/devices` | Paginated endpoint inventory (`status`, `search`, `offset`, `limit`) |
| `GET` | `/devices/{device_id}` | Single endpoint telemetry & metadata |
| `GET` | `/alerts` | Security alert queue (`severity`, `status`, `offset`, `limit`) |
| `POST` | `/alerts/{alert_id}/status` | Update alert workflow status & broadcast WS update |
| `POST` | `/alerts/{alert_id}/notes` | Append analyst investigation note |
| `GET` | `/events` | Centralized event logs (`device_id`, `category`, `severity`, `offset`, `limit`) |
| `GET` | `/network/metrics` | Aggregate ingress/egress Mbps snapshot |
| `GET` | `/network/topology` | Core server, switches, and endpoint topology graph |
| `GET` | `/applications` | Authorized application telemetry endpoint |
| `GET` | `/websites` | DNS/TLS SNI domain metadata endpoint |
| `GET` | `/reports` | Summary metrics for SOC report generation |
| `GET` | `/notifications` | Notification queue |
| `POST` | `/ingest/telemetry` | Authorized endpoint telemetry heartbeat ingestion |
| `GET` | `/integrations/status` | Honest status of Wazuh, Suricata, Nmap, and Agent connectors |

## WebSocket Stream

Connect to `ws://localhost:8000/ws/monitoring`.

Typed JSON envelope:
```json
{
  "type": "network.metric",
  "timestamp": "2026-12-18T12:00:00+00:00",
  "source": "backend-ws",
  "payload": {}
}
```
Supported types: `device.status`, `network.metric`, `security.alert`, `security.event`, `system.health`.
