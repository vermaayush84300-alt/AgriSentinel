import json
import os
from pathlib import Path
from typing import Annotated, Any
from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent
STORAGE_DIR = BASE_DIR / "storage"
REPORTS_DIR = BASE_DIR.parent / "reports"
DATA_DIR = BASE_DIR.parent / "data"

for path in [STORAGE_DIR, REPORTS_DIR, DATA_DIR]:
    path.mkdir(parents=True, exist_ok=True)

DEFAULT_SQLITE_URL = f"sqlite:///{BASE_DIR}/agrivision.db"


class Settings(BaseSettings):
    PROJECT_NAME: str = "AgriSentinel"
    PROJECT_DESCRIPTION: str = "AI-Based Agricultural Drought and Crop Stress Detection"
    API_V1_STR: str = "/api"
    ENVIRONMENT: str = "development"

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Database (Supports SQLite by default or Render PostgreSQL via DATABASE_URL)
    DATABASE_URL: str = DEFAULT_SQLITE_URL

    # Security / CORS
    FRONTEND_URL: str | None = None
    CORS_ORIGINS: Annotated[list[str], NoDecode] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]
    CORS_ORIGIN_REGEX: str = (
        r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$|"
        r"^https://[a-zA-Z0-9-]+\.onrender\.com$|"
        r"^chrome-extension://[a-z0-9-]+$"
    )

    # Earth Engine / Satellite Config
    GEE_PROJECT_ID: str | None = None
    GEE_SERVICE_ACCOUNT: str | None = None
    GEE_PRIVATE_KEY_PATH: str | None = None
    GEE_PRIVATE_KEY_JSON: str | None = None

    # LLM / AI Assistant Config (Optional - falls back to grounded reasoning engine)
    GEMINI_API_KEY: str | None = None
    GOOGLE_API_KEY: str | None = None
    OPENAI_API_KEY: str | None = None
    HUGGINGFACE_API_KEY: str | None = None
    HF_TOKEN: str | None = None
    HF_LLM_MODEL: str = "Qwen/Qwen2.5-3B-Instruct"
    HF_GEOSPATIAL_MODEL: str = "ibm-nasa-geospatial/Prithvi-100M"

    # Storage Paths
    BASE_DIR: Path = BASE_DIR
    STORAGE_DIR: Path = STORAGE_DIR
    REPORTS_DIR: Path = REPORTS_DIR
    DATA_DIR: Path = DATA_DIR

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: Any) -> str:
        if not v or not str(v).strip():
            return DEFAULT_SQLITE_URL
        url = str(v).strip()
        # Render PostgreSQL may supply postgres:// which SQLAlchemy 2.0 rejects without postgresql://
        if url.startswith("postgres://"):
            return "postgresql://" + url[len("postgres://"):]
        return url

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: Any) -> list[str]:
        if not v:
            return []
        if isinstance(v, list):
            return [str(item).strip().rstrip("/") for item in v if str(item).strip()]
        if isinstance(v, str):
            raw = v.strip()
            if not raw:
                return []
            if raw.startswith("["):
                try:
                    parsed = json.loads(raw)
                    if isinstance(parsed, list):
                        return [str(item).strip().rstrip("/") for item in parsed if str(item).strip()]
                except json.JSONDecodeError:
                    pass
            return [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
        return []

    model_config = SettingsConfigDict(
        env_file=(str(BASE_DIR.parent / ".env"), str(BASE_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
