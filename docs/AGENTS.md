# AI Coding Agent Guidelines — AgriSentinel

This document defines mandatory engineering rules for AI coding agents working in this repository (`C:\Users\verma\draughtproject`).

---

## 1. Repository Orientation
- **Backend**: `backend/app/` (FastAPI + SQLAlchemy + SQLite `agrivision.db` + Scikit-learn + NumPy + ReportLab).
- **Frontend**: `frontend/src/` (React 19 + Vite 8 + Tailwind CSS v4 + Leaflet + Recharts + Axios).
- **Tests**: `backend/tests/` (`pytest`).
- **Research Notes**: `research/` (`datasets.md`, `evaluation.md`, `limitations.md`, `methodology.md`).

---

## 2. Mandatory Rules for Agents

### 2.1 Inspect Before Modifying
- Read target files and verify exact symbol names, imports, and API schemas before editing.
- Do not create a new project or duplicate existing services/components.

### 2.2 Preserve Existing Working Functionality
- Keep the application **100% India-focused** (all 36 states & union territories) and **login-free** (no auth walls or personal user names unless explicitly requested).
- Keep maps **100% keyless** (Leaflet + Esri World Imagery / OpenStreetMap + `india_states_simplified.json`).
- Keep `LandingPage.jsx` as the default standalone entry view (`activeTab = 'landing'`) and preserve `TabErrorBoundary` in `App.jsx`.

### 2.3 Scientific Integrity & No Fabricated Claims
- Never present the synthetic Random Forest baseline (`_train_synthetic_reference_baseline` in `backend/app/services/stress/stress_service.py`) as field-validated ground truth.
- Never claim that spectral vegetation indices (`NDVI`, `NDMI`, `NDWI`) diagnose biological plant diseases or pests.
- Always preserve zero-division guards (`np.where(denom != 0, ..., np.nan)`) in `VegetationIndexService` and the `< 2` primary indicator `Insufficient Data` guard in `DroughtAssessmentService`.
- Never hardcode credentials, API keys, or tokens into source files.

### 2.4 Verification & Documentation Discipline
- After frontend edits, run `npm run build` in `frontend/` and confirm `0` build errors.
- After backend edits, run `python -m pytest tests/` in `backend/` and confirm all tests pass.
- Update relevant Markdown documentation (`API.md`, `DATABASE.md`, `FEATURES.md`, etc.) whenever endpoints, models, or features change.
