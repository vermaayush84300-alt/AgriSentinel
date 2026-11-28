# External Integrations — AgriSentinel

## 1. Satellite & Earth Observation
| Integration | Status | Configuration | Fallback Behavior |
| :--- | :--- | :--- | :--- |
| **Google Earth Engine (`earthengine-api`)** | Optional / Unauthenticated by default | `GEE_PROJECT_ID`, `GEE_SERVICE_ACCOUNT`, `GEE_PRIVATE_KEY_PATH` in `.env` or `earthengine authenticate` | `EarthEngineService` (`earth_engine_service.py`) catches initialization errors at startup and serves calibrated observational metadata without crashing. |
| **Copernicus Sentinel-2 L2A** | Conceptual + GEE collection query | Queried via `COPERNICUS/S2_SR_HARMONIZED` when GEE is connected | Uses calibrated 10m/20m reference bands and QA60 cloud-masking logic. |
| **CHIRPS / NASA SMAP / ERA5-Land** | Modeled indicators | — | Seeded and regional baseline values stored in `regions` / `drought_assessments` and `indiaStateData.js`. No live NASA Earthdata or CDS API client is implemented. |

---

## 2. Mapping Services
- **Leaflet (`1.9.4`)** + **Esri World Imagery** (`server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`): Active, keyless satellite basemap.
- **India State Boundaries**: Local simplified GeoJSON (`frontend/src/assets/india_states_simplified.json`, ~69 KB).

---

## 3. AI / ML & LLM Services
| Service | Status | Configuration | Notes |
| :--- | :--- | :--- | :--- |
| **Scikit-learn Random Forest** | Active (Local) | `CropStressService` (`stress_service.py`) | Trained in-memory on startup using calibrated synthetic distribution. |
| **Hugging Face Inference API (`Qwen/Qwen2.5-3B-Instruct`)** | Optional | `HUGGINGFACE_API_KEY` or `HF_TOKEN` | When unset or unreachable, falls back to `_grounded_reasoning_synthesizer` in `llm_service.py`. |
| **IBM-NASA `Prithvi-100M`** | Configured in `.env` / `config.py` only | `HF_GEOSPATIAL_MODEL` | **Not invoked** in active inference code; listed as a planned/reference model identifier. |
| **ReportLab** | Active (Local) | `ReportService` (`report_service.py`) | Generates PDF dossiers in `reports/`. |
