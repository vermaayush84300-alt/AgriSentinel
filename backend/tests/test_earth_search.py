from io import BytesIO
import json
from unittest.mock import patch

import pytest

from app.services.satellite.earth_search import search_earth_search


def test_catalog_results_are_mapped_to_observations():
    payload = {"features": [{
        "id": "example-scene",
        "collection": "sentinel-2-c1-l2a",
        "properties": {"datetime": "2024-06-18T10:00:00Z", "eo:cloud_cover": 4, "gsd": 10},
        "assets": {"thumbnail": {"href": "https://example.com/preview.jpg"}},
    }]}
    with patch("app.services.satellite.earth_search.urlopen", return_value=BytesIO(json.dumps(payload).encode())) as fetch:
        results = search_earth_search(18.4, 76.58, "2024-01-01", "2024-12-31", "Sentinel-2", 20)
    query = json.loads(fetch.call_args.args[0].data)
    assert query["intersects"]["coordinates"] == [76.58, 18.4]
    assert query["query"]["eo:cloud_cover"]["lte"] == 20
    assert results[0]["product_id"] == "example-scene"
    assert results[0]["preview_url"].endswith("preview.jpg")


def test_invalid_interval_is_rejected():
    with pytest.raises(ValueError):
        search_earth_search(18, 76, "2024-12-31", "2024-01-01", "Sentinel-2", 20)
