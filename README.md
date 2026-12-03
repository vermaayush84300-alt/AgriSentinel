# AgriSentinel

**AgriSentinel** is a satellite-based agricultural intelligence and drought monitoring platform across India. It integrates multispectral Earth observation indices, machine learning crop stress classification, a four-indicator Composite Drought Index (CDI), and an evidence-grounded AI agronomist assistant into a single full-stack application.

---

## Key Capabilities

- **Platform Showcase & Interactive Map** (`LandingPage.jsx`, `MapComponent.jsx`) — Full-viewport Leaflet GIS map using Esri World Imagery tiles and simplified GeoJSON boundaries across all 36 Indian states and union territories.
- **Vegetation Index Engine** (`VegetationIndexService`) — Computes **NDVI**, **NDMI**, **NDWI**, and **EVI** with zero-division safeguards and QA60 cloud-masking support.
- **Crop Stress Classification & XAI** (`CropStressService`) — Random Forest classifier (`Low / Healthy`, `Moderate Stress`, `High Stress`, `Bare / Non-Vegetated`) with confusion matrix metrics, Gini feature importances, and per-region feature attribution.
- **Composite Drought Assessment** (`DroughtAssessmentService`) — Weighted scoring combining CHIRPS rainfall anomaly, NASA SMAP soil moisture, Sentinel-2 vegetation condition, and ERA5 thermal anomaly.
- **Evidence-Grounded AI Assistant** (`FloatingChatbot.jsx`, `LLMAssistantService`) — Chrome-style right-side assistant drawer strictly anchored to database evidence records (supporting optional Gemini, OpenAI, or Hugging Face models, plus a built-in scientific reasoning engine).
- **Monitoring Reports & Alerts** (`ReportService`, `AlertsPage.jsx`) — Automated early stress warnings and downloadable PDF/CSV monitoring dossiers saved to `reports/`.

---

## System Architecture

AgriSentinel follows a decoupled **React + Vite SPA** frontend communicating over REST/JSON with a **FastAPI** backend, domain service modules, and an ORM persistence layer (**SQLite** locally or **PostgreSQL** on Render).

```mermaid
flowchart TB
    User["User Browser (Chrome / Desktop / Mobile)"]

    subgraph Frontend["Frontend — React 19 + Vite 8 (frontend/)"]
        UI["Pages: Dashboard, Satellite Explorer, Vegetation,\nCrop Stress, Drought, Forest, Alerts, Reports"]
        Map["MapComponent (Leaflet + Esri Imagery + India GeoJSON)"]
        ChatUI["FloatingChatbot (Right-Docked AI Assistant)"]
        ApiClient["Axios API Client (src/services/api.js)"]
        UI --> Map
        UI --> ApiClient
        ChatUI --> ApiClient
    end

    subgraph Backend["Backend — FastAPI + Uvicorn (backend/app/)"]
        Router["API v1 Router (/api/* & /health)"]
        subgraph Services["Domain Services (app/services/)"]
            SatSvc["EarthEngineService\n(GEE / Calibrated Fallback)"]
            VegSvc["VegetationIndexService\n(NDVI / NDMI / NDWI / EVI)"]
            StressSvc["CropStressService\n(Random Forest + XAI)"]
            DroughtSvc["DroughtAssessmentService\n(4-Indicator CDI Engine)"]
            LLMSvc["LLMAssistantService\n(Gemini / OpenAI / HF / Grounded Synth)"]
            RepSvc["ReportService\n(ReportLab PDF & CSV)"]
        end
        ORM["SQLAlchemy 2 ORM"]
        Router --> Services
        Router --> ORM
    end

    DB[("SQLite (agrivision.db)\nor Render PostgreSQL")]
    Reports[("reports/ Directory\n(PDF & CSV Exports)")]
    ExtAI["Optional External LLMs\n(Gemini / OpenAI / Hugging Face)"]
    ExtGEE["Optional Cloud EO\n(Google Earth Engine)"]

    User --> Frontend
    ApiClient -->|"HTTPS / REST JSON"| Router
    ORM <--> DB
    RepSvc --> Reports
    LLMSvc -.->|"If API key configured"| ExtAI
    SatSvc -.->|"If GEE credentials configured"| ExtGEE
```

---

## Application Workflow

1. **Region Selection & GIS Exploration**
   - The user picks an Indian state or benchmark agricultural/forest basin from the top search bar, interactive Leaflet map, or region selector.
   - Pre-seeded benchmark regions load directly from the database; additional states resolve seamlessly using calibrated agro-climatic baselines (`indiaStateData.js` + `features_override`).

2. **Satellite & Spectral Index Computation**
   - `EarthEngineService` fetches Sentinel-2 Level-2A surface reflectance metadata (or calibrated multi-sensor fallback observations when GEE credentials are omitted).
   - `VegetationIndexService` computes **NDVI**, **NDMI**, **NDWI**, and **EVI** distributions across cloud-masked pixels.

3. **Crop Stress & Drought Modeling**
   - `CropStressService` runs the Random Forest model over optical indices and hydroclimatic anomalies to estimate healthy, moderate stress, high stress, and bare soil shares along with XAI feature contributions.
   - `DroughtAssessmentService` computes a `0.0–1.0` Composite Drought Index (CDI) and assigns an operational status (`Normal Indicators`, `Watch`, `Moderate Concern`, or `High Concern`).

4. **Evidence-Grounded AI Assistance & Reporting**
   - When the user opens the right-docked AI Assistant and asks a question, `/api/assistant/chat` gathers the active region's latest vegetation, stress, drought, and alert records into an `evidence_package`.
   - `LLMAssistantService` answers the user's specific question strictly from verified records (via Gemini, OpenAI, Hugging Face, or the built-in grounded reasoning engine) and persists chat history per session.
   - Users can export full PDF or CSV dossiers via `/api/reports/generate`.

```mermaid
sequenceDiagram
    actor User
    participant UI as React Frontend + Map
    participant API as FastAPI Backend (/api)
    participant ML as Stress & Drought Services
    participant LLM as LLMAssistantService
    participant DB as SQLite / PostgreSQL

    User->>UI: Select region or state on Map / Navbar
    UI->>API: GET /api/regions & POST /api/vegetation/calculate
    API->>DB: Query Region & VegetationAnalysis
    API-->>UI: Return spectral indices & region metrics

    User->>UI: Open Crop Stress or Drought Assessment
    UI->>API: POST /api/stress/analyze or /api/drought/analyze
    API->>ML: Run Random Forest / CDI evaluation
    ML-->>API: Class distribution, XAI factors & CDI score
    API->>DB: Persist prediction / assessment
    API-->>UI: Render charts, metrics & warnings

    User->>UI: Ask question in right-docked AI Assistant
    UI->>API: POST /api/assistant/chat (query, region_id, history)
    API->>DB: Assemble verified evidence_package
    API->>LLM: Synthesize grounded answer (no invented metrics)
    LLM-->>API: Question-specific answer + evidence_package
    API-->>UI: Display response & expandable evidence records
```

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, Leaflet, Recharts, Lucide React, Axios |
| **Backend** | FastAPI, Uvicorn, Pydantic v2 (`pydantic-settings`), SQLAlchemy 2 |
| **Database** | SQLite (`backend/agrivision.db`, default) or PostgreSQL (`psycopg2-binary`) |
| **Scientific / ML** | NumPy, Pandas, Scikit-learn, OpenCV (`opencv-python-headless`), Pillow, ReportLab |
| **Optional Cloud** | Google Earth Engine (`earthengine-api`), Google Gemini, OpenAI, Hugging Face Inference |

---

## Project Structure

```text
draughtproject/
├── backend/
│   ├── app/
│   │   ├── api/endpoints/      # REST routers (health, regions, satellite, vegetation, stress, drought, assistant, reports, alerts, history)
│   │   ├── core/config.py      # Pydantic settings, CORS, DB normalization & .env loader
│   │   ├── database/           # SQLAlchemy session & engine setup
│   │   ├── models/             # ORM models
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   └── services/           # Satellite, vegetation, ML stress, drought, LLM & reporting engines
│   ├── tests/                  # Pytest unit & API integration tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/         # Navbar, Sidebar, MapComponent, FloatingChatbot
│   │   ├── pages/              # Dashboard, Satellite Explorer, Vegetation, Stress, Drought, Forest, Alerts, Reports, etc.
│   │   └── services/           # Axios API client & state baseline lookup
│   └── package.json
├── docs/                       # Detailed technical documentation (15 docs)
├── reports/                    # Generated PDF & CSV dossiers
├── render.yaml                 # Render Blueprint (Backend Web Service + Frontend Static Site)
└── README.md
```

---

## Quick Start

### Local Development
1. **Start Backend** (from `backend/`):
   ```powershell
   cd backend
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
2. **Start Frontend** (from `frontend/`):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   *(Or run `.\run_all.ps1` from the project root on Windows.)*

3. **Access URLs:**
   - **Frontend UI:** `http://localhost:5173`
   - **Backend Health:** `http://127.0.0.1:8000/health`
   - **OpenAPI Docs:** `http://127.0.0.1:8000/docs`

### Render Deployment
Deploy both services in one click using **[render.yaml](./render.yaml)** (**New + → Blueprint** in Render Dashboard), or configure manually using [backend/.env.example](./backend/.env.example) and [frontend/.env.example](./frontend/.env.example).

---

## Project Documentation

Detailed documentation is available in the [`docs/`](./docs/README.md) directory:

- [PRD](./docs/PRD.md) &bull; [Requirements](./docs/REQUIREMENTS.md) &bull; [Architecture](./docs/ARCHITECTURE.md) &bull; [Database](./docs/DATABASE.md)
- [API Reference](./docs/API.md) &bull; [Features](./docs/FEATURES.md) &bull; [Setup](./docs/SETUP.md) &bull; [Integrations](./docs/INTEGRATIONS.md)
- [Testing](./docs/TESTING.md) &bull; [Debugging](./docs/DEBUGGING.md) &bull; [Auth](./docs/AUTH.md) &bull; [MCP](./docs/MCP.md) &bull; [Plan](./docs/PLAN.md) &bull; [Agents](./docs/AGENTS.md)
- [Security Policy](./SECURITY.md) &bull; [MIT License](./LICENSE)
