# Security Policy — AgriSentinel

## 1. Scope & Current Posture
AgriSentinel is a local research prototype (`FastAPI` + `React/Vite` + `SQLite`) without built-in user authentication. This document defines security practices to protect secrets, data integrity, and deployments.

---

## 2. Secret & Credential Protection
- **Never commit `.env` files, service account JSON keys, or API tokens** (`GEE_PRIVATE_KEY_PATH`, `GEE_SERVICE_ACCOUNT`, `HUGGINGFACE_API_KEY`, `HF_TOKEN`).
- Keep `.env` out of version control and use `.env.example` strictly for non-sensitive template defaults.
- All external credentials must remain server-side in `backend/app/core/config.py` (`pydantic-settings`) and must never be prefixed with `VITE_` or exposed to `frontend/`.

---

## 3. Hardening Checklist for Shared or Public Deployments
Because the local prototype prioritizes ease of development, apply these controls before exposing AgriSentinel on a shared network or public server:
1. **Restrict CORS**: Replace `"*"` in `CORS_ORIGINS` (`backend/app/core/config.py`) with explicit trusted origin URLs.
2. **Add Authentication & Authorization**: Protect mutating routes (`POST /api/regions`, `POST /api/reports/generate`, `DELETE /api/history/{id}`, `PATCH /api/alerts/{id}/read`) with bearer/JWT authentication.
3. **Use HTTPS / TLS**: Terminate TLS via a reverse proxy (e.g., Nginx or Caddy) in front of Uvicorn and Vite static assets.
4. **Path Traversal & File Downloads**: `GET /api/reports/{report_id}/download` resolves file paths from database `ReportRecord` entries; ensure `reports/` write permissions are restricted to the backend process user.
5. **Rate Limiting**: Apply request rate limits on `/api/assistant/chat` (especially when `HUGGINGFACE_API_KEY` is active) and `/api/reports/generate`.

---

## 4. Reporting a Vulnerability
If you discover a security issue in this repository:
- Do **not** open a public issue containing exploit details or exposed credentials.
- Rotate any potentially exposed API keys (`Hugging Face`, `Google Earth Engine`) immediately.
- Document the affected file path, reproduction steps, and potential impact privately for the repository maintainers to patch.
