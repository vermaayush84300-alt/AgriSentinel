# AgriSentinel

**AgriSentinel** is a full-stack research prototype for **agricultural drought assessment, forest canopy monitoring, and crop stress detection across India** using satellite remote sensing, machine learning, and evidence-grounded AI explanations.

---

## Key Capabilities
- **Standalone Platform Landing Page** (`LandingPage.jsx`) with 1-click launch into calibrated Indian agro-climatic testbeds.
- **Interactive India GIS Map** (`MapComponent.jsx`) powered by Leaflet, Esri World Imagery, and simplified GeoJSON boundaries for all 36 Indian states & union territories (no paid map API keys required).
- **Multispectral Vegetation Indices** (`VegetationIndexService`): NDVI, NDMI, NDWI, and EVI with zero-division protection and cloud-masking support.
- **Experimental ML Crop Stress Detection** (`CropStressService`): Random Forest classifier (`Healthy`, `Moderate Stress`, `High Stress`, `Bare / Non-Vegetated`) with confusion matrix, feature importances, and XAI attribution.
- **4-Indicator Drought Assessment Engine** (`DroughtAssessmentService`): Weighted Composite Drought Index (CDI) combining CHIRPS rainfall departure, NASA SMAP soil moisture, Sentinel-2 vegetation anomaly, and ERA5 thermal anomaly.
- **Evidence-Grounded Agronomist Assistant** (`LLMAssistantService`): Strictly anchored to database `evidence_package` records (with optional Hugging Face `Qwen/Qwen2.5-3B-Instruct` inference).
- **ReportLab PDF & CSV Dossiers** (`ReportService`): Downloadable monitoring reports saved to `reports/`.

---

## Technology Stack
| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, Leaflet, Recharts, Lucide React, Axios |
| **Backend** | FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2, SQLite (`agrivision.db`) |
| **Scientific / ML** | NumPy, Pandas, Scikit-learn, OpenCV, Pillow, ReportLab |
| **Optional Cloud** | Google Earth Engine (`earthengine-api`), Hugging Face Inference API |

---

## Quick Start

### 1. One-Click PowerShell Launch (Windows)
```powershell
.\run_all.ps1
```
Or start services individually:
- **Backend**: `cd backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8000`
- **Frontend**: `cd frontend && npm run dev`

### 2. Access URLs
- **Frontend UI**: `http://localhost:5173`
- **Backend Health**: `http://127.0.0.1:8000/api/health`
- **OpenAPI Swagger Docs**: `http://127.0.0.1:8000/docs`

---

## Project Documentation
All detailed documentation is stored in the [`docs/`](./docs/README.md) folder:

- [docs/PRD.md](./docs/PRD.md) &bull; [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) &bull; [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- [docs/DATABASE.md](./docs/DATABASE.md) &bull; [docs/API.md](./docs/API.md) &bull; [docs/FEATURES.md](./docs/FEATURES.md)
- [docs/SETUP.md](./docs/SETUP.md) &bull; [docs/INTEGRATIONS.md](./docs/INTEGRATIONS.md) &bull; [docs/AUTH.md](./docs/AUTH.md) &bull; [docs/MCP.md](./docs/MCP.md)
- [docs/TESTING.md](./docs/TESTING.md) &bull; [docs/DEBUGGING.md](./docs/DEBUGGING.md) &bull; [docs/PLAN.md](./docs/PLAN.md) &bull; [docs/AGENTS.md](./docs/AGENTS.md)
- [SECURITY.md](./SECURITY.md) &bull; [LICENSE](./LICENSE)
