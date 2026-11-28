from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from app.database.session import get_db
from app.models.all_models import AlertRecord, Region
from app.schemas.all_schemas import AlertOut, AlertCreate

router = APIRouter()

# Seed default prototype alerts if empty
def seed_default_alerts_if_empty(db: Session):
    count = db.query(AlertRecord).count()
    if count == 0:
        regions = db.query(Region).all()
        r_map = {r.name: r.id for r in regions}

        default_alerts = [
            {
                "region_name": "Thar Arid Agricultural & Grazing Basin (Jodhpur & Barmer)",
                "alert_type": "Severe Drought Concern",
                "severity": "Critical",
                "description": "CHIRPS precipitation departure exceeded -45% with SMAP top-soil moisture at 0.09 m³/m³. Urgent ground monitoring required.",
                "date": "2024-06-20",
                "is_read": False
            },
            {
                "region_name": "Marathwada Rainfed Soybean & Cotton Basin",
                "alert_type": "Vegetation Stress Watch",
                "severity": "High",
                "description": "Sentinel-2 mean NDVI dropped to 0.38 across rainfed soybean tracts; NDMI moisture tension indicates early canopy wilting.",
                "date": "2024-06-18",
                "is_read": False
            },
            {
                "region_name": "Rayalaseema Chronic Arid Drought Tract (Anantapur)",
                "alert_type": "High Drought Assessment",
                "severity": "Critical",
                "description": "Composite Drought Index reached 0.79 with 44% seasonal rainfall deficit.",
                "date": "2024-06-15",
                "is_read": True
            },
            {
                "region_name": "Mahabaleshwar & Koyna Western Ghats Forest Reserve",
                "alert_type": "Canopy Integrity Normal",
                "severity": "Low",
                "description": "Evergreen forest reserve canopy health stable at NDVI 0.78, no significant degradation observed.",
                "date": "2024-06-12",
                "is_read": True
            }
        ]

        for item in default_alerts:
            # Match region
            rid = None
            for r in regions:
                if item["region_name"].lower() in r.name.lower() or r.name.lower() in item["region_name"].lower():
                    rid = r.id
                    break
            if not rid and regions:
                rid = regions[0].id

            if rid:
                record = AlertRecord(
                    region_id=rid,
                    alert_type=item["alert_type"],
                    severity=item["severity"],
                    description=item["description"],
                    date=item["date"],
                    is_read=item["is_read"]
                )
                db.add(record)
        db.commit()

@router.get("/alerts", response_model=List[AlertOut])
def get_alerts(
    severity: Optional[str] = None,
    is_read: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    seed_default_alerts_if_empty(db)
    query = db.query(AlertRecord)

    if severity and severity.lower() != 'all':
        query = query.filter(AlertRecord.severity.ilike(severity))
    if is_read is not None:
        query = query.filter(AlertRecord.is_read == is_read)

    alerts = query.order_by(AlertRecord.id.desc()).all()

    # Populate region_name and state
    result = []
    for a in alerts:
        region = db.query(Region).filter(Region.id == a.region_id).first()
        result.append(AlertOut(
            id=a.id,
            region_id=a.region_id,
            region_name=region.name if region else "Unknown Region",
            state=region.state if region else "India",
            alert_type=a.alert_type,
            severity=a.severity,
            description=a.description,
            date=a.date,
            is_read=a.is_read,
            related_analysis_id=a.related_analysis_id,
            created_at=a.created_at
        ))
    return result

@router.patch("/alerts/{alert_id}/read")
def mark_alert_read(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(AlertRecord).filter(AlertRecord.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.is_read = True
    db.commit()
    return {"status": "success", "alert_id": alert_id, "is_read": True}

@router.post("/alerts", response_model=AlertOut)
def create_alert(alert_in: AlertCreate, db: Session = Depends(get_db)):
    region = db.query(Region).filter(Region.id == alert_in.region_id).first()
    if not region:
        raise HTTPException(status_code=404, detail="Region not found")

    date_str = alert_in.date or datetime.utcnow().strftime("%Y-%m-%d")
    record = AlertRecord(
        region_id=alert_in.region_id,
        alert_type=alert_in.alert_type,
        severity=alert_in.severity,
        description=alert_in.description,
        date=date_str,
        related_analysis_id=alert_in.related_analysis_id,
        is_read=False
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return AlertOut(
        id=record.id,
        region_id=record.region_id,
        region_name=region.name,
        state=region.state,
        alert_type=record.alert_type,
        severity=record.severity,
        description=record.description,
        date=record.date,
        is_read=record.is_read,
        related_analysis_id=record.related_analysis_id,
        created_at=record.created_at
    )
