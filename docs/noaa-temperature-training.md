# NOAA temperature map training

The Climate Forecast page displays the trained manuscript model immediately.
The NOAA option becomes available after training on CFSv2 data.

With the Earth Engine Python API installed and an authorized Earth Engine
project configured for the backend, run from `backend`.

```powershell
python -m scripts.train_noaa_temperature
```

The script extracts daily means of the six-hourly CFSv2 2 m temperature band
at six approximate Kashmir station locations for 2018–2023. It trains on
2018–2021, validates on 2022, and tests on 2023. Model files and evaluation
metrics are written to `backend/storage/noaa_temperature/`. Restart the
backend after retraining to refresh its cached model.

The map shows point estimates at the station locations. CFSv2 has roughly
22 km grid spacing in the Earth Engine collection, so nearby stations may
share a grid cell. The training uses previous daily values as lag features.

Dataset: [NOAA CFSv2](https://developers.google.com/earth-engine/datasets/catalog/NOAA_CFSV2_FOR6H_HARMONIZED).
