"""Train on the supplied village CSV using geographically held-out blocks.

Run from backend:
    python -m scripts.train_village_drought --source PATH_TO_CSV
"""
import argparse
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import GroupShuffleSplit
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

from app.services.village_drought import ARTIFACTS, FEATURES, TARGETS, DISPLAY, SERIES


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    args = parser.parse_args()
    columns = list(dict.fromkeys((*DISPLAY, *FEATURES, *TARGETS)))
    data = pd.read_csv(args.source, usecols=columns)
    data = data.dropna(subset=list(FEATURES) + list(TARGETS) + ["X_Coord", "Y_Coord"])
    data = data[data.X_Coord.between(68, 98) & data.Y_Coord.between(6, 38)]
    data = data.reset_index(drop=True)
    # Whole one-degree cells stay in one partition, including repeated villages.
    groups = np.floor(data.X_Coord).astype(int).astype(str) + ":" + np.floor(data.Y_Coord).astype(int).astype(str)
    trainval, test = next(GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42).split(data, groups=groups))
    tr, va = next(GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=43)
                  .split(data.iloc[trainval], groups=groups.iloc[trainval]))
    train, validation = trainval[tr], trainval[va]
    model = RandomForestRegressor(n_estimators=160, max_depth=16, min_samples_leaf=8,
                                  max_features=0.8, random_state=42, n_jobs=2)
    model.fit(data.iloc[train][list(FEATURES)], data.iloc[train][list(TARGETS)])
    metrics = {}
    for label, idx in (("validation", validation), ("test", test)):
        part = data.iloc[idx]
        pred = np.clip(model.predict(part[list(FEATURES)]), 0, 1)
        metrics[label] = {}
        for i, target in enumerate(TARGETS):
            baseline = part[f"{SERIES[i]}_t_0"]
            metrics[label][target] = {
                "mae": round(float(mean_absolute_error(part[target], pred[:, i])), 4),
                "rmse": round(float(mean_squared_error(part[target], pred[:, i]) ** 0.5), 4),
                "r2": round(float(r2_score(part[target], pred[:, i])), 4),
                "persistence_mae": round(float(mean_absolute_error(part[target], baseline)), 4),
            }
    report = {
        "source": "india_drought_training_20000.csv", "model": "Random Forest multi-output regression",
        "split": "Held-out 1-degree geographic cells, 64/16/20 approximate group split",
        "rows": {"train": len(train), "validation": len(validation), "test": len(test)},
        "metrics": metrics, "targets": list(TARGETS),
        "limitations": "Predicts the supplied t+1 indices from historical indices and irrigation. "
                       "Spatial blocks are not buffered. Target timing follows the CSV column names. "
                       "Demographic columns are excluded.",
    }
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "features": list(FEATURES), "targets": list(TARGETS)}, ARTIFACTS / "model.joblib", compress=3)
    # Keep only the columns needed for inference and map display.
    data["partition"] = "train"
    data.loc[validation, "partition"] = "validation"
    data.loc[test, "partition"] = "test"
    data.to_csv(ARTIFACTS / "villages.csv.gz", index=False, compression="gzip")
    (ARTIFACTS / "metrics.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
