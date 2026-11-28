from fastapi import APIRouter
from app.api.endpoints import (
    health,
    regions,
    satellite,
    vegetation,
    stress,
    drought,
    assistant,
    reports,
    alerts,
    history
)

api_router = APIRouter()
api_router.include_router(health.router, tags=["Health"])
api_router.include_router(regions.router, tags=["Regions"])
api_router.include_router(satellite.router, tags=["Satellite"])
api_router.include_router(vegetation.router, tags=["Vegetation Analysis"])
api_router.include_router(stress.router, tags=["Crop Stress"])
api_router.include_router(drought.router, tags=["Drought Monitor"])
api_router.include_router(assistant.router, tags=["AI Assistant"])
api_router.include_router(reports.router, tags=["Reports"])
api_router.include_router(alerts.router, tags=["Alerts"])
api_router.include_router(history.router, tags=["Analysis History"])
