"""Serve the locally trained manuscript scenario emulator."""
from functools import lru_cache
from pathlib import Path
import json
from urllib.error import URLError

import joblib
import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, Query
from threadpoolctl import threadpool_limits

from app.services.climate_forecast import STATIONS, SCENARIOS, FEATURES, NOAA_FEATURES, STATION_LOCATIONS, make_features
from app.services.india_climate_history import india_temperature_history

router = APIRouter()
ARTIFACTS = Path(__file__).resolve().parents[3] / "storage" / "manuscript_climate"
NOAA_ARTIFACTS = ARTIFACTS.parent / "noaa_temperature"
LAST_PROJECTION_DATE = pd.Timestamp("2027-12-31")


@router.get("/climate/india-history")
def india_history(date: str, parameter: str = "T2M"):
    try:
        return india_temperature_history(date, parameter)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except (URLError, OSError, TimeoutError, KeyError, TypeError):
        raise HTTPException(status_code=503, detail="NASA POWER historical grid is temporarily unavailable. Please retry.")


@lru_cache(maxsize=1)
def load_climate_model():
    bundle = joblib.load(ARTIFACTS / "models.joblib")
    if bundle["features"] != list(FEATURES):
        raise ValueError("Climate model feature schema does not match")
    series = pd.read_csv(ARTIFACTS / "daily.csv.gz", parse_dates=["date"])
    features = make_features(series)
    metrics = json.loads((ARTIFACTS / "metrics.json").read_text(encoding="utf-8"))
    return bundle["models"], features, metrics


@router.get("/climate/model")
def climate_model_info():
    try:
        return load_climate_model()[2]
    except (OSError, ValueError):
        raise HTTPException(status_code=503, detail="Train the manuscript climate model first.")


@router.get("/climate/noaa-status")
def noaa_status():
    return {"trained": all((NOAA_ARTIFACTS / name).is_file() for name in ("model.joblib", "daily.csv.gz", "metrics.json"))}


@lru_cache(maxsize=1)
def load_noaa_model():
    bundle = joblib.load(NOAA_ARTIFACTS / "model.joblib")
    if bundle["features"] != list(NOAA_FEATURES):
        raise ValueError("NOAA feature schema does not match")
    series = pd.read_csv(NOAA_ARTIFACTS / "daily.csv.gz", parse_dates=["date"])
    return bundle["model"], make_features(series)


@router.get("/climate/temperature-map")
def temperature_map(scenario: str = "SSP2-4.5", date: str = "2027-01-08", source: str = "manuscript"):
    if source not in ("manuscript", "noaa"):
        raise HTTPException(status_code=422, detail="Unknown temperature source.")
    try:
        day = pd.to_datetime(date, format="%Y-%m-%d", errors="raise")
        if source == "manuscript" and not pd.Timestamp("2020-01-01") <= day <= LAST_PROJECTION_DATE:
            raise ValueError("Outside the permitted projection dates.")
        if source == "noaa":
            model, features = load_noaa_model()
            rows = features[features.date == day]
            columns = NOAA_FEATURES
        else:
            models, features, _ = load_climate_model()
            model = models["temp"]
            rows = features[(features.scenario == scenario) & (features.date == day)]
            columns = FEATURES
    except (ValueError, TypeError):
        raise HTTPException(status_code=422, detail="Use a valid ISO date and matching model schema.")
    except OSError:
        raise HTTPException(status_code=503, detail="The selected temperature model has not been trained.")
    if source == "manuscript" and scenario not in SCENARIOS:
        raise HTTPException(status_code=422, detail="Unknown scenario.")
    if rows.empty:
        raise HTTPException(status_code=404, detail="No eligible station records for this date.")
    with threadpool_limits(limits=2):
        predictions = model.predict(rows[list(columns)])
    points = []
    for row, prediction in zip(rows.itertuples(), predictions):
        name, lat, lon = STATION_LOCATIONS[row.station]
        points.append({"station": row.station, "name": name, "latitude": lat, "longitude": lon,
                       "temperature_c": round(float(prediction), 2),
                       "reference_c": round(float(row.temp), 2)})
    return {
        "date": date, "scenario": scenario if source == "manuscript" else None, "points": points,
        "source": "Manuscript SSP temperature model" if source == "manuscript" else "NOAA CFSv2 temperature model",
        "location_note": "Approximate station locations from the cited Kashmir station study.",
        "location_source": "https://nmhs.org.in/w/pdf/Progress_Reports/FTR/26_Projects_Fellowship_recommended_16th_STAG_Only_FTR/Fellowship/24.UniversityofKashmir/Uni.ofKashmirFTR.pdf",
    }


@router.get("/climate/forecast")
def climate_forecast(
    station: str = "SRX", scenario: str = "SSP2-4.5",
    start_date: str = "2027-01-08", days: int = Query(default=14, ge=1, le=31),
):
    if station not in STATIONS or scenario not in SCENARIOS:
        raise HTTPException(status_code=422, detail="Unknown station or scenario.")
    try:
        start = pd.to_datetime(start_date, format="%Y-%m-%d", errors="raise")
        if not pd.Timestamp("2020-01-01") <= start <= LAST_PROJECTION_DATE:
            raise ValueError("Outside the permitted projection dates.")
        models, features, _ = load_climate_model()
    except (ValueError, TypeError):
        raise HTTPException(status_code=422, detail="Use a valid ISO date.")
    except OSError:
        raise HTTPException(status_code=503, detail="Train the manuscript climate model first.")
    end = min(start + pd.Timedelta(days=days), LAST_PROJECTION_DATE + pd.Timedelta(days=1))
    rows = features[(features.station == station) & (features.scenario == scenario)
                    & (features.date >= start) & (features.date < end)].copy()
    if rows.empty:
        raise HTTPException(status_code=404, detail="No eligible records in this date interval.")
    with threadpool_limits(limits=2):
        rain = np.maximum(0, models["rain"].predict(rows[list(FEATURES)]))
        temp = models["temp"].predict(rows[list(FEATURES)])
    return {
        "station": station, "scenario": scenario,
        "method": "One-day-ahead predictions using prior manuscript values for each day.",
        "records": [
            {"date": row.date.strftime("%Y-%m-%d"), "rain_prediction": round(float(r), 2),
             "temp_prediction": round(float(t), 2), "rain_reference": round(float(row.rain), 2),
             "temp_reference": round(float(row.temp), 2)}
            for row, r, t in zip(rows.itertuples(), rain, temp)
        ],
    }
