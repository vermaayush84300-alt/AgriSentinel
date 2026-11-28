# Feature Inventory & Implementation Status — AgriSentinel

| Feature / Module | Frontend Page / Component | Backend Endpoint / Service | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Standalone Landing Page** | `LandingPage.jsx` | — | **Implemented** | Default view (`activeTab = 'landing'`) with sensor specs and 6 Indian testbeds |
| **Overview Dashboard** | `DashboardPage.jsx` | `/api/dashboard/summary`, `/api/regions` | **Implemented** | Dynamic KPIs, regional table, NDVI trend chart, latest observation card |
| **India Interactive Map** | `MapComponent.jsx` | — | **Implemented** | Free drag/pan, 4 layer overlays, 36-state GeoJSON (`india_states_simplified.json`) |
| **Satellite Explorer** | `SatelliteExplorerPage.jsx` | `/api/satellite/status`, `/search`, `/metadata` | **Implemented** | Queries GEE when authenticated; calibrated fallback otherwise |
| **Vegetation Analysis** | `VegetationAnalysisPage.jsx` | `/api/vegetation/calculate`, `/timeseries` | **Implemented** | Computes NDVI, NDMI, NDWI, EVI + summary stats (`VegetationIndexService`) |
| **Crop Stress Detection (ML)** | `CropStressPage.jsx` | `/api/stress/predict`, `/api/stress/models` | **Implemented (Experimental)** | Random Forest baseline trained on synthetic reference distribution |
| **Model Performance & XAI** | `ModelPerformancePage.jsx`, `CropStressPage.jsx` | `/api/stress/models/performance`, `/api/assistant/explain` | **Implemented** | Confusion matrix, feature importance, local factor attribution + disclaimers |
| **Drought Assessment Engine** | `DroughtMonitorPage.jsx` | `/api/drought/analyze`, `/history`, `/indicators` | **Implemented** | 4-indicator CDI (`0.0–1.0`) with `Insufficient Data` guard |
| **Forest Monitoring** | `ForestMonitoringPage.jsx` | `/api/regions` (filtered by forest category) | **Implemented** | Canopy health screening across Indian forest reserves |
| **Early Stress Warnings** | `AlertsPage.jsx` | `/api/alerts`, `PATCH /api/alerts/{id}/read` | **Implemented** | Severity filtering (`All`, `Critical`, `High`, `Low`) and read-state toggle |
| **Individual Farm Monitoring** | Search + `DashboardPage.jsx` / `SatelliteExplorerPage.jsx` | `/api/regions`, `POST /api/regions` | **Partially Implemented** | Supports predefined parcels & custom region creation via API; browser polygon drawing UI is not implemented |
| **Agronomist AI Assistant** | `AssistantPage.jsx` | `POST /api/assistant/chat` | **Implemented** | Grounded to SQLite `evidence_package`; optional Hugging Face `Qwen2.5-3B-Instruct` |
| **Regional Comparison** | `RegionalComparisonPage.jsx` | `POST /api/regions/compare` | **Implemented** | Multi-region metric comparison |
| **Analysis History** | `AnalysisHistoryPage.jsx` | `GET /api/history`, `DELETE /api/history/{id}` | **Implemented** | Unified history list and deletion |
| **Reports & Exports** | `ReportsPage.jsx` | `POST /api/reports/generate`, `GET .../download` | **Implemented** | Generates ReportLab PDF and CSV files in `reports/` |
| **Methodology & Setup** | `AboutPage.jsx` | — | **Implemented** | Documents indices, limitations, and sensor sources |
