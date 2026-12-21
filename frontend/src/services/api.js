import axios from 'axios';

// Detect configured API Base URL from Vite environment or default to local/proxied FastAPI
const rawBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
const baseWithScheme =
  rawBase && !/^https?:\/\//i.test(rawBase) && !rawBase.startsWith('/')
    ? `https://${rawBase}`
    : rawBase;
const API_BASE = baseWithScheme.replace(/\/+$/, '').replace(/\/api$/i, '');

const api = axios.create({
  baseURL: API_BASE ? `${API_BASE}/api` : '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getPowerWeather = (latitude, longitude, signal) =>
  api.get('/weather/power', { params: { latitude, longitude }, signal });

export const getDynamicWorld = (params, signal) =>
  api.get('/satellite/dynamic-world', { params, signal, timeout: 90000 });

export const getCfsTemperature = (params, signal) =>
  api.get('/satellite/cfs-temperature', { params, signal, timeout: 90000 });

export const getClimateModel = () => api.get('/climate/model');
export const getClimateForecast = (params, signal) => api.get('/climate/forecast', { params, signal, timeout: 90000 });
export const getTemperatureMap = (params, signal) => api.get('/climate/temperature-map', { params, signal, timeout: 90000 });
export const getNoaaModelStatus = () => api.get('/climate/noaa-status');
export const getVillageModel = () => api.get('/village-drought/model', { timeout: 90000 });
export const getVillagePoints = (params, signal) => api.get('/village-drought/points', { params, signal, timeout: 90000 });

// Indian States and Union Territories list for universal search
export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Jammu & Kashmir", "Ladakh"
];

// Helper to generate temporal passes matching the reference UI
const createTemporalPasses = (baseNdvi, district) => [
  {
    id: "pass-1",
    date: "20/04/2024",
    label: "Pre-Monsoon Dry Baseline",
    min_ndvi: Math.max(0.08, +(baseNdvi - 0.28).toFixed(2)),
    mean_ndvi: Math.max(0.12, +(baseNdvi - 0.12).toFixed(2)),
    max_ndvi: Math.min(0.92, +(baseNdvi + 0.14).toFixed(2)),
    ndmi: Math.max(0.05, +(baseNdvi * 0.45 - 0.10).toFixed(2)),
    soil_moisture: 0.14,
    rainfall_departure: -38.5,
    cloud_cover: 1.2,
    weather: {
      day: "Saturday",
      date: "20/04/2024",
      temp_max: 37,
      temp_min: 24,
      condition: "Dry Heat Wave",
      rain_prob_pct: 5,
      wind_kmh: 14.2,
      humidity_pct: 28.4
    },
    histogram: [
      { bin: "0.12", value: 8 },
      { bin: "0.28", value: 16 },
      { bin: "0.32", value: 24 },
      { bin: "0.38", value: 38 },
      { bin: "0.43", value: 45 },
      { bin: "0.47", value: 30 },
      { bin: "0.52", value: 18 },
      { bin: "0.58", value: 10 },
      { bin: "0.62", value: 6 },
      { bin: "0.67", value: 4 },
      { bin: "0.73", value: 2 },
      { bin: "0.77", value: 1 },
      { bin: "0.83", value: 0 },
      { bin: "0.88", value: 0 },
      { bin: "0.95", value: 0 }
    ]
  },
  {
    id: "pass-2",
    date: "21/04/2024",
    label: "Active Stress Event Pass",
    min_ndvi: Math.max(0.06, +(baseNdvi - 0.30).toFixed(2)),
    mean_ndvi: Math.max(0.10, +(baseNdvi - 0.15).toFixed(2)),
    max_ndvi: Math.min(0.88, +(baseNdvi + 0.10).toFixed(2)),
    ndmi: Math.max(0.04, +(baseNdvi * 0.4 - 0.12).toFixed(2)),
    soil_moisture: 0.12,
    rainfall_departure: -42.0,
    cloud_cover: 0.8,
    weather: {
      day: "Sunday",
      date: "21/04/2024",
      temp_max: 39,
      temp_min: 25,
      condition: "Severe Aridity / Heat",
      rain_prob_pct: 10,
      wind_kmh: 17.7,
      humidity_pct: 24.5
    },
    histogram: [
      { bin: "0.12", value: 4 },
      { bin: "0.28", value: 12 },
      { bin: "0.32", value: 22 },
      { bin: "0.38", value: 34 },
      { bin: "0.43", value: 52 },
      { bin: "0.47", value: 54 },
      { bin: "0.52", value: 28 },
      { bin: "0.58", value: 12 },
      { bin: "0.62", value: 8 },
      { bin: "0.67", value: 5 },
      { bin: "0.73", value: 4 },
      { bin: "0.77", value: 2 },
      { bin: "0.83", value: 1 },
      { bin: "0.88", value: 0 },
      { bin: "0.95", value: 0 }
    ]
  },
  {
    id: "pass-3",
    date: "06/05/2024",
    label: "Pre-Kharif Sowing Window",
    min_ndvi: Math.max(0.10, +(baseNdvi - 0.22).toFixed(2)),
    mean_ndvi: +(baseNdvi - 0.05).toFixed(2),
    max_ndvi: Math.min(0.90, +(baseNdvi + 0.15).toFixed(2)),
    ndmi: Math.max(0.08, +(baseNdvi * 0.48).toFixed(2)),
    soil_moisture: 0.18,
    rainfall_departure: -15.0,
    cloud_cover: 3.4,
    weather: {
      day: "Monday",
      date: "06/05/2024",
      temp_max: 35,
      temp_min: 23,
      condition: "Partly Cloudy",
      rain_prob_pct: 25,
      wind_kmh: 12.0,
      humidity_pct: 42.0
    },
    histogram: [
      { bin: "0.12", value: 2 },
      { bin: "0.28", value: 6 },
      { bin: "0.32", value: 14 },
      { bin: "0.38", value: 22 },
      { bin: "0.43", value: 32 },
      { bin: "0.47", value: 44 },
      { bin: "0.52", value: 48 },
      { bin: "0.58", value: 30 },
      { bin: "0.62", value: 20 },
      { bin: "0.67", value: 14 },
      { bin: "0.73", value: 8 },
      { bin: "0.77", value: 5 },
      { bin: "0.83", value: 2 },
      { bin: "0.88", value: 1 },
      { bin: "0.95", value: 0 }
    ]
  },
  {
    id: "pass-4",
    date: "22/06/2024",
    label: "Monsoon Surge & Germination",
    min_ndvi: Math.max(0.15, +(baseNdvi - 0.15).toFixed(2)),
    mean_ndvi: +(baseNdvi + 0.04).toFixed(2),
    max_ndvi: Math.min(0.92, +(baseNdvi + 0.20).toFixed(2)),
    ndmi: Math.max(0.18, +(baseNdvi * 0.55).toFixed(2)),
    soil_moisture: 0.28,
    rainfall_departure: 8.5,
    cloud_cover: 12.0,
    weather: {
      day: "Saturday",
      date: "22/06/2024",
      temp_max: 29,
      temp_min: 21,
      condition: "Monsoon Showers",
      rain_prob_pct: 75,
      wind_kmh: 22.4,
      humidity_pct: 78.5
    },
    histogram: [
      { bin: "0.12", value: 0 },
      { bin: "0.28", value: 2 },
      { bin: "0.32", value: 6 },
      { bin: "0.38", value: 12 },
      { bin: "0.43", value: 18 },
      { bin: "0.47", value: 28 },
      { bin: "0.52", value: 40 },
      { bin: "0.58", value: 52 },
      { bin: "0.62", value: 44 },
      { bin: "0.67", value: 32 },
      { bin: "0.73", value: 22 },
      { bin: "0.77", value: 14 },
      { bin: "0.83", value: 8 },
      { bin: "0.88", value: 4 },
      { bin: "0.95", value: 2 }
    ]
  },
  {
    id: "pass-5",
    date: "15/08/2024",
    label: "Peak Vegetative Vigor (Independence Day)",
    min_ndvi: Math.max(0.20, +(baseNdvi - 0.10).toFixed(2)),
    mean_ndvi: Math.min(0.88, +(baseNdvi + 0.14).toFixed(2)),
    max_ndvi: Math.min(0.96, +(baseNdvi + 0.25).toFixed(2)),
    ndmi: Math.max(0.25, +(baseNdvi * 0.62).toFixed(2)),
    soil_moisture: 0.34,
    rainfall_departure: 14.2,
    cloud_cover: 6.8,
    weather: {
      day: "Thursday",
      date: "15/08/2024",
      temp_max: 28,
      temp_min: 20,
      condition: "Humid Overcast",
      rain_prob_pct: 45,
      wind_kmh: 15.0,
      humidity_pct: 82.0
    },
    histogram: [
      { bin: "0.12", value: 0 },
      { bin: "0.28", value: 0 },
      { bin: "0.32", value: 2 },
      { bin: "0.38", value: 4 },
      { bin: "0.43", value: 8 },
      { bin: "0.47", value: 14 },
      { bin: "0.52", value: 24 },
      { bin: "0.58", value: 38 },
      { bin: "0.62", value: 50 },
      { bin: "0.67", value: 58 },
      { bin: "0.73", value: 46 },
      { bin: "0.77", value: 32 },
      { bin: "0.83", value: 20 },
      { bin: "0.88", value: 12 },
      { bin: "0.95", value: 6 }
    ]
  },
  {
    id: "pass-6",
    date: "12/10/2024",
    label: "Post-Monsoon Maturation & Harvest",
    min_ndvi: Math.max(0.14, +(baseNdvi - 0.18).toFixed(2)),
    mean_ndvi: +(baseNdvi + 0.02).toFixed(2),
    max_ndvi: Math.min(0.90, +(baseNdvi + 0.16).toFixed(2)),
    ndmi: Math.max(0.14, +(baseNdvi * 0.50).toFixed(2)),
    soil_moisture: 0.24,
    rainfall_departure: 2.1,
    cloud_cover: 2.1,
    weather: {
      day: "Saturday",
      date: "12/10/2024",
      temp_max: 31,
      temp_min: 19,
      condition: "Clear Autumn Skies",
      rain_prob_pct: 10,
      wind_kmh: 10.5,
      humidity_pct: 54.0
    },
    histogram: [
      { bin: "0.12", value: 1 },
      { bin: "0.28", value: 4 },
      { bin: "0.32", value: 8 },
      { bin: "0.38", value: 16 },
      { bin: "0.43", value: 24 },
      { bin: "0.47", value: 36 },
      { bin: "0.52", value: 46 },
      { bin: "0.58", value: 42 },
      { bin: "0.62", value: 34 },
      { bin: "0.67", value: 24 },
      { bin: "0.73", value: 16 },
      { bin: "0.77", value: 10 },
      { bin: "0.83", value: 5 },
      { bin: "0.88", value: 2 },
      { bin: "0.95", value: 1 }
    ]
  }
];

// 25 Comprehensive Indian Benchmark Regions across all agro-climatic zones and forests
export const DEMO_REGIONS = [
  // 1. Maharashtra - Marathwada
  {
    id: 1,
    name: "Marathwada Rainfed Soybean & Cotton Basin",
    country: "India",
    state: "Maharashtra",
    district: "Chhatrapati Sambhajinagar",
    zone: "Semi-Arid Deccan Plateau",
    crop_type: "Soybean, Cotton, Pigeonpea (Tur)",
    category: "Drought Prone",
    forest_cover_pct: 4.8,
    latitude: 19.8762,
    longitude: 75.3433,
    area_sqkm: 6450.0,
    bounding_box: [74.90, 19.50, 75.80, 20.25],
    ndvi: 0.38,
    ndvi_mean: 0.38,
    ndmi: 0.12,
    ndmi_mean: 0.12,
    ndwi: -0.26,
    rainfall_anomaly: -34.5,
    soil_moisture: 0.13,
    drought_category: "Moderate Concern",
    composite_drought_index: 0.67,
    stress_status: "Moderate Vegetation Stress",
    temporal_images: createTemporalPasses(0.38, "Chhatrapati Sambhajinagar"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 2. Maharashtra - Vidarbha
  {
    id: 2,
    name: "Vidarbha Cotton & Orange Belt",
    country: "India",
    state: "Maharashtra",
    district: "Nagpur",
    zone: "Eastern Maharashtra Agro-Zone",
    crop_type: "Cotton, Soybean, Nagpur Mandarin Oranges",
    category: "Agricultural",
    forest_cover_pct: 18.2,
    latitude: 21.1458,
    longitude: 79.0882,
    area_sqkm: 5120.0,
    bounding_box: [78.60, 20.80, 79.55, 21.50],
    ndvi: 0.52,
    ndvi_mean: 0.52,
    ndmi: 0.22,
    ndmi_mean: 0.22,
    ndwi: -0.31,
    rainfall_anomaly: -14.2,
    soil_moisture: 0.20,
    drought_category: "Watch",
    composite_drought_index: 0.38,
    stress_status: "Mild Vegetation Stress",
    temporal_images: createTemporalPasses(0.52, "Nagpur"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 3. Maharashtra - Western Ghats Forest
  {
    id: 3,
    name: "Mahabaleshwar & Koyna Western Ghats Forest Reserve",
    country: "India",
    state: "Maharashtra",
    district: "Satara",
    zone: "Western Ghats Humid Zone",
    crop_type: "Tropical Semi-Evergreen & Montane Forests",
    category: "Forest Reserve",
    forest_cover_pct: 82.5,
    latitude: 17.9237,
    longitude: 73.6586,
    area_sqkm: 1420.0,
    bounding_box: [73.40, 17.70, 73.95, 18.15],
    ndvi: 0.78,
    ndvi_mean: 0.78,
    ndmi: 0.44,
    ndmi_mean: 0.44,
    ndwi: -0.42,
    rainfall_anomaly: 8.5,
    soil_moisture: 0.32,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.12,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.78, "Satara"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 4. Punjab - Breadbasket
  {
    id: 4,
    name: "Punjab Central Breadbasket (Ludhiana & Patiala)",
    country: "India",
    state: "Punjab",
    district: "Ludhiana",
    zone: "Trans-Gangetic Plain",
    crop_type: "Wheat-Rice Intensive Rotation, Maize",
    category: "Agricultural",
    forest_cover_pct: 3.6,
    latitude: 30.9010,
    longitude: 75.8573,
    area_sqkm: 3760.0,
    bounding_box: [75.50, 30.65, 76.25, 31.15],
    ndvi: 0.71,
    ndvi_mean: 0.71,
    ndmi: 0.38,
    ndmi_mean: 0.38,
    ndwi: -0.38,
    rainfall_anomaly: 2.4,
    soil_moisture: 0.29,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.16,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.71, "Ludhiana"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 5. Haryana - Karnal
  {
    id: 5,
    name: "Karnal Basmati & Grain Agro-Zone",
    country: "India",
    state: "Haryana",
    district: "Karnal",
    zone: "Indo-Gangetic Alluvial Plain",
    crop_type: "Basmati Paddy, Wheat, Mustard, Sugarcane",
    category: "Agricultural",
    forest_cover_pct: 4.1,
    latitude: 29.6857,
    longitude: 76.9905,
    area_sqkm: 2520.0,
    bounding_box: [76.70, 29.45, 77.25, 29.90],
    ndvi: 0.68,
    ndvi_mean: 0.68,
    ndmi: 0.35,
    ndmi_mean: 0.35,
    ndwi: -0.36,
    rainfall_anomaly: -3.2,
    soil_moisture: 0.27,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.19,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.68, "Karnal"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 6. Rajasthan - Thar Arid
  {
    id: 6,
    name: "Thar Arid Agricultural & Grazing Basin (Jodhpur & Barmer)",
    country: "India",
    state: "Rajasthan",
    district: "Jodhpur",
    zone: "Western Arid Agro-Zone",
    crop_type: "Pearl Millet (Bajra), Cluster Bean (Guar), Moong",
    category: "Drought Prone",
    forest_cover_pct: 2.4,
    latitude: 26.2389,
    longitude: 73.0243,
    area_sqkm: 12800.0,
    bounding_box: [72.40, 25.75, 73.65, 26.70],
    ndvi: 0.28,
    ndvi_mean: 0.28,
    ndmi: 0.06,
    ndmi_mean: 0.06,
    ndwi: -0.18,
    rainfall_anomaly: -46.2,
    soil_moisture: 0.09,
    drought_category: "High Concern",
    composite_drought_index: 0.81,
    stress_status: "Severe Vegetation Stress",
    temporal_images: createTemporalPasses(0.28, "Jodhpur"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 7. Rajasthan - Aravalli Forest
  {
    id: 7,
    name: "Mount Abu & Aravalli Wildlife Sanctuary Forest Belt",
    country: "India",
    state: "Rajasthan",
    district: "Sirohi",
    zone: "Aravalli Range Sub-Humid Zone",
    crop_type: "Sub-Tropical Scrub & Anogeissus Pendula Forests",
    category: "Forest Reserve",
    forest_cover_pct: 61.4,
    latitude: 24.5926,
    longitude: 72.7156,
    area_sqkm: 1250.0,
    bounding_box: [72.50, 24.40, 72.95, 24.80],
    ndvi: 0.62,
    ndvi_mean: 0.62,
    ndmi: 0.28,
    ndmi_mean: 0.28,
    ndwi: -0.33,
    rainfall_anomaly: -6.0,
    soil_moisture: 0.23,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.24,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.62, "Sirohi"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 8. Karnataka - North Dry Zone
  {
    id: 8,
    name: "North Karnataka Dry Zone (Raichur & Vijayapura)",
    country: "India",
    state: "Karnataka",
    district: "Raichur",
    zone: "Northern Dry Agro-Zone",
    crop_type: "Sorghum (Jowar), Sunflower, Cotton, Pigeonpea",
    category: "Drought Prone",
    forest_cover_pct: 3.2,
    latitude: 16.2076,
    longitude: 77.3463,
    area_sqkm: 8400.0,
    bounding_box: [76.90, 15.80, 77.80, 16.60],
    ndvi: 0.35,
    ndvi_mean: 0.35,
    ndmi: 0.10,
    ndmi_mean: 0.10,
    ndwi: -0.22,
    rainfall_anomaly: -39.0,
    soil_moisture: 0.11,
    drought_category: "Moderate Concern",
    composite_drought_index: 0.72,
    stress_status: "Moderate Vegetation Stress",
    temporal_images: createTemporalPasses(0.35, "Raichur"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 9. Karnataka - Western Ghats Forest
  {
    id: 9,
    name: "Kudremukh & Coorg Rainforest Reserve (Western Ghats)",
    country: "India",
    state: "Karnataka",
    district: "Chikkamagaluru",
    zone: "Western Ghats High Rainfall Belt",
    crop_type: "Tropical Wet Evergreen & Shola-Grasslands, Coffee",
    category: "Forest Reserve",
    forest_cover_pct: 88.4,
    latitude: 13.2185,
    longitude: 75.2536,
    area_sqkm: 3200.0,
    bounding_box: [75.00, 13.00, 75.55, 13.50],
    ndvi: 0.82,
    ndvi_mean: 0.82,
    ndmi: 0.49,
    ndmi_mean: 0.49,
    ndwi: -0.45,
    rainfall_anomaly: 12.0,
    soil_moisture: 0.36,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.08,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.82, "Chikkamagaluru"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 10. Madhya Pradesh - Malwa
  {
    id: 10,
    name: "Malwa Plateau Soybean & Wheat Basin (Ujjain & Indore)",
    country: "India",
    state: "Madhya Pradesh",
    district: "Ujjain",
    zone: "Central Plateau & Hill Region",
    crop_type: "Soybean, Wheat, Gram (Chickpea), Garlic",
    category: "Agricultural",
    forest_cover_pct: 7.9,
    latitude: 23.1765,
    longitude: 75.7885,
    area_sqkm: 6090.0,
    bounding_box: [75.30, 22.80, 76.25, 23.50],
    ndvi: 0.61,
    ndvi_mean: 0.61,
    ndmi: 0.29,
    ndmi_mean: 0.29,
    ndwi: -0.34,
    rainfall_anomaly: -5.4,
    soil_moisture: 0.25,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.26,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.61, "Ujjain"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 11. Madhya Pradesh - Bundelkhand
  {
    id: 11,
    name: "Bundelkhand Drought-Prone Ravines & Pulses Tract",
    country: "India",
    state: "Madhya Pradesh",
    district: "Chhatarpur",
    zone: "Bundelkhand Semi-Arid Zone",
    crop_type: "Black Gram (Urad), Lentil, Sesame, Mustard",
    category: "Drought Prone",
    forest_cover_pct: 12.4,
    latitude: 24.9164,
    longitude: 79.5811,
    area_sqkm: 8680.0,
    bounding_box: [79.10, 24.50, 80.10, 25.30],
    ndvi: 0.36,
    ndvi_mean: 0.36,
    ndmi: 0.11,
    ndmi_mean: 0.11,
    ndwi: -0.23,
    rainfall_anomaly: -37.2,
    soil_moisture: 0.12,
    drought_category: "Moderate Concern",
    composite_drought_index: 0.70,
    stress_status: "Moderate Vegetation Stress",
    temporal_images: createTemporalPasses(0.36, "Chhatarpur"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 12. Madhya Pradesh - Kanha Forest
  {
    id: 12,
    name: "Kanha-Pench Central Indian Tiger Forest Corridor",
    country: "India",
    state: "Madhya Pradesh",
    district: "Mandla",
    zone: "Central Highlands Moist Deciduous Forest",
    crop_type: "Shorea Robusta (Sal) & Mixed Moist Deciduous Forest",
    category: "Forest Reserve",
    forest_cover_pct: 79.8,
    latitude: 22.3345,
    longitude: 80.6115,
    area_sqkm: 2050.0,
    bounding_box: [80.30, 22.10, 80.95, 22.60],
    ndvi: 0.76,
    ndvi_mean: 0.76,
    ndmi: 0.42,
    ndmi_mean: 0.42,
    ndwi: -0.40,
    rainfall_anomaly: 6.2,
    soil_moisture: 0.31,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.14,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.76, "Mandla"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 13. Uttar Pradesh - Doab
  {
    id: 13,
    name: "Upper Ganga-Yamuna Doab Sugarcane & Wheat Belt",
    country: "India",
    state: "Uttar Pradesh",
    district: "Meerut",
    zone: "Western Alluvial Agro-Zone",
    crop_type: "Sugarcane, Wheat, Mustard, Potatoes",
    category: "Agricultural",
    forest_cover_pct: 3.8,
    latitude: 28.9845,
    longitude: 77.7064,
    area_sqkm: 2560.0,
    bounding_box: [77.45, 28.75, 77.95, 29.20],
    ndvi: 0.69,
    ndvi_mean: 0.69,
    ndmi: 0.36,
    ndmi_mean: 0.36,
    ndwi: -0.37,
    rainfall_anomaly: -2.1,
    soil_moisture: 0.28,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.18,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.69, "Meerut"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 14. Gujarat - Saurashtra
  {
    id: 14,
    name: "Saurashtra Groundnut & Cotton Agro-Zone (Rajkot)",
    country: "India",
    state: "Gujarat",
    district: "Rajkot",
    zone: "North Saurashtra Semi-Arid",
    crop_type: "Groundnut (Peanut), Cotton, Castor Seed, Sesame",
    category: "Agricultural",
    forest_cover_pct: 3.5,
    latitude: 22.3039,
    longitude: 70.8022,
    area_sqkm: 7550.0,
    bounding_box: [70.30, 21.90, 71.25, 22.70],
    ndvi: 0.43,
    ndvi_mean: 0.43,
    ndmi: 0.16,
    ndmi_mean: 0.16,
    ndwi: -0.27,
    rainfall_anomaly: -22.0,
    soil_moisture: 0.17,
    drought_category: "Moderate Concern",
    composite_drought_index: 0.54,
    stress_status: "Moderate Vegetation Stress",
    temporal_images: createTemporalPasses(0.43, "Rajkot"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 15. Gujarat - Gir Forest
  {
    id: 15,
    name: "Gir National Forest & Dry Deciduous Lion Sanctuary",
    country: "India",
    state: "Gujarat",
    district: "Junagadh",
    zone: "Kathiawar-Gir Dry Deciduous Forest",
    crop_type: "Dry Teak Forest, Acacia Zizyphus Scrub",
    category: "Forest Reserve",
    forest_cover_pct: 68.2,
    latitude: 21.1245,
    longitude: 70.8242,
    area_sqkm: 1412.0,
    bounding_box: [70.50, 20.90, 71.15, 21.35],
    ndvi: 0.58,
    ndvi_mean: 0.58,
    ndmi: 0.24,
    ndmi_mean: 0.24,
    ndwi: -0.32,
    rainfall_anomaly: -8.5,
    soil_moisture: 0.21,
    drought_category: "Watch",
    composite_drought_index: 0.31,
    stress_status: "Mild Vegetation Stress",
    temporal_images: createTemporalPasses(0.58, "Junagadh"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 16. Andhra Pradesh - Rayalaseema
  {
    id: 16,
    name: "Rayalaseema Chronic Arid Drought Tract (Anantapur)",
    country: "India",
    state: "Andhra Pradesh",
    district: "Anantapur",
    zone: "Scarce Rainfall Agro-Zone",
    crop_type: "Rainfed Groundnut, Pigeonpea, Sweet Orange",
    category: "Drought Prone",
    forest_cover_pct: 2.9,
    latitude: 14.6819,
    longitude: 77.6006,
    area_sqkm: 10200.0,
    bounding_box: [77.10, 14.20, 78.10, 15.15],
    ndvi: 0.31,
    ndvi_mean: 0.31,
    ndmi: 0.08,
    ndmi_mean: 0.08,
    ndwi: -0.20,
    rainfall_anomaly: -44.0,
    soil_moisture: 0.10,
    drought_category: "High Concern",
    composite_drought_index: 0.79,
    stress_status: "Severe Vegetation Stress",
    temporal_images: createTemporalPasses(0.31, "Anantapur"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 17. Telangana - Palamuru
  {
    id: 17,
    name: "Palamuru Drought-Prone Watershed (Mahabubnagar)",
    country: "India",
    state: "Telangana",
    district: "Mahabubnagar",
    zone: "Southern Telangana Agro-Zone",
    crop_type: "Castor, Cotton, Sorghum, Redgram",
    category: "Drought Prone",
    forest_cover_pct: 8.4,
    latitude: 16.7488,
    longitude: 78.0035,
    area_sqkm: 5280.0,
    bounding_box: [77.65, 16.40, 78.35, 17.10],
    ndvi: 0.39,
    ndvi_mean: 0.39,
    ndmi: 0.13,
    ndmi_mean: 0.13,
    ndwi: -0.25,
    rainfall_anomaly: -31.0,
    soil_moisture: 0.14,
    drought_category: "Moderate Concern",
    composite_drought_index: 0.63,
    stress_status: "Moderate Vegetation Stress",
    temporal_images: createTemporalPasses(0.39, "Mahabubnagar"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 18. Tamil Nadu - Cauvery Delta
  {
    id: 18,
    name: "Cauvery Delta Rice Granary (Thanjavur)",
    country: "India",
    state: "Tamil Nadu",
    district: "Thanjavur",
    zone: "Cauvery Delta Agro-Zone",
    crop_type: "Paddy (Kuruvai & Samba), Coconut, Pulses",
    category: "Agricultural",
    forest_cover_pct: 2.1,
    latitude: 10.7870,
    longitude: 79.1378,
    area_sqkm: 3410.0,
    bounding_box: [78.85, 10.50, 79.45, 11.10],
    ndvi: 0.66,
    ndvi_mean: 0.66,
    ndmi: 0.33,
    ndmi_mean: 0.33,
    ndwi: -0.35,
    rainfall_anomaly: -4.0,
    soil_moisture: 0.27,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.21,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.66, "Thanjavur"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 19. Kerala - Wayanad Forest
  {
    id: 19,
    name: "Wayanad Montane Evergreen Forest & Cardamom Agroforestry",
    country: "India",
    state: "Kerala",
    district: "Wayanad",
    zone: "Western Ghats High Altitude Rain Zone",
    crop_type: "Coffee, Black Pepper, Cardamom, Tropical Wet Forest",
    category: "Forest Reserve",
    forest_cover_pct: 83.2,
    latitude: 11.6854,
    longitude: 76.1320,
    area_sqkm: 2130.0,
    bounding_box: [75.90, 11.45, 76.35, 11.90],
    ndvi: 0.81,
    ndvi_mean: 0.81,
    ndmi: 0.48,
    ndmi_mean: 0.48,
    ndwi: -0.44,
    rainfall_anomaly: 14.5,
    soil_moisture: 0.35,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.09,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.81, "Wayanad"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 20. West Bengal - Sundarbans
  {
    id: 20,
    name: "Sundarbans Mangrove Biosphere Reserve",
    country: "India",
    state: "West Bengal",
    district: "South 24 Parganas",
    zone: "Coastal Tidal Mangrove Ecosystem",
    crop_type: "Sundari Mangrove (Heritiera fomes), Coastal Paddy",
    category: "Forest Reserve",
    forest_cover_pct: 76.5,
    latitude: 21.9497,
    longitude: 88.9004,
    area_sqkm: 4260.0,
    bounding_box: [88.50, 21.60, 89.25, 22.30],
    ndvi: 0.74,
    ndvi_mean: 0.74,
    ndmi: 0.46,
    ndmi_mean: 0.46,
    ndwi: -0.41,
    rainfall_anomaly: 11.0,
    soil_moisture: 0.34,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.11,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.74, "South 24 Parganas"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 21. West Bengal - Bardhaman
  {
    id: 21,
    name: "Bardhaman Lower Gangetic Rice Belt",
    country: "India",
    state: "West Bengal",
    district: "Purba Bardhaman",
    zone: "Lower Gangetic Plain Alluvial",
    crop_type: "Aman & Boro Paddy, Potato, Jute, Mustard",
    category: "Agricultural",
    forest_cover_pct: 4.2,
    latitude: 23.2324,
    longitude: 87.8615,
    area_sqkm: 5430.0,
    bounding_box: [87.50, 22.95, 88.25, 23.55],
    ndvi: 0.70,
    ndvi_mean: 0.70,
    ndmi: 0.37,
    ndmi_mean: 0.37,
    ndwi: -0.37,
    rainfall_anomaly: 3.5,
    soil_moisture: 0.29,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.17,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.70, "Purba Bardhaman"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 22. Odisha - Kalahandi
  {
    id: 22,
    name: "Kalahandi-Balangir-Koraput (KBK) Drought Basin",
    country: "India",
    state: "Odisha",
    district: "Kalahandi",
    zone: "Western Undulating Agro-Zone",
    crop_type: "Upland Paddy, Finger Millet (Ragi), Pulses, Niger",
    category: "Drought Prone",
    forest_cover_pct: 31.5,
    latitude: 19.9075,
    longitude: 83.1643,
    area_sqkm: 7920.0,
    bounding_box: [82.70, 19.50, 83.60, 20.30],
    ndvi: 0.40,
    ndvi_mean: 0.40,
    ndmi: 0.15,
    ndmi_mean: 0.15,
    ndwi: -0.26,
    rainfall_anomaly: -29.0,
    soil_moisture: 0.15,
    drought_category: "Moderate Concern",
    composite_drought_index: 0.61,
    stress_status: "Moderate Vegetation Stress",
    temporal_images: createTemporalPasses(0.40, "Kalahandi"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 23. Assam - Kaziranga
  {
    id: 23,
    name: "Kaziranga & Upper Brahmaputra Wet Forest Reserve",
    country: "India",
    state: "Assam",
    district: "Golaghat",
    zone: "Brahmaputra Alluvial & Forest Plain",
    crop_type: "Tropical Semi-Evergreen Forest, Riverine Grassland, Tea",
    category: "Forest Reserve",
    forest_cover_pct: 85.0,
    latitude: 26.5775,
    longitude: 93.1711,
    area_sqkm: 3720.0,
    bounding_box: [92.80, 26.30, 93.65, 26.85],
    ndvi: 0.84,
    ndvi_mean: 0.84,
    ndmi: 0.51,
    ndmi_mean: 0.51,
    ndwi: -0.46,
    rainfall_anomaly: 16.0,
    soil_moisture: 0.37,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.07,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.84, "Golaghat"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 24. Himachal Pradesh - Kullu
  {
    id: 24,
    name: "Kullu & Shimla Temperate Pine & Deodar Forest Belt",
    country: "India",
    state: "Himachal Pradesh",
    district: "Kullu",
    zone: "Western Himalayan Temperate Forest",
    crop_type: "Cedrus deodara & Pinus wallichiana, Apple Orchards",
    category: "Forest Reserve",
    forest_cover_pct: 72.0,
    latitude: 31.9579,
    longitude: 77.1095,
    area_sqkm: 5500.0,
    bounding_box: [76.75, 31.60, 77.50, 32.30],
    ndvi: 0.73,
    ndvi_mean: 0.73,
    ndmi: 0.41,
    ndmi_mean: 0.41,
    ndwi: -0.39,
    rainfall_anomaly: 5.5,
    soil_moisture: 0.28,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.15,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.73, "Kullu"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  },
  // 25. Chhattisgarh - Bastar
  {
    id: 25,
    name: "Bastar Dandakaranya Dense Sal Forest Ecosystem",
    country: "India",
    state: "Chhattisgarh",
    district: "Bastar",
    zone: "Eastern Plateau & Hill Region",
    crop_type: "Moist Tropical Shorea robusta (Sal) & Minor Forest Produce",
    category: "Forest Reserve",
    forest_cover_pct: 84.6,
    latitude: 19.0744,
    longitude: 82.0308,
    area_sqkm: 8750.0,
    bounding_box: [81.50, 18.60, 82.55, 19.50],
    ndvi: 0.78,
    ndvi_mean: 0.78,
    ndmi: 0.43,
    ndmi_mean: 0.43,
    ndwi: -0.42,
    rainfall_anomaly: 8.0,
    soil_moisture: 0.32,
    drought_category: "Normal Indicators",
    composite_drought_index: 0.12,
    stress_status: "Healthy Vegetation",
    temporal_images: createTemporalPasses(0.78, "Bastar"),
    is_demo: true,
    data_label: "Demonstration / Sample Data"
  }
];

// Health Check: tries root /health and then /api/health
export const getHealth = async () => {
  try {
    if (API_BASE) {
      const res = await axios.get(`${API_BASE}/health`, { timeout: 10000 });
      return res;
    }
    const res = await api.get('/health', { timeout: 10000 });
    return res;
  } catch (err) {
    return api.get('/health', { timeout: 10000 });
  }
};

// Fetch regions with query parameters: state, category, query text
export const getRegions = async (params = {}) => {
  try {
    const res = await api.get('/regions', { params });
    if (res.data && res.data.length > 0) {
      const enriched = res.data.map(r => {
        const demo = DEMO_REGIONS.find(d => d.id === r.id || d.name === r.name);
        return {
          ...r,
          temporal_images: r.temporal_images || demo?.temporal_images || createTemporalPasses(r.ndvi_mean || 0.60, r.district || r.name),
          is_demo: true,
          data_label: "Demonstration / Sample Data"
        };
      });
      return { data: enriched };
    }
    // Fallback filter over DEMO_REGIONS
    let filtered = [...DEMO_REGIONS];
    if (params.state) {
      filtered = filtered.filter(r => r.state?.toLowerCase() === params.state.toLowerCase());
    }
    if (params.category) {
      filtered = filtered.filter(r => r.category === params.category);
    }
    if (params.query) {
      const q = params.query.toLowerCase();
      filtered = filtered.filter(r => 
        r.name.toLowerCase().includes(q) ||
        r.state?.toLowerCase().includes(q) ||
        r.district?.toLowerCase().includes(q) ||
        r.crop_type?.toLowerCase().includes(q)
      );
    }
    return { data: filtered };
  } catch (err) {
    console.warn("Backend /regions endpoint not reachable, serving calibrated demonstration regions.");
    let filtered = [...DEMO_REGIONS];
    if (params.state) {
      filtered = filtered.filter(r => r.state?.toLowerCase() === params.state.toLowerCase());
    }
    if (params.category) {
      filtered = filtered.filter(r => r.category === params.category);
    }
    if (params.query) {
      const q = params.query.toLowerCase();
      filtered = filtered.filter(r => 
        r.name.toLowerCase().includes(q) ||
        r.state?.toLowerCase().includes(q) ||
        r.district?.toLowerCase().includes(q) ||
        r.crop_type?.toLowerCase().includes(q)
      );
    }
    return { data: filtered };
  }
};

export const getIndianStates = async () => {
  try {
    return await api.get('/regions/states');
  } catch (err) {
    return { data: INDIAN_STATES };
  }
};

export const getIndiaSummary = async () => {
  try {
    return await api.get('/regions/summary');
  } catch (err) {
    return {
      data: {
        total_monitored_regions: DEMO_REGIONS.length,
        total_area_sqkm: DEMO_REGIONS.reduce((a, b) => a + (b.area_sqkm || 0), 0),
        national_mean_ndvi: 0.58,
        national_mean_ndmi: 0.28,
        states_monitored: 18,
        drought_prone_hotspots: DEMO_REGIONS.filter(r => r.category === 'Drought Prone').length,
        forest_reserves_monitored: DEMO_REGIONS.filter(r => r.category === 'Forest Reserve').length,
        last_satellite_update: "21/04/2024",
        status: "Demonstration Data Mode"
      }
    };
  }
};

export const getRegion = (id) => api.get(`/regions/${id}`);
export const createRegion = (data) => api.post('/regions', data);

export const getSatelliteStatus = () => api.get('/satellite/status');
export const searchSatelliteImagery = (params) => api.post('/satellite/search', params);
export const getSatelliteMetadata = (productId) => api.get(`/satellite/metadata/${encodeURIComponent(productId)}`);
export const exportSatelliteTile = (data) => api.post('/satellite/export', data);

export const calculateVegetation = (data) => api.post('/vegetation/calculate', data);
export const getVegetationResult = (id) => api.get(`/vegetation/results/${id}`);
export const getVegetationTimeseries = (regionId) => api.get(`/vegetation/timeseries?region_id=${regionId}`);

export const getStressModels = () => api.get('/stress/models');
export const getModelPerformance = () => api.get('/models/performance');
export const analyzeCropStress = (data) => api.post('/stress/analyze', data);
export const predictCropStress = (data) => api.post('/stress/predict', data);
export const getStressResult = (id) => api.get(`/stress/results/${id}`);

export const analyzeDrought = (data) => api.post('/drought/analyze', data);
export const getDroughtResult = (id) => api.get(`/drought/results/${id}`);
export const getDroughtHistory = (regionId) => api.get(`/drought/history?region_id=${regionId}`);
export const getDroughtIndicators = () => api.get('/drought/indicators');

export const chatAssistant = (data) => api.post('/assistant/chat', data);
export const getAssistantHistory = (sessionId) => api.get(`/assistant/history/${sessionId}`);
export const clearAssistantHistory = (sessionId) => api.delete(`/assistant/history/${sessionId}`);
export const explainIndicator = (data) => api.post('/assistant/explain', data);
export const explainPrediction = (data) => api.post('/assistant/explain', data);

export const getAlerts = (params) => api.get('/alerts', { params });
export const markAlertRead = (id) => api.patch(`/alerts/${id}/read`);
export const createAlert = (data) => api.post('/alerts', data);

export const getAnalysisHistory = (params) => api.get('/history', { params });
export const deleteHistoryItem = (id, type) => api.delete(`/history/${id}`, { params: { type } });

export const compareRegions = (regionIds) => api.post('/regions/compare', { region_ids: regionIds });
export const getDashboardSummary = () => api.get('/dashboard/summary');

export const generateReport = (data) => api.post('/reports/generate', data);
export const getReports = () => api.get('/reports');
export const getReportDownloadUrl = (id) => {
  return API_BASE ? `${API_BASE}/api/reports/${id}/download` : `/api/reports/${id}/download`;
};

export default api;

export const getForestObservations = (params, signal) => api.get('/satellite/forest-observations', { params, signal, timeout: 90000 });

export const getIndiaClimateHistory = (date, signal) => api.get('/climate/india-history', { params: { date }, signal, timeout: 150000 });
export const getIndiaRainMap = (date, signal) => api.get('/climate/india-history', {
  params: { date, parameter: 'PRECTOTCORR' }, signal, timeout: 150000
});
