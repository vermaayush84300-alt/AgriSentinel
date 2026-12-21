import numpy as np
import pandas as pd
from unittest.mock import patch
from fastapi import HTTPException
import pytest

from app.api.endpoints.village_drought import village_points
from app.services.village_drought import FEATURES, TARGETS


def test_future_indices_are_excluded_from_features():
    assert not set(FEATURES) & set(TARGETS)
    assert all("severe" not in name or "drought_index" in name for name in TARGETS)
    assert not any("CASTE" in name or "TRIBE" in name for name in FEATURES)


def test_map_filters_partition_and_target():
    frame = pd.DataFrame([
        {"VIL_NAME": "A", "DISTRICT_NAME": "D", "STATE_NAME": "S", "year": 2011,
         "X_Coord": 75, "Y_Coord": 20, "partition": "test", TARGETS[-2]: 0.4},
        {"VIL_NAME": "B", "DISTRICT_NAME": "D", "STATE_NAME": "S", "year": 2011,
         "X_Coord": 75, "Y_Coord": 20, "partition": "train", TARGETS[-2]: 0.3},
    ])
    predictions = np.full((2, len(TARGETS)), 0.5)
    with patch("app.api.endpoints.village_drought.load_village_predictions", return_value=(frame, predictions, {})):
        result = village_points(TARGETS[-2], 2011, None, "test", 68, 98, 6, 38, 1200)
    assert result["total"] == 1
    assert result["points"][0]["name"] == "A"
    assert result["points"][0]["prediction"] == 0.5


def test_invalid_target_is_rejected():
    with pytest.raises(HTTPException) as error:
        village_points("invalid", 2011, None, "test", 68, 98, 6, 38, 1200)
    assert error.value.status_code == 422
