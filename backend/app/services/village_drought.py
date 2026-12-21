"""Feature schema for the village drought-index model."""
from pathlib import Path

ARTIFACTS = Path(__file__).resolve().parents[2] / "storage" / "village_drought"
SEASONS = ("kharif", "rabi", "year")
SERIES = tuple(f"{season}_{severity}drought_index" for season in SEASONS for severity in ("", "severe_"))
LAGS = (0, 1, 2, 3, 5, 10)
FEATURES = ("X_Coord", "Y_Coord", "PERC_IRRI_LANDS",
            *(f"{series}_t_{lag}" for series in SERIES for lag in LAGS))
TARGETS = tuple(f"{series}_t+1" for series in SERIES)
DISPLAY = ("VIL_CODE", "VIL_NAME", "DISTRICT_NAME", "STATE_NAME", "year", "X_Coord", "Y_Coord")
