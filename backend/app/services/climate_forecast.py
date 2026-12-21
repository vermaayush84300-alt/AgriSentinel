"""Features shared by manuscript climate model training and inference."""
import numpy as np
import pandas as pd

STATIONS = ("SRX", "QAZ", "KOK", "PAH", "GUL", "KUP")
SCENARIOS = ("SSP2-4.5", "SSP5-8.5")
STATION_LOCATIONS = {
    "SRX": ("Srinagar", 34 + 5/60, 74 + 50/60),
    "QAZ": ("Qazigund", 33 + 35/60, 75 + 5/60),
    "KOK": ("Kokernag", 33 + 40/60, 75 + 17/60),
    "PAH": ("Pahalgam", 34 + 2/60, 75 + 20/60),
    "GUL": ("Gulmarg", 34 + 3/60, 74 + 24/60),
    "KUP": ("Kupwara", 34 + 25/60, 74 + 18/60),
}
FEATURES = (
    "rain_lag1", "rain_lag3", "rain_mean7", "temp_lag1", "temp_lag3",
    "temp_mean7", "season_sin", "season_cos", "year_offset", "scenario_code",
    *(f"station_{s}" for s in STATIONS),
)
NOAA_FEATURES = ("temp_lag1", "temp_lag3", "temp_mean7", "season_sin", "season_cos",
                 "year_offset", *(f"station_{s}" for s in STATIONS))


def make_features(series):
    """Build next-day features using only earlier values in each station/scenario."""
    frame = series.sort_values(["scenario", "station", "date"]).copy()
    frame["date"] = pd.to_datetime(frame["date"])
    group = frame.groupby(["scenario", "station"], sort=False)
    for column, prefix in (("rain", "rain"), ("temp", "temp")):
        frame[f"{prefix}_lag1"] = group[column].shift(1)
        frame[f"{prefix}_lag3"] = group[column].shift(3)
        frame[f"{prefix}_mean7"] = group[column].transform(lambda s: s.shift(1).rolling(7).mean())
    prior_date = group["date"].shift(1)
    frame["season_sin"] = np.sin(2 * np.pi * frame.date.dt.day_of_year / 365.25)
    frame["season_cos"] = np.cos(2 * np.pi * frame.date.dt.day_of_year / 365.25)
    frame["year_offset"] = frame.date.dt.year - 2020
    frame["scenario_code"] = (frame.scenario == SCENARIOS[1]).astype(int)
    for station in STATIONS:
        frame[f"station_{station}"] = (frame.station == station).astype(int)
    # Manuscript dates use a no-leap calendar. Exclude gaps in the lag window.
    seven_days_ago = group["date"].shift(7)
    valid = ((frame.date - prior_date).dt.days == 1) & ((frame.date - seven_days_ago).dt.days == 7)
    return frame.loc[valid].dropna(subset=list(FEATURES) + ["rain", "temp"])
