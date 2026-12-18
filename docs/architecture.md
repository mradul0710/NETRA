# NETRA Architecture Overview

**NETRA (Network Threat & Endpoint Response Architecture)** is a modular cybersecurity SOC and laboratory infrastructure monitoring platform.

## High-Level Data Flow

```text
Authorized Lab Workstations (LAB-PC-01 .. LAB-PC-50)
   ├── Endpoint Telemetry Agents (CPU, RAM, Disk, Approved Process State)
   └── Switch SPAN / TAP Mirror ──► Suricata EVE JSON + Wazuh Manager
                                        │
                                        ▼
                            Central NETRA FastAPI Server
                             ├── REST API (/api/v1/*)
                             ├── WebSocket Stream (/ws/monitoring)
                             └── SQLAlchemy Persistence (SQLite Dev / PostgreSQL Prod)
                                        │
                                        ▼
                              React 19 + TypeScript SOC UI
                             ├── Controlled Demo Simulation Engine
                             ├── REST Polling Mode
                             └── Live WebSocket Streaming Mode
```

## Explicit Mode Separation

1. **DEMO MODE**: Deterministic 50-endpoint dataset (`LAB-PC-01`..`LAB-PC-50`) and controlled browser simulation stored in Zustand + `localStorage`. Never claims to represent live packets or a connected backend.
2. **API CONNECTED (REST)**: Connects to FastAPI `/api/v1/*` after probing `/api/v1/health`.
3. **API + WEBSOCKET MODE**: Subscribes to `/ws/monitoring` for typed real-time envelopes (`device.status`, `network.metric`, `security.alert`, `security.event`, `system.health`) with exponential backoff reconnection.
