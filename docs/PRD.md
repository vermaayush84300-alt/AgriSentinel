# Product Requirements Document (PRD) — AgriSentinel

## 1. Executive Summary
**AgriSentinel** is a full-stack, India-focused research prototype for agricultural drought assessment, forest canopy monitoring, and crop stress detection. It combines multispectral Earth observation concepts (Sentinel-2 Level-2A), hydroclimatic indicators (CHIRPS precipitation, NASA SMAP soil moisture, ERA5-Land thermal anomalies), a Random Forest crop stress baseline, and an evidence-grounded AI agronomist assistant into a single web workspace.

---

## 2. Problem Statement
Agricultural stakeholders, researchers, and regional planners in India face three recurring challenges when monitoring drought and crop stress:
1. **Fragmented Data Silos**: Optical vegetation vigor (NDVI), canopy moisture (NDMI), precipitation anomalies (CHIRPS), and root-zone soil moisture (SMAP) are typically accessed from separate portals.
2. **Opaque Diagnostics**: Many automated tools output black-box risk labels without exposing underlying indicator weights, data availability, or methodological limitations.
3. **High Barrier to GIS Tooling**: Commercial satellite platforms often require paid map API keys, specialized desktop GIS software, or manual script execution.

---

## 3. Objectives
- Provide a **keyless, open-access** interactive map of India covering all 36 states and union territories using Leaflet, Esri World Imagery, and simplified GeoJSON boundaries.
- Implement transparent, scientifically documented calculations for **NDVI, NDMI, NDWI, and EVI** with safe denominator handling and cloud-masking support.
- Deliver a **Random Forest crop stress classifier** with explicit evaluation metrics, feature importance, and plain-language Explainable AI (XAI) attribution.
- Implement a **4-indicator Composite Drought Index (CDI)** engine that gracefully handles missing observations (`Insufficient Data` when fewer than 2 primary indicators exist).
- Provide an **evidence-bounded AI assistant** that anchors responses to database records and explicitly refuses to fabricate metrics or diagnose biological crop diseases from spectral data alone.
- Generate downloadable **PDF and CSV monitoring dossiers** via ReportLab.

---

## 4. Target Users
| User Persona | Primary Goals | Key Modules Used |
| :--- | :--- | :--- |
| **Agricultural Researchers** | Inspect regional NDVI/NDMI time series, validate stress indices, review model metrics | `Vegetation Analysis`, `Model Performance`, `Regional Comparison` |
| **Regional Agronomists & Planners** | Screen states/districts for moisture deficit, review stress warnings, export dossiers | `Overview Dashboard`, `Drought Assessment`, `Stress Warnings`, `Reports & Exports` |
| **Remote Sensing / ML Engineers** | Test Earth Engine fallback behavior, inspect feature attributions, run API workflows | `Satellite Explorer`, `Crop Stress Detection`, `Methodology & Setup` |

---

## 5. Project Scope

### In Scope (Implemented)
- **India-Wide Coverage**: 25 seeded benchmark Indian agricultural and forest regions in SQLite plus client-side biophysical baselines for all 36 Indian states and union territories.
- **Interactive Mapping**: Free panning/zooming Leaflet map with continuous vegetation/LST/soil moisture overlays and clickable state boundaries.
- **Spectral Index Engine**: NDVI, NDMI, NDWI, and EVI calculation and time-series retrieval.
- **ML Crop Stress Baseline**: Scikit-learn `RandomForestClassifier` trained on calibrated synthetic reference distributions with evaluation metrics and XAI attribution.
- **Drought Assessment Engine**: Weighted CDI calculation (`rainfall`, `soil_moisture`, `vegetation`, `temperature`).
- **Evidence-Bounded Assistant**: Deterministic grounded reasoning synthesizer with optional Hugging Face `Qwen/Qwen2.5-3B-Instruct` inference.
- **Reporting**: Server-side PDF (ReportLab) and CSV generation and download.

### Out of Scope / Not Currently Implemented
- User authentication, role-based access control, or multi-tenant farm accounts (intentionally login-free).
- Real-time automated ingestion pipelines from Copernicus SciHub or NASA Earthdata without manual Google Earth Engine authentication.
- Confirmed field-level crop pathology / pest diagnosis (explicitly disclaimed in UI and backend).
- Spatially explicit GeoTIFF upload/download raster processing in the browser UI.

---

## 6. Minimum Viable Product (MVP) & Core Use Cases
1. **State/Region Screening**: Search any Indian state or monitored parcel in the top navbar to dynamically update dashboard KPIs, historical NDVI trend charts, and map highlights.
2. **Satellite Pass Inspection**: Query imagery availability by region, date range, and maximum cloud percentage via `/api/satellite/search` (with automatic fallback to calibrated sample observations when GEE is unauthenticated).
3. **Stress & Drought Assessment**: Run Random Forest stress inference (`/api/stress/predict`) and 4-indicator drought evaluation (`/api/drought/analyze`) for a selected region.
4. **Dossier Export**: Generate and download a PDF or CSV report (`/api/reports/generate`, `/api/reports/{id}/download`).

---

## 7. Success Criteria
- Backend FastAPI server starts cleanly without blocking on Earth Engine auth and passes all `pytest` suites (`tests/test_api_endpoints.py`, `tests/test_drought.py`, `tests/test_vegetation.py`).
- Frontend Vite application builds cleanly and communicates with FastAPI via `/api/*` proxy without console errors.
- Map pans and zooms smoothly across India with zero paid API keys.
- All outputs include clear units, observation dates, and scientific disclaimers.
