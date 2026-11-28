# AgriSentinel: Datasets & Sensor Specifications

## 1. Supported Earth Observation Sensor Feeds

| Constellation | GEE Collection / Asset | Spatial Resolution | Revisit Period | Primary Spectral Bands & Scaling |
| :--- | :--- | :--- | :--- | :--- |
| **Sentinel-2 MSI** | `COPERNICUS/S2_SR_HARMONIZED` | 10m / 20m | 5 days | B2 (Blue), B3 (Green), B4 (Red), B8 (NIR), B11 (SWIR1), B12 (SWIR2). Divide by 10,000 for BOA Surface Reflectance. |
| **Sentinel-1 SAR** | `COPERNICUS/S1_GRD` | 10m | 6–12 days | C-Band (5.405 GHz) IW VV & VH backscatter (dB). Edge masked `< -30.0 dB`. Multi-temporal seasonal ASC/DESC composites. |
| **Landsat-8 OLI/TIRS** | `LANDSAT/LC08/C02/T1_L2` | 30m (100m Thermal) | 16 days | Optical: `SR_B* * 0.0000275 - 0.2`. Thermal ST_B10: `* 0.00341802 + 149.0 Kelvin`. |
| **Sentinel-3 OLCI** | `COPERNICUS/S3/OLCI` | 300m | 1–2 days | Top-of-Atmosphere Radiance: Oa08 (665nm), Oa06 (620nm), Oa04 (490nm). Scaled by `[0.00876539, 0.0123538, 0.0115198]`. |
| **Cocoa Model 2026a** | `projects/forestdatapartnership/assets/cocoa/model_2026a` | 10m | Annual (2020 vs 2024) | High-resolution agroforestry canopy classification. Evaluated via `selfMask()` with `min: 0.54, max: 1.0`. |
| **NASA SMAP** | `NASA_USDA/SMAP_SM2020` | 9 km | 2–3 days | L-band (1.4 GHz) microwave radiometer surface volumetric soil moisture ($m^3/m^3$) in top 5 cm soil layer. |
| **CHIRPS** | `UCSB-CHG/CHIRPS/DAILY` | 0.05° (~5.3 km) | Daily | Quasi-global infrared precipitation estimates blended with station gauge observations. Expressed as percentage departure from 30-year climatology. |
| **ERA5-Land** | `ECMWF/ERA5_LAND/MONTHLY_BY_HOUR` | 0.1° (~9 km) | Hourly / Monthly | Surface 2m air temperature and land surface skin temperature anomalies ($^\circ\text{C}$). |

---

## 2. Monitored Agricultural Benchmark Sites
1. **West Africa Cocoa Belt (San Pedro, Côte d'Ivoire)**: `Lat: 6.71, Lon: -7.67` — Forest Data Partnership Cocoa agroforestry model (2020 vs 2024).
2. **California Central Valley (Fresno Basin, USA)**: `Lat: 36.74, Lon: -119.78` — Irrigated Mediterranean orchards, vineyards, and maize.
3. **Burgundy Agricultural Plain (France)**: `Lat: 47.3277, Lon: 5.2013` — Multi-temporal Sentinel-1 C-SAR seasonal backscatter benchmarking.
4. **Iberian Cereal Basin (Andalusia, Spain)**: `Lat: 37.38, Lon: -5.98` — Rainfed winter wheat and olive orchards under acute summer water stress.
5. **Punjab Breadbasket (Ludhiana, India)**: `Lat: 30.90, Lon: 75.85` — Intensive wheat-rice rotation with tubewell irrigation and seasonal heat stress.
6. **Kenya Rift Valley (Nakuru, Kenya)**: `Lat: -0.30, Lon: 36.06` — Smallholder rainfed maize, pulses, and tea subject to bimodal precipitation variability.
