# System Requirements Specification — AgriSentinel

## 1. Functional Requirements

| ID | Category | Requirement | Status |
| :--- | :--- | :--- | :--- |
| **FR-01** | Health & Connectivity | Backend must expose `GET /api/health` returning service status, Earth Engine connection state, and ML baseline readiness. | Implemented |
| **FR-02** | Regional Search | Users must be able to search and filter Indian states, districts, and monitored agricultural/forest parcels. | Implemented |
| **FR-03** | Interactive Map | Map must render India state boundaries, support free drag/pan/zoom, and toggle `NDVI`, `EVI`, `LST`, and `Soil Moisture` overlays without paid API keys. | Implemented |
| **FR-04** | Satellite Explorer | System must search imagery metadata (product ID, acquisition date, cloud cover, resolution) via GEE when authenticated, or return calibrated fallback observations otherwise. | Implemented |
| **FR-05** | Vegetation Indices | System must compute NDVI, NDMI, NDWI, and EVI with zero-division protection (`np.nan`), nodata masking, and descriptive statistics (`mean`, `median`, `min`, `max`, `std`, `valid_pct`). | Implemented |
| **FR-06** | ML Crop Stress | System must classify regions into `Healthy Vegetation`, `Moderate Vegetation Stress`, `High Vegetation Stress`, and `Bare / Non-Vegetated`, returning class percentages and confidence. | Implemented |
| **FR-07** | Model Evaluation & XAI | System must expose model evaluation metrics (`accuracy`, `precision`, `recall`, `f1`, `confusion_matrix`, `feature_importances`) and local prediction explanations (`/api/assistant/explain`). | Implemented |
| **FR-08** | Drought Assessment | System must compute Composite Drought Index (`0.0–1.0`) from rainfall anomaly, soil moisture, vegetation anomaly, and temperature anomaly, returning `Insufficient Data` if `< 2` primary indicators are present. | Implemented |
| **FR-09** | AI Assistant | Conversational endpoint (`/api/assistant/chat`) must bind responses to a database `evidence_package` and include scientific disclaimers. | Implemented |
| **FR-10** | Warnings & History | System must list stress alerts, allow marking alerts as read (`PATCH /api/alerts/{id}/read`), list unified analysis history (`GET /api/history`), and delete history records (`DELETE /api/history/{id}`). | Implemented |
| **FR-11** | Reports & Exports | System must generate downloadable PDF (ReportLab) and CSV dossiers stored in `reports/`. | Implemented |
| **FR-12** | Authentication | Login/user accounts are intentionally omitted for the open research prototype. | Not Implemented (By Design) |

---

## 2. Non-Functional Requirements

### 2.1 Performance
- **Map Rendering**: State GeoJSON simplified to ~69 KB (`frontend/src/assets/india_states_simplified.json`) for 60 fps panning and zooming in Leaflet.
- **Backend Startup**: FastAPI lifespan initializes SQLite schema and seeds 25 benchmark regions synchronously; Earth Engine initialization fails fast with a warning log rather than blocking startup.
- **API Timeout**: Frontend Axios client enforces a `10000 ms` request timeout (`frontend/src/services/api.js`) with graceful fallback to local sample datasets (`DEMO_REGIONS` and `indiaStateData.js`) if the backend is offline.

### 2.2 Security & Privacy
- **No Credential Exposure**: Environment variables (`GEE_SERVICE_ACCOUNT`, `GEE_PRIVATE_KEY_PATH`, `HUGGINGFACE_API_KEY`) are loaded via `pydantic-settings` from `.env` and never hardcoded or exposed to the frontend.
- **CORS**: Configured in `backend/app/main.py` via `settings.CORS_ORIGINS` (`http://localhost:5173`, `http://127.0.0.1:5173`, `*`). Note: Wildcard `*` should be restricted in production deployments.
- **No User PII**: Zero login walls or personal user records are stored.

### 2.3 Usability & Accessibility
- **Responsive Layout**: Desktop fixed forest-green sidebar (`lg:block`) and mobile slide-over drawer (`lg:hidden`) in `Sidebar.jsx`.
- **Error Resilience**: `TabErrorBoundary` in `App.jsx` isolates module rendering errors so a single tab failure does not blank the entire application.
- **Scientific Clarity**: Consistent units (`mm`, `%`, `m³/m³`, `°C`, `0–1` index scale), observation dates, and `tabular-nums` alignment for numerical scanning.

### 2.4 Reliability & Scientific Integrity
- **Graceful Degradation**: Missing Google Earth Engine credentials or Hugging Face API keys automatically trigger calibrated fallback modes rather than HTTP 500 crashes.
- **Experimental Labeling**: Because the Random Forest baseline is trained on a calibrated synthetic distribution (`_train_synthetic_reference_baseline` in `stress_service.py`), UI and documentation explicitly label it as an experimental baseline rather than field-validated ground truth.
