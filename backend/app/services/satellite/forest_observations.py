"""Sentinel-2 indices for a circular forest inspection area."""
from datetime import date, timedelta

from app.services.satellite import earth_engine_service

SOURCE = "COPERNICUS/S2_SR_HARMONIZED"


def get_forest_observations(latitude, longitude, start_date, end_date, radius_km):
    start, end = date.fromisoformat(start_date), date.fromisoformat(end_date)
    if start > end or (end - start).days > 366:
        raise ValueError("Choose an ordered date interval of at most 367 days.")
    if not earth_engine_service.EE_AVAILABLE:
        raise RuntimeError("Google Earth Engine is not initialized.")
    ee = earth_engine_service.ee
    area = ee.Geometry.Point([longitude, latitude]).buffer(radius_km * 1000)

    def indices(image):
        scl = image.select('SCL')
        mask = scl.neq(0).And(scl.neq(1)).And(scl.neq(3)).And(scl.neq(8)).And(scl.neq(9)).And(scl.neq(10)).And(scl.neq(11))
        reflectance = image.updateMask(mask).select(['B2', 'B3', 'B4', 'B8', 'B11']).multiply(0.0001)
        def ratio(a, b, name):
            denominator = reflectance.select(a).add(reflectance.select(b))
            return reflectance.select(a).subtract(reflectance.select(b)).divide(denominator).updateMask(denominator.neq(0)).rename(name)
        evi = reflectance.expression('2.5 * (n-r) / (n + 6*r - 7.5*b + 1)', {
            'n': reflectance.select('B8'), 'r': reflectance.select('B4'), 'b': reflectance.select('B2')
        }).rename('EVI')
        return ratio('B8', 'B4', 'NDVI').addBands(ratio('B8', 'B11', 'NDMI')).addBands(ratio('B3', 'B8', 'NDWI')).addBands(evi)

    collection = (ee.ImageCollection(SOURCE).filterBounds(area)
                  .filterDate(start.isoformat(), (end + timedelta(days=1)).isoformat()).map(indices))
    count = collection.size().getInfo()
    if not count:
        return {'count': 0, 'source': SOURCE, 'statistics': {}}
    composite = collection.median().clip(area)
    stats = composite.reduceRegion(
        reducer=ee.Reducer.mean().combine(ee.Reducer.median(), sharedInputs=True)
        .combine(ee.Reducer.minMax(), sharedInputs=True).combine(ee.Reducer.stdDev(), sharedInputs=True),
        geometry=area, scale=20, maxPixels=1000000
    ).getInfo() or {}
    tile = composite.select('NDVI').getMapId({'min': -0.2, 'max': 0.9, 'palette': ['a6611a', 'f5e6a5', '80b86a', '17633b']})
    return {'count': count, 'source': SOURCE, 'statistics': stats,
            'tile_url': tile['tile_fetcher'].url_format, 'radius_km': radius_km,
            'method': 'SCL cloud-masked median index composite; spatial statistics at 20 m'}
