from fastapi import APIRouter
from app.services.satellite.earth_engine_service import EarthEngineService
from app.services.stress.stress_service import crop_stress_service

router = APIRouter()

@router.get("/health")
def get_health():
    return {
        "status": "healthy",
        "service": "AgriSentinel API",
        "version": "1.0.0",
        "earth_engine_connected": EarthEngineService.is_gee_connected(),
        "random_forest_baseline_trained": crop_stress_service.is_trained,
        "mode": "Research Prototype - Agricultural Decision Support"
    }
