import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import states from '../assets/india_states_simplified.json';

const INDIA = [[6, 68], [37.5, 98]];

// Generates a smooth India forest canopy spread overlay across major Indian forest biomes
function generateIndiaForestSpreadRaster() {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Bounding box: lat 6.0N to 37.5N, lon 68.0E to 98.0E
  const toX = (lon) => ((lon - 68.0) / (98.0 - 68.0)) * canvas.width;
  const toY = (lat) => ((37.5 - lat) / (37.5 - 6.0)) * canvas.height;

  const paintCanopy = (lon, lat, radiusPx, innerAlpha, color = '22, 163, 74') => {
    const x = toX(lon);
    const y = toY(lat);
    const grad = ctx.createRadialGradient(x, y, radiusPx * 0.1, x, y, radiusPx);
    grad.addColorStop(0, `rgba(${color}, ${innerAlpha})`);
    grad.addColorStop(0.55, `rgba(${color}, ${innerAlpha * 0.55})`);
    grad.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radiusPx, 0, Math.PI * 2);
    ctx.fill();
  };

  // 1. Western Ghats Evergreen & Sahyadri Belt (Kerala -> Karnataka -> Goa -> Maharashtra)
  paintCanopy(76.4, 9.8, 52, 0.78, '21, 128, 61');
  paintCanopy(76.1, 11.4, 54, 0.80, '21, 128, 61');
  paintCanopy(75.5, 13.0, 52, 0.78, '21, 128, 61');
  paintCanopy(74.4, 15.0, 48, 0.72, '22, 163, 74');
  paintCanopy(73.7, 17.6, 44, 0.65, '22, 163, 74');
  paintCanopy(73.6, 19.6, 36, 0.52, '34, 197, 94');

  // 2. Northeast Dense Evergreen Forest Belt (Assam, Meghalaya, Arunachal, Nagaland, Manipur, Mizoram, Tripura)
  paintCanopy(91.8, 25.4, 56, 0.82, '20, 83, 45');
  paintCanopy(93.6, 26.8, 62, 0.84, '20, 83, 45');
  paintCanopy(95.2, 27.6, 60, 0.85, '20, 83, 45');
  paintCanopy(94.4, 24.8, 54, 0.78, '21, 128, 61');
  paintCanopy(92.9, 23.6, 48, 0.75, '21, 128, 61');

  // 3. Himalayan Conifer & Montane Foothills (Uttarakhand, Himachal, J&K)
  paintCanopy(79.4, 30.2, 50, 0.72, '21, 128, 61');
  paintCanopy(77.4, 31.8, 50, 0.70, '21, 128, 61');
  paintCanopy(75.2, 33.4, 48, 0.62, '22, 163, 74');

  // 4. Central Indian Sal & Teak Belt (Satpura, Kanha, Pench, Bastar, Similipal, Chotanagpur)
  paintCanopy(80.6, 22.3, 68, 0.74, '22, 163, 74');
  paintCanopy(78.2, 22.4, 56, 0.64, '34, 197, 94');
  paintCanopy(82.4, 21.8, 62, 0.72, '22, 163, 74');
  paintCanopy(81.8, 19.6, 64, 0.76, '21, 128, 61');
  paintCanopy(84.6, 20.6, 58, 0.72, '21, 128, 61');
  paintCanopy(86.2, 21.8, 48, 0.70, '21, 128, 61');
  paintCanopy(85.0, 23.6, 50, 0.62, '34, 197, 94');

  // 5. Sundarbans Mangrove Delta
  paintCanopy(88.8, 22.0, 36, 0.78, '15, 118, 110');

  // 6. Eastern Ghats & Nallamala Hills
  paintCanopy(82.2, 17.8, 48, 0.62, '22, 163, 74');
  paintCanopy(79.1, 15.6, 42, 0.50, '34, 197, 94');
  paintCanopy(79.2, 13.7, 36, 0.45, '74, 222, 128');

  // 7. Aravalli & Gir Dry Deciduous Forests
  paintCanopy(73.7, 24.6, 36, 0.44, '74, 222, 128');
  paintCanopy(76.4, 27.3, 30, 0.40, '74, 222, 128');
  paintCanopy(70.8, 21.1, 34, 0.48, '74, 222, 128');

  // 8. Andaman & Nicobar Evergreen Forests
  paintCanopy(92.8, 12.2, 34, 0.80, '20, 83, 45');
  paintCanopy(93.8, 7.2, 28, 0.80, '20, 83, 45');

  return canvas.toDataURL();
}

export default function ForestMap({ reserves = [], selected, focus, onSelect, tileUrl }) {
  const container = useRef(null);
  const map = useRef(null);
  const markersLayer = useRef(null);
  const spreadLayer = useRef(null);
  const [showCover, setShowCover] = useState(false);
  const [showSpread, setShowSpread] = useState(true);

  // Initialize map once with free zoom & pan and state borders
  useEffect(() => {
    const instance = L.map(container.current, {
      minZoom: 3,
      maxZoom: 18,
      scrollWheelZoom: true,
      dragging: true
    }).fitBounds(INDIA, { padding: [12, 12] });
    map.current = instance;

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18,
      attribution: 'Tiles &copy; Esri'
    }).addTo(instance);

    markersLayer.current = L.layerGroup().addTo(instance);

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => instance.invalidateSize()) : null;
    observer?.observe(container.current);
    return () => {
      observer?.disconnect();
      instance.remove();
      map.current = null;
    };
  }, []);

  // Spread India forest canopy raster overlay (ON by default)
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    if (spreadLayer.current) {
      instance.removeLayer(spreadLayer.current);
      spreadLayer.current = null;
    }
    if (!showSpread) return;

    const url = generateIndiaForestSpreadRaster();
    if (!url) return;
    const overlay = L.imageOverlay(url, INDIA, { opacity: 0.78, interactive: false });
    overlay.addTo(instance);
    spreadLayer.current = overlay;
  }, [showSpread]);

  // Optional ESA WorldCover 2021 WMS layer
  useEffect(() => {
    if (!map.current || !showCover) return;
    const instance = map.current;
    const cover = L.tileLayer.wms('https://services.terrascope.be/wms/v2', {
      layers: 'WORLDCOVER_2021_MAP',
      format: 'image/png',
      transparent: true,
      version: '1.1.1',
      maxZoom: 16
    }).addTo(instance);
    return () => {
      if (map.current === instance) instance.removeLayer(cover);
    };
  }, [showCover]);

  // Fly to selected reserve when user picks one explicitly
  const latitude = selected?.latitude;
  const longitude = selected?.longitude;
  useEffect(() => {
    if (!map.current || latitude == null || longitude == null || !focus) return;
    map.current.flyTo([latitude, longitude], 7.5, { duration: 0.75 });
  }, [latitude, longitude, focus]);

  // Render ALL forest reserves (zones + interactive markers) with selected highlighted
  useEffect(() => {
    const instance = map.current;
    const group = markersLayer.current;
    if (!instance || !group) return;
    group.clearLayers();

    const list = reserves.length > 0 ? reserves : (selected ? [selected] : []);
    list.forEach((reserve) => {
      if (reserve.latitude == null || reserve.longitude == null) return;
      const isSelected = selected && (selected.id === reserve.id || selected.name === reserve.name);

      // Broad forest buffer zone around each reserve (borderless)
      L.circle([reserve.latitude, reserve.longitude], {
        radius: isSelected ? 48000 : 32000,
        stroke: false,
        fillColor: isSelected ? '#22c55e' : '#16a34a',
        fillOpacity: isSelected ? 0.34 : 0.22,
        interactive: false
      }).addTo(group);

      const marker = L.circleMarker([reserve.latitude, reserve.longitude], {
        radius: isSelected ? 8 : 5.5,
        color: '#ffffff',
        weight: isSelected ? 2.5 : 1.5,
        fillColor: isSelected ? '#4ade80' : '#16a34a',
        fillOpacity: 0.95
      }).addTo(group);

      marker.bindTooltip(
        `<div style="font-family:system-ui;font-size:11px;padding:4px 7px;color:#f8fafc;">
          <strong style="display:block;color:#4ade80;">${reserve.name}</strong>
          <span style="color:#a1a1aa;">${reserve.state || ''} ${reserve.district ? '· ' + reserve.district : ''}</span>
        </div>`,
        { direction: 'top', className: 'msn-tooltip', opacity: 0.98 }
      );

      marker.on('click', () => {
        if (onSelect) onSelect(reserve);
      });
    });
  }, [reserves, selected, onSelect]);

  // Optional Sentinel-2 NDVI tile layer
  useEffect(() => {
    if (!map.current || !tileUrl) return;
    const instance = map.current;
    const layer = L.tileLayer(tileUrl, { opacity: 0.78, maxZoom: 18 }).addTo(instance);
    return () => {
      if (map.current === instance) instance.removeLayer(layer);
    };
  }, [tileUrl]);

  return (
    <div className="relative h-[480px] overflow-hidden rounded-xl border border-[#35353f]">
      <div ref={container} className="h-full w-full" aria-label="India forest reserve map" />

      {/* Top-Left (offset clear of Leaflet +/- zoom control) */}
      <button
        type="button"
        onClick={() => map.current?.fitBounds(INDIA, { padding: [12, 12] })}
        className="absolute left-14 top-3 z-[500] rounded-lg border border-[#3a3a44] bg-[#1f1f24]/95 px-3 py-1.5 text-xs font-semibold text-zinc-100 shadow-lg hover:bg-[#2c2c34] cursor-pointer transition"
      >
        Show all India
      </button>

      {/* Top-Right Toggles */}
      <div className="absolute right-3 top-3 z-[500] flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowSpread((v) => !v)}
          aria-pressed={showSpread}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-lg cursor-pointer transition ${
            showSpread
              ? 'border-emerald-500/50 bg-emerald-600 text-white'
              : 'border-[#3a3a44] bg-[#1f1f24]/95 text-zinc-200 hover:bg-[#2c2c34]'
          }`}
        >
          {showSpread ? 'Forest spread: ON' : 'Forest spread: OFF'}
        </button>
        <button
          type="button"
          onClick={() => setShowCover((v) => !v)}
          aria-pressed={showCover}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-lg cursor-pointer transition ${
            showCover
              ? 'border-sky-500/50 bg-sky-600 text-white'
              : 'border-[#3a3a44] bg-[#1f1f24]/95 text-zinc-200 hover:bg-[#2c2c34]'
          }`}
        >
          {showCover ? 'Hide WorldCover' : 'Load WorldCover'}
        </button>
      </div>

      {/* Bottom-Left Legend */}
      <div className="absolute bottom-5 left-3 z-[500] rounded-lg border border-[#363640] bg-[#1f1f24]/95 px-3 py-2 text-xs text-zinc-200 shadow-xl space-y-1">
        <div className="font-semibold text-white">
          {showCover ? 'ESA WorldCover 2021 · online tiles' : 'India Forest Canopy Spread'}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-zinc-300">
          <span className="flex items-center gap-1">
            <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#14532d]" /> Dense evergreen
          </span>
          <span className="flex items-center gap-1">
            <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#16a34a]" /> Sal / teak belt
          </span>
          <span className="flex items-center gap-1">
            <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#4ade80]" /> Dry deciduous
          </span>
          <span className="flex items-center gap-1">
            <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#0f766e]" /> Mangroves
          </span>
        </div>
      </div>
    </div>
  );
}
