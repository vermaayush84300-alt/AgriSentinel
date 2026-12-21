"""Historical daily NASA POWER temperature grid for the India map."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from functools import lru_cache
import json
import math
from urllib.parse import urlencode
from urllib.request import urlopen


def validate_history_date(value):
    day = date.fromisoformat(value)
    if day < date(1981, 1, 1) or day > min(date(2027, 12, 31), date.today() - timedelta(days=14)):
        raise ValueError("Choose a date from 1981 through 14 days ago, up to 2027.")
    return day


def fetch_tile(day, south, north, west, east, parameter="T2M"):
    params = urlencode({
        "latitude-min": south, "latitude-max": north,
        "longitude-min": west, "longitude-max": east,
        "parameters": parameter, "community": "AG", "format": "JSON",
        "start": day.strftime("%Y%m%d"), "end": day.strftime("%Y%m%d"),
    })
    with urlopen("https://power.larc.nasa.gov/api/temporal/daily/regional?" + params, timeout=60) as response:
        return json.load(response)["features"]


@lru_cache(maxsize=12)
def india_temperature_history(value, parameter="T2M"):
    if parameter not in ("T2M", "PRECTOTCORR"):
        raise ValueError("Unsupported climate parameter.")
    day = validate_history_date(value)
    # POWER limits regional requests to ten degrees per axis.
    tiles = [(s, s + 8, w, w + 8) for s in (6, 14, 22, 30) for w in (68, 76, 84, 92)]
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(lambda bounds: fetch_tile(day, *bounds, parameter), tiles))
    cells = {}
    for features in results:
        for feature in features:
            lon, lat = feature["geometry"]["coordinates"][:2]
            measurement = feature["properties"]["parameter"][parameter].get(day.strftime("%Y%m%d"))
            if isinstance(measurement, (int, float)) and math.isfinite(measurement) and measurement > -999:
                field = "temperature_c" if parameter == "T2M" else "rain_mm"
                cells[(lat, lon)] = {"latitude": lat, "longitude": lon, field: measurement}
    if not cells:
        raise ValueError("No NASA POWER temperature data for this date.")
    return {"date": value, "source": "NASA POWER / MERRA-2", "parameter": parameter, "cells": list(cells.values()),
            "latitude_step": 0.5, "longitude_step": 0.625}
