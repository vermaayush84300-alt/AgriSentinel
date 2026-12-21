# Manuscript climate model

The Climate Forecast page serves two locally trained histogram gradient boosting
regressors for next-day precipitation and temperature. The source is
`SSP_Station.xlsx`, using the PREC and TEMP 4.5 and 8.5 sheets for six station
codes. The workbook supplies scenario projections. The units are assumed to be
mm/day and degrees Celsius and should be confirmed against the manuscript.

Training uses 2020–2079, validation uses 2080–2089, and testing uses
2090–2100. Lag features use earlier values from the same station and scenario.
Dates with incomplete seven-day lag windows are excluded. The model is a
scenario emulator and does not predict observed crop stress. No vegetation
indices or stress labels were present in the selected sheets.

Run from `backend` with the extracted workbook in
`data/Drought Manuscript data/`.

```powershell
python -m scripts.train_manuscript_climate
```

The command writes the model, daily series and evaluation metrics to
`backend/storage/manuscript_climate/`. The API and Climate Forecast page use
these files. Each forecast row uses the preceding manuscript values, so a
multi-day display is a series of one-day predictions.

The held-out temperature MAE is 1.110 °C compared with 1.1871 °C for
persistence. Rainfall MAE is 2.2861 compared with 2.2614 for persistence.
These results measure agreement with the supplied scenario series.
