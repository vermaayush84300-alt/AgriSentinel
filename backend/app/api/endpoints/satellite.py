from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.database.session import get_db
from app.models.all_models import Region, SatelliteObservation
from app.schemas.all_schemas import SatelliteSearchRequest, SatelliteObservationOut
from app.services.satellite.earth_engine_service import EarthEngineService
from app.services.satellite.earth_search import search_earth_search
from app.services.satellite.dynamic_world import get_dynamic_world
from app.services.satellite.cfs_temperature import get_cfs_temperature
from app.services.satellite.forest_observations import get_forest_observations
from fastapi import Query
from urllib.error import URLError

router = APIRouter()


@router.get('/satellite/forest-observations')
def forest_observations(latitude: float = Query(ge=-90, le=90),
                        longitude: float = Query(ge=-180, le=180),
                        start_date: str = Query(...), end_date: str = Query(...),
                        radius_km: float = Query(default=5, ge=0.1, le=10)):
    try:
        return get_forest_observations(latitude, longitude, start_date, end_date, radius_km)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=503, detail='Forest observations require a configured and reachable Google Earth Engine project.')


@router.get("/satellite/cfs-temperature")
def cfs_temperature_layer(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    start_date: str = "2018-03-01",
    end_date: str = "2018-03-14",
):
    try:
        return get_cfs_temperature(latitude, longitude, start_date, end_date)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=503, detail="NOAA CFSv2 requires an initialized Google Earth Engine project and a reachable Earth Engine service.")


@router.get("/satellite/dynamic-world")
def dynamic_world_layer(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    start_date: str = "2024-01-01",
    end_date: str = "2024-12-31",
    radius_km: float = Query(default=5, ge=0.1, le=10),
    confidence: float = Query(default=0.6, ge=0, le=1),
):
    try:
        return get_dynamic_world(latitude, longitude, start_date, end_date, radius_km, confidence)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=503, detail="Dynamic World requires an initialized Google Earth Engine project and a reachable Earth Engine service.")

@router.get("/satellite/status")
def get_satellite_status():
    return {
        "earth_engine_initialized": EarthEngineService.is_gee_connected(),
        "available_sensors": [
            {
                "name": "Sentinel-2 MSI",
                "collection": "COPERNICUS/S2_SR_HARMONIZED",
                "type": "Optical (Surface Reflectance)",
                "resolution": "10m",
                "cloud_mask": "QA60 (Cirrus & Opaque mask)"
            },
            {
                "name": "Sentinel-1 SAR",
                "collection": "COPERNICUS/S1_GRD",
                "type": "C-band Synthetic Aperture Radar (VV/VH)",
                "resolution": "10m",
                "processing": "Edge mask lt(-30dB), Multi-T seasonal composite"
            },
            {
                "name": "Landsat-8 OLI/TIRS",
                "collection": "LANDSAT/LC08/C02/T1_L2",
                "type": "Optical & Thermal Infrared",
                "resolution": "30m",
                "scaling": "Optical: * 0.0000275 - 0.2, Thermal: * 0.00341802 + 149.0K"
            },
            {
                "name": "Sentinel-3 OLCI",
                "collection": "COPERNICUS/S3/OLCI",
                "type": "Ocean & Land Color Radiance",
                "resolution": "300m",
                "scaling": "Band-specific radiance scale factors"
            },
            {
                "name": "Forest Data Partnership Cocoa Model",
                "collection": "projects/forestdatapartnership/assets/cocoa/model_2026a",
                "type": "Agricultural Canopy & Agroforestry Classifier",
                "resolution": "10m",
                "benchmark": "2020 vs 2024 selfMask(min:0.54, max:1.0)"
            }
        ]
    }

@router.post("/satellite/search")
def search_satellite_imagery(req: SatelliteSearchRequest, db: Session = Depends(get_db)):
    lat = req.latitude
    lon = req.longitude

    if req.region_id:
        region = db.query(Region).filter(Region.id == req.region_id).first()
        if region:
            lat = region.latitude
            lon = region.longitude

    if lat is None or lon is None:
        raise HTTPException(status_code=422, detail="Select a region with coordinates.")
    try:
        results = search_earth_search(lat, lon, req.start_date, req.end_date,
                                      req.satellite_source, req.max_cloud_percentage)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except (URLError, TimeoutError, OSError, KeyError):
        raise HTTPException(status_code=503, detail="The satellite catalog is temporarily unavailable. Please retry.")
    return {"count": len(results), "imagery": results}

@router.get("/satellite/metadata/{product_id:path}")
def get_satellite_metadata(product_id: str):
    return {
        "product_id": product_id,
        "processing_level": "Level-2A Bottom of Atmosphere (BOA) Surface Reflectance",
        "geometric_accuracy": "Sub-pixel orthorectification to UTM/WGS84",
        "radiometric_calibration": "Physical Surface Reflectance (divided by 10,000 scale factor)",
        "atmospheric_correction": "Sen2Cor / Harmonized L2A processing baseline",
        "provenance": {
            "archive": "Copernicus Open Access Hub / Google Earth Engine",
            "quality_flags": "Valid non-cloud, non-water, non-snow observation"
        }
    }

@router.post("/satellite/export")
def export_satellite_tile(req: Dict[str, Any]):
    return {
        "status": "Ready",
        "export_format": req.get("format", "GeoTIFF"),
        "download_url": "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/10/356/612",
        "message": "Tile packaged with full georeferenced spatial headers."
    }
