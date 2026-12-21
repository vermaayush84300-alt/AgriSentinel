"""Search public satellite observations in the Earth Search STAC catalog."""
from datetime import date, timedelta
import json
from urllib.request import Request, urlopen

COLLECTIONS = {
    "Sentinel-2": "sentinel-2-c1-l2a",
    "Sentinel-1": "sentinel-1-grd",
    "Landsat-8": "landsat-c2-l2",
}


def search_earth_search(lat, lon, start_date, end_date, source, max_cloud):
    start, end = date.fromisoformat(start_date), date.fromisoformat(end_date)
    if start > end:
        raise ValueError("Start date must be on or before end date.")
    if source not in COLLECTIONS:
        raise ValueError("This sensor is not available in Earth Search.")
    body = {
        "collections": [COLLECTIONS[source]],
        "intersects": {"type": "Point", "coordinates": [lon, lat]},
        "datetime": f"{start.isoformat()}T00:00:00Z/{(end + timedelta(days=1)).isoformat()}T00:00:00Z",
        "limit": 20,
    }
    if source != "Sentinel-1":
        body["query"] = {"eo:cloud_cover": {"lte": max_cloud}}
    if source == "Landsat-8":
        body["query"]["platform"] = {"eq": "landsat-8"}
    request = Request(
        "https://earth-search.aws.element84.com/v1/search",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urlopen(request, timeout=15) as response:
        features = json.load(response).get("features", [])
    results = []
    for feature in features:
        props = feature.get("properties", {})
        assets = feature.get("assets", {})
        timestamp = props.get("datetime") or props.get("start_datetime")
        if not timestamp:
            continue
        results.append({
            "product_id": feature["id"],
            "satellite_source": source,
            "acquisition_date": timestamp[:10],
            "cloud_cover": props.get("eo:cloud_cover"),
            "spatial_resolution_m": props.get("gsd"),
            "surface_reflectance": source != "Sentinel-1",
            "bands_available": list(assets),
            "preview_url": (assets.get("thumbnail") or assets.get("preview") or {}).get("href"),
            "assets": {name: asset["href"] for name, asset in assets.items() if "href" in asset},
            "provenance": {"collection": feature.get("collection"), "provider": "Element 84 Earth Search"},
        })
    return results
