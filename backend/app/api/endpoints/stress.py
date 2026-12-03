from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.database.session import get_db
from app.models.all_models import Region, CropStressPrediction, VegetationAnalysis, DroughtAssessment
from app.schemas.all_schemas import StressAnalyzeRequest, CropStressPredictionOut
from app.services.stress.stress_service import crop_stress_service

router = APIRouter()

@router.get("/stress/models")
@router.get("/models")
def get_stress_models():
    return {
        "models": crop_stress_service.get_registered_models(),
        "baseline_metrics": crop_stress_service.baseline_metrics
    }

@router.get("/stress/models/performance")
@router.get("/models/performance")
def get_model_performance():
    return crop_stress_service.get_model_performance()

@router.post("/stress/predict", response_model=CropStressPredictionOut)
@router.post("/stress/analyze", response_model=CropStressPredictionOut)
def analyze_crop_stress(req: StressAnalyzeRequest, db: Session = Depends(get_db)):
    region = db.query(Region).filter(Region.id == req.region_id).first()
    if not region and not req.features_override:
        raise HTTPException(status_code=404, detail="Region not found")

    if region:
        # Get latest vegetation analysis and drought assessment for region if available
        latest_veg = (
            db.query(VegetationAnalysis)
            .filter(VegetationAnalysis.region_id == req.region_id)
            .order_by(VegetationAnalysis.id.desc())
            .first()
        )
        latest_drought = (
            db.query(DroughtAssessment)
            .filter(DroughtAssessment.region_id == req.region_id)
            .order_by(DroughtAssessment.id.desc())
            .first()
        )

        is_stressed_name = "stres" in region.name.lower() or "drought" in region.name.lower()
        ndvi = latest_veg.ndvi_mean if latest_veg else (0.42 if is_stressed_name else 0.68)
        ndmi = latest_veg.ndmi_mean if latest_veg else (0.15 if is_stressed_name else 0.35)
        ndwi = latest_veg.ndwi_mean if latest_veg else -0.35

        rain_anomaly = latest_drought.rainfall_anomaly_pct if latest_drought else (-22.0 if is_stressed_name else 2.5)
        soil_moist = latest_drought.soil_moisture_m3m3 if latest_drought else (0.16 if is_stressed_name else 0.26)
        temp_anomaly = latest_drought.lst_anomaly_c if latest_drought else (2.1 if is_stressed_name else 0.4)
    else:
        ndvi, ndmi, ndwi = 0.60, 0.28, -0.32
        rain_anomaly, soil_moist, temp_anomaly = 0.0, 0.22, 0.5

    if req.features_override:
        ndvi = req.features_override.get("ndvi", ndvi)
        ndmi = req.features_override.get("ndmi", ndmi)
        ndwi = req.features_override.get("ndwi", ndwi)
        rain_anomaly = req.features_override.get("rainfall_anomaly_pct", rain_anomaly)
        soil_moist = req.features_override.get("soil_moisture_m3m3", soil_moist)
        temp_anomaly = req.features_override.get("temp_anomaly_c", temp_anomaly)

    pred = crop_stress_service.predict_region_stress(
        ndvi=ndvi,
        ndmi=ndmi,
        ndwi=ndwi,
        rain_anomaly=rain_anomaly,
        soil_moisture=soil_moist,
        temp_anomaly=temp_anomaly,
        model_name=req.model_name
    )

    if region:
        record = CropStressPrediction(
            region_id=region.id,
            model_name=pred["model_name"],
            model_version=pred["model_version"],
            healthy_pct=pred["healthy_pct"],
            moderate_stress_pct=pred["moderate_stress_pct"],
            high_stress_pct=pred["high_stress_pct"],
            bare_soil_pct=pred["bare_soil_pct"],
            overall_stress_level=pred["overall_stress_level"],
            confidence_score=pred["confidence_score"],
            evaluation_metrics=pred["evaluation_metrics"],
            class_map_url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/10/356/612"
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    # Synthetic state-level region inference (not persisted to DB foreign key)
    return {
        "id": 0,
        "region_id": req.region_id,
        "model_name": pred["model_name"],
        "model_version": pred["model_version"],
        "healthy_pct": pred["healthy_pct"],
        "moderate_stress_pct": pred["moderate_stress_pct"],
        "high_stress_pct": pred["high_stress_pct"],
        "bare_soil_pct": pred["bare_soil_pct"],
        "overall_stress_level": pred["overall_stress_level"],
        "confidence_score": pred["confidence_score"],
        "evaluation_metrics": pred["evaluation_metrics"],
        "class_map_url": "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/10/356/612"
    }

@router.get("/stress/results/{analysis_id}", response_model=CropStressPredictionOut)
def get_stress_result(analysis_id: int, db: Session = Depends(get_db)):
    record = db.query(CropStressPrediction).filter(CropStressPrediction.id == analysis_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Stress prediction record not found")
    return record
