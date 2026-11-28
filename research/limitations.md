# AgriSentinel: Scientific Limitations & Ethical Guidelines

## 1. Important Scientific Constraints
1. **Decision Support, Not Official Declarations**:
   AgriSentinel produces prototype agricultural drought indicators. These outputs are intended for agronomic research and exploratory decision support; they do not constitute official governmental, ministerial, or insurance drought declarations.

2. **Optical Stress vs. Disease Pathology**:
   Multispectral indices (such as declining NDVI or depressed NDMI) detect spectral and thermal departures from expected canopy vitality. **Under no circumstances should spectral stress alone be interpreted as a confirmed diagnosis of plant disease, viral blight, or fungal infection.** Field-level laboratory assays are required for phytopathological diagnosis.

3. **Multi-Scale Spatial Discrepancies**:
   The system synthesizes high-resolution optical data (Sentinel-2 at 10m) with coarser hydroclimatic products (CHIRPS precipitation at ~5.3 km and SMAP soil moisture at 9 km). Consequently, field-scale microclimates, furrow irrigation, drip lines, or perched water tables may buffer individual parcels against regional drought indicators.

4. **Cloud Masking and Sensor Revisit Intervals**:
   During prolonged cloudy periods in tropical regions (e.g. West African monsoon), optical Sentinel-2 observations are obstructed. While Sentinel-1 SAR penetrates clouds, backscatter is sensitive to surface roughness, soil moisture, and crop geometry simultaneously, requiring careful temporal baseline interpretation.

5. **LLM Anti-Hallucination Guardrails**:
   The integrated AI assistant is constrained to the verified database evidence package. If regional observations or specific satellite passes are unavailable, the system explicitly reports missing data rather than fabricating plausible numbers.
