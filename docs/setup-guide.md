# NETRA Setup & Deployment Guide

## Prerequisites

- **Python 3.13+** (Backend FastAPI)
- **Node.js 20+ & npm** (Frontend Vite + React 19)
- **Docker & Docker Compose** (Optional containerized deployment)

## 1. Environment Configuration

Copy `.env.example` to `.env` and update secrets before production use:

```bash
cp .env.example .env
```

## 2. Backend Startup (Local Development)

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```bash
pytest
```

## 3. Frontend Startup (Local Development)

```bash
cd frontend
npm install
npm run dev
```

Verify TypeScript, linting, tests, and production bundle:
```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## 4. Supplying the Laboratory Photograph

Place the laboratory workstation photograph at:
`frontend/src/assets/images/laboratory.jpg`

Vite automatically detects and bundles `laboratory.{jpg,jpeg,png,webp}` when present.

## 5. Docker Compose Production Deployment

```bash
docker compose -f deployment/docker-compose.yml up -d --build
```
PostgreSQL runs on an internal-only Docker network (`netra_internal`) and is not exposed publicly by default.
