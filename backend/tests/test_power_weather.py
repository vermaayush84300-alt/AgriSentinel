from datetime import date
from io import BytesIO
import json
from unittest.mock import patch

from app.api.endpoints.weather import fetch_power_weather


def test_power_weather_aggregates_valid_daily_values():
    payload = {
        "properties": {"parameter": {
            "PRECTOTCORR": {"20240501": 2.5, "20240502": -999, "20240503": 4.0},
            "T2M": {"20240501": 30.0, "20240502": 28.0, "20240503": 32.0},
        }}
    }
    with patch("app.api.endpoints.weather.urlopen", return_value=BytesIO(json.dumps(payload).encode())):
        fetch_power_weather.cache_clear()
        result = fetch_power_weather(18.4, 76.56, date(2024, 5, 30))
    assert result["rain_total_mm"] == 6.5
    assert result["mean_temp_c"] == 31.0
    assert [day["date"] for day in result["days"]] == ["2024-05-01", "2024-05-03"]
    fetch_power_weather.cache_clear()
