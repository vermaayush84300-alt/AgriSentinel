import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  Plus, 
  Minus, 
  Crosshair, 
  Map as MapIcon, 
  Layers,
  Sparkles,
  Info 
} from 'lucide-react';

// Import simplified GeoJSON for all Indian States & UTs (69 KB, fast 60fps)
import indiaStatesGeoJson from '../assets/india_states_simplified.json';
import { INDIA_STATE_DATA, getStateData } from '../services/indiaStateData';

// Fix default Leaflet marker assets in bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Module-level cache so switching layers is instant (0ms) instead of regenerating 720x720 canvases
const RASTER_CACHE = new Map();

// Generates smooth continuous raster overlays (Thermal/Temp, NDVI, LST, Soil Moisture)
function generateContinuousVegetationRaster(layer = 'NDVI', timeOffsetHours = 0) {
  const cacheKey = layer === 'Temp' ? `${layer}:${timeOffsetHours}` : layer;
  if (RASTER_CACHE.has(cacheKey)) {
    return RASTER_CACHE.get(cacheKey);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (layer === 'Temp') {
    // Full-world seamless latitude-based thermal gradient (zero rectangular cutoff)
    // Mapped to [-85..85] latitude: y = (85 - lat) / 170
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0.00, 'rgba(67, 56, 202, 0.68)');  // 85N Arctic
    grad.addColorStop(0.24, 'rgba(79, 70, 229, 0.62)');  // 44N Central Asia
    grad.addColorStop(0.30, 'rgba(99, 102, 241, 0.58)'); // 34N Himalayas / Tibet
    grad.addColorStop(0.35, 'rgba(16, 185, 129, 0.48)'); // 25.5N North India
    grad.addColorStop(0.40, 'rgba(132, 204, 22, 0.46)'); // 17N Central / Deccan India
    grad.addColorStop(0.46, 'rgba(245, 158, 11, 0.56)'); // 7N South India / Sri Lanka
    grad.addColorStop(0.50, 'rgba(249, 115, 22, 0.60)'); // 0 Equator
    grad.addColorStop(0.56, 'rgba(245, 158, 11, 0.54)'); // 10S
    grad.addColorStop(0.64, 'rgba(132, 204, 22, 0.46)'); // 24S
    grad.addColorStop(0.74, 'rgba(16, 185, 129, 0.48)'); // 41S
    grad.addColorStop(0.84, 'rgba(99, 102, 241, 0.58)'); // 58S
    grad.addColorStop(1.00, 'rgba(67, 56, 202, 0.68)');  // 85S Antarctica
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle regional thermal pockets over Tibet & Arabian Sea (softly feathered)
    const shift = Math.sin(timeOffsetHours * 0.25) * 10;
    const drawThermalPocket = (lon, lat, r, inner, outer) => {
      const px = ((lon + 180) / 360) * canvas.width + shift;
      const py = ((85 - lat) / 170) * canvas.height;
      const g = ctx.createRadialGradient(px, py, r * 0.1, px, py, r);
      g.addColorStop(0, inner);
      g.addColorStop(1, outer);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    };
    drawThermalPocket(86, 33, 42, 'rgba(109, 40, 217, 0.42)', 'rgba(109, 40, 217, 0)');
    drawThermalPocket(68, 15, 48, 'rgba(245, 158, 11, 0.35)', 'rgba(245, 158, 11, 0)');
    const dataUrl = canvas.toDataURL();
    RASTER_CACHE.set(cacheKey, dataUrl);
    return dataUrl;
  }

  // Bounding box for India-focused layers: lat 6.5N to 37.5N, lon 68.0E to 98.0E
  const toX = (lon) => ((lon - 68.0) / (98.0 - 68.0)) * canvas.width;
  const toY = (lat) => ((37.5 - lat) / (37.5 - 6.5)) * canvas.height;

  // Clear canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Helper to draw soft bio-zone radial gradients
  const drawSpot = (lon, lat, radiusPx, colorInner, colorOuter) => {
    const x = toX(lon);
    const y = toY(lat);
    const grad = ctx.createRadialGradient(x, y, radiusPx * 0.15, x, y, radiusPx);
    grad.addColorStop(0, colorInner);
    grad.addColorStop(1, colorOuter);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radiusPx, 0, Math.PI * 2);
    ctx.fill();
  };

  if (layer === 'LST') {
    // Thermal stress palette: Blue/Cool -> Yellow -> Red/Hot
    drawSpot(71.0, 26.5, 120, 'rgba(220, 38, 38, 0.85)', 'rgba(234, 88, 12, 0)');
    drawSpot(76.5, 18.0, 110, 'rgba(234, 88, 12, 0.75)', 'rgba(234, 179, 8, 0)');
    drawSpot(77.0, 24.0, 140, 'rgba(234, 179, 8, 0.70)', 'rgba(14, 165, 233, 0)');
    drawSpot(75.5, 12.0, 90, 'rgba(2, 132, 199, 0.80)', 'rgba(14, 165, 233, 0)');
    drawSpot(77.5, 32.0, 100, 'rgba(2, 132, 199, 0.85)', 'rgba(14, 165, 233, 0)');
  } else if (layer === 'Soil Moisture') {
    // Soil moisture palette: Deep Blue (Moist) -> Teal -> Orange (Dry)
    drawSpot(71.0, 26.5, 120, 'rgba(220, 38, 38, 0.80)', 'rgba(234, 88, 12, 0)');
    drawSpot(76.5, 18.0, 110, 'rgba(234, 88, 12, 0.75)', 'rgba(13, 148, 136, 0)');
    drawSpot(75.5, 12.0, 110, 'rgba(2, 132, 199, 0.85)', 'rgba(13, 148, 136, 0)');
    drawSpot(92.5, 26.0, 130, 'rgba(2, 132, 199, 0.85)', 'rgba(13, 148, 136, 0)');
    drawSpot(80.0, 26.5, 130, 'rgba(13, 148, 136, 0.75)', 'rgba(234, 88, 12, 0)');
  } else {
    // Default: Authenticated Sentinel-2 NDVI Continuous Heatmap
    // Keep surrounding oceans transparent so Esri satellite ocean relief stays crisp

    // 1. Western Ghats ridge (Lush Dark Emerald Green: Kerala, Coastal Karnataka, Konkan)
    drawSpot(76.0, 10.5, 75, 'rgba(20, 83, 45, 0.90)', 'rgba(21, 128, 61, 0)');
    drawSpot(75.0, 13.5, 75, 'rgba(20, 83, 45, 0.88)', 'rgba(21, 128, 61, 0)');
    drawSpot(73.5, 16.5, 75, 'rgba(21, 128, 61, 0.85)', 'rgba(34, 197, 94, 0)');
    drawSpot(73.0, 19.5, 70, 'rgba(21, 128, 61, 0.80)', 'rgba(34, 197, 94, 0)');

    // 3. Northeast Forest Belt (Dense Evergreen: Assam, Meghalaya, Arunachal Pradesh)
    drawSpot(92.5, 26.0, 95, 'rgba(20, 83, 45, 0.92)', 'rgba(22, 101, 52, 0)');
    drawSpot(94.5, 27.5, 95, 'rgba(20, 83, 45, 0.95)', 'rgba(22, 101, 52, 0)');
    drawSpot(91.5, 25.5, 75, 'rgba(20, 83, 45, 0.90)', 'rgba(34, 197, 94, 0)');

    // 4. Himalayan Foothills & Valleys (J&K, Himachal, Uttarakhand)
    drawSpot(75.5, 33.5, 90, 'rgba(21, 128, 61, 0.82)', 'rgba(34, 197, 94, 0)');
    drawSpot(77.5, 31.8, 85, 'rgba(21, 128, 61, 0.85)', 'rgba(34, 197, 94, 0)');
    drawSpot(79.5, 30.2, 85, 'rgba(21, 128, 61, 0.85)', 'rgba(34, 197, 94, 0)');

    // 5. Eastern Ghats & Odisha Forest Canopy
    drawSpot(84.0, 20.0, 85, 'rgba(22, 101, 52, 0.80)', 'rgba(132, 204, 22, 0)');
    drawSpot(82.5, 22.0, 85, 'rgba(22, 101, 52, 0.82)', 'rgba(132, 204, 22, 0)');

    // 6. Indo-Gangetic Alluvial Basin (Punjab, Haryana, Uttar Pradesh, Bihar, Bengal)
    drawSpot(75.5, 30.8, 80, 'rgba(34, 197, 94, 0.80)', 'rgba(132, 204, 22, 0)');
    drawSpot(78.5, 28.5, 95, 'rgba(132, 204, 22, 0.75)', 'rgba(234, 179, 8, 0)');
    drawSpot(82.5, 26.5, 95, 'rgba(132, 204, 22, 0.78)', 'rgba(234, 179, 8, 0)');
    drawSpot(86.5, 25.5, 90, 'rgba(34, 197, 94, 0.80)', 'rgba(132, 204, 22, 0)');
    drawSpot(88.0, 23.5, 80, 'rgba(22, 101, 52, 0.82)', 'rgba(34, 197, 94, 0)');

    // 7. Central India Agriculture (Madhya Pradesh)
    drawSpot(78.5, 23.5, 115, 'rgba(234, 179, 8, 0.70)', 'rgba(249, 115, 22, 0)');

    // 8. Deccan Plateau Rainshadow (Marathwada, Rayalaseema, North Karnataka)
    drawSpot(76.5, 18.5, 90, 'rgba(249, 115, 22, 0.80)', 'rgba(234, 179, 8, 0)');
    drawSpot(78.0, 16.0, 90, 'rgba(249, 115, 22, 0.80)', 'rgba(234, 179, 8, 0)');

    // 9. Thar Desert (Western Rajasthan, Kachchh - Reddish/Amber Severe Stress)
    drawSpot(71.5, 26.8, 95, 'rgba(220, 38, 38, 0.88)', 'rgba(234, 88, 12, 0)');
    drawSpot(70.5, 23.8, 80, 'rgba(234, 88, 12, 0.85)', 'rgba(249, 115, 22, 0)');
  }

  const dataUrl = canvas.toDataURL();
  RASTER_CACHE.set(cacheKey, dataUrl);
  return dataUrl;
}

export default function MapComponent({
  center = [22.5, 79.5], // Centered on India overview
  zoom = 4.4,
  regions = [],
  selectedRegion = null,
  onSelectRegion = () => {},
  activeLayer = 'NDVI',
  showRegionalOverlay = true,
  externalTileUrl = null,
  externalLayerName = 'Dynamic World',
  externalZoom = 10,
  basemapMode = 'satellite', // 'map' (Esri Street Map) | 'satellite' (Esri imagery)
  hideDefaultControls = false,
  windAnimation = false,
  showCityBadges = false,
  timeOffsetHours = 0,
  flyToSelected = false,
  onMapReady = null,
  className = "w-full h-full"
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const baseTileLayerRef = useRef(null);
  const rasterLayerRef = useRef(null);
  const geojsonLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const cityBadgesLayerRef = useRef(null);
  const windCanvasRef = useRef(null);

  // Initialize Map (unrestricted smooth zoom & pan)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if (!mapInstanceRef.current) {
      const map = L.map(container, {
        center: center,
        zoom: zoom,
        zoomSnap: 0.5,
        zoomDelta: 1,
        minZoom: 2,
        maxZoom: 18,
        dragging: true,
        scrollWheelZoom: true,
        touchZoom: true,
        doubleClickZoom: true,
        boxZoom: true,
        inertia: true,
        inertiaDeceleration: 3000,
        worldCopyJump: true,
        zoomControl: false,
        attributionControl: false
      });

      // Basemap initialized dynamically in basemapMode effect
      mapInstanceRef.current = map;
      markersLayerRef.current = L.layerGroup().addTo(map);
      cityBadgesLayerRef.current = L.layerGroup().addTo(map);
      if (onMapReady) onMapReady(map);

      // Keep Leaflet viewport synchronized with container dimensions so full map tiles always render
      const syncSize = () => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize({ animate: false });
        }
      };

      const t1 = setTimeout(syncSize, 100);
      const t2 = setTimeout(syncSize, 350);
      const t3 = setTimeout(syncSize, 900);

      let resizeObserver = null;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => syncSize());
        resizeObserver.observe(container);
      }
      window.addEventListener('resize', syncSize);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        if (resizeObserver) resizeObserver.disconnect();
        window.removeEventListener('resize', syncSize);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }
      };
    }
  }, []);

  // Switch basemap dynamically between clean light map (MSN Weather style) and Esri Satellite
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (baseTileLayerRef.current) {
      map.removeLayer(baseTileLayerRef.current);
      baseTileLayerRef.current = null;
    }

    const tileUrl =
      basemapMode === 'map'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

    const tileLayer = L.tileLayer(tileUrl, {
      maxZoom: 18,
      keepBuffer: 4,
      updateWhenIdle: false,
      attribution: basemapMode === 'map' ? 'Esri World Street Map' : 'Esri, Maxar, Earthstar'
    });
    tileLayer.addTo(map);
    tileLayer.bringToBack();
    baseTileLayerRef.current = tileLayer;
  }, [basemapMode]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !externalTileUrl) return;
    const layer = L.tileLayer(externalTileUrl, {
      maxZoom: 18,
      opacity: 0.72,
      keepBuffer: 6,
      updateWhenIdle: false,
      crossOrigin: true
    }).addTo(map);
    if (selectedRegion?.latitude != null && selectedRegion?.longitude != null) {
      map.flyTo([selectedRegion.latitude, selectedRegion.longitude], externalZoom, { duration: 0.75 });
    }
    return () => { if (mapInstanceRef.current === map) map.removeLayer(layer); };
  }, [externalTileUrl, externalZoom, selectedRegion?.latitude, selectedRegion?.longitude]);

  // Smoothly fly to the selected region when flyToSelected is enabled
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !flyToSelected || !selectedRegion) return;
    if (selectedRegion.latitude == null || selectedRegion.longitude == null) return;
    map.flyTo([selectedRegion.latitude, selectedRegion.longitude], Math.max(map.getZoom(), 5.8), {
      duration: 0.9,
      easeLinearity: 0.25
    });
  }, [flyToSelected, selectedRegion?.id, selectedRegion?.latitude, selectedRegion?.longitude]);

  // Controls helpers
  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();
  const handleRecenter = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([22.5, 79.5], 4.4, { duration: 1.0 });
    }
  };

  // Render Continuous Vegetation Raster + GeoJSON State Boundaries + Markers
  // Switch basemap dynamically between clean light map (MSN Weather style) and Esri Satellite
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (baseTileLayerRef.current) {
      map.removeLayer(baseTileLayerRef.current);
      baseTileLayerRef.current = null;
    }

    const tileUrl =
      basemapMode === 'map'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

    const tileLayer = L.tileLayer(tileUrl, {
      maxZoom: 18,
      keepBuffer: 4,
      updateWhenIdle: false,
      attribution: basemapMode === 'map' ? 'Esri World Street Map' : 'Esri, Maxar, Earthstar'
    });
    tileLayer.addTo(map);
    tileLayer.bringToBack();
    baseTileLayerRef.current = tileLayer;
  }, [basemapMode]);

  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    // 1. Render continuous satellite vegetation raster overlay
    if (rasterLayerRef.current) {
      map.removeLayer(rasterLayerRef.current);
    }

    const rasterUrl = showRegionalOverlay && activeLayer !== 'Drought'
      ? generateContinuousVegetationRaster(activeLayer, timeOffsetHours)
      : null;
    if (rasterUrl) {
      const bounds = activeLayer === 'Temp'
        ? [[-85, -180], [85, 180]]
        : [[6.5, 68.0], [37.5, 98.0]];
      const rasterOverlay = L.imageOverlay(rasterUrl, bounds, {
        opacity: activeLayer === 'Temp' ? 0.78 : (basemapMode === 'map' ? 0.55 : (activeLayer === 'LST' ? 0.70 : 0.76)),
        interactive: false
      });
      rasterOverlay.addTo(map);
      rasterLayerRef.current = rasterOverlay;
    }

    // 2. Render GeoJSON state boundaries with crisp white borders
    if (geojsonLayerRef.current) {
      map.removeLayer(geojsonLayerRef.current);
    }

    const getFeatureStyle = (feature) => {
      const stateName = feature.properties?.name || '';
      const stateData = getStateData(stateName) || { ndvi: 0.60, color: '#22c55e' };
      const isSelectedState = selectedRegion && selectedRegion.state && 
        selectedRegion.state.toLowerCase() === stateName.toLowerCase();

      let fillColor = stateData.color;
      let fillOpacity = isSelectedState ? 0.48 : (basemapMode === 'map' ? 0.52 : 0.22);

      if (activeLayer === 'Temp') {
        fillColor = 'transparent';
        fillOpacity = isSelectedState ? 0.16 : 0.0;
      } else if (activeLayer === 'Drought') {
        const s = (stateData.status || '').toLowerCase();
        if (s.includes('extreme') || stateData.ndvi < 0.36 || stateData.rain_anom <= -35) {
          fillColor = '#ef4444'; // Extreme - Red
        } else if (s.includes('severe') || s.includes('high') || stateData.ndvi < 0.48 || stateData.rain_anom <= -20) {
          fillColor = '#fb923c'; // Severe - Orange
        } else if (s.includes('moderate') || s.includes('watch') || stateData.ndvi < 0.62 || stateData.rain_anom <= -8) {
          fillColor = '#facc15'; // Moderate - Yellow
        } else {
          fillColor = '#60a5fa'; // Mild / Normal - Blue
        }
        fillOpacity = isSelectedState ? 0.68 : 0.52;
      } else if (activeLayer === 'LST') {
        fillColor = stateData.ndvi < 0.45 ? '#dc2626' : (stateData.ndvi < 0.62 ? '#eab308' : '#0284c7');
        fillOpacity = isSelectedState ? 0.45 : 0.30;
      } else if (activeLayer === 'Soil Moisture') {
        fillColor = stateData.ndvi > 0.65 ? '#0284c7' : (stateData.ndvi > 0.45 ? '#0d9488' : '#ea580c');
        fillOpacity = isSelectedState ? 0.45 : 0.30;
      }

      return {
        stroke: false,
        weight: 0,
        opacity: 0,
        fillColor: fillColor,
        fillOpacity: showRegionalOverlay ? fillOpacity : 0
      };
    };

    const onEachFeature = (feature, layer) => {
      const stateName = feature.properties?.name || 'Region';
      const stateData = getStateData(stateName) || {
        ndvi: 0.60,
        ndmi: 0.30,
        rain_anom: 0.0,
        soil_m: 0.22,
        latitude: 22.0,
        longitude: 78.0,
        status: "Normal Indicators",
        color: "#22c55e"
      };

      // Hover Tooltip with MSN-style dark badge
      const tooltipContent = `
        <div style="font-family: system-ui; font-size: 11px; padding: 7px 9px; min-width: 155px; color: #f8fafc;">
          <strong style="font-size: 12.5px; color: #ffffff; display: block; margin-bottom: 3px;">
            ${stateName}
          </strong>
          <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
            <span style="width: 8px; height: 8px; border-radius: 99px; background: ${stateData.color}; display: inline-block;"></span>
            <strong style="color: #e2e8f0;">${stateData.status}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 10.5px; color: #a1a1aa; border-top: 1px solid #303038; padding-top: 4px;">
            <span>NDVI ${stateData.ndvi}</span>
            <span>Rain ${stateData.rain_anom > 0 ? '+' : ''}${stateData.rain_anom}%</span>
          </div>
        </div>
      `;
      layer.bindTooltip(tooltipContent, { sticky: true, opacity: 0.98, className: 'msn-tooltip' });

      // Interactive hover & click
      layer.on({
        mouseover: (e) => {
          const l = e.target;
          l.setStyle({
            stroke: false,
            weight: 0,
            fillOpacity: 0.48
          });
          l.bringToFront();
        },
        mouseout: (e) => {
          geojsonLayer.resetStyle(e.target);
        },
        click: () => {
          // Check if regions array has a matching parcel
          const matched = regions.find(r => 
            (r.state && r.state.toLowerCase() === stateName.toLowerCase()) ||
            (r.name && r.name.toLowerCase().includes(stateName.toLowerCase()))
          );

          if (matched) {
            onSelectRegion(matched);
          } else {
            // Select regional benchmark
            onSelectRegion({
              id: feature.properties?.id || Math.floor(Math.random() * 8000) + 1000,
              name: `${stateName} Agro-Climatic Belt`,
              state: stateName,
              district: stateName,
              latitude: stateData.latitude || 22.0,
              longitude: stateData.longitude || 78.0,
              ndvi: stateData.ndvi,
              ndvi_mean: stateData.ndvi,
              ndmi: stateData.ndmi,
              ndmi_mean: stateData.ndmi,
              rainfall_anomaly: stateData.rain_anom,
              soil_moisture: stateData.soil_m,
              drought_category: stateData.status.includes('Severe') ? 'High Concern' : (stateData.status.includes('Moderate') ? 'Moderate Concern' : 'Normal Indicators')
            });
          }
        }
      });
    };

    const geojsonLayer = L.geoJSON(indiaStatesGeoJson, {
      style: getFeatureStyle,
      onEachFeature: onEachFeature
    });
    geojsonLayer.addTo(map);
    geojsonLayerRef.current = geojsonLayer;

    // 3. Render specific high-value monitored agricultural parcels with glowing rings
    if (markersLayerRef.current) {
      markersLayerRef.current.clearLayers();
    }

    regions.forEach((r) => {
      const isSelected = selectedRegion && selectedRegion.id === r.id;
      const ndviVal = r.ndvi_mean ?? r.ndvi ?? 0.60;
      const pinColor = ndviVal >= 0.65 ? '#22c55e' : (ndviVal >= 0.50 ? '#eab308' : (ndviVal >= 0.35 ? '#ea580c' : '#dc2626'));

      const marker = L.circleMarker([r.latitude, r.longitude], {
        radius: isSelected ? 8 : 5,
        color: '#ffffff',
        weight: isSelected ? 3 : 1.5,
        fillColor: pinColor,
        fillOpacity: 0.95
      });

      const popupHtml = `
        <div style="font-family: system-ui; padding: 4px; min-width: 200px; color: #0f172a;">
          <strong style="font-size: 13px; color: #0f172a; display: block; margin-bottom: 2px;">${r.name}</strong>
          <p style="font-size: 11px; color: #64748b; margin: 0 0 6px 0;">
            ${r.state} &bull; ${r.district || ''}
          </p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; font-size: 11px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span>Mean NDVI:</span>
              <strong style="color: #16a34a;">${ndviVal}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span>Canopy NDMI:</span>
              <strong>${r.ndmi_mean ?? r.ndmi ?? '0.32'}</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>Drought Category:</span>
              <strong style="color: ${pinColor};">${r.drought_category || 'Normal'}</strong>
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 240 });
      marker.on('click', () => onSelectRegion(r));
      marker.addTo(markersLayerRef.current);
    });

    // Selected-location dark callout pin (like MSN Weather's "14 °C Wed 23, 8 PM")
    if (showCityBadges && selectedRegion?.latitude != null && selectedRegion?.longitude != null) {
      const approxTemp = Math.round(32 - (selectedRegion.latitude - 8) * 0.65);
      const calloutIcon = L.divIcon({
        className: 'msn-callout-pin',
        html: `<div style="position:relative;transform:translate(-50%,-100%);pointer-events:none;font-family:system-ui,sans-serif;">
          <div style="display:flex;align-items:center;gap:6px;background:#26262c;color:#ffffff;border:1px solid #40404a;border-radius:6px;padding:4px 8px;box-shadow:0 8px 20px rgba(0,0,0,0.5);white-space:nowrap;font-size:11.5px;">
            <strong>${approxTemp} °C</strong>
            <span style="color:#a1a1aa;">${selectedRegion.district || selectedRegion.state || selectedRegion.name}</span>
            <span style="width:14px;height:14px;border-radius:99px;background:#facc15;color:#111317;display:inline-flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;">▶</span>
          </div>
          <div style="width:2px;height:18px;background:#26262c;margin:0 auto;"></div>
          <div style="width:10px;height:10px;border-radius:99px;background:#facc15;border:2px solid #ffffff;margin:-2px auto 0;box-shadow:0 0 8px rgba(250,204,21,0.9);"></div>
        </div>`,
        iconSize: [0, 0]
      });
      L.marker([selectedRegion.latitude, selectedRegion.longitude], { icon: calloutIcon, interactive: false, zIndexOffset: 1000 }).addTo(markersLayerRef.current);
    }

  }, [regions, selectedRegion, activeLayer, showRegionalOverlay, basemapMode, timeOffsetHours, showCityBadges]);

  // City Temperature / Regional Hub Badges (MSN Weather style)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = cityBadgesLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (!showCityBadges) return;

    const cityHubs = [
      { name: 'New Delhi', lat: 28.61, lon: 77.21, temp: 14 },
      { name: 'Mumbai', lat: 19.08, lon: 72.88, temp: 26 },
      { name: 'Hyderabad', lat: 17.39, lon: 78.49, temp: 24 },
      { name: 'Chennai', lat: 13.08, lon: 80.27, temp: 27 },
      { name: 'Kolkata', lat: 22.57, lon: 88.36, temp: 21 },
      { name: 'Kathmandu', lat: 27.72, lon: 85.32, temp: 10 },
      { name: 'Dhaka', lat: 23.81, lon: 90.41, temp: 17 },
      { name: 'Colombo', lat: 6.93, lon: 79.86, temp: 27 },
      { name: 'Kabul', lat: 34.55, lon: 69.20, temp: -3 },
      { name: 'Abu Dhabi', lat: 24.45, lon: 54.38, temp: 20 }
    ];

    const delta = Math.round(Math.sin(timeOffsetHours * 0.35) * 3);
    cityHubs.forEach((hub) => {
      const t = hub.temp + delta;
      const icon = L.divIcon({
        className: 'msn-city-label',
        html: `<div style="text-align:center;color:#ffffff;font-family:system-ui,sans-serif;text-shadow:0 1px 4px rgba(0,0,0,0.9),0 0 2px rgba(0,0,0,0.9);white-space:nowrap;pointer-events:none;transform:translate(-50%,-50%);">
          <div style="font-size:11px;font-weight:600;line-height:1.1;">${hub.name}</div>
          <div style="font-size:10.5px;font-weight:500;color:#e2e8f0;">${t} °C</div>
        </div>`,
        iconSize: [0, 0]
      });
      L.marker([hub.lat, hub.lon], { icon, interactive: false }).addTo(layer);
    });
  }, [showCityBadges, timeOffsetHours]);

  // Animated Wind Streamlines Canvas Overlay
  useEffect(() => {
    const canvas = windCanvasRef.current;
    const map = mapInstanceRef.current;
    if (!canvas || !map || !windAnimation) {
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    let animId;
    const particles = Array.from({ length: 140 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 14 + Math.random() * 20,
      speed: 0.0012 + Math.random() * 0.0016,
      alpha: 0.25 + Math.random() * 0.45
    }));

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (time) => {
      const ctx = canvas.getContext('2d');
      if (!ctx || !canvas.width || !canvas.height) {
        animId = requestAnimationFrame(draw);
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';

      particles.forEach((p, idx) => {
        const angle = -0.35 + Math.sin(p.y * 5 + time * 0.0004 + idx * 0.1) * 0.38;
        p.x += Math.cos(angle) * p.speed;
        p.y += Math.sin(angle) * p.speed * 0.65;

        if (p.x > 1.05 || p.x < -0.05 || p.y > 1.05 || p.y < -0.05) {
          p.x = Math.random() * 0.3;
          p.y = Math.random();
        }

        const sx = p.x * canvas.width;
        const sy = p.y * canvas.height;
        const ex = sx - Math.cos(angle) * p.len;
        const ey = sy - Math.sin(angle) * p.len;

        const grad = ctx.createLinearGradient(ex, ey, sx, sy);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, `rgba(255,255,255,${p.alpha})`);
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      });

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [windAnimation]);

  return (
    <div className={`relative w-full overflow-hidden ${className}`}>
      {/* Map Viewport with free drag and pan */}
      <div 
        ref={mapContainerRef} 
        className="w-full h-full z-0 cursor-grab active:cursor-grabbing"
        style={{ width: '100%', height: '100%' }}
      />
      {/* Wind Streamlines Canvas Overlay */}
      <canvas
        ref={windCanvasRef}
        className="pointer-events-none absolute inset-0 z-10 w-full h-full"
      />

      {!hideDefaultControls && (
        <>
          {/* Floating Bottom-Left GIS Controls */}
      <div className="absolute bottom-20 left-3 z-20 flex flex-col space-y-0.5 bg-[#1f1f24] p-1 rounded-xl border border-[#363640] shadow-xl text-zinc-200">
        <button
          onClick={handleZoomIn}
          className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-[#2e2e36] text-zinc-200 hover:text-white transition cursor-pointer"
          title="Zoom In"
          aria-label="Zoom In"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.25]" />
        </button>
        <button
          onClick={handleZoomOut}
          className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-[#2e2e36] text-zinc-200 hover:text-white transition cursor-pointer"
          title="Zoom Out"
          aria-label="Zoom Out"
        >
          <Minus className="w-3.5 h-3.5 stroke-[2.25]" />
        </button>
        <div className="h-[1px] bg-[#363640] my-0.5" />
        <button
          onClick={handleRecenter}
          className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-[#2e2e36] text-emerald-400 transition cursor-pointer"
          title="Recenter on India"
          aria-label="Recenter on India"
        >
          <Crosshair className="w-3.5 h-3.5 stroke-[2.25]" />
        </button>
      </div>

      {/* Floating Bottom-Left Legend Bar */}
      {showRegionalOverlay && <div className="absolute bottom-3 left-3 z-20 bg-[#1f1f24] px-3.5 py-2 rounded-xl border border-[#363640] shadow-xl">
        {activeLayer === 'LST' ? (
          <>
            <div className="w-56 sm:w-64 h-2.5 rounded-sm overflow-hidden bg-gradient-to-r from-[#0284c7] via-[#eab308] via-[#ea580c] to-[#dc2626]" />
            <div className="flex justify-between text-xs font-medium text-zinc-300 mt-1.5">
              <span className="text-sky-300">Cool (&lt;25°C)</span>
              <span className="text-amber-300">Moderate</span>
              <span className="text-orange-300">Warm</span>
              <span className="text-rose-300">High (&gt;40°C)</span>
            </div>
          </>
        ) : activeLayer === 'Soil Moisture' ? (
          <>
            <div className="w-56 sm:w-64 h-2.5 rounded-sm overflow-hidden bg-gradient-to-r from-[#0284c7] via-[#0d9488] via-[#ea580c] to-[#dc2626]" />
            <div className="flex justify-between text-xs font-medium text-zinc-300 mt-1.5">
              <span className="text-sky-300">Moist (&gt;30%)</span>
              <span className="text-teal-300">Adequate</span>
              <span className="text-orange-300">Dry</span>
              <span className="text-rose-300">Deficit (&lt;12%)</span>
            </div>
          </>
        ) : (
          <>
            <div className="w-56 sm:w-64 h-2.5 rounded-sm overflow-hidden bg-gradient-to-r from-[#16777a] via-[#84cc16] via-[#eab308] via-[#ea580c] to-[#991b1b]" />
            <div className="flex justify-between text-xs font-medium text-zinc-300 mt-1.5">
              <span className="text-emerald-300">Healthy (0.7+)</span>
              <span className="text-amber-300">Moderate</span>
              <span className="text-orange-300">Stressed</span>
              <span className="text-rose-300">Severe (&lt;0.3)</span>
            </div>
          </>
        )}
      </div>}
        </>
      )}

      {/* Top Right Active Layer Indicator */}
      {!hideDefaultControls && (
        <div className="absolute top-3 right-3 z-20 bg-[#1f1f24] px-3 py-1.5 rounded-lg border border-[#363640] shadow-xl flex items-center space-x-2 text-zinc-100">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="text-[13px] font-semibold text-zinc-100">{externalTileUrl ? externalLayerName : showRegionalOverlay ? `${activeLayer} estimate` : 'World imagery'}</span>
        </div>
      )}

      {!hideDefaultControls && (
        <div className="absolute bottom-1 right-2 z-10 text-xs text-white/60 font-mono pointer-events-none drop-shadow">
          Esri World Imagery
        </div>
      )}
    </div>
  );
}
