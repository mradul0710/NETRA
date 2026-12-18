from fastapi.testclient import TestClient
from app.main import app


def test_health_endpoint() -> None:
    with TestClient(app) as client:
        res = client.get("/api/v1/health")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "ok"
        assert body["service"] == "NETRA FastAPI Core"


def test_devices_and_detail() -> None:
    with TestClient(app) as client:
        res = client.get("/api/v1/devices?limit=50")
        assert res.status_code == 200
        body = res.json()
        assert body["total"] == 50
        assert len(body["items"]) == 50
        assert body["items"][0]["id"] == "LAB-PC-01"

        detail = client.get("/api/v1/devices/LAB-PC-04")
        assert detail.status_code == 200
        assert detail.json()["id"] == "LAB-PC-04"

        missing = client.get("/api/v1/devices/LAB-PC-999")
        assert missing.status_code == 404


def test_alerts_workflow_and_validation() -> None:
    with TestClient(app) as client:
        res = client.get("/api/v1/alerts")
        assert res.status_code == 200
        alerts = res.json()["items"]
        assert len(alerts) >= 3
        alert_id = alerts[0]["id"]

        status_res = client.post(
            f"/api/v1/alerts/{alert_id}/status",
            json={"status": "Investigating", "actor": "Pytest Analyst"},
        )
        assert status_res.status_code == 200
        assert status_res.json()["status"] == "Investigating"

        note_res = client.post(
            f"/api/v1/alerts/{alert_id}/notes",
            json={"author": "Pytest Analyst", "content": "Verified outbound flow pattern."},
        )
        assert note_res.status_code == 200
        assert len(note_res.json()["notes"]) >= 1

        bad_note = client.post(
            f"/api/v1/alerts/{alert_id}/notes",
            json={"author": "A", "content": "no"},
        )
        assert bad_note.status_code == 422


def test_events_and_integrations() -> None:
    with TestClient(app) as client:
        events = client.get("/api/v1/events")
        assert events.status_code == 200
        assert events.json()["total"] >= 20

        integrations = client.get("/api/v1/integrations/status")
        assert integrations.status_code == 200
        names = [i["integration"] for i in integrations.json()["integrations"]]
        assert set(names) == {"wazuh", "suricata", "nmap", "endpoint_agent"}
