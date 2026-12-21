import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import states from '../assets/india_states_simplified.json';

const INDIA = [[6, 68], [37.5, 98]];
export default function ForestMap({ reserves, selected, focus, onSelect, tileUrl }) {
  const container = useRef(null);
  const map = useRef(null);
  const [showCover, setShowCover] = useState(false);
  useEffect(() => {
    const instance = L.map(container.current).fitBounds(INDIA, { padding: [12, 12] });
    map.current = instance;
    instance.getContainer().style.background = '#e4f2e5';
    const fallbackPane = instance.createPane('fallbackLand');
    fallbackPane.style.zIndex = '180';
    L.geoJSON(states, { pane: 'fallbackLand', interactive: false, style: {
      color: '#ffffff', weight: 1.2, fill: true, fillColor: '#c7ebc5', fillOpacity: 1, opacity: 1
    } }).addTo(instance);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18, attribution: 'Tiles &copy; Esri'
    }).addTo(instance);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => instance.invalidateSize()) : null;
    observer?.observe(container.current);
    return () => { observer?.disconnect(); instance.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    if (!map.current || !showCover) return;
    const instance = map.current;
    const cover = L.tileLayer.wms('https://services.terrascope.be/wms/v2', {
      layers: 'WORLDCOVER_2021_MAP', format: 'image/png', transparent: true, version: '1.1.1', maxZoom: 16
    }).addTo(instance);
    return () => { if (map.current === instance) instance.removeLayer(cover); };
  }, [showCover]);
  const latitude = selected?.latitude;
  const longitude = selected?.longitude;
  useEffect(() => {
    if (!map.current || latitude == null || longitude == null) return;
    map.current.flyTo([latitude, longitude], 10, { duration: 0.7 });
  }, [latitude, longitude, focus]);
  useEffect(() => {
    if (!map.current || latitude == null || longitude == null) return;
    const instance = map.current;
    const area = L.circle([latitude, longitude], {
      radius: 12000, stroke: false, fillColor: '#319b36', fillOpacity: 0.38, interactive: false
    }).addTo(instance);
    const marker = L.circleMarker([latitude, longitude], {
      radius: 8, color: '#fff', weight: 3, fillColor: '#27ae60', fillOpacity: 1
    }).addTo(instance);
    return () => { if (map.current === instance) { instance.removeLayer(area); instance.removeLayer(marker); } };
  }, [latitude, longitude]);
  useEffect(() => {
    if (!map.current || !tileUrl) return;
    const instance = map.current;
    const layer = L.tileLayer(tileUrl, { opacity: 0.75, maxZoom: 18 }).addTo(instance);
    return () => { if (map.current === instance) instance.removeLayer(layer); };
  }, [tileUrl]);
  return <><div className="relative h-[480px] overflow-hidden rounded-xl border border-slate-200">
    <div ref={container} className="h-full w-full" aria-label="India forest reserve map" />
    <button type="button" onClick={() => map.current?.fitBounds(INDIA, { padding: [12, 12] })}
      className="absolute left-3 top-3 z-[500] rounded-lg bg-white px-3 py-2 text-xs font-semibold text-teal-900 shadow">Show all India</button>
    <button type="button" onClick={() => setShowCover(v => !v)} aria-pressed={showCover}
      className="absolute right-3 top-3 z-[500] rounded-lg bg-white px-3 py-2 text-xs font-semibold text-teal-900 shadow">
      {showCover ? 'Hide WorldCover' : 'Load WorldCover'}
    </button>
    <div className="absolute bottom-5 left-3 z-[500] rounded-lg bg-white/95 px-3 py-2 text-xs text-slate-700 shadow">
      <div>{showCover ? 'ESA WorldCover 2021 · online tiles' : 'Esri satellite imagery'}</div>
      <div>Green tint marks the selected inspection zone</div>
      {tileUrl && <span className="ml-3 text-emerald-800">NDVI · selected area</span>}
    </div>
  </div>
  </>;
}
