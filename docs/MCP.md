# Model Context Protocol (MCP) — AgriSentinel

## 1. Current MCP Integration Status
**No Model Context Protocol (MCP) server or client integration is configured in this repository.**

Inspection of the workspace confirms:
- There are no `.mcp.json`, `mcp.json`, or MCP server packages in `backend/requirements.txt` or `frontend/package.json`.
- The AI Assistant (`backend/app/services/llm/llm_service.py`) retrieves context directly via SQLAlchemy queries against `agrivision.db` in `backend/app/api/endpoints/assistant.py`, rather than through MCP tool calls.

---

## 2. Future MCP Extension Path (Optional)
If external agent clients (e.g., IDE assistants or desktop AI tools) need direct access to AgriSentinel's regional telemetry, an MCP server could wrap existing FastAPI/service methods (`get_regions`, `VegetationIndexService`, `DroughtAssessmentService`) using the official Python `mcp` SDK without altering core calculation logic.
