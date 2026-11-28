# System Architecture — AgriSentinel

## 1. High-Level Overview
AgriSentinel uses a decoupled **React + Vite** Single-Page Application (SPA) frontend communicating over REST/JSON with a **FastAPI** backend backed by **SQLite** (via SQLAlchemy ORM) and local file storage for generated PDF/CSV reports.

```mermaid
flowchart LR
    User["User Browser"] -->|"HTTP :5173"| Vite["React 19 + Vite SPA\n(Leaflet, Tailwind v4, Recharts)"]
    Vite -->|"/api/* proxy"| FastAPI["FastAPI Backend (:8000)\nUvicorn ASGI"]
    
    subgraph Services["Backend Domain Services"]
        Sat["EarthEngineService\n(GEE / Calibrated Fallback)"]
        Veg["VegetationIndexService\n(NumPy NDVI/NDMI/NDWI/EVI)"]
        ML["CropStressService\n(Scikit-learn Random Forest)"]
        Drought["DroughtAssessmentService\n(4-Indicator CDI Engine)"]
        LLM["LLMAssistantService\n(HF Qwen2.5-3B / Grounded Synth)"]
        Rep["ReportService\n(ReportLab PDF / CSV)"]
    end

    FastAPI --> Services
    FastAPI <-->|"SQLAlchemy ORM"| DB[("SQLite\nagrivision.db")]
    Rep -->|"Writes files"| ReportsDir["reports/ Directory"]
    Sat -.->|"Optional Credentials"| GEE["Google Earth Engine API"]
    LLM -.->|"Optional HF Token"| HF["Hugging Face Inference API"]
```

---

## 2. Frontend Architecture (`frontend/`)
- **Framework**: React `19.3.1` bundled by Vite `8.3.6` with Tailwind CSS `4.3.5` (`@tailwindcss/vite`).
- **Entry & Routing**: State-driven tab navigation in `frontend/src/App.jsx` defaulting to `'landing'` (`LandingPage.jsx`) and switching between 13 analytical modules wrapped in `TabErrorBoundary`.
- **Mapping Layer**: `frontend/src/components/MapComponent.jsx` uses `leaflet` (`1.9.4`) with:
  - Esri World Imagery basemap tiles (no API key required).
  - HTML5 Canvas raster overlays (`NDVI`, `EVI`, `LST`, `Soil Moisture`).
  - Simplified GeoJSON layer (`frontend/src/assets/india_states_simplified.json`) with hover tooltips and state selection.
- **API Client**: `frontend/src/services/api.js` configures Axios with `baseURL: '/api'` (proxied to `http://127.0.0.1:8000` by `frontend/vite.config.js`) and embeds `DEMO_REGIONS` fallback data.
- **State Biophysical Lookup**: `frontend/src/services/indiaStateData.js` supplies baseline metrics for all 36 Indian states and union territories.

---

## 3. Backend Architecture (`backend/`)
- **Framework**: FastAPI (`app/main.py`) with lifespan hook (`lifespan`) that creates SQLite tables (`Base.metadata.create_all`) and seeds 25 Indian benchmark regions (`seed_initial_regions`) plus default alerts if the database is empty.
- **Configuration**: `app/core/config.py` (`pydantic_settings.BaseSettings`) loads `.env` variables and initializes `storage/`, `reports/`, and `data/` directories.
- **API Layer**: `app/api/api.py` mounts 10 endpoint routers under `/api`:
  - `health`, `regions`, `satellite`, `vegetation`, `stress`, `drought`, `assistant`, `reports`, `alerts`, `history`.
- **Service Layer (`app/services/`)**:
  - **Satellite (`satellite/earth_engine_service.py`)**: Attempts `ee.Initialize()` on import. Queries `COPERNICUS/S2_SR_HARMONIZED` when authenticated; otherwise returns calibrated regional observations and bitwise QA60 cloud-masking helpers.
  - **Vegetation (`vegetation/indices_service.py`)**: Vectorized NumPy calculations for `NDVI`, `NDMI`, `NDWI`, and `EVI` with `np.errstate` zero-division guards and summary statistics.
  - **ML Crop Stress (`stress/stress_service.py`)**: Instantiates and trains a 100-tree `RandomForestClassifier` (`max_depth=12`, `random_state=42`) on a 9-feature synthetic reference distribution (`400` samples per class, `75/25` train/test split) at service initialization, plus local feature attribution explanations.
  - **Drought (`drought/drought_service.py`)**: Computes weighted sub-scores for rainfall anomaly, soil moisture, vegetation departure, and temperature anomaly into a `0.0–1.0` Composite Drought Index (CDI).
  - **LLM Assistant (`llm/llm_service.py`)**: Builds an `evidence_package` from SQLite records and either calls Hugging Face `Qwen/Qwen2.5-3B-Instruct` (if `HUGGINGFACE_API_KEY` or `HF_TOKEN` is set) or runs `_grounded_reasoning_synthesizer`.
  - **Reporting (`reporting/report_service.py`)**: Generates formatted PDF reports via `reportlab` or CSV files saved to `reports/`.

---

## 4. Data Flow Example (Crop Stress & Drought Analysis)
1. User selects a region (e.g., *Marathwada Agricultural Drought Belt*) in the React UI.
2. Frontend dispatches `POST /api/drought/analyze` or `POST /api/stress/predict` with `{ "region_id": 1 }`.
3. FastAPI validates the request with Pydantic (`app/schemas/all_schemas.py`) and loads the `Region` and latest `VegetationAnalysis` from `agrivision.db`.
4. The corresponding service computes the index/prediction and persists a new `DroughtAssessment` or `CropStressPrediction` row in SQLite.
5. FastAPI returns the serialized Pydantic response (`DroughtAssessmentOut` / `CropStressPredictionOut`) to the frontend for rendering.
