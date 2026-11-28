# Debugging & Troubleshooting — AgriSentinel

## 1. Backend Startup & Runtime Issues

### `ModuleNotFoundError: No module named 'app'`
- **Cause**: `uvicorn` was started from the repository root instead of `backend/`.
- **Fix**: Run from `backend/`:
  ```powershell
  cd C:\Users\verma\draughtproject\backend
  python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
  ```

### `Google Earth Engine not authenticated ... Falling back to calibrated observational dataset`
- **Cause**: Expected warning when `earthengine authenticate` or `GEE_SERVICE_ACCOUNT` / `GEE_PRIVATE_KEY_PATH` are not configured.
- **Impact**: Non-fatal. `EarthEngineService` (`earth_engine_service.py`) automatically uses calibrated observational metadata.

### `404 Not Found` on `/api/reports/{id}/download`
- **Cause**: Generated file was removed from `reports/` or `agrivision.db` references a stale path.
- **Fix**: Regenerate the report via `Reports & Exports` (`POST /api/reports/generate`).

---

## 2. Frontend & Map Issues

### Frontend Shows "Sample Mode" in Navbar
- **Cause**: FastAPI backend on `127.0.0.1:8000` is not running, or Vite dev proxy (`frontend/vite.config.js`) cannot reach it.
- **Diagnosis**: Check `http://127.0.0.1:8000/api/health`. Click the `Sample Mode` button in the navbar to retry connection once the backend is up.

### Map Dragging Feels Stuck or Tooltips Intercept Mouse Events
- **Diagnosis**: Verify `frontend/src/index.css` includes `pointer-events: none !important;` on `.leaflet-tooltip` and `.leaflet-tooltip-pane`, and `MapComponent.jsx` calls `map.invalidateSize()` after mount.

### Blank Tab or `"Module Temporarily Unavailable"`
- **Cause**: Runtime JavaScript error inside a tab component caught by `TabErrorBoundary` (`frontend/src/App.jsx`).
- **Diagnosis**: Open browser DevTools Console (`F12`) to inspect the stack trace logged by `componentDidCatch`. Click **Return to Dashboard** to recover without reloading the page.

---

## 3. Database Reset
If `backend/agrivision.db` becomes corrupted or schema changes are made to `backend/app/models/all_models.py`:
1. Stop the FastAPI server.
2. Delete or rename `backend/agrivision.db`.
3. Restart FastAPI; `lifespan` in `app/main.py` recreates all tables and seeds the 25 benchmark Indian regions automatically.
