# Authentication & Authorization — AgriSentinel

## 1. Current Authentication Status
**No user authentication or authorization system is implemented.**

By explicit project design, AgriSentinel operates as an open, login-free research prototype:
- No login page, signup flow, JWT tokens, session cookies, or OAuth providers exist in `frontend/` or `backend/`.
- No `users`, `roles`, or `permissions` tables exist in `backend/app/models/all_models.py`.
- All FastAPI endpoints under `/api/*` are publicly accessible on the local development server (`127.0.0.1:8000`).

---

## 2. External Service Credentials
While end-user login is absent, optional **server-side** credentials may be configured via `.env`:
- **Google Earth Engine**: `GEE_PROJECT_ID`, `GEE_SERVICE_ACCOUNT`, `GEE_PRIVATE_KEY_PATH` (or local `earthengine authenticate` CLI session).
- **Hugging Face Inference API**: `HUGGINGFACE_API_KEY` (or `HF_TOKEN`).

These tokens are read strictly on the backend by `pydantic-settings` (`backend/app/core/config.py`) and are never transmitted to the React frontend.

---

## 3. Security Considerations & Planned Hardening
If AgriSentinel is deployed beyond local/research use:
1. Restrict `CORS_ORIGINS` in `backend/app/core/config.py` (currently includes `"*"`).
2. Introduce JWT or OAuth2 bearer authentication on mutating endpoints (`POST /api/regions`, `POST /api/reports/generate`, `DELETE /api/history/{id}`).
3. Add rate limiting on `/api/assistant/chat` and `/api/reports/generate`.
