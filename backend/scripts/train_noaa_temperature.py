"""Extract CFSv2 daily point means from Earth Engine and train a temperature model.

Run from backend after initializing an authorized Earth Engine project:
    python -m scripts.train_noaa_temperature
"""
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error
from threadpoolctl import threadpool_limits

from app.services import climate_forecast as cf
from app.services.satellite import earth_engine_service as ee_service

OUT = Path(__file__).resolve().parents[1] / "storage" / "noaa_temperature"
NOAA_FEATURES = cf.NOAA_FEATURES


def extract():
    if not ee_service.EE_AVAILABLE:
        raise RuntimeError("An authorized Earth Engine project is required.")
    ee = ee_service.ee
    points = ee.FeatureCollection([
        ee.Feature(ee.Geometry.Point([lon, lat]), {"station": code})
        for code, (_, lat, lon) in cf.STATION_LOCATIONS.items()
    ])
    collection = ee.ImageCollection("NOAA/CFSV2/FOR6H_HARMONIZED").select("Temperature_height_above_ground")
    rows = []
    for month in pd.date_range("2018-01-01", "2023-12-01", freq="MS"):
        end = month + pd.offsets.MonthBegin(1)
        start_ee = ee.Date(month.strftime("%Y-%m-%d"))
        days = int((end - month).days)

        def sample_day(offset):
            day = start_ee.advance(offset, "day")
            image = collection.filterDate(day, day.advance(1, "day")).mean().subtract(273.15)
            return image.reduceRegions(points, ee.Reducer.first(), 22264).map(
                lambda f: f.set("date", day.format("YYYY-MM-dd"))
            )

        result = ee.FeatureCollection(ee.List.sequence(0, days - 1).map(sample_day)).flatten().getInfo()
        for feature in result["features"]:
            p = feature["properties"]
            value = p.get("Temperature_height_above_ground")
            if value is not None:
                rows.append({"date": p["date"], "station": p["station"], "temp": value,
                             "scenario": cf.SCENARIOS[0], "rain": 0.0})
        print("Extracted", month.strftime("%Y-%m"), flush=True)
    return pd.DataFrame(rows)


def main():
    data = extract()
    features = cf.make_features(data)
    train = features[features.date.dt.year <= 2021]
    validation = features[features.date.dt.year == 2022]
    test = features[features.date.dt.year == 2023]
    if any(s.empty for s in (train, validation, test)):
        raise ValueError("Incomplete NOAA date coverage; model was not saved.")
    model = HistGradientBoostingRegressor(max_iter=120, max_leaf_nodes=15, random_state=42)
    with threadpool_limits(limits=2):
        model.fit(train[list(NOAA_FEATURES)], train.temp)
        metrics = {}
        for name, split in (("validation", validation), ("test", test)):
            pred = model.predict(split[list(NOAA_FEATURES)])
            metrics[name] = {"n": len(split), "mae_c": float(mean_absolute_error(split.temp, pred)),
                             "rmse_c": float(mean_squared_error(split.temp, pred) ** 0.5),
                             "persistence_mae_c": float(mean_absolute_error(split.temp, split.temp_lag1))}
    OUT.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "features": list(NOAA_FEATURES)}, OUT / "model.joblib", compress=3)
    data.to_csv(OUT / "daily.csv.gz", index=False, compression="gzip")
    (OUT / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
