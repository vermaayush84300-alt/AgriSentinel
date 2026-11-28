# Development Plan & Project Roadmap — AgriSentinel

## 1. Current Status Overview
AgriSentinel is a working full-stack research prototype covering **Day 1 through Day 4** core objectives, UI/UX design refinement, and India-wide regional coverage.

---

## 2. Completed Milestones

### Phase 1: Foundation & Repair (Completed)
- Repaired FastAPI backend and React + Vite frontend connectivity via `/api` proxy.
- Added `GET /api/health` endpoint and CORS middleware.
- Configured keyless OpenStreetMap / Esri World Imagery + Leaflet mapping.
- Implemented graceful handling of unauthenticated Google Earth Engine environments.

### Phase 2: Satellite & Vegetation Indices (Completed)
- Implemented `VegetationIndexService` (`NDVI`, `NDMI`, `NDWI`, `EVI`) with zero-division protection and valid-pixel masking.
- Built `SatelliteExplorerPage` and `VegetationAnalysisPage` with historical pass timelines and index statistics.
- Seeded 25 Indian agricultural and forest reserve regions and added simplified GeoJSON boundaries for all Indian states/UTs.

### Phase 3: AI/ML Crop Stress & Drought Engine (Completed)
- Implemented `CropStressService` (`RandomForestClassifier` experimental baseline, confusion matrix, feature importances, and XAI feature attribution).
- Implemented `DroughtAssessmentService` combining rainfall, soil moisture, vegetation anomaly, and temperature anomaly into the Composite Drought Index (CDI).
- Built `CropStressPage`, `DroughtMonitorPage`, `ModelPerformancePage`, and `ForestMonitoringPage`.

### Phase 4: LLM Assistant, Reporting & UI Refinement (Completed)
- Implemented `LLMAssistantService` with database `evidence_package` grounding and Hugging Face optional integration.
- Implemented `ReportService` generating downloadable ReportLab PDF and CSV dossiers.
- Converted Platform Showcase into a standalone `LandingPage.jsx`.
- Refined visual identity (forest green + warm neutral GIS aesthetic, `Inter` + `JetBrains Mono` typography, mobile sidebar drawer, dynamic dashboard metrics).

---

## 3. Pending & Planned Work

| Priority | Task | Category | Notes |
| :--- | :--- | :--- | :--- |
| **High** | Replace synthetic RF training data with verified ground-truth crop stress labels | ML / Data | Currently uses `_train_synthetic_reference_baseline` in `stress_service.py` |
| **High** | Add Alembic database migrations | Database | Currently uses `Base.metadata.create_all(bind=engine)` |
| **Medium** | Integrate live raster GeoTIFF upload/band alignment in `VegetationAnalysisPage` | Remote Sensing | `indices_service.py` supports NumPy arrays, but endpoints currently summarize regional records |
| **Medium** | Add frontend automated component & E2E tests (Vitest / Playwright) | Testing | Currently only backend `pytest` suite (20 tests) exists |
| **Low** | Restrict `CORS_ORIGINS` and add optional API authentication if deployed publicly | Security | Currently open local prototype (`*` in CORS, no login) |
| **Low** | Migrate from SQLite to PostgreSQL + PostGIS for large-scale spatial queries | Infrastructure | `session.py` already documents PostGIS connection string swap |
