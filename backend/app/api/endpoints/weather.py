"""Daily point weather from NASA POWER for the dashboard."""
from datetime import date, timedelta
from functools import lru_cache
import json
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import urlopen

from fastapi import APIRouter, HTTPException, Query

router = APIRouter()


@lru_cache(maxsize=128)
def fetch_power_weather(latitude: float, longitude: float, end: date):
    start = end - timedelta(days=29)
    params = urlencode({
        "parameters": "PRECTOTCORR,T2M",
        "community": "AG",
        "latitude": latitude,
        "longitude": longitude,
        "start": start.strftime("%Y%m%d"),
        "end": end.strftime("%Y%m%d"),
        "format": "JSON",
    })
    with urlopen(
        f"https://power.larc.nasa.gov/api/temporal/daily/point?{params}",
        timeout=15,
    ) as response:
        data = json.load(response)
    parameters = data["properties"]["parameter"]
    rain, temp = parameters["PRECTOTCORR"], parameters["T2M"]
    days = []
    for key in sorted(rain):
        r, t = rain[key], temp.get(key)
        if r is None or t is None or r < 0 or t <= -999:
            continue
        days.append({"date": f"{key[:4]}-{key[4:6]}-{key[6:8]}", "rain_mm": r, "temp_c": t})
    if not days:
        raise ValueError("No valid daily observations")
    return {
        "source": "NASA POWER",
        "latitude": latitude,
        "longitude": longitude,
        "days": days,
        "rain_total_mm": round(sum(d["rain_mm"] for d in days), 1),
        "mean_temp_c": round(sum(d["temp_c"] for d in days) / len(days), 1),
    }


@router.get("/weather/power")
def get_power_weather(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
):
    try:
        # Allow time for the upstream daily product to be published.
        return fetch_power_weather(round(latitude, 2), round(longitude, 2), date.today() - timedelta(days=14))
    except (URLError, TimeoutError, OSError, ValueError, KeyError, TypeError):
        raise HTTPException(status_code=503, detail="NASA POWER weather data is temporarily unavailable")
