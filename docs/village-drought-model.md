# Village drought model

The Village Drought Map uses the supplied `india_drought_training_20000.csv`.
A multi-output Random Forest estimates the six `t+1` drought and severe-drought
indices for Kharif, Rabi and the year. Inputs are coordinates, irrigation share
and historical index columns at lags 0, 1, 2, 3, 5 and 10. Future indices and
demographic columns are excluded from the features.

The split holds out complete one-degree geographic cells. The map defaults to
the test partition and offers validation, training and all records. Dense
viewports are sampled. The year selector refers to the CSV's base year.

Train from the backend directory.

```powershell
python -m scripts.train_village_drought --source "C:\\path\\to\\india_drought_training_20000.csv"
```

Artifacts and metrics are saved under `backend/storage/village_drought/`.
Restart the backend after retraining to clear the prediction cache.

The model estimates the CSV's index definitions. Confirm the meaning of the
time offsets against the source methodology before operational use. Geographic
cells have no buffer, and the model has not been validated on current satellite
observations or crop-stress labels.
