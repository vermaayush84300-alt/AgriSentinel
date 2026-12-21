"""Train a next-day scenario emulator from SSP_Station.xlsx.

Run from backend with: python -m scripts.train_manuscript_climate
"""
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from openpyxl import load_workbook
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from threadpoolctl import threadpool_limits

from app.services.climate_forecast import STATIONS, SCENARIOS, FEATURES, make_features

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "data" / "Drought Manuscript data" / "SSP_Station.xlsx"
OUT = ROOT / "backend" / "storage" / "manuscript_climate"


def extract():
    workbook = load_workbook(SOURCE, read_only=True, data_only=True)
    frames = []
    try:
        for suffix, scenario in zip(("4.5", "8.5"), SCENARIOS):
            rain_rows = workbook[f"PREC {suffix}"].iter_rows(min_row=2, max_col=7, values_only=True)
            temp_rows = workbook[f"TEMP {suffix}"].iter_rows(min_row=2, max_col=7, values_only=True)
            rows = []
            for rain, temp in zip(rain_rows, temp_rows, strict=True):
                if rain[0] != temp[0]:
                    raise ValueError("Rain and temperature dates differ")
                for i, station in enumerate(STATIONS, 1):
                    rows.append((rain[0], station, scenario, rain[i], temp[i]))
            frames.append(pd.DataFrame(rows, columns=["date", "station", "scenario", "rain", "temp"]))
    finally:
        workbook.close()
    data = pd.concat(frames, ignore_index=True)
    data["date"] = pd.to_datetime(data.date)
    data[["rain", "temp"]] = data[["rain", "temp"]].apply(pd.to_numeric, errors="coerce").round(4)
    return data.dropna().loc[lambda d: d.rain >= 0]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    data = extract()
    data = data[data.date.dt.year <= 2027].copy()
    frame = make_features(data)
    train = frame[frame.date.dt.year <= 2024]
    validation = frame[frame.date.dt.year == 2025]
    test = frame[frame.date.dt.year.between(2026, 2027)]
    models, metrics = {}, {}
    with threadpool_limits(limits=2):
        for target in ("rain", "temp"):
            model = HistGradientBoostingRegressor(
                max_iter=120, max_leaf_nodes=15, learning_rate=0.08,
                l2_regularization=1.0, random_state=42, early_stopping=False
            )
            model.fit(train[list(FEATURES)], train[target])
            models[target] = model
            metrics[target] = {}
            for name, split in (("validation", validation), ("test", test)):
                pred = model.predict(split[list(FEATURES)])
                if target == "rain":
                    pred = np.maximum(0, pred)
                persistence = split[f"{target}_lag1"]
                metrics[target][name] = {
                    "n": len(split),
                    "mae": round(float(mean_absolute_error(split[target], pred)), 4),
                    "rmse": round(float(mean_squared_error(split[target], pred) ** 0.5), 4),
                    "r2": round(float(r2_score(split[target], pred)), 4),
                    "persistence_mae": round(float(mean_absolute_error(split[target], persistence)), 4),
                }
    report = {
        "source": SOURCE.name, "sheets": ["PREC 4.5", "TEMP 4.5", "PREC 8.5", "TEMP 8.5"],
        "task": "Next-day scenario climate emulation",
        "train_years": "2020-2024", "validation_years": "2025", "test_years": "2026-2027",
        "rows": {"train": len(train), "validation": len(validation), "test": len(test)},
        "stations": list(STATIONS), "scenarios": list(SCENARIOS),
        "metrics": metrics,
        "limitations": "Scenario projections, not observed weather or crop-stress labels. Units assumed mm/day and degrees Celsius from sheet values; verify with manuscript metadata.",
    }
    joblib.dump({"models": models, "features": list(FEATURES)}, OUT / "models.joblib", compress=3)
    data.to_csv(OUT / "daily.csv.gz", index=False, compression="gzip")
    (OUT / "metrics.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
