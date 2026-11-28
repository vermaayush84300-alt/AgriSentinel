# AgriSentinel: Research Methodology

## 1. Executive Research Summary
AgriSentinel is an end-to-end remote sensing, computer vision, machine learning, and large language model platform engineered to monitor agricultural drought and vegetative stress. The system translates raw satellite radiance and hydroclimatic anomalies into calibrated decision-support diagnostics without inventing ground truth or conflating spectral stress with confirmed crop pathology.

## 2. Remote Sensing Formulations
Multispectral indices are evaluated across Bottom of Atmosphere (BOA) Surface Reflectance Level-2A products:

### 2.1 Normalized Difference Vegetation Index (NDVI)
$$\text{NDVI} = \frac{\text{NIR} - \text{Red}}{\text{NIR} + \text{Red}} = \frac{B8 - B4}{B8 + B4}$$
- **Physical Principle**: Chlorophyll strongly absorbs Red light (0.66 µm) for photosynthesis, while the spongy mesophyll leaf structure strongly scatters Near-Infrared radiation (0.84 µm).
- **Scale**: $[-1.0, 1.0]$. Healthy dense canopies typically range from $0.60$ to $0.85$.

### 2.2 Normalized Difference Moisture Index (NDMI)
$$\text{NDMI} = \frac{\text{NIR} - \text{SWIR}}{\text{NIR} + \text{SWIR}} = \frac{B8 - B11}{B8 + B11}$$
- **Physical Principle**: Liquid water within foliage leaf tissues strongly absorbs Shortwave Infrared (1.61 µm).
- **Hydrological Lead-Lag Behavior**: During initial soil moisture depletion, stomata close to prevent desiccation. Leaf water tension increases rapidly, causing NDMI to decline **before** significant chlorophyll degradation alters NDVI.

### 2.3 Normalized Difference Water Index (NDWI - McFeeters 1996)
$$\text{NDWI} = \frac{\text{Green} - \text{NIR}}{\text{Green} + \text{NIR}} = \frac{B3 - B8}{B3 + B8}$$
- **Physical Principle**: Differentiates surface open water bodies and waterlogged fields from vegetative land covers.

### 2.4 Enhanced Vegetation Index (EVI)
$$\text{EVI} = 2.5 \times \frac{\text{NIR} - \text{Red}}{\text{NIR} + 6.0 \times \text{Red} - 7.5 \times \text{Blue} + 1.0}$$
- **Physical Principle**: Corrects for canopy background soil reflectance and residual atmospheric aerosol scattering using the Blue band (B2).

---

## 3. Optical Cloud Masking & Data Provenance
Optical observations from Sentinel-2 utilize the **QA60** quality assessment bitmask:
- **Bit 10**: Opaque clouds
- **Bit 11**: Cirrus clouds
Masked pixels are classified as invalid (NaN) rather than artificially zero-valued, preserving unbiased spatial means and histograms.

---

## 4. Machine Learning Classification Baseline
- **Model**: Calibrated Random Forest Ensemble (100 trees, max depth 12).
- **Feature Vector**: $[\text{NDVI}, \text{NDMI}, \text{NDWI}, \text{Red}_{\text{SR}}, \text{NIR}_{\text{SR}}, \text{SWIR}_{\text{SR}}, \Delta \text{Rainfall}_{\%}, \text{SMAP}_{\text{m}^3/\text{m}^3}, \Delta \text{Temp}_{^\circ\text{C}}]$.
- **Target Classes**:
  1. Healthy Vegetation
  2. Moderate Vegetation Stress
  3. High Vegetation Stress
  4. Bare Soil / Fallow
- **Evaluation Strategy**: 75% train / 25% hold-out spatial test partition with macro-averaged precision, recall, F1, and normalized confusion matrices.
