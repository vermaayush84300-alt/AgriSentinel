import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database.session import engine, SessionLocal, Base
from app.api.api import api_router
from app.models.all_models import Region, SatelliteObservation, VegetationAnalysis, CropStressPrediction, DroughtAssessment

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agrivision")

INDIA_REGIONS_DATA = [
    # 1. Maharashtra - Marathwada Drought Belt
    {
        "name": "Marathwada Agricultural Drought Belt (Latur & Jalna)",
        "country": "India",
        "state": "Maharashtra",
        "district": "Latur",
        "zone": "Semi-Arid Agro-Climatic Zone",
        "crop_type": "Soybean, Pigeon Pea (Tur), Cotton",
        "category": "Drought Prone",
        "forest_cover_pct": 8.5,
        "latitude": 18.4088,
        "longitude": 76.5604,
        "area_sqkm": 7150.0,
        "bounding_box": [76.20, 18.15, 77.05, 18.75],
        "ndvi": 0.38,
        "ndmi": 0.12,
        "rainfall_anomaly": -34.5,
        "soil_moisture": 0.13,
        "drought_category": "High Concern",
        "composite_drought_index": 0.72
    },
    # 2. Maharashtra - Vidarbha Rainfed Cotton Belt
    {
        "name": "Vidarbha Rainfed Cotton Basin (Yavatmal)",
        "country": "India",
        "state": "Maharashtra",
        "district": "Yavatmal",
        "zone": "Eastern Vidarbha Plateau",
        "crop_type": "Rainfed Cotton, Soybean, Pulses",
        "category": "Drought Prone",
        "forest_cover_pct": 19.2,
        "latitude": 20.3888,
        "longitude": 78.1204,
        "area_sqkm": 6800.0,
        "bounding_box": [77.75, 20.10, 78.60, 20.70],
        "ndvi": 0.42,
        "ndmi": 0.15,
        "rainfall_anomaly": -28.0,
        "soil_moisture": 0.16,
        "drought_category": "Moderate Concern",
        "composite_drought_index": 0.59
    },
    # 3. Maharashtra - Western Ghats Forest
    {
        "name": "Western Ghats Sahyadri Forest Reserve (Mahabaleshwar)",
        "country": "India",
        "state": "Maharashtra",
        "district": "Satara",
        "zone": "Western Ghats Humid Zone",
        "crop_type": "Tropical Semi-Evergreen & Montane Forests",
        "category": "Forest Reserve",
        "forest_cover_pct": 82.5,
        "latitude": 17.9237,
        "longitude": 73.6586,
        "area_sqkm": 1420.0,
        "bounding_box": [73.40, 17.70, 73.95, 18.15],
        "ndvi": 0.78,
        "ndmi": 0.44,
        "rainfall_anomaly": 8.5,
        "soil_moisture": 0.32,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.12
    },
    # 4. Punjab - Central Agricultural Belt
    {
        "name": "Punjab Central Breadbasket (Ludhiana & Patiala)",
        "country": "India",
        "state": "Punjab",
        "district": "Ludhiana",
        "zone": "Trans-Gangetic Plain",
        "crop_type": "Wheat-Rice Intensive Rotation, Maize",
        "category": "Agricultural",
        "forest_cover_pct": 3.6,
        "latitude": 30.9010,
        "longitude": 75.8573,
        "area_sqkm": 3760.0,
        "bounding_box": [75.50, 30.65, 76.25, 31.15],
        "ndvi": 0.71,
        "ndmi": 0.38,
        "rainfall_anomaly": 2.4,
        "soil_moisture": 0.29,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.16
    },
    # 5. Haryana - Karnal Agricultural Plains
    {
        "name": "Karnal Basmati & Grain Agro-Zone",
        "country": "India",
        "state": "Haryana",
        "district": "Karnal",
        "zone": "Indo-Gangetic Alluvial Plain",
        "crop_type": "Basmati Paddy, Wheat, Mustard, Sugarcane",
        "category": "Agricultural",
        "forest_cover_pct": 4.1,
        "latitude": 29.6857,
        "longitude": 76.9905,
        "area_sqkm": 2520.0,
        "bounding_box": [76.70, 29.45, 77.25, 29.90],
        "ndvi": 0.68,
        "ndmi": 0.35,
        "rainfall_anomaly": -3.2,
        "soil_moisture": 0.27,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.19
    },
    # 6. Rajasthan - Thar Arid Drought Zone
    {
        "name": "Thar Arid Agricultural & Grazing Basin (Jodhpur & Barmer)",
        "country": "India",
        "state": "Rajasthan",
        "district": "Jodhpur",
        "zone": "Western Arid Agro-Zone",
        "crop_type": "Pearl Millet (Bajra), Cluster Bean (Guar), Moong",
        "category": "Drought Prone",
        "forest_cover_pct": 2.4,
        "latitude": 26.2389,
        "longitude": 73.0243,
        "area_sqkm": 12800.0,
        "bounding_box": [72.40, 25.75, 73.65, 26.70],
        "ndvi": 0.28,
        "ndmi": 0.06,
        "rainfall_anomaly": -46.2,
        "soil_moisture": 0.09,
        "drought_category": "High Concern",
        "composite_drought_index": 0.81
    },
    # 7. Rajasthan - Aravalli Forest Reserve
    {
        "name": "Aravalli Dry Deciduous Forest Reserve (Sariska & Udaipur)",
        "country": "India",
        "state": "Rajasthan",
        "district": "Udaipur",
        "zone": "Sub-Humid Southern Aravalli Zone",
        "crop_type": "Anogeissus Dry Forest & Mixed Acacia Scrub",
        "category": "Forest Reserve",
        "forest_cover_pct": 64.0,
        "latitude": 24.5854,
        "longitude": 73.7125,
        "area_sqkm": 2100.0,
        "bounding_box": [73.35, 24.30, 74.05, 24.85],
        "ndvi": 0.52,
        "ndmi": 0.22,
        "rainfall_anomaly": -14.0,
        "soil_moisture": 0.18,
        "drought_category": "Watch",
        "composite_drought_index": 0.38
    },
    # 8. Karnataka - North Karnataka Drought Tract
    {
        "name": "North Karnataka Dryland Drought Tract (Raichur & Bellary)",
        "country": "India",
        "state": "Karnataka",
        "district": "Raichur",
        "zone": "North-Eastern Dry Agro-Zone",
        "crop_type": "Sorghum (Jowar), Sunflower, Cotton, Pulses",
        "category": "Drought Prone",
        "forest_cover_pct": 5.8,
        "latitude": 16.2076,
        "longitude": 77.3463,
        "area_sqkm": 6840.0,
        "bounding_box": [76.90, 15.85, 77.75, 16.55],
        "ndvi": 0.36,
        "ndmi": 0.11,
        "rainfall_anomaly": -38.0,
        "soil_moisture": 0.12,
        "drought_category": "High Concern",
        "composite_drought_index": 0.74
    },
    # 9. Karnataka - Coorg Rainforest & Coffee
    {
        "name": "Coorg (Kodagu) Rainforest & Coffee Agroforestry",
        "country": "India",
        "state": "Karnataka",
        "district": "Kodagu",
        "zone": "Western Ghats High Rainfall Zone",
        "crop_type": "Arabica/Robusta Coffee, Black Pepper, Shola Forest",
        "category": "Forest Reserve",
        "forest_cover_pct": 79.2,
        "latitude": 12.4244,
        "longitude": 75.7382,
        "area_sqkm": 4100.0,
        "bounding_box": [75.40, 12.10, 76.10, 12.75],
        "ndvi": 0.81,
        "ndmi": 0.48,
        "rainfall_anomaly": 11.2,
        "soil_moisture": 0.35,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.10
    },
    # 10. Madhya Pradesh - Malwa Plateau
    {
        "name": "Malwa Plateau Agro-Climatic Zone (Ujjain & Indore)",
        "country": "India",
        "state": "Madhya Pradesh",
        "district": "Ujjain",
        "zone": "Western Malwa Plateau",
        "crop_type": "Black Soil Soybean, Chickpea (Gram), Wheat",
        "category": "Agricultural",
        "forest_cover_pct": 11.4,
        "latitude": 23.1765,
        "longitude": 75.7885,
        "area_sqkm": 6090.0,
        "bounding_box": [75.40, 22.85, 76.20, 23.50],
        "ndvi": 0.62,
        "ndmi": 0.31,
        "rainfall_anomaly": 1.8,
        "soil_moisture": 0.26,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.20
    },
    # 11. Madhya Pradesh - Kanha Satpura Forest
    {
        "name": "Kanha-Satpura Central Indian Sal & Teak Forest Corridor",
        "country": "India",
        "state": "Madhya Pradesh",
        "district": "Mandla",
        "zone": "Central Highlands Forest Reserve",
        "crop_type": "Moist Peninsular Shorea robusta (Sal) & Tectona grandis (Teak)",
        "category": "Forest Reserve",
        "forest_cover_pct": 86.4,
        "latitude": 22.3345,
        "longitude": 80.6115,
        "area_sqkm": 3950.0,
        "bounding_box": [80.20, 22.00, 81.05, 22.65],
        "ndvi": 0.76,
        "ndmi": 0.42,
        "rainfall_anomaly": 6.0,
        "soil_moisture": 0.31,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.14
    },
    # 12. Uttar Pradesh - Bundelkhand Drought Zone
    {
        "name": "Bundelkhand Semi-Arid Drought Basin (Jhansi & Mahoba)",
        "country": "India",
        "state": "Uttar Pradesh",
        "district": "Jhansi",
        "zone": "Bundelkhand Agro-Climatic Zone",
        "crop_type": "Pulses (Bengal Gram), Mustard, Sesame, Wheat",
        "category": "Drought Prone",
        "forest_cover_pct": 7.2,
        "latitude": 25.4484,
        "longitude": 78.5685,
        "area_sqkm": 5020.0,
        "bounding_box": [78.15, 25.10, 78.95, 25.80],
        "ndvi": 0.39,
        "ndmi": 0.13,
        "rainfall_anomaly": -31.5,
        "soil_moisture": 0.14,
        "drought_category": "Moderate Concern",
        "composite_drought_index": 0.65
    },
    # 13. Uttar Pradesh - Gangetic Plain
    {
        "name": "Gangetic Alluvial Agricultural Plain (Gorakhpur)",
        "country": "India",
        "state": "Uttar Pradesh",
        "district": "Gorakhpur",
        "zone": "North-Eastern Alluvial Plain",
        "crop_type": "Sugarcane, Kharif Paddy, Wheat, Vegetables",
        "category": "Agricultural",
        "forest_cover_pct": 4.8,
        "latitude": 26.7606,
        "longitude": 83.3732,
        "area_sqkm": 3320.0,
        "bounding_box": [83.05, 26.45, 83.70, 27.05],
        "ndvi": 0.66,
        "ndmi": 0.34,
        "rainfall_anomaly": 3.8,
        "soil_moisture": 0.28,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.18
    },
    # 14. Gujarat - Saurashtra Groundnut & Cotton Drought Zone
    {
        "name": "Saurashtra Groundnut & Cotton Drought Belt (Rajkot & Amreli)",
        "country": "India",
        "state": "Gujarat",
        "district": "Rajkot",
        "zone": "North Saurashtra Agro-Zone",
        "crop_type": "Groundnut, Bt Cotton, Cumin, Castor",
        "category": "Drought Prone",
        "forest_cover_pct": 6.5,
        "latitude": 22.3039,
        "longitude": 70.8022,
        "area_sqkm": 7550.0,
        "bounding_box": [70.30, 21.90, 71.25, 22.70],
        "ndvi": 0.43,
        "ndmi": 0.16,
        "rainfall_anomaly": -22.0,
        "soil_moisture": 0.17,
        "drought_category": "Moderate Concern",
        "composite_drought_index": 0.54
    },
    # 15. Gujarat - Gir Forest Reserve
    {
        "name": "Gir National Forest & Dry Deciduous Lion Sanctuary",
        "country": "India",
        "state": "Gujarat",
        "district": "Junagadh",
        "zone": "Kathiawar-Gir Dry Deciduous Forest",
        "crop_type": "Dry Teak Forest, Acacia Zizyphus Scrub",
        "category": "Forest Reserve",
        "forest_cover_pct": 68.2,
        "latitude": 21.1245,
        "longitude": 70.8242,
        "area_sqkm": 1412.0,
        "bounding_box": [70.50, 20.90, 71.15, 21.35],
        "ndvi": 0.58,
        "ndmi": 0.24,
        "rainfall_anomaly": -8.5,
        "soil_moisture": 0.21,
        "drought_category": "Watch",
        "composite_drought_index": 0.31
    },
    # 16. Andhra Pradesh - Rayalaseema Chronic Arid Drought Tract
    {
        "name": "Rayalaseema Chronic Arid Drought Tract (Anantapur)",
        "country": "India",
        "state": "Andhra Pradesh",
        "district": "Anantapur",
        "zone": "Scarce Rainfall Agro-Zone",
        "crop_type": "Rainfed Groundnut, Pigeonpea, Sweet Orange",
        "category": "Drought Prone",
        "forest_cover_pct": 2.9,
        "latitude": 14.6819,
        "longitude": 77.6006,
        "area_sqkm": 10200.0,
        "bounding_box": [77.10, 14.20, 78.10, 15.15],
        "ndvi": 0.31,
        "ndmi": 0.08,
        "rainfall_anomaly": -44.0,
        "soil_moisture": 0.10,
        "drought_category": "High Concern",
        "composite_drought_index": 0.79
    },
    # 17. Telangana - Palamuru Drought Basin
    {
        "name": "Palamuru Semi-Arid Agricultural Basin (Mahabubnagar)",
        "country": "India",
        "state": "Telangana",
        "district": "Mahabubnagar",
        "zone": "Southern Telangana Agro-Zone",
        "crop_type": "Rainfed Cotton, Red Gram, Castor, Maize",
        "category": "Drought Prone",
        "forest_cover_pct": 9.2,
        "latitude": 16.7488,
        "longitude": 77.9856,
        "area_sqkm": 5280.0,
        "bounding_box": [77.60, 16.40, 78.35, 17.10],
        "ndvi": 0.44,
        "ndmi": 0.18,
        "rainfall_anomaly": -19.5,
        "soil_moisture": 0.18,
        "drought_category": "Watch",
        "composite_drought_index": 0.44
    },
    # 18. Tamil Nadu - Cauvery Delta
    {
        "name": "Cauvery Delta Rice Bowl (Thanjavur & Tiruvarur)",
        "country": "India",
        "state": "Tamil Nadu",
        "district": "Thanjavur",
        "zone": "Cauvery Delta Agro-Zone",
        "crop_type": "Irrigated Rice (Kuruvai & Samba), Black Gram, Banana",
        "category": "Agricultural",
        "forest_cover_pct": 3.8,
        "latitude": 10.7870,
        "longitude": 79.1378,
        "area_sqkm": 3410.0,
        "bounding_box": [78.85, 10.45, 79.45, 11.10],
        "ndvi": 0.69,
        "ndmi": 0.36,
        "rainfall_anomaly": 4.1,
        "soil_moisture": 0.29,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.17
    },
    # 19. Tamil Nadu - Nilgiris Cloud Forest
    {
        "name": "Nilgiris Montane Cloud Forest & Shola Reserve (Ooty)",
        "country": "India",
        "state": "Tamil Nadu",
        "district": "Nilgiris",
        "zone": "High Altitude Shola Ecosystem",
        "crop_type": "Montane Evergreen Shola, Tea Plantations, Eucalyptus",
        "category": "Forest Reserve",
        "forest_cover_pct": 74.8,
        "latitude": 11.4102,
        "longitude": 76.6950,
        "area_sqkm": 2550.0,
        "bounding_box": [76.40, 11.15, 77.00, 11.65],
        "ndvi": 0.79,
        "ndmi": 0.45,
        "rainfall_anomaly": 9.5,
        "soil_moisture": 0.33,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.11
    },
    # 20. Kerala - Wayanad Western Ghats Rainforest
    {
        "name": "Wayanad Western Ghats Rainforest & Spice Belt",
        "country": "India",
        "state": "Kerala",
        "district": "Wayanad",
        "zone": "High Range Humid Agro-Forest Zone",
        "crop_type": "Tropical Evergreen Forests, Cardamom, Black Pepper, Tea",
        "category": "Forest Reserve",
        "forest_cover_pct": 83.2,
        "latitude": 11.6854,
        "longitude": 76.1320,
        "area_sqkm": 2130.0,
        "bounding_box": [75.85, 11.40, 76.40, 11.95],
        "ndvi": 0.82,
        "ndmi": 0.49,
        "rainfall_anomaly": 14.5,
        "soil_moisture": 0.36,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.08
    },
    # 21. West Bengal - Sundarbans Mangrove Reserve
    {
        "name": "Sundarbans Biosphere Mangrove Reserve",
        "country": "India",
        "state": "West Bengal",
        "district": "South 24 Parganas",
        "zone": "Coastal Mangrove Halophyte Ecosystem",
        "crop_type": "Tidal Halophyte Mangroves (Heritiera fomes), Coastal Saline Paddy",
        "category": "Forest Reserve",
        "forest_cover_pct": 91.0,
        "latitude": 21.9497,
        "longitude": 88.8998,
        "area_sqkm": 4260.0,
        "bounding_box": [88.50, 21.60, 89.25, 22.30],
        "ndvi": 0.74,
        "ndmi": 0.46,
        "rainfall_anomaly": 7.2,
        "soil_moisture": 0.38,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.13
    },
    # 22. Odisha - KBK Drought Corridor
    {
        "name": "KBK Rainfed Drought Corridor (Kalahandi & Balangir)",
        "country": "India",
        "state": "Odisha",
        "district": "Kalahandi",
        "zone": "Western Undulating Agro-Zone",
        "crop_type": "Rainfed Upland Paddy, Cotton, Pulses, Millets",
        "category": "Drought Prone",
        "forest_cover_pct": 28.5,
        "latitude": 19.9137,
        "longitude": 83.1649,
        "area_sqkm": 7920.0,
        "bounding_box": [82.70, 19.45, 83.60, 20.35],
        "ndvi": 0.41,
        "ndmi": 0.15,
        "rainfall_anomaly": -29.0,
        "soil_moisture": 0.15,
        "drought_category": "Moderate Concern",
        "composite_drought_index": 0.61
    },
    # 23. Assam - Kaziranga & Upper Brahmaputra Forest
    {
        "name": "Kaziranga & Upper Brahmaputra Wet Forest Reserve",
        "country": "India",
        "state": "Assam",
        "district": "Golaghat",
        "zone": "Brahmaputra Alluvial & Forest Plain",
        "crop_type": "Tropical Semi-Evergreen Forest, Riverine Grassland, Tea",
        "category": "Forest Reserve",
        "forest_cover_pct": 85.0,
        "latitude": 26.5775,
        "longitude": 93.1711,
        "area_sqkm": 3720.0,
        "bounding_box": [92.80, 26.30, 93.65, 26.85],
        "ndvi": 0.84,
        "ndmi": 0.51,
        "rainfall_anomaly": 16.0,
        "soil_moisture": 0.37,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.07
    },
    # 24. Himachal Pradesh - Temperate Forest & Orchards
    {
        "name": "Kullu & Shimla Temperate Pine & Deodar Forest Belt",
        "country": "India",
        "state": "Himachal Pradesh",
        "district": "Kullu",
        "zone": "Western Himalayan Temperate Forest",
        "crop_type": "Cedrus deodara & Pinus wallichiana, Apple Orchards",
        "category": "Forest Reserve",
        "forest_cover_pct": 72.0,
        "latitude": 31.9579,
        "longitude": 77.1095,
        "area_sqkm": 5500.0,
        "bounding_box": [76.75, 31.60, 77.50, 32.30],
        "ndvi": 0.73,
        "ndmi": 0.41,
        "rainfall_anomaly": 5.5,
        "soil_moisture": 0.28,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.15
    },
    # 25. Chhattisgarh - Bastar Dense Forest Reserve
    {
        "name": "Bastar Dandakaranya Dense Sal Forest Ecosystem",
        "country": "India",
        "state": "Chhattisgarh",
        "district": "Bastar",
        "zone": "Dandakaranya Forest Plateau",
        "crop_type": "Moist Tropical Shorea robusta (Sal) & Forest Produce (Minor TFP)",
        "category": "Forest Reserve",
        "forest_cover_pct": 84.6,
        "latitude": 19.0744,
        "longitude": 82.0308,
        "area_sqkm": 8750.0,
        "bounding_box": [81.50, 18.60, 82.55, 19.50],
        "ndvi": 0.78,
        "ndmi": 0.43,
        "rainfall_anomaly": 8.0,
        "soil_moisture": 0.32,
        "drought_category": "Normal Indicators",
        "composite_drought_index": 0.12
    }
]

def generate_temporal_image_series(region_name: str, base_ndvi: float):
    """
    Builds the temporal sequence of Sentinel-2 before/after passes
    matching the user's reference UI (e.g. 20/04/2024, 21/04/2024, 06/05/2024...).
    """
    passes = [
        {
            "id": "pass-1",
            "date": "20/04/2024",
            "event_label": "Pre-Monsoon Dry Baseline",
            "min_ndvi": round(max(0.08, base_ndvi - 0.24), 2),
            "mean_ndvi": round(max(0.12, base_ndvi - 0.08), 2),
            "max_ndvi": round(min(0.92, base_ndvi + 0.16), 2),
            "cloud_cover": 1.2,
            "status": "Verified L2A",
            "weather": { "temp_c": 36, "condition": "Dry Heat", "humidity_pct": 28, "wind_kmh": 14.5, "rainfall_mm": 0.0 }
        },
        {
            "id": "pass-2",
            "date": "21/04/2024",
            "event_label": "Drought / Stress Event Pass",
            "min_ndvi": round(max(0.06, base_ndvi - 0.28), 2),
            "mean_ndvi": round(max(0.10, base_ndvi - 0.12), 2),
            "max_ndvi": round(min(0.88, base_ndvi + 0.12), 2),
            "cloud_cover": 0.8,
            "status": "Verified L2A",
            "weather": { "temp_c": 38, "condition": "Extreme Dry Heat", "humidity_pct": 22, "wind_kmh": 18.2, "rainfall_mm": 0.0 }
        },
        {
            "id": "pass-3",
            "date": "06/05/2024",
            "event_label": "Pre-Kharif Sowing Window",
            "min_ndvi": round(max(0.10, base_ndvi - 0.20), 2),
            "mean_ndvi": round(base_ndvi, 2),
            "max_ndvi": round(min(0.90, base_ndvi + 0.18), 2),
            "cloud_cover": 3.4,
            "status": "Verified L2A",
            "weather": { "temp_c": 34, "condition": "Partly Cloudy", "humidity_pct": 42, "wind_kmh": 12.0, "rainfall_mm": 4.5 }
        },
        {
            "id": "pass-4",
            "date": "22/06/2024",
            "event_label": "Early Monsoon Sowing",
            "min_ndvi": round(max(0.14, base_ndvi - 0.12), 2),
            "mean_ndvi": round(min(0.85, base_ndvi + 0.08), 2),
            "max_ndvi": round(min(0.94, base_ndvi + 0.22), 2),
            "cloud_cover": 7.8,
            "status": "Cloud Masked QA60",
            "weather": { "temp_c": 28, "condition": "Monsoon Showers", "humidity_pct": 78, "wind_kmh": 19.5, "rainfall_mm": 38.0 }
        },
        {
            "id": "pass-5",
            "date": "15/08/2024",
            "event_label": "Peak Vegetative Canopy",
            "min_ndvi": round(max(0.22, base_ndvi), 2),
            "mean_ndvi": round(min(0.88, base_ndvi + 0.15), 2),
            "max_ndvi": round(min(0.96, base_ndvi + 0.26), 2),
            "cloud_cover": 11.5,
            "status": "Cloud Masked QA60",
            "weather": { "temp_c": 27, "condition": "Active Monsoon Rain", "humidity_pct": 84, "wind_kmh": 16.0, "rainfall_mm": 65.0 }
        },
        {
            "id": "pass-6",
            "date": "12/10/2024",
            "event_label": "Post-Monsoon Grain Filling",
            "min_ndvi": round(max(0.18, base_ndvi - 0.05), 2),
            "mean_ndvi": round(min(0.82, base_ndvi + 0.06), 2),
            "max_ndvi": round(min(0.91, base_ndvi + 0.20), 2),
            "cloud_cover": 2.2,
            "status": "Verified L2A",
            "weather": { "temp_c": 29, "condition": "Clear Sky / Harvest", "humidity_pct": 55, "wind_kmh": 10.5, "rainfall_mm": 2.0 }
        }
    ]
    return passes

def seed_initial_regions():
    db = SessionLocal()
    try:
        india_count = db.query(Region).filter(Region.country == "India").count()
        if india_count < len(INDIA_REGIONS_DATA):
            logger.info("Seeding / Updating India States agricultural and forest regions...")
            
            # Wipe existing demo data to cleanly refresh with India-wide state dataset
            db.query(DroughtAssessment).delete()
            db.query(CropStressPrediction).delete()
            db.query(VegetationAnalysis).delete()
            db.query(SatelliteObservation).delete()
            db.query(Region).delete()
            db.commit()

            created_regions = []
            for r_info in INDIA_REGIONS_DATA:
                reg_data = {
                    "name": r_info["name"],
                    "country": r_info["country"],
                    "state": r_info["state"],
                    "district": r_info["district"],
                    "zone": r_info["zone"],
                    "crop_type": r_info["crop_type"],
                    "category": r_info["category"],
                    "forest_cover_pct": r_info["forest_cover_pct"],
                    "latitude": r_info["latitude"],
                    "longitude": r_info["longitude"],
                    "area_sqkm": r_info["area_sqkm"],
                    "bounding_box": r_info["bounding_box"],
                    "temporal_images": generate_temporal_image_series(r_info["name"], r_info["ndvi"])
                }
                reg = Region(**reg_data)
                db.add(reg)
                db.commit()
                db.refresh(reg)
                created_regions.append((reg, r_info))

            for reg, r_info in created_regions:
                is_stress = r_info["drought_category"] in ["Moderate Concern", "High Concern"]
                
                # 1. Satellite Observation
                obs = SatelliteObservation(
                    region_id=reg.id,
                    satellite_source="Sentinel-2",
                    product_id=f"S2B_MSIL2A_20240421_{reg.id}_INDIA",
                    acquisition_date="2024-04-21",
                    cloud_cover=1.2 if is_stress else 2.8,
                    spatial_resolution_m=10.0,
                    surface_reflectance=True,
                    bands_available=["B2 (Blue)", "B3 (Green)", "B4 (Red)", "B8 (NIR)", "B11 (SWIR1)", "B12 (SWIR2)", "QA60"],
                    rgb_tile_url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/10/356/612",
                    false_color_tile_url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/10/356/612",
                    provenance={
                        "collection": "COPERNICUS/S2_SR_HARMONIZED",
                        "cloud_mask": "QA60 (Cirrus & Opaque bitmask cleared)",
                        "scaling": "SR / 10000.0",
                        "coverage": "Survey of India State Boundaries"
                    }
                )
                db.add(obs)
                db.commit()
                db.refresh(obs)

                # 2. Vegetation Analysis
                veg = VegetationAnalysis(
                    region_id=reg.id,
                    observation_id=obs.id,
                    analysis_date="2024-04-21",
                    ndvi_mean=r_info["ndvi"],
                    ndvi_median=round(r_info["ndvi"] + 0.02, 2),
                    ndvi_min=round(max(0.05, r_info["ndvi"] - 0.28), 2),
                    ndvi_max=round(min(0.95, r_info["ndvi"] + 0.22), 2),
                    ndvi_std=0.11,
                    ndmi_mean=r_info["ndmi"],
                    ndwi_mean=-0.32 if r_info["category"] != "Forest Reserve" else -0.42,
                    evi_mean=round(r_info["ndvi"] * 0.78, 2),
                    valid_pixel_pct=98.8,
                    spatial_distribution={
                        "bins": ["<0.2", "0.2-0.4", "0.4-0.6", "0.6-0.8", ">0.8"],
                        "counts": [22, 45, 23, 8, 2] if is_stress else [4, 12, 35, 38, 11]
                    }
                )
                db.add(veg)

                # 3. Crop Stress Prediction
                stress = CropStressPrediction(
                    region_id=reg.id,
                    model_name="Random Forest Baseline",
                    model_version="v1.2.0-rf",
                    healthy_pct=28.0 if is_stress else 78.5,
                    moderate_stress_pct=48.0 if is_stress else 15.0,
                    high_stress_pct=18.0 if is_stress else 3.5,
                    bare_soil_pct=6.0 if is_stress else 3.0,
                    overall_stress_level="Severe Stress" if r_info["drought_category"] == "High Concern" else ("Moderate Stress" if is_stress else "Low / Healthy"),
                    confidence_score=0.91,
                    class_map_url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/10/356/612"
                )
                db.add(stress)

                # 4. Drought Assessment
                drought = DroughtAssessment(
                    region_id=reg.id,
                    assessment_date="2024-04-21",
                    category=r_info["drought_category"],
                    composite_drought_index=r_info["composite_drought_index"],
                    rainfall_anomaly_pct=r_info["rainfall_anomaly"],
                    soil_moisture_m3m3=r_info["soil_moisture"],
                    soil_moisture_deficit_pct=round(max(0.0, (0.28 - r_info["soil_moisture"]) / 0.28 * 100.0), 1),
                    vhi_score=round(r_info["ndvi"] / 0.65 * 100.0, 1),
                    lst_anomaly_c=2.8 if is_stress else 0.4,
                    data_availability={"rainfall_anomaly": True, "soil_moisture": True, "vegetation_index": True, "temperature_anomaly": True},
                    weights_used={"rainfall": 0.35, "soil_moisture": 0.30, "vegetation": 0.25, "temperature": 0.10},
                    scientific_explanation=f"Sentinel-2 multispectral observation over {r_info['state']}. Rainfall departure at {r_info['rainfall_anomaly']}% with soil moisture at {r_info['soil_moisture']} m3/m3.",
                    limitations="Reflects 10m Sentinel-2 optical data and SMAP 9km soil moisture. Irrigation canal networks may buffer local parcels."
                )
                db.add(drought)
                db.commit()

            logger.info("India States seeding completed successfully.")
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_initial_regions()
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    description=settings.PROJECT_DESCRIPTION,
    version="2.0.0",
    lifespan=lifespan
)

ALLOWED_ORIGINS = list(settings.CORS_ORIGINS)
if settings.FRONTEND_URL:
    frontend_origin = settings.FRONTEND_URL.strip().rstrip("/")
    if frontend_origin and frontend_origin not in ALLOWED_ORIGINS:
        ALLOWED_ORIGINS.append(frontend_origin)

allow_all_origins = "*" in ALLOWED_ORIGINS
if allow_all_origins:
    ALLOWED_ORIGINS = [o for o in ALLOWED_ORIGINS if o != "*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if allow_all_origins else ALLOWED_ORIGINS,
    allow_origin_regex=None if allow_all_origins else (settings.CORS_ORIGIN_REGEX or None),
    allow_credentials=not allow_all_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health", tags=["Health"])
def root_health():
    from app.services.satellite.earth_engine_service import EarthEngineService
    from app.services.stress.stress_service import crop_stress_service
    return {
        "status": "healthy",
        "service": "AgriSentinel India Platform",
        "version": "2.0.0",
        "earth_engine_connected": EarthEngineService.is_gee_connected(),
        "random_forest_baseline_trained": crop_stress_service.is_trained,
        "mode": "India Agricultural Drought and Forest Monitoring"
    }

@app.get("/")
def root():
    return {
        "project": "AgriSentinel",
        "scope": "India Agricultural Drought and Forest Intelligence",
        "tagline": "AI-Based Drought, Crop Stress and Forest Canopy Detection",
        "documentation": "/docs",
        "health": "/health",
        "status": "online"
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", settings.PORT))
    is_dev = settings.ENVIRONMENT.lower() == "development" and os.environ.get("RENDER") is None
    uvicorn.run("app.main:app", host=settings.HOST, port=port, reload=is_dev)
