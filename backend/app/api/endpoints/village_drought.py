from functools import lru_cache
import json

import joblib
import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, Query
from threadpoolctl import threadpool_limits

from app.services.village_drought import ARTIFACTS, FEATURES, TARGETS

router = APIRouter()


@lru_cache(maxsize=1)
def load_village_predictions():
    bundle = joblib.load(ARTIFACTS / "model.joblib")
    if bundle["features"] != list(FEATURES) or bundle["targets"] != list(TARGETS):
        raise ValueError("Village model schema mismatch")
    data = pd.read_csv(ARTIFACTS / "villages.csv.gz")
    with threadpool_limits(limits=2):
        predictions = np.clip(bundle["model"].predict(data[list(FEATURES)]), 0, 1)
    metrics = json.loads((ARTIFACTS / "metrics.json").read_text(encoding="utf-8"))
    return data, predictions, metrics


@router.get("/village-drought/model")
def village_model():
    try:
        data, _, metrics = load_village_predictions()
    except (OSError, ValueError):
        raise HTTPException(status_code=503, detail="Train the village drought model first.")
    return {"metrics": metrics, "states": sorted(data.STATE_NAME.unique().tolist()),
            "years": sorted(int(y) for y in data.year.unique()), "targets": list(TARGETS)}


@router.get("/village-drought/points")
def village_points(
    target: str = TARGETS[-2], year: int = 2011, state: str | None = None, partition: str = "test",
    west: float = Query(default=68, ge=-180, le=180),
    east: float = Query(default=98, ge=-180, le=180),
    south: float = Query(default=6, ge=-90, le=90),
    north: float = Query(default=38, ge=-90, le=90),
    limit: int = Query(default=1200, ge=1, le=2000),
):
    if target not in TARGETS or partition not in ("train", "validation", "test", "all") or west > east or south > north:
        raise HTTPException(status_code=422, detail="Invalid target or map bounds.")
    try:
        data, predictions, _ = load_village_predictions()
    except (OSError, ValueError):
        raise HTTPException(status_code=503, detail="Train the village drought model first.")
    mask = (data.year == year) & data.X_Coord.between(west, east) & data.Y_Coord.between(south, north)
    if partition != "all":
        mask &= data.partition == partition
    if state:
        mask &= data.STATE_NAME == state
    indices = data.index[mask]
    total = len(indices)
    if total > limit:
        indices = pd.Series(indices).sample(n=limit, random_state=42).to_numpy()
    target_index = TARGETS.index(target)
    points = []
    for i in indices:
        row = data.loc[i]
        points.append({"id": int(i), "name": str(row.VIL_NAME), "district": str(row.DISTRICT_NAME),
                       "state": str(row.STATE_NAME), "latitude": float(row.Y_Coord),
                       "longitude": float(row.X_Coord), "prediction": round(float(predictions[i, target_index]), 4),
                       "reference": round(float(row[target]), 4), "partition": row.partition})
    return {"points": points, "total": total, "shown": len(points), "target": target, "year": year}
