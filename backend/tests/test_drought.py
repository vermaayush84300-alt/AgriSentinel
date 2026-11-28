from app.services.drought.drought_service import DroughtAssessmentService

def test_drought_normal_conditions():
    res = DroughtAssessmentService.evaluate(
        rainfall_anomaly_pct=5.0,
        soil_moisture_m3m3=0.30,
        ndvi_current=0.70,
        ndvi_historical_baseline=0.65,
        temp_anomaly_c=0.2
    )
    assert res["category"] == "Normal Indicators"
    assert res["composite_drought_index"] < 0.25
    assert res["confidence"] == "High"

def test_drought_high_concern():
    res = DroughtAssessmentService.evaluate(
        rainfall_anomaly_pct=-55.0,
        soil_moisture_m3m3=0.08,
        ndvi_current=0.32,
        ndvi_historical_baseline=0.65,
        temp_anomaly_c=3.8
    )
    assert res["category"] == "High Concern"
    assert res["composite_drought_index"] >= 0.70

def test_drought_insufficient_data():
    res = DroughtAssessmentService.evaluate(
        rainfall_anomaly_pct=None,
        soil_moisture_m3m3=None,
        ndvi_current=0.55
    )
    assert res["category"] == "Insufficient Data"
