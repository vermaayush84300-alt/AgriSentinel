# API Reference — AgriSentinel

All endpoints are mounted under the `/api` prefix (`settings.API_V1_STR` in `backend/app/core/config.py`) on `http://127.0.0.1:8000` (proxied from `/api` in Vite dev mode). Interactive OpenAPI docs are available at `http://127.0.0.1:8000/docs`.

---

## 1. Health
- **`GET /api/health`** (`backend/app/api/endpoints/health.py`)
  - Returns service status, `earth_engine_connected` (`bool`), `random_forest_baseline_trained` (`bool`), and mode.
  - Note: `GET /health` is also registered at root in `main.py` if needed? Wait — let's verify: `health.py` is mounted under `/api`, and `main.py` also defines `@app.get("/health")`. Both `GET /health` and `GET /api/health` are available.

---

## 2. Regions & Dashboard Summary (`regions.py`)
| Method | Endpoint | Description | Request / Query | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/regions` | List monitored regions | `?query=&state=&category=` | `List[RegionOut]` |
| `GET` | `/api/regions/states` | Unique Indian states with district counts & area | — | JSON list |
| `GET` | `/api/regions/summary` | National aggregate statistics | — | JSON object |
| `POST` | `/api/regions` | Create a new monitored region | `RegionCreate` | `RegionOut` |
| `GET` | `/api/regions/{region_id}` | Get single region (`404` if missing) | `region_id: int` | `RegionOut` |
| `GET` | `/api/dashboard/summary` | KPI summary for dashboard | — | `DashboardSummaryOut` |
| `POST` | `/api/regions/compare` | Side-by-side comparison of regions | `RegionCompareRequest` (`region_ids`) | `RegionCompareResponse` |

---

## 3. Satellite Explorer (`satellite.py`)
| Method | Endpoint | Description | Request / Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/satellite/status` | Earth Engine connection status and supported sensors | — |
| `POST` | `/api/satellite/search` | Search imagery passes by region/coords, date range, cloud % | `SatelliteSearchRequest` |
| `GET` | `/api/satellite/metadata/{product_id:path}` | Retrieve product provenance and band metadata | `product_id: str` |
| `POST` | `/api/satellite/export` | Export satellite metadata manifest | JSON payload |

---

## 4. Vegetation Analysis (`vegetation.py`)
| Method | Endpoint | Description | Request / Query | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/vegetation/calculate` | Compute NDVI, NDMI, NDWI, EVI & persist analysis | `VegetationCalculateRequest` | `VegetationAnalysisOut` |
| `GET` | `/api/vegetation/results/{analysis_id}` | Retrieve saved vegetation analysis (`404` if missing) | `analysis_id: int` | `VegetationAnalysisOut` |
| `GET` | `/api/vegetation/timeseries` | Historical vegetation series for a region | `?region_id=` | JSON object (`timeseries`) |

---

## 5. Crop Stress ML & Performance (`stress.py`)
| Method | Endpoint | Description | Request | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/stress/models` (alias `/api/models`) | List available ML models & baseline metrics | — | JSON object |
| `GET` | `/api/stress/models/performance` (alias `/api/models/performance`) | Return accuracy, precision, recall, F1, confusion matrix, feature importances | — | JSON object |
| `POST` | `/api/stress/predict` (alias `/api/stress/analyze`) | Run Random Forest crop stress classification & persist result | `StressAnalyzeRequest` | `CropStressPredictionOut` |
| `GET` | `/api/stress/results/{analysis_id}` | Retrieve saved prediction (`404` if missing) | `analysis_id: int` | `CropStressPredictionOut` |

---

## 6. Drought Assessment (`drought.py`)
| Method | Endpoint | Description | Request / Query | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/drought/analyze` | Compute weighted CDI (`rainfall`, `soil_moisture`, `vegetation_anomaly`, `temperature`) & persist | `DroughtAnalyzeRequest` | `DroughtAssessmentOut` |
| `GET` | `/api/drought/results/{analysis_id}` | Retrieve saved drought assessment | `analysis_id: int` | `DroughtAssessmentOut` |
| `GET` | `/api/drought/history` | Historical drought assessments | `?region_id=` | JSON list |
| `GET` | `/api/drought/indicators` | Documented indicator definitions and weights | — | JSON object |

---

## 7. AI Assistant & Explainability (`assistant.py`)
| Method | Endpoint | Description | Request | Response Model |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/assistant/chat` | Evidence-grounded agricultural Q&A persisted to `chat_messages` | `AssistantChatRequest` | `AssistantChatResponse` |
| `POST` | `/api/assistant/explain` | Local XAI feature contributions & driving factors | `ExplainRequest` | `ExplainResponse` |

---

## 8. Alerts, History & Reports (`alerts.py`, `history.py`, `reports.py`)
| Method | Endpoint | Description | Response / Behavior |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/alerts` | List alerts (`?severity=&unread_only=`) | `List[AlertOut]` |
| `POST` | `/api/alerts` | Create new alert (`AlertCreate`) | `AlertOut` |
| `PATCH` | `/api/alerts/{alert_id}/read` | Mark alert as read (`404` if missing) | Updated alert |
| `GET` | `/api/history` | Unified timeline of vegetation, stress, and drought analyses | `List[HistoryItemOut]` |
| `GET` | `/api/history/{analysis_id}` | Fetch detailed analysis record (`?analysis_type=`) | JSON object |
| `DELETE` | `/api/history/{analysis_id}` | Delete analysis record (`?analysis_type=`) | Confirmation JSON |
| `POST` | `/api/reports/generate` | Generate PDF or CSV report (`ReportGenerateRequest`) | Report metadata JSON |
| `GET` | `/api/reports` | List generated reports | JSON list |
| `GET` | `/api/reports/{report_id}` | Get report metadata | JSON object |
| `GET` | `/api/reports/{report_id}/download` | Download generated `.pdf` or `.csv` file (`FileResponse`) | Binary/CSV stream |

---

## 9. Validation & Error Handling
- **422 Unprocessable Entity**: Automatic Pydantic v2 validation error when required fields (e.g., `region_id`, `query`) or types are invalid.
- **404 Not Found**: Returned when `region_id`, `analysis_id`, `report_id`, or `alert_id` does not exist in SQLite.
- **400 Bad Request**: Returned on duplicate region names (`POST /api/regions`) or invalid formats.
