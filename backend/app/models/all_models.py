from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, JSON, Boolean
from sqlalchemy.orm import relationship
from app.database.session import Base

class Region(Base):
    __tablename__ = "regions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False, unique=True, index=True)
    country = Column(String(100), default="India")
    state = Column(String(100), nullable=True, index=True)
    district = Column(String(100), nullable=True, index=True)
    zone = Column(String(100), nullable=True) # Agro-climatic or forest zone
    crop_type = Column(String(100), default="Mixed Agriculture")
    category = Column(String(50), default="Agricultural") # Agricultural, Drought Prone, Forest Reserve
    forest_cover_pct = Column(Float, default=0.0)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    area_sqkm = Column(Float, default=150.0)
    bounding_box = Column(JSON, nullable=True) # GeoJSON or bbox coords [min_lon, min_lat, max_lon, max_lat]
    temporal_images = Column(JSON, nullable=True) # Before/after Sentinel-2 passes
    created_at = Column(DateTime, default=datetime.utcnow)

    observations = relationship("SatelliteObservation", back_populates="region", cascade="all, delete-orphan")
    vegetation_analyses = relationship("VegetationAnalysis", back_populates="region", cascade="all, delete-orphan")
    stress_predictions = relationship("CropStressPrediction", back_populates="region", cascade="all, delete-orphan")
    drought_assessments = relationship("DroughtAssessment", back_populates="region", cascade="all, delete-orphan")
    alerts = relationship("AlertRecord", back_populates="region", cascade="all, delete-orphan")

class SatelliteObservation(Base):
    __tablename__ = "satellite_observations"

    id = Column(Integer, primary_key=True, index=True)
    region_id = Column(Integer, ForeignKey("regions.id"), nullable=False)
    satellite_source = Column(String(50), nullable=False) # Sentinel-2, Sentinel-1, Landsat-8, Sentinel-3, Cocoa-Model
    product_id = Column(String(200), nullable=False)
    acquisition_date = Column(String(30), nullable=False)
    cloud_cover = Column(Float, default=0.0)
    spatial_resolution_m = Column(Float, default=10.0)
    surface_reflectance = Column(Boolean, default=True)
    bands_available = Column(JSON, nullable=True)
    rgb_tile_url = Column(String(500), nullable=True)
    false_color_tile_url = Column(String(500), nullable=True)
    provenance = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    region = relationship("Region", back_populates="observations")
    vegetation_analyses = relationship("VegetationAnalysis", back_populates="observation")

class VegetationAnalysis(Base):
    __tablename__ = "vegetation_analyses"

    id = Column(Integer, primary_key=True, index=True)
    region_id = Column(Integer, ForeignKey("regions.id"), nullable=False)
    observation_id = Column(Integer, ForeignKey("satellite_observations.id"), nullable=True)
    analysis_date = Column(String(30), nullable=False)
    ndvi_mean = Column(Float, nullable=False)
    ndvi_median = Column(Float, nullable=True)
    ndvi_min = Column(Float, nullable=True)
    ndvi_max = Column(Float, nullable=True)
    ndvi_std = Column(Float, nullable=True)
    ndmi_mean = Column(Float, nullable=False)
    ndwi_mean = Column(Float, nullable=False)
    evi_mean = Column(Float, nullable=True)
    valid_pixel_pct = Column(Float, default=98.5)
    spatial_distribution = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    region = relationship("Region", back_populates="vegetation_analyses")
    observation = relationship("SatelliteObservation", back_populates="vegetation_analyses")

class CropStressPrediction(Base):
    __tablename__ = "crop_stress_predictions"

    id = Column(Integer, primary_key=True, index=True)
    region_id = Column(Integer, ForeignKey("regions.id"), nullable=False)
    model_name = Column(String(100), default="Random Forest Baseline")
    model_version = Column(String(50), default="v1.2.0")
    healthy_pct = Column(Float, nullable=False)
    moderate_stress_pct = Column(Float, nullable=False)
    high_stress_pct = Column(Float, nullable=False)
    bare_soil_pct = Column(Float, nullable=False)
    overall_stress_level = Column(String(50), default="Moderate")
    confidence_score = Column(Float, default=0.88)
    evaluation_metrics = Column(JSON, nullable=True) # precision, recall, f1, iou
    class_map_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    region = relationship("Region", back_populates="stress_predictions")

class DroughtAssessment(Base):
    __tablename__ = "drought_assessments"

    id = Column(Integer, primary_key=True, index=True)
    region_id = Column(Integer, ForeignKey("regions.id"), nullable=False)
    assessment_date = Column(String(30), nullable=False)
    category = Column(String(50), nullable=False) # Normal Indicators, Watch, Moderate Concern, High Concern, Insufficient Data
    composite_drought_index = Column(Float, nullable=False) # 0.0 - 1.0
    rainfall_anomaly_pct = Column(Float, nullable=False) # CHIRPS % departure
    soil_moisture_m3m3 = Column(Float, nullable=False) # NASA SMAP m3/m3
    soil_moisture_deficit_pct = Column(Float, nullable=False)
    vhi_score = Column(Float, nullable=False) # Vegetation Health Index
    lst_anomaly_c = Column(Float, default=0.0) # Temperature Anomaly in C
    data_availability = Column(JSON, nullable=True)
    weights_used = Column(JSON, nullable=True)
    scientific_explanation = Column(Text, nullable=True)
    limitations = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    region = relationship("Region", back_populates="drought_assessments")

class ReportRecord(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    region_id = Column(Integer, ForeignKey("regions.id"), nullable=False)
    report_type = Column(String(50), default="PDF")
    file_path = Column(String(500), nullable=False)
    summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(100), default="default-session")
    role = Column(String(20), nullable=False) # user or assistant
    content = Column(Text, nullable=False)
    evidence_package = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class AlertRecord(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    region_id = Column(Integer, ForeignKey("regions.id"), nullable=False)
    alert_type = Column(String(100), nullable=False) # Severe Stress, Vegetation Decline, High Drought Risk, Satellite Update
    severity = Column(String(50), default="Medium") # Critical, High, Medium, Low
    description = Column(Text, nullable=False)
    date = Column(String(30), nullable=False)
    is_read = Column(Boolean, default=False)
    related_analysis_id = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    region = relationship("Region", back_populates="alerts")
