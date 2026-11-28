from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from app.database.session import get_db
from app.models.all_models import Region, VegetationAnalysis, CropStressPrediction, DroughtAssessment
from app.schemas.all_schemas import HistoryItemOut

router = APIRouter()

@router.get("/history", response_model=List[HistoryItemOut])
def get_analysis_history(
    analysis_type: Optional[str] = None, # 'all', 'vegetation', 'stress', 'drought'
    region_id: Optional[int] = None,
    query_text: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    """
    Returns unified timeline of saved remote sensing analyses across vegetation,
    ML crop stress predictions, and multi-indicator drought assessments.
    """
    items = []

    # 1. Vegetation Analyses
    if not analysis_type or analysis_type.lower() in ['all', 'vegetation']:
        veg_q = db.query(VegetationAnalysis)
        if region_id:
            veg_q = veg_q.filter(VegetationAnalysis.region_id == region_id)
        for v in veg_q.order_by(VegetationAnalysis.id.desc()).limit(limit).all():
            region = db.query(Region).filter(Region.id == v.region_id).first()
            rname = region.name if region else f"Region #{v.region_id}"
            state = region.state if region else "India"

            if query_text and query_text.lower() not in rname.lower() and query_text.lower() not in state.lower():
                continue

            status = "Healthy" if v.ndvi_mean >= 0.60 else ("Moderate" if v.ndvi_mean >= 0.40 else "Severe Stress")
            items.append(HistoryItemOut(
                id=v.id,
                type="vegetation",
                region_id=v.region_id,
                region_name=rname,
                state=state,
                date=v.analysis_date,
                key_metric="Mean NDVI",
                key_value=v.ndvi_mean,
                status=status,
                created_at=v.created_at
            ))

    # 2. Stress Predictions
    if not analysis_type or analysis_type.lower() in ['all', 'stress']:
        stress_q = db.query(CropStressPrediction)
        if region_id:
            stress_q = stress_q.filter(CropStressPrediction.region_id == region_id)
        for s in stress_q.order_by(CropStressPrediction.id.desc()).limit(limit).all():
            region = db.query(Region).filter(Region.id == s.region_id).first()
            rname = region.name if region else f"Region #{s.region_id}"
            state = region.state if region else "India"

            if query_text and query_text.lower() not in rname.lower() and query_text.lower() not in state.lower():
                continue

            items.append(HistoryItemOut(
                id=s.id,
                type="stress",
                region_id=s.region_id,
                region_name=rname,
                state=state,
                date="2024-06-25",
                key_metric="Confidence",
                key_value=s.confidence_score,
                status=s.overall_stress_level,
                created_at=s.created_at
            ))

    # 3. Drought Assessments
    if not analysis_type or analysis_type.lower() in ['all', 'drought']:
        drought_q = db.query(DroughtAssessment)
        if region_id:
            drought_q = drought_q.filter(DroughtAssessment.region_id == region_id)
        for d in drought_q.order_by(DroughtAssessment.id.desc()).limit(limit).all():
            region = db.query(Region).filter(Region.id == d.region_id).first()
            rname = region.name if region else f"Region #{d.region_id}"
            state = region.state if region else "India"

            if query_text and query_text.lower() not in rname.lower() and query_text.lower() not in state.lower():
                continue

            items.append(HistoryItemOut(
                id=d.id,
                type="drought",
                region_id=d.region_id,
                region_name=rname,
                state=state,
                date=d.assessment_date,
                key_metric="CDI Score",
                key_value=d.composite_drought_index,
                status=d.category,
                created_at=d.created_at
            ))

    # Sort all by created_at descending
    items.sort(key=lambda x: str(x.created_at or ""), reverse=True)
    return items[:limit]

@router.get("/history/{analysis_id}")
def get_history_detail(
    analysis_id: int,
    type: str = Query("vegetation", pattern="^(vegetation|stress|drought)$"),
    db: Session = Depends(get_db)
):
    if type == "vegetation":
        rec = db.query(VegetationAnalysis).filter(VegetationAnalysis.id == analysis_id).first()
    elif type == "stress":
        rec = db.query(CropStressPrediction).filter(CropStressPrediction.id == analysis_id).first()
    else:
        rec = db.query(DroughtAssessment).filter(DroughtAssessment.id == analysis_id).first()

    if not rec:
        raise HTTPException(status_code=404, detail="Analysis record not found")
    return rec

@router.delete("/history/{analysis_id}")
def delete_history_item(
    analysis_id: int,
    type: str = Query("vegetation", pattern="^(vegetation|stress|drought)$"),
    db: Session = Depends(get_db)
):
    if type == "vegetation":
        rec = db.query(VegetationAnalysis).filter(VegetationAnalysis.id == analysis_id).first()
    elif type == "stress":
        rec = db.query(CropStressPrediction).filter(CropStressPrediction.id == analysis_id).first()
    else:
        rec = db.query(DroughtAssessment).filter(DroughtAssessment.id == analysis_id).first()

    if not rec:
        raise HTTPException(status_code=404, detail="Analysis record not found")

    db.delete(rec)
    db.commit()
    return {"status": "deleted", "id": analysis_id, "type": type}
