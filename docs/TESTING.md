# Testing Guide — AgriSentinel

## 1. Automated Test Overview
Backend automated tests are located in `backend/tests/` and executed with `pytest`. Frontend verification currently relies on Vite production builds (`npm run build`) and `oxlint` (`npm run lint`).

| Suite | File | Scope | Test Count |
| :--- | :--- | :--- | :--- |
| **API Integration Tests** | `backend/tests/test_api_endpoints.py` | FastAPI `TestClient` checks across health, regions, satellite, stress, vegetation, reports, and XAI | 13 |
| **Drought Engine Unit Tests** | `backend/tests/test_drought.py` | `DroughtAssessmentService.evaluate()` normal, high concern, and `< 2` indicator `Insufficient Data` guard | 3 |
| **Vegetation Index Unit Tests** | `backend/tests/test_vegetation.py` | `VegetationIndexService` NDVI, NDMI, zero-division `np.nan`, and summary statistics | 4 |

---

## 2. Running Tests & Checks

### Backend (`pytest`)
```powershell
cd C:\Users\verma\draughtproject\backend
python -m pytest tests/
```
Latest observed run: **20 passed** in `23.49s` (with 7 Pydantic v2 class-based `Config` deprecation warnings).

### Frontend Build & Lint
```powershell
cd C:\Users\verma\draughtproject\frontend
npm run build
npm run lint
```

### Live Health Smoke Check
```powershell
python -c "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8000/api/health').read().decode())"
```

---

## 3. Testing Gaps
- **Frontend Unit & Component Tests**: No Jest/Vitest component tests exist for `DashboardPage.jsx`, `MapComponent.jsx`, or `Navbar.jsx`.
- **End-to-End (E2E) Browser Tests**: No Playwright/Cypress E2E suite is configured.
- **Live GEE & Hugging Face Mocks**: Automated tests validate fallback paths and local ML inference; live Google Earth Engine and Hugging Face API calls are not mocked or tested in CI.
