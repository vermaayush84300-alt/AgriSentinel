import os
from pathlib import Path
from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent.parent
STORAGE_DIR = BASE_DIR / "storage"
REPORTS_DIR = BASE_DIR.parent / "reports"
DATA_DIR = BASE_DIR.parent / "data"

for path in [STORAGE_DIR, REPORTS_DIR, DATA_DIR]:
    path.mkdir(parents=True, exist_ok=True)

class Settings(BaseSettings):
    PROJECT_NAME: str = "AgriSentinel"
    PROJECT_DESCRIPTION: str = "AI-Based Agricultural Drought and Crop Stress Detection"
    API_V1_STR: str = "/api"
    
    # Database
    DATABASE_URL: str = f"sqlite:///{BASE_DIR}/agrivision.db"
    
    # Security / CORS
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173", "*"]
    
    # Earth Engine / Satellite Config
    GEE_PROJECT_ID: str | None = None
    GEE_SERVICE_ACCOUNT: str | None = None
    GEE_PRIVATE_KEY_PATH: str | None = None
    
    # Hugging Face / LLM Config
    HUGGINGFACE_API_KEY: str | None = None
    HF_LLM_MODEL: str = "Qwen/Qwen2.5-3B-Instruct"
    HF_GEOSPATIAL_MODEL: str = "ibm-nasa-geospatial/Prithvi-100M"
    
    # Storage Paths
    BASE_DIR: Path = BASE_DIR
    STORAGE_DIR: Path = STORAGE_DIR
    REPORTS_DIR: Path = REPORTS_DIR
    DATA_DIR: Path = DATA_DIR

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
