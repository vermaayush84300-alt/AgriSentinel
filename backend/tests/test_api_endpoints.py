import pytest
from fastapi.testclient import TestClient
from app.main import app, seed_initial_regions
from app.database.session import Base, engine

@pytest.fixture(scope="session", autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    seed_initial_regions()
    yield

def test_api_health():
    with TestClient(app) as client:
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "healthy"
        assert "AgriSentinel" in data["service"]

def test_get_regions():
    with TestClient(app) as client:
        res = client.get("/api/regions")
        assert res.status_code == 200
        data = res.json()
        assert len(data) >= 1
        assert any("Punjab" in r["name"] or "Maharashtra" in r["name"] or r["country"] == "India" for r in data)

def test_satellite_status():
    with TestClient(app) as client:
        res = client.get("/api/satellite/status")
        assert res.status_code == 200
        data = res.json()
        assert "available_sensors" in data
        sensors = [s["name"] for s in data["available_sensors"]]
        assert any("Sentinel-2" in s for s in sensors)

def test_stress_models():
    with TestClient(app) as client:
        res = client.get("/api/stress/models")
        assert res.status_code == 200
        data = res.json()
        assert "models" in data
        assert "baseline_metrics" in data

def test_vegetation_calculation():
    with TestClient(app) as client:
        regions = client.get("/api/regions").json()
        region_id = regions[0]["id"]
        
        res = client.post("/api/vegetation/calculate", json={"region_id": region_id})
        assert res.status_code == 200
        data = res.json()
        assert "ndvi_mean" in data
        assert -1.0 <= data["ndvi_mean"] <= 1.0

def test_report_generation_pdf():
    with TestClient(app) as client:
        regions = client.get("/api/regions").json()
        region_id = regions[0]["id"]
        
        res = client.post("/api/reports/generate", json={"region_id": region_id, "format": "PDF"})
        assert res.status_code == 200
        data = res.json()
        assert data["report_type"] == "PDF"
        assert data["file_name"].endswith(".pdf")

def test_stress_model_performance():
    with TestClient(app) as client:
        res = client.get("/api/stress/models/performance")
        assert res.status_code == 200
        data = res.json()
        assert "Random Forest" in data["model_name"]
        assert "metrics" in data
        assert data["metrics"]["accuracy"] > 0.8
        assert "confusion_matrix" in data["metrics"]
        assert "feature_importances" in data["metrics"]
        assert len(data["metrics"]["feature_importances"]) > 0

def test_explain_prediction():
    with TestClient(app) as client:
        payload = {
            "region_id": 1,
            "target_class": "High Vegetation Stress",
            "features": {
                "ndvi": 0.42,
                "ndmi": 0.18,
                "ndwi": -0.15,
                "soil_moisture": 14.5,
                "rainfall_anomaly": -22.0
            }
        }
        res = client.post("/api/assistant/explain", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert "prediction" in data
        assert "explanation_text" in data
        assert "limitations" in data
        assert "disclaimer" in data
        assert "top_driving_factors" in data

def test_drought_indicators():
    with TestClient(app) as client:
        res = client.get("/api/drought/indicators")
        assert res.status_code == 200
        data = res.json()
        assert "framework" in data
        assert "indicators" in data
        assert len(data["indicators"]) >= 3
        assert "composite_drought_index_categories" in data
        assert "disclaimer" in data

def test_alerts_lifecycle():
    with TestClient(app) as client:
        res = client.get("/api/alerts")
        assert res.status_code == 200
        alerts = res.json()
        assert isinstance(alerts, list)
        if len(alerts) > 0:
            alert_id = alerts[0]["id"]
            patch_res = client.patch(f"/api/alerts/{alert_id}/read")
            assert patch_res.status_code == 200
            updated = patch_res.json()
            assert updated["is_read"] is True

def test_analysis_history():
    with TestClient(app) as client:
        res = client.get("/api/history")
        assert res.status_code == 200
        items = res.json()
        assert isinstance(items, list)

def test_region_comparison():
    with TestClient(app) as client:
        regions = client.get("/api/regions").json()
        if len(regions) >= 2:
            ids = [regions[0]["id"], regions[1]["id"]]
            res = client.post("/api/regions/compare", json={"region_ids": ids})
            assert res.status_code == 200
            data = res.json()
            assert "compared_count" in data
            assert len(data["regions"]) == 2
            assert "summary_insights" in data
            assert "correlation_notes" in data

def test_dashboard_summary():
    with TestClient(app) as client:
        res = client.get("/api/dashboard/summary")
        assert res.status_code == 200
        data = res.json()
        assert "total_monitored_area_sqkm" in data
        assert "national_mean_ndvi" in data
        assert "national_mean_ndmi" in data
        assert "monitored_states_count" in data

