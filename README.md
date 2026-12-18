# NETRA — Network Threat & Endpoint Response Architecture

> Enterprise-Style Cybersecurity SOC & Authorized Computer Laboratory Monitoring Platform  
> Official Repository: https://github.com/mradul0710/NETRA

---

## Overview

**NETRA** provides laboratory administrators and SOC analysts with unified visibility into authorized computer laboratory workstations, network flows, application activity, domain metadata, security alerts, centralized event logs, threat intelligence correlations, and operational reports.

NETRA is strictly designed for institution-owned or explicitly authorized environments and respects institutional privacy policies: no covert surveillance, keylogging, credential harvesting, or TLS payload decryption.

---

## Feature Matrix

### Implemented Features
- **PIXORA-Inspired Dark SOC Design System** (`#08090D` canvas, `#D6B77A` champagne gold branding, `#36C5F0` cyan network telemetry, light/dark & compact/comfortable modes).
- **Responsive Application Shell**: Collapsible sidebar across 14 SOC modules, mobile navigation drawer, global keyboard search (`Ctrl+K`), live notification drawer, and honest status badges (`DEMO MODE`, `API CONNECTED`, `API NOT CONNECTED`, `MONITORING ACTIVE`, `MONITORING PAUSED`, `DATA SOURCE OFFLINE`).
- **SOC Overview Dashboard**: 8 interactive KPI cards with click-through navigation, endpoint health distribution, inbound/outbound traffic charts, event severity breakdown, infrastructure health matrix, top active workstations, and anomaly timeline.
- **Laboratory Overview & 2D Workstation Grid**: Physical lab photograph slot (`frontend/src/assets/images/laboratory.jpg`) plus an interactive 50-seat row layout (`Row A–E`, clearly labeled as digital/demo mapping) with seat reassignment.
- **Connected Devices & 7-Tab Endpoint Inspector**: `LAB-PC-01` through `LAB-PC-50` with search, filters, sorting, pagination, bulk CSV export, and 7 detail tabs (Overview, System Health, Network, Applications, Website Activity, Security Events, History).
- **Interactive Network Topology (`@xyflow/react`)**: Hierarchical `NETRA-CORE-SRV → SW-LAB-A / SW-LAB-B → 50 endpoints` graph with Laboratory Rows vs Logical Switches layouts, node search, hide-offline toggle, health filtering, traffic animation toggle, and node inspector.
- **Live Monitoring & Network Traffic Analytics**: Controlled telemetry simulation (`Start`, `Pause`, `Resume`, `Reset`, `1x/2x/5x`), protocol distribution, top talkers, and CSV exports.
- **Application & Website Activity**: Authorized process tracking and DNS/TLS SNI domain metadata with explicit HTTPS privacy boundary notice.
- **Security Alert Management & Event Logs**: Full incident triage drawer (status transitions, analyst assignment, Zod-validated notes, investigation timeline) and centralized event log explorer.
- **Threat Intelligence, Reports & Settings**: Safe RFC-reserved demo IOCs, 8 printable/exportable (CSV & JSON) report templates, RBAC role demo access mode, and validated configuration import/export.
- **FastAPI Backend & WebSocket Stream**: REST API (`/api/v1/*`), SQLAlchemy models (SQLite dev / PostgreSQL prod), Alembic migration setup, `/ws/monitoring` WebSocket manager, and automated `pytest` tests.

### Demo Mode vs Live Backend
- **Demo Mode (Default in Browser)**: Uses a deterministic 50-endpoint dataset and controlled simulation engine backed by `localStorage`. Never claims real packet capture or live backend connectivity.
- **API / WebSocket Mode**: Connects to FastAPI `http://localhost:8000/api/v1` and `ws://localhost:8000/ws/monitoring` with genuine health probing and exponential-backoff reconnection.

### Planned / Integration-Ready Modules
- **Wazuh Manager**: Agent inventory and host alert ingestion (`backend/app/integrations/wazuh.py`).
- **Suricata IDS/NSM**: SPAN/TAP EVE JSON metadata ingestion (`backend/app/integrations/suricata.py`).
- **Nmap Discovery**: Scheduled reconciliation restricted to private allowlisted CIDRs (`backend/app/integrations/nmap_discovery.py`).
- **Endpoint Telemetry Agents**: Authenticated heartbeat ingestion via `POST /api/v1/ingest/telemetry`.

---

## Technology Stack

- **Frontend**: React 19, TypeScript (strict), Vite, React Router, Motion, Recharts, Lucide React, React Flow (`@xyflow/react`), Zustand, TanStack Query, React Hook Form, Zod, date-fns, PapaParse, Vitest.
- **Backend**: Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, Uvicorn, WebSockets, Pytest.
- **Deployment**: Docker, Docker Compose, Nginx reverse proxy, PostgreSQL 16 (internal network).

---

## Architecture

```text
LAB COMPUTERS (LAB-PC-01 .. LAB-PC-50)
   ├── Authorized Endpoint Telemetry ──► POST /api/v1/ingest/telemetry
   └── Switch SPAN Mirror ──► Suricata / Wazuh
                                     │
                                     ▼
                         FastAPI Central Server
                     (REST /api/v1 + WS /ws/monitoring)
                                     │
                                     ▼
                         SQLAlchemy (SQLite / PostgreSQL)
                                     │
                                     ▼
                          NETRA React 19 SOC Frontend
```

See [docs/architecture.md](docs/architecture.md), [docs/api-documentation.md](docs/api-documentation.md), [docs/setup-guide.md](docs/setup-guide.md), and [docs/security-model.md](docs/security-model.md) for complete reference documentation.

---

## Quick Start

### 1. Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Run backend tests:
```bash
pytest
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Run checks:
```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

### 3. Supplying the Laboratory Photograph
Save your laboratory workstation photograph at:
```text
frontend/src/assets/images/laboratory.jpg
```

---

## License

MIT License — Copyright (c) 2026 `mradul0710`.
