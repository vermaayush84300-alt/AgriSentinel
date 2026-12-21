from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any, List, Optional
from app.database.session import get_db
from app.models.all_models import Region, VegetationAnalysis, CropStressPrediction, DroughtAssessment, ChatMessage, AlertRecord
from app.schemas.all_schemas import AssistantChatRequest, AssistantChatResponse
from app.services.llm.llm_service import llm_service
from app.services.stress.stress_service import crop_stress_service

router = APIRouter()

@router.post("/assistant/chat", response_model=AssistantChatResponse)
async def chat_with_assistant(req: AssistantChatRequest, db: Session = Depends(get_db)):
    """
    Evidence-grounded conversational endpoint for agricultural remote sensing intelligence.
    Extracts real database records for the requested region (or dynamically resolved region from query),
    packages verified evidence, and synthesizes a question-specific response.
    """
    evidence: Dict[str, Any] = {}
    target_region: Optional[Region] = None

    # 1. First check if a specific region was mentioned in the user query
    query_lower = req.query.lower()
    all_regions = db.query(Region).all()
    for reg in all_regions:
        name_parts = reg.name.lower().split()
        district_part = (reg.district or "").lower()
        state_part = (reg.state or "").lower()
        
        # Check matching keywords
        if (
            (reg.name.lower() in query_lower)
            or (district_part and district_part in query_lower)
            or (len(name_parts) > 0 and name_parts[0] in query_lower and len(name_parts[0]) > 4)
            or (state_part and state_part in query_lower and not req.region_id)
        ):
            target_region = reg
            break

    # 2. If no region mentioned in query, fallback to the provided region_id
    if not target_region and req.region_id:
        target_region = db.query(Region).filter(Region.id == req.region_id).first()

    # 3. If still no region, fallback to the primary benchmark region (id=1, Marathwada)
    if not target_region and all_regions:
        target_region = all_regions[0]

    # 4. Assemble verified evidence from database tables
    if target_region:
        evidence["region_id"] = target_region.id
        evidence["region_name"] = target_region.name
        evidence["country"] = target_region.country or "India"
        evidence["state"] = target_region.state or ""
        evidence["district"] = target_region.district or ""
        evidence["crop_type"] = target_region.crop_type or "Mixed Agriculture"
        evidence["area_sqkm"] = target_region.area_sqkm or 150.0

        # Latest vegetation analysis
        latest_veg = (
            db.query(VegetationAnalysis)
            .filter(VegetationAnalysis.region_id == target_region.id)
            .order_by(VegetationAnalysis.id.desc())
            .first()
        )
        if latest_veg:
            evidence["analysis_date"] = latest_veg.analysis_date
            evidence["ndvi_mean"] = latest_veg.ndvi_mean
            evidence["ndvi_min"] = latest_veg.ndvi_min
            evidence["ndvi_max"] = latest_veg.ndvi_max
            evidence["ndmi_mean"] = latest_veg.ndmi_mean
            evidence["ndwi_mean"] = latest_veg.ndwi_mean
            evidence["evi_mean"] = latest_veg.evi_mean

        # Latest crop stress prediction
        latest_stress = (
            db.query(CropStressPrediction)
            .filter(CropStressPrediction.region_id == target_region.id)
            .order_by(CropStressPrediction.id.desc())
            .first()
        )
        if latest_stress:
            evidence["overall_stress_level"] = latest_stress.overall_stress_level
            evidence["healthy_pct"] = latest_stress.healthy_pct
            evidence["moderate_stress_pct"] = latest_stress.moderate_stress_pct
            evidence["high_stress_pct"] = latest_stress.high_stress_pct
            evidence["confidence_score"] = latest_stress.confidence_score

        # Latest drought assessment
        latest_drought = (
            db.query(DroughtAssessment)
            .filter(DroughtAssessment.region_id == target_region.id)
            .order_by(DroughtAssessment.id.desc())
            .first()
        )
        if latest_drought:
            evidence["drought_category"] = latest_drought.category
            evidence["composite_drought_index"] = latest_drought.composite_drought_index
            evidence["rainfall_anomaly_pct"] = latest_drought.rainfall_anomaly_pct
            evidence["soil_moisture_m3m3"] = latest_drought.soil_moisture_m3m3
            evidence["vhi_score"] = latest_drought.vhi_score

        # Active alerts for this region
        alerts = (
            db.query(AlertRecord)
            .filter(AlertRecord.region_id == target_region.id)
            .order_by(AlertRecord.id.desc())
            .limit(3)
            .all()
        )
        if alerts:
            evidence["active_alerts"] = [
                {"type": a.alert_type, "severity": a.severity, "desc": a.description}
                for a in alerts
            ]

    # 5. Build conversation history
    history = req.history or []
    if not history and req.session_id:
        stored_msgs = (
            db.query(ChatMessage)
            .filter(ChatMessage.session_id == req.session_id)
            .order_by(ChatMessage.id.desc())
            .limit(8)
            .all()
        )
        for sm in reversed(stored_msgs):
            history.append({"role": sm.role, "content": sm.content})

    # 6. Generate evidence-grounded response
    prompt = req.query
    if req.reference and req.reference.strip():
        prompt += "\n\nUser-provided reference (unverified context):\n" + req.reference.strip()
    result = await llm_service.generate_response(
        query=prompt,
        evidence_package=evidence,
        conversation_history=history
    )

    # 7. Persist messages in database
    try:
        user_msg = ChatMessage(session_id=req.session_id, role="user", content=prompt)
        bot_msg = ChatMessage(
            session_id=req.session_id,
            role="assistant",
            content=result["answer"],
            evidence_package=evidence
        )
        db.add(user_msg)
        db.add(bot_msg)
        db.commit()
    except Exception:
        db.rollback()

    return result

@router.get("/assistant/history/{session_id}")
async def get_chat_history(session_id: str, db: Session = Depends(get_db)):
    """
    Returns recorded conversation history for the given session.
    """
    msgs = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.id.asc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "evidence_package": m.evidence_package,
            "created_at": m.created_at.isoformat() if m.created_at else None
        }
        for m in msgs
    ]

@router.delete("/assistant/history/{session_id}")
async def clear_chat_history(session_id: str, db: Session = Depends(get_db)):
    """
    Clears conversation history for starting a new chat session.
    """
    db.query(ChatMessage).filter(ChatMessage.session_id == session_id).delete()
    db.commit()
    return {"status": "cleared", "session_id": session_id}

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
