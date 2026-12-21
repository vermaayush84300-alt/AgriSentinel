"""Regional Dynamic World summaries and map tiles from Earth Engine."""
from datetime import date, timedelta

from app.services.satellite import earth_engine_service

CLASSES = (
    "water", "trees", "grass", "flooded_vegetation", "crops",
    "shrub_and_scrub", "built", "bare", "snow_and_ice",
)
PALETTE = ("419bdf", "397d49", "88b053", "7a87c6", "e49635",
           "dfc35a", "c4281b", "a59b8f", "b39fe1")
ATTRIBUTION = ("This dataset is produced for the Dynamic World Project by Google "
               "in partnership with National Geographic Society and the World Resources Institute.")


def get_dynamic_world(latitude, longitude, start_date, end_date, radius_km, confidence):
    start, end = date.fromisoformat(start_date), date.fromisoformat(end_date)
    if start > end:
        raise ValueError("Start date must be on or before end date.")
    if not earth_engine_service.EE_AVAILABLE:
        raise RuntimeError("Google Earth Engine is not initialized.")
    ee = earth_engine_service.ee
    area = ee.Geometry.Point([longitude, latitude]).buffer(radius_km * 1000)
    collection = (ee.ImageCollection("GOOGLE/DYNAMICWORLD/V1")
                  .filterBounds(area)
                  .filterDate(start.isoformat(), (end + timedelta(days=1)).isoformat()))
    count = collection.size().getInfo()
    if not count:
        return {"count": 0, "attribution": ATTRIBUTION, "classes": []}

    # Average probabilities over time, then choose the most likely class per pixel.
    probabilities = collection.select(list(CLASSES)).mean().clip(area)
    top = probabilities.reduce(ee.Reducer.max())
    labels = probabilities.toArray().arrayArgmax().arrayGet([0]).rename("label")
    labels = labels.updateMask(top.gte(confidence))
    stats = probabilities.reduceRegion(
        reducer=ee.Reducer.mean(), geometry=area, scale=10, maxPixels=10000000
    ).getInfo() or {}
    histogram = labels.reduceRegion(
        reducer=ee.Reducer.frequencyHistogram(), geometry=area, scale=10, maxPixels=10000000
    ).getInfo().get("label") or {}
    total = sum(histogram.values())
    tile = labels.getMapId({"min": 0, "max": 8, "palette": list(PALETTE)})
    crop_tile = probabilities.select("crops").getMapId({
        "min": 0, "max": 1, "palette": ["f5f4df", "a9cd69", "23764c"]
    })
    return {
        "count": count, "attribution": ATTRIBUTION,
        "tile_url": tile["tile_fetcher"].url_format,
        "crop_tile_url": crop_tile["tile_fetcher"].url_format,
        "classes": [
            {"name": name, "color": "#" + PALETTE[i],
             "mean_probability": stats.get(name),
             "classified_share": histogram.get(str(i), histogram.get(str(i) + ".0", 0)) / total if total else None}
            for i, name in enumerate(CLASSES)
        ],
    }
