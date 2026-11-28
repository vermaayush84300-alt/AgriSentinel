from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Dict, Any
from app.database.session import get_db
from app.models.all_models import Region, VegetationAnalysis, CropStressPrediction, DroughtAssessment, ChatMessage
from app.schemas.all_schemas import AssistantChatRequest, AssistantChatResponse
from app.services.llm.llm_service import llm_service
from app.services.stress.stress_service import crop_stress_service

router = APIRouter()

@router.post("/assistant/chat", response_model=AssistantChatResponse)
async def chat_with_assistant(req: AssistantChatRequest, db: Session = Depends(get_db)):
    # Build structured evidence package
    evidence = {}
    if req.region_id:
        region = db.query(Region).filter(Region.id == req.region_id).first()
        if region:
            evidence["region_name"] = region.name
            evidence["country"] = region.country
            evidence["crop_type"] = region.crop_type

            latest_veg = (
                db.query(VegetationAnalysis)
                .filter(VegetationAnalysis.region_id == req.region_id)
                .order_by(VegetationAnalysis.id.desc())
                .first()
            )
            if latest_veg:
                evidence["ndvi_mean"] = latest_veg.ndvi_mean
                evidence["ndmi_mean"] = latest_veg.ndmi_mean
                evidence["ndwi_mean"] = latest_veg.ndwi_mean
                evidence["evi_mean"] = latest_veg.evi_mean

            latest_stress = (
                db.query(CropStressPrediction)
                .filter(CropStressPrediction.region_id == req.region_id)
                .order_by(CropStressPrediction.id.desc())
                .first()
            )
            if latest_stress:
                evidence["overall_stress_level"] = latest_stress.overall_stress_level
                evidence["healthy_pct"] = latest_stress.healthy_pct
                evidence["moderate_stress_pct"] = latest_stress.moderate_stress_pct
                evidence["high_stress_pct"] = latest_stress.high_stress_pct

            latest_drought = (
                db.query(DroughtAssessment)
                .filter(DroughtAssessment.region_id == req.region_id)
                .order_by(DroughtAssessment.id.desc())
                .first()
            )
            if latest_drought:
                evidence["drought_category"] = latest_drought.category
                evidence["rainfall_anomaly_pct"] = latest_drought.rainfall_anomaly_pct
                evidence["soil_moisture_m3m3"] = latest_drought.soil_moisture_m3m3

    result = await llm_service.generate_response(req.query, evidence)

    # Persist in chat history
    user_msg = ChatMessage(session_id=req.session_id, role="user", content=req.query)
    bot_msg = ChatMessage(session_id=req.session_id, role="assistant", content=result["answer"], evidence_package=evidence)
    db.add(user_msg)
    db.add(bot_msg)
    db.commit()

    return result

@router.post("/assistant/explain")
async def explain_indicator_or_prediction(req: Dict[str, Any], db: Session = Depends(get_db)):
    """
    Explainable AI (XAI) endpoint.
    If 'indicator' is passed, explains the physical principle.
    If 'region_id' or 'features' is passed, runs feature contribution attribution on the ML model.
    """
    region_id = req.get("region_id")
    features = req.get("features", {})
    concept = req.get("indicator")

    if region_id or features:
        # Resolve feature values
        ndvi = features.get("ndvi", 0.65)
        ndmi = features.get("ndmi", 0.30)
        ndwi = features.get("ndwi", -0.35)
        rain_anom = features.get("rainfall_anomaly_pct", 0.0)
        soil_moist = features.get("soil_moisture_m3m3", 0.22)
        temp_anom = features.get("temp_anomaly_c", 0.5)

        if region_id:
            region = db.query(Region).filter(Region.id == region_id).first()
            if region:
                latest_veg = (
                    db.query(VegetationAnalysis)
                    .filter(VegetationAnalysis.region_id == region_id)
                    .order_by(VegetationAnalysis.id.desc())
                    .first()
                )
                if latest_veg:
                    ndvi = latest_veg.ndvi_mean
                    ndmi = latest_veg.ndmi_mean
                    ndwi = latest_veg.ndwi_mean
                latest_drought = (
                    db.query(DroughtAssessment)
                    .filter(DroughtAssessment.region_id == region_id)
                    .order_by(DroughtAssessment.id.desc())
                    .first()
                )
                if latest_drought:
                    rain_anom = latest_drought.rainfall_anomaly_pct
                    soil_moist = latest_drought.soil_moisture_m3m3
                    temp_anom = latest_drought.lst_anomaly_c

        xai_result = crop_stress_service.explain_stress_prediction(
            ndvi=ndvi,
            ndmi=ndmi,
            ndwi=ndwi,
            rain_anomaly=rain_anom,
            soil_moisture=soil_moist,
            temp_anomaly=temp_anom
        )
        return xai_result

    # Conceptual explanation fallback
    concept_name = concept or "NDVI"
    query = f"Explain the remote sensing significance and calculation of {concept_name} in agricultural drought detection."
    result = await llm_service.generate_response(query, None)
    return {
        "prediction": "Conceptual Explanation",
        "confidence": 1.0,
        "feature_contributions": {},
        "top_driving_factors": [],
        "explanation_text": result["answer"],
        "limitations": "Conceptual definition. For empirical parcel attribution, specify region_id.",
        "disclaimer": result["disclaimer"]
    }
