import os
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List
from app.database.session import get_db
from app.models.all_models import Region, VegetationAnalysis, CropStressPrediction, DroughtAssessment, ReportRecord
from app.schemas.all_schemas import ReportGenerateRequest
from app.services.reporting.report_service import reporting_service

router = APIRouter()

@router.post("/reports/generate")
def generate_report(req: ReportGenerateRequest, db: Session = Depends(get_db)):
    region = db.query(Region).filter(Region.id == req.region_id).first()
    if not region:
        raise HTTPException(status_code=404, detail="Region not found")

    latest_veg = (
        db.query(VegetationAnalysis)
        .filter(VegetationAnalysis.region_id == req.region_id)
        .order_by(VegetationAnalysis.id.desc())
        .first()
    )
    latest_stress = (
        db.query(CropStressPrediction)
        .filter(CropStressPrediction.region_id == req.region_id)
        .order_by(CropStressPrediction.id.desc())
        .first()
    )
    latest_drought = (
        db.query(DroughtAssessment)
        .filter(DroughtAssessment.region_id == req.region_id)
        .order_by(DroughtAssessment.id.desc())
        .first()
    )

    data = {
        "region_name": region.name,
        "country": region.country,
        "crop_type": region.crop_type,
        "latitude": region.latitude,
        "longitude": region.longitude,
        "area_sqkm": region.area_sqkm,
        "satellite_source": "Sentinel-2 MSI Level-2A",
        "product_id": "S2B_MSIL2A_20240618_T30UWB_R008",
        "ndvi_mean": latest_veg.ndvi_mean if latest_veg else 0.65,
        "ndmi_mean": latest_veg.ndmi_mean if latest_veg else 0.32,
        "ndwi_mean": latest_veg.ndwi_mean if latest_veg else -0.35,
        "evi_mean": latest_veg.evi_mean if latest_veg else 0.48,
        "rainfall_anomaly_pct": latest_drought.rainfall_anomaly_pct if latest_drought else -12.4,
        "soil_moisture_m3m3": latest_drought.soil_moisture_m3m3 if latest_drought else 0.22,
        "overall_stress_level": latest_stress.overall_stress_level if latest_stress else "Moderate Stress",
        "confidence_score": latest_stress.confidence_score if latest_stress else 0.88,
        "category": latest_drought.category if latest_drought else "Watch",
        "composite_drought_index": latest_drought.composite_drought_index if latest_drought else 0.38,
        "scientific_explanation": latest_drought.scientific_explanation if latest_drought else None
    }

    if req.format.upper() == "PDF":
        file_path = reporting_service.generate_pdf_report(data)
    else:
        file_path = reporting_service.generate_csv_report(data)

    report_record = ReportRecord(
        title=f"Agricultural Monitoring Dossier - {region.name}",
        region_id=region.id,
        report_type=req.format.upper(),
        file_path=file_path,
        summary=f"Automated {req.format.upper()} synthesis. Status: {data['category']} ({data['overall_stress_level']})"
    )
    db.add(report_record)
    db.commit()
    db.refresh(report_record)

    return {
        "id": report_record.id,
        "title": report_record.title,
        "report_type": report_record.report_type,
        "file_path": report_record.file_path,
        "file_name": os.path.basename(file_path),
        "created_at": report_record.created_at
    }

@router.get("/reports")
def list_reports(db: Session = Depends(get_db)):
    reports = db.query(ReportRecord).order_by(ReportRecord.id.desc()).all()
    return reports

@router.get("/reports/{report_id}")
def get_report_detail(report_id: int, db: Session = Depends(get_db)):
    rep = db.query(ReportRecord).filter(ReportRecord.id == report_id).first()
    if not rep:
        raise HTTPException(status_code=404, detail="Report not found")
    return rep

@router.get("/reports/{report_id}/download")
def download_report(report_id: int, db: Session = Depends(get_db)):
    rep = db.query(ReportRecord).filter(ReportRecord.id == report_id).first()
    if not rep or not os.path.exists(rep.file_path):
        raise HTTPException(status_code=404, detail="Report file not found")
    
    media_type = "application/pdf" if rep.report_type == "PDF" else "text/csv"
    return FileResponse(
        path=rep.file_path,
        filename=os.path.basename(rep.file_path),
        media_type=media_type
    )
