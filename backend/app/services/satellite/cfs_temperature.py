"""NOAA CFSv2 six-hourly air temperature summaries and map tiles."""
from datetime import date, timedelta

from app.services.satellite import earth_engine_service

COLLECTION = "NOAA/CFSV2/FOR6H_HARMONIZED"
BAND = "Temperature_height_above_ground"
PALETTE = ["0000ff", "800080", "00ffff", "008000", "ffff00", "ff0000"]


def get_cfs_temperature(latitude, longitude, start_date, end_date):
    start, end = date.fromisoformat(start_date), date.fromisoformat(end_date)
    if start > end:
        raise ValueError("Start date must be on or before end date.")
    if not earth_engine_service.EE_AVAILABLE:
        raise RuntimeError("Google Earth Engine is not initialized.")
    ee = earth_engine_service.ee
    collection = (ee.ImageCollection(COLLECTION)
                  .filterDate(start.isoformat(), (end + timedelta(days=1)).isoformat())
                  .select(BAND))
    count = collection.size().getInfo()
    if not count:
        return {"count": 0}
    mean = collection.mean()
    point = ee.Geometry.Point([longitude, latitude])
    value = mean.reduceRegion(reducer=ee.Reducer.first(), geometry=point, scale=22264).getInfo().get(BAND)
    tile = mean.getMapId({"min": 220, "max": 310, "palette": PALETTE})
    return {
        "count": count, "source": COLLECTION, "band": BAND,
        "mean_kelvin": round(value, 2) if value is not None else None,
        "mean_celsius": round(value - 273.15, 2) if value is not None else None,
        "tile_url": tile["tile_fetcher"].url_format,
        "resolution_m": 22264, "visualization_kelvin": [220, 310],
    }
