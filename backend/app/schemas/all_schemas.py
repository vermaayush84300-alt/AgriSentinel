from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field

class RegionBase(BaseModel):
    name: str
    country: str = "India"
    state: Optional[str] = None
    district: Optional[str] = None
    zone: Optional[str] = None
    crop_type: str = "Mixed Agriculture"
    category: str = "Agricultural"
    forest_cover_pct: float = 0.0
    latitude: float
    longitude: float
    area_sqkm: float = 150.0
    bounding_box: Optional[List[float]] = None # [min_lon, min_lat, max_lon, max_lat]
    temporal_images: Optional[List[Dict[str, Any]]] = None

class RegionCreate(RegionBase):
    pass

class RegionOut(RegionBase):
    id: int
    created_at: Any

    class Config:
        from_attributes = True

class SatelliteSearchRequest(BaseModel):
    region_id: Optional[int] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    start_date: str = "2024-01-01"
    end_date: str = "2024-12-31"
    satellite_source: str = "Sentinel-2" # Sentinel-2, Sentinel-1, Landsat-8, Sentinel-3, Cocoa-Model
    max_cloud_percentage: float = 20.0

class SatelliteObservationOut(BaseModel):
    id: int
    region_id: int
    satellite_source: str
    product_id: str
    acquisition_date: str
    cloud_cover: float
    spatial_resolution_m: float
    surface_reflectance: bool
    bands_available: Optional[List[str]] = None
    rgb_tile_url: Optional[str] = None
    false_color_tile_url: Optional[str] = None
    provenance: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

class VegetationCalculateRequest(BaseModel):
    region_id: int
    observation_id: Optional[int] = None
    indices: List[str] = ["NDVI", "NDMI", "NDWI", "EVI"]
    apply_cloud_mask: bool = True

class VegetationAnalysisOut(BaseModel):
    id: int
    region_id: int
    observation_id: Optional[int] = None
    analysis_date: str
    ndvi_mean: float
    ndvi_median: Optional[float] = None
    ndvi_min: Optional[float] = None
    ndvi_max: Optional[float] = None
    ndvi_std: Optional[float] = None
    ndmi_mean: float
    ndwi_mean: float
    evi_mean: Optional[float] = None
    valid_pixel_pct: float
    spatial_distribution: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

class StressAnalyzeRequest(BaseModel):
    region_id: int
    model_name: str = "Random Forest Baseline"
    features_override: Optional[Dict[str, float]] = None

class CropStressPredictionOut(BaseModel):
    id: int
    region_id: int
    model_name: str
    model_version: str
    healthy_pct: float
    moderate_stress_pct: float
    high_stress_pct: float
    bare_soil_pct: float
    overall_stress_level: str
    confidence_score: float
    evaluation_metrics: Optional[Dict[str, Any]] = None
    class_map_url: Optional[str] = None

    class Config:
        from_attributes = True

class DroughtAnalyzeRequest(BaseModel):
    region_id: int
    weights: Optional[Dict[str, float]] = Field(
        default_factory=lambda: {
            "rainfall": 0.35,
            "soil_moisture": 0.30,
            "vegetation_anomaly": 0.25,
            "temperature": 0.10
        }
    )

class DroughtAssessmentOut(BaseModel):
    id: int
    region_id: int
    assessment_date: str
    category: str
    composite_drought_index: float
    rainfall_anomaly_pct: float
    soil_moisture_m3m3: float
    soil_moisture_deficit_pct: float
    vhi_score: float
    lst_anomaly_c: float
    data_availability: Optional[Dict[str, Any]] = None
    scientific_explanation: Optional[str] = None
    limitations: Optional[str] = None

    class Config:
        from_attributes = True

class AssistantChatRequest(BaseModel):
    session_id: str = "default-session"
    region_id: Optional[int] = None
    query: str
    reference: Optional[str] = Field(default=None, max_length=6000)
    history: Optional[List[Dict[str, Any]]] = None

class AssistantChatResponse(BaseModel):
    answer: str
    grounded: bool
    evidence_package: Optional[Dict[str, Any]] = None
    disclaimer: str

class ReportGenerateRequest(BaseModel):
    region_id: int
    format: str = "PDF" # PDF or CSV

class ExplainRequest(BaseModel):
    region_id: Optional[int] = None
    features: Optional[Dict[str, float]] = None
    target_class: Optional[str] = "High Vegetation Stress"

class ExplainResponse(BaseModel):
    prediction: str
    confidence: float
    feature_contributions: Dict[str, float]
    top_driving_factors: List[Dict[str, Any]]
    explanation_text: str
    limitations: str
    disclaimer: str

class AlertOut(BaseModel):
    id: int
    region_id: int
    region_name: Optional[str] = None
    state: Optional[str] = None
    alert_type: str
    severity: str
    description: str
    date: str
    is_read: bool
    related_analysis_id: Optional[int] = None
    created_at: Any

    class Config:
        from_attributes = True

class AlertCreate(BaseModel):
    region_id: int
    alert_type: str
    severity: str = "Medium"
    description: str
    date: Optional[str] = None
    related_analysis_id: Optional[int] = None

class RegionCompareRequest(BaseModel):
    region_ids: List[int]

class RegionCompareMetric(BaseModel):
    id: int
    name: str
    state: Optional[str] = None
    district: Optional[str] = None
    ndvi: float
    ndmi: float
    ndwi: float
    rainfall_anomaly_pct: float
    soil_moisture: float
    composite_drought_index: float
    drought_category: str
    stress_status: str

class RegionCompareResponse(BaseModel):
    compared_count: int
    regions: List[RegionCompareMetric]
    summary_insights: List[str]
    correlation_notes: str

class HistoryItemOut(BaseModel):
    id: int
    type: str # vegetation, stress, drought
    region_id: int
    region_name: str
    state: Optional[str] = None
    date: str
    key_metric: str
    key_value: float
    status: str
    created_at: Any

class DashboardSummaryOut(BaseModel):
    total_monitored_area_sqkm: float
    national_mean_ndvi: float
    national_mean_ndmi: float
    monitored_states_count: int
    drought_prone_hotspots: int
    forest_reserves_count: int
    active_alerts_count: int
    recent_analyses_count: int
    satellite_status: str
    last_observation_date: str
