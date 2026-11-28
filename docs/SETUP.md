# Setup & Installation Guide — AgriSentinel

## 1. Prerequisites
- **Python**: 3.11+
- **Node.js**: 18+ (with `npm`)
- **OS**: Tested on Windows (`powershell`, `.bat`, `.ps1` scripts provided)

---

## 2. Environment Configuration
Copy `.env.example` to `.env` in the project root (or `backend/.env`) if custom overrides are needed:
```env
PROJECT_NAME="AgriSentinel"
API_V1_STR="/api"
DATABASE_URL="sqlite:///agrivision.db"

# Optional Google Earth Engine credentials
GEE_PROJECT_ID=""
GEE_SERVICE_ACCOUNT=""
GEE_PRIVATE_KEY_PATH=""

# Optional Hugging Face API key
HUGGINGFACE_API_KEY=""
HF_LLM_MODEL="Qwen/Qwen2.5-3B-Instruct"
HF_GEOSPATIAL_MODEL="ibm-nasa-geospatial/Prithvi-100M"
```
> **Note**: Both `GEE_*` and `HUGGINGFACE_API_KEY` are optional. Without them, AgriSentinel starts cleanly using calibrated baseline data and the deterministic grounded reasoning engine.

---

## 3. Backend Setup & Startup
```powershell
cd C:\Users\verma\draughtproject\backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
On startup:
- SQLite tables are auto-created in `backend/agrivision.db`.
- 25 Indian benchmark regions and initial alerts are seeded if `regions` is empty.
- Verify health at `http://127.0.0.1:8000/api/health`.

---

## 4. Frontend Setup & Startup
```powershell
cd C:\Users\verma\draughtproject\frontend
npm install
npm run dev
```
- Runs on `http://localhost:5173`.
- `frontend/vite.config.js` proxies `/api/*` requests to `http://127.0.0.1:8000`.
- Production build check: `npm run build`.

---

## 5. One-Click Startup Scripts
- `.\run_all.ps1` — Launches both FastAPI and Vite in separate PowerShell windows.
- `run_backend.bat` / `run_frontend.bat` — Individual Windows batch launchers.
