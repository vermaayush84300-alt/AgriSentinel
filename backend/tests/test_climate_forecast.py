import pandas as pd

from app.services.climate_forecast import make_features


def test_lags_use_only_previous_values():
    data = pd.DataFrame({
        "date": pd.date_range("2020-01-01", periods=10),
        "station": "SRX", "scenario": "SSP2-4.5",
        "rain": list(range(10)), "temp": list(range(20, 30)),
    })
    row = make_features(data).iloc[0]
    assert row["rain_lag1"] == 6
    assert row["rain_mean7"] == 3
    assert row["temp_lag1"] == 26
