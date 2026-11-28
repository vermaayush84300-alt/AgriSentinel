# Database Schema & Architecture — AgriSentinel

## 1. Database Technology
- **Engine**: SQLite (`backend/agrivision.db`) via SQLAlchemy 2.x ORM (`backend/app/database/session.py`).
- **Configuration**: `DATABASE_URL` in `.env` (defaults to `sqlite:///{BASE_DIR}/agrivision.db`). `session.py` notes that replacing `DATABASE_URL` with a PostgreSQL/PostGIS URI is supported without changing ORM models.
- **Migrations**: No Alembic migration directory exists. Tables are created automatically at application startup via `Base.metadata.create_all(bind=engine)` in `backend/app/main.py` (`lifespan`).
- **Initial Seeding**: On startup, `seed_initial_regions()` seeds 25 Indian agricultural and forest regions (plus baseline `SatelliteObservation`, `VegetationAnalysis`, `CropStressPrediction`, `DroughtAssessment`, and `AlertRecord` entries) if `regions` is empty.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    regions ||--o{ satellite_observations : "has"
    regions ||--o{ vegetation_analyses : "has"
    regions ||--o{ crop_stress_predictions : "has"
    regions ||--o{ drought_assessments : "has"
    regions ||--o{ alerts : "has"
    regions ||--o{ reports : "referenced by"
    satellite_observations ||--o{ vegetation_analyses : "source for"
```

---

## 3. Implemented Tables (`backend/app/models/all_models.py`)

### 3.1 `regions` (`Region`)
Stores monitored Indian agricultural zones and forest reserves.
- **Indexes**: `id` (PK, indexed), `name` (unique, indexed), `state` (indexed), `district` (indexed).
- **Columns**: `id` (Integer PK), `name` (String(120)), `country` (String(100), default `"India"`), `state` (String(100)), `district` (String(100)), `zone` (String(100)), `crop_type` (String(100)), `category` (String(50), e.g., `Agricultural`, `Drought Prone`, `Forest Reserve`), `forest_cover_pct` (Float), `latitude` (Float, NOT NULL), `longitude` (Float, NOT NULL), `area_sqkm` (Float), `bounding_box` (JSON), `temporal_images` (JSON), `created_at` (DateTime).

### 3.2 `satellite_observations` (`SatelliteObservation`)
Stores imagery metadata and tile URLs.
- **Columns**: `id` (Integer PK), `region_id` (Integer FK &rarr; `regions.id`), `satellite_source` (String(50)), `product_id` (String(200)), `acquisition_date` (String(30)), `cloud_cover` (Float), `spatial_resolution_m` (Float), `surface_reflectance` (Boolean), `bands_available` (JSON), `rgb_tile_url` (String(500)), `false_color_tile_url` (String(500)), `provenance` (JSON), `created_at` (DateTime).

### 3.3 `vegetation_analyses` (`VegetationAnalysis`)
Stores computed multispectral index summaries.
- **Columns**: `id` (Integer PK), `region_id` (Integer FK &rarr; `regions.id`), `observation_id` (Integer FK &rarr; `satellite_observations.id`, nullable), `analysis_date` (String(30)), `ndvi_mean` (Float), `ndvi_median` (Float), `ndvi_min` (Float), `ndvi_max` (Float), `ndvi_std` (Float), `ndmi_mean` (Float), `ndwi_mean` (Float), `evi_mean` (Float), `valid_pixel_pct` (Float), `spatial_distribution` (JSON), `created_at` (DateTime).

### 3.4 `crop_stress_predictions` (`CropStressPrediction`)
Stores Random Forest stress classification outputs.
- **Columns**: `id` (Integer PK), `region_id` (Integer FK &rarr; `regions.id`), `model_name` (String(100)), `model_version` (String(50)), `healthy_pct` (Float), `moderate_stress_pct` (Float), `high_stress_pct` (Float), `bare_soil_pct` (Float), `overall_stress_level` (String(50)), `confidence_score` (Float), `evaluation_metrics` (JSON), `class_map_url` (String(500)), `created_at` (DateTime).

### 3.5 `drought_assessments` (`DroughtAssessment`)
Stores 4-indicator Composite Drought Index assessments.
- **Columns**: `id` (Integer PK), `region_id` (Integer FK &rarr; `regions.id`), `assessment_date` (String(30)), `category` (String(50)), `composite_drought_index` (Float), `rainfall_anomaly_pct` (Float), `soil_moisture_m3m3` (Float), `soil_moisture_deficit_pct` (Float), `vhi_score` (Float), `lst_anomaly_c` (Float), `data_availability` (JSON), `weights_used` (JSON), `scientific_explanation` (Text), `limitations` (Text), `created_at` (DateTime).

### 3.6 `reports` (`ReportRecord`)
Stores metadata for generated PDF/CSV dossiers in `reports/`.
- **Columns**: `id` (Integer PK), `title` (String(200)), `region_id` (Integer FK &rarr; `regions.id`), `report_type` (String(50), `"PDF"` or `"CSV"`), `file_path` (String(500)), `summary` (Text), `created_at` (DateTime).

### 3.7 `chat_messages` (`ChatMessage`)
Stores AI Assistant conversation turns and grounded evidence packages.
- **Columns**: `id` (Integer PK), `session_id` (String(100)), `role` (String(20), `"user"` or `"assistant"`), `content` (Text), `evidence_package` (JSON), `created_at` (DateTime).

### 3.8 `alerts` (`AlertRecord`)
Stores regional stress and drought warnings.
- **Columns**: `id` (Integer PK), `region_id` (Integer FK &rarr; `regions.id`), `alert_type` (String(100)), `severity` (String(50)), `description` (Text), `date` (String(30)), `is_read` (Boolean, default `False`), `related_analysis_id` (Integer, nullable), `created_at` (DateTime).

---

## 4. Planned / Not Yet Implemented Tables
- **`users` / `roles` / `api_keys`**: Not implemented (application is currently open and login-free).
- **`raster_tiles` / `farm_polygons` (PostGIS Geometry)**: Not implemented; `regions.bounding_box` currently stores JSON coordinate arrays (`[min_lon, min_lat, max_lon, max_lat]`).
- **`alembic_version`**: Not implemented; schema evolution currently relies on recreating `agrivision.db` or manual SQLite alterations.
