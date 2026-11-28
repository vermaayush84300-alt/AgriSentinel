from typing import Dict, Any, Optional

class DroughtAssessmentService:
    """
    Transparent Environmental Indicator Drought Assessment Engine.
    Combines:
    - CHIRPS Precipitation Anomaly (Rainfall deficit)
    - NASA SMAP Soil Moisture (Volumetric water content m3/m3)
    - Vegetation Condition Index (VCI / NDVI seasonal departure)
    - ERA5-Land Land Surface Temperature (LST) anomaly
    
    IMPORTANT SCIENTIFIC NOTICE:
    Outputs represent a prototype agricultural drought indicator assessment for decision support.
    It does NOT constitute an official government or meteorological drought declaration.
    """

    DEFAULT_WEIGHTS = {
        "rainfall": 0.35,
        "soil_moisture": 0.30,
        "vegetation": 0.25,
        "temperature": 0.10
    }

    @classmethod
    def evaluate(
        cls,
        rainfall_anomaly_pct: Optional[float],
        soil_moisture_m3m3: Optional[float],
        ndvi_current: Optional[float],
        ndvi_historical_baseline: float = 0.65,
        temp_anomaly_c: Optional[float] = None,
        custom_weights: Optional[Dict[str, float]] = None
    ) -> Dict[str, Any]:
        """
        Calculates composite drought index (CDI: 0.0 to 1.0) and determines category.
        0.0 = completely normal / wet
        1.0 = extreme multi-factor deficit
        """
        weights = custom_weights or cls.DEFAULT_WEIGHTS
        data_availability = {
            "rainfall_anomaly": rainfall_anomaly_pct is not None,
            "soil_moisture": soil_moisture_m3m3 is not None,
            "vegetation_index": ndvi_current is not None,
            "temperature_anomaly": temp_anomaly_c is not None
        }

        # Check sufficiency: if fewer than 2 primary indicators are available, categorize as Insufficient Data
        primary_available = sum([
            data_availability["rainfall_anomaly"],
            data_availability["soil_moisture"],
            data_availability["vegetation_index"]
        ])

        if primary_available < 2:
            return {
                "category": "Insufficient Data",
                "composite_drought_index": 0.0,
                "confidence": "Low",
                "data_availability": data_availability,
                "weights_used": weights,
                "sub_indices": {},
                "scientific_explanation": "Fewer than 2 primary environmental indicators were available for this observation period. Reliable drought assessment cannot be performed without adequate observational data.",
                "limitations": "Missing critical satellite or hydroclimatic layers (e.g. cloud cover obstruction or sensor coverage gap)."
            }

        # Compute normalized deficit sub-scores [0.0 = Normal, 1.0 = Severe Deficit]
        sub_scores = {}
        active_weights = {}

        # 1. Rainfall Deficit Score:
        # Anomaly > 0% -> 0.0
        # Anomaly -10% -> 0.25
        # Anomaly -30% -> 0.65
        # Anomaly <= -50% -> 1.0
        if rainfall_anomaly_pct is not None:
            if rainfall_anomaly_pct >= 0:
                rain_score = 0.0
            elif rainfall_anomaly_pct >= -20:
                rain_score = abs(rainfall_anomaly_pct) / 40.0
            elif rainfall_anomaly_pct >= -40:
                rain_score = 0.50 + (abs(rainfall_anomaly_pct) - 20) / 40.0
            else:
                rain_score = min(1.0, 0.75 + (abs(rainfall_anomaly_pct) - 40) / 40.0)
            sub_scores["rainfall_deficit"] = round(float(rain_score), 3)
            active_weights["rainfall"] = weights.get("rainfall", 0.35)

        # 2. Soil Moisture Deficit Score:
        # SMAP volumetric moisture (m3/m3) in top 5cm.
        # > 0.30 m3/m3: Saturated / abundant -> 0.0
        # 0.20 - 0.30: Favorable -> 0.1 - 0.3
        # 0.12 - 0.20: Stress threshold -> 0.4 - 0.7
        # < 0.10: Wilting point -> 0.85 - 1.0
        if soil_moisture_m3m3 is not None:
            if soil_moisture_m3m3 >= 0.28:
                sm_score = 0.0
            elif soil_moisture_m3m3 >= 0.18:
                sm_score = (0.28 - soil_moisture_m3m3) / (0.28 - 0.18) * 0.45
            elif soil_moisture_m3m3 >= 0.10:
                sm_score = 0.45 + (0.18 - soil_moisture_m3m3) / (0.18 - 0.10) * 0.40
            else:
                sm_score = min(1.0, 0.85 + (0.10 - soil_moisture_m3m3) * 1.5)
            sub_scores["soil_moisture_deficit"] = round(float(sm_score), 3)
            active_weights["soil_moisture"] = weights.get("soil_moisture", 0.30)

        # 3. Vegetation Anomaly Score (VCI comparison):
        # Ratio of current NDVI to historical baseline
        if ndvi_current is not None:
            ratio = ndvi_current / max(0.1, ndvi_historical_baseline)
            if ratio >= 0.95:
                veg_score = 0.0
            elif ratio >= 0.80:
                veg_score = (0.95 - ratio) / 0.15 * 0.40
            elif ratio >= 0.65:
                veg_score = 0.40 + (0.80 - ratio) / 0.15 * 0.40
            else:
                veg_score = min(1.0, 0.80 + (0.65 - ratio) * 1.0)
            sub_scores["vegetation_anomaly"] = round(float(veg_score), 3)
            active_weights["vegetation"] = weights.get("vegetation", 0.25)

        # 4. Temperature Stress Score:
        # Temperature anomaly > +1.5C elevates evapotranspiration
        if temp_anomaly_c is not None:
            if temp_anomaly_c <= 0:
                temp_score = 0.0
            elif temp_anomaly_c <= 2.0:
                temp_score = temp_anomaly_c / 4.0
            else:
                temp_score = min(1.0, 0.50 + (temp_anomaly_c - 2.0) / 4.0)
            sub_scores["temperature_stress"] = round(float(temp_score), 3)
            active_weights["temperature"] = weights.get("temperature", 0.10)

        # Normalize active weights so they sum to 1.0
        total_weight = sum(active_weights.values())
        if total_weight > 0:
            norm_weights = {k: v / total_weight for k, v in active_weights.items()}
        else:
            norm_weights = {}

        # Calculate composite score
        cdi = 0.0
        for k, v in sub_scores.items():
            weight_key = "rainfall" if "rainfall" in k else ("soil_moisture" if "soil" in k else ("vegetation" if "veg" in k else "temperature"))
            cdi += v * norm_weights.get(weight_key, 0.0)

        cdi = round(float(cdi), 3)

        # Determine transparent category
        if cdi < 0.25:
            category = "Normal Indicators"
            explanation = "Precipitation and soil moisture levels remain within historical seasonal norms. Canopies exhibit healthy greenness without anomalous water tension."
        elif cdi < 0.45:
            category = "Watch"
            explanation = "Early indicators show moderate soil moisture depletion or subtle precipitation deficits. Active monitoring recommended across upcoming satellite passes."
        elif cdi < 0.70:
            category = "Moderate Concern"
            explanation = "Noticeable persistent rainfall deficit combined with reduced canopy moisture (NDMI) and surface soil moisture depletion. Agricultural water stress is probable in unirrigated zones."
        else:
            category = "High Concern"
            explanation = "Severe multi-factor indicators: substantial rainfall deficit (>35%), critical soil moisture depletion (<0.14 m3/m3), and marked decline in vegetation indices (NDVI/NDMI). Urgent ground verification advised."

        confidence = "High" if len(active_weights) == 4 else ("Moderate" if len(active_weights) == 3 else "Fair")

        return {
            "category": category,
            "composite_drought_index": cdi,
            "confidence": confidence,
            "data_availability": data_availability,
            "weights_used": norm_weights,
            "sub_indices": sub_scores,
            "scientific_explanation": explanation,
            "limitations": "Model reflects remote sensing and model reanalysis signals. Local irrigation, soil texture variations, and microclimates may moderate field-level impacts."
        }

drought_service = DroughtAssessmentService()
