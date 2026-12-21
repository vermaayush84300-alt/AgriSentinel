import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import normals from '../assets/climate_normals.json';

export const ZONES = [
  ['A','#238b45','Tropical'], ['BW','#d73027','Desert'], ['BS','#f59e0b','Steppe'],
  ['C','#67b7e1','Temperate'], ['D','#7188c5','Continental'], ['E','#d6c8dd','Polar']
];
const zoneColors = Object.fromEntries(ZONES.map(([key,color]) => [key,color]));
function changeColor(delta) {
  return delta < 0 ? '#397db8' : delta < 0.3 ? '#f1d58b' : delta < 0.7 ? '#e99b46' : '#c74636';
}
function rainColor(mm) {
  return mm < 0.1 ? '#e2e8d5' : mm < 2 ? '#8fd4bd' : mm < 10 ? '#43a7bb' : mm < 30 ? '#337dc0' : '#5544ad';
}
import states from '../assets/india_states_simplified.json';

const INDIA = [[6, 68], [38, 98]];
const LIMITS = [[4, 65], [40, 101]];
const STOPS = [[-10,[49,83,190]],[5,[54,170,198]],[18,[59,166,103]],[27,[239,173,49]],[35,[201,55,48]]];
function color(value) {
  const v = Math.max(-10, Math.min(35, value));
  for (let i = 1; i < STOPS.length; i++) {
    const [lo, a] = STOPS[i-1], [hi, b] = STOPS[i];
    if (v <= hi) return 'rgb(' + a.map((c,j) => Math.round(c + (b[j]-c)*(v-lo)/(hi-lo))).join(',') + ')';
  }
  return 'rgb(201,55,48)';
}
function raster(data, mode) {
  const zoom = 5, crs = L.CRS.EPSG3857;
  const nw = crs.latLngToPoint(L.latLng(38, 67), zoom);
  const se = crs.latLngToPoint(L.latLng(6, 100), zoom);
  const width = se.x - nw.x, height = se.y - nw.y;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * 2); canvas.height = Math.ceil(height * 2);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(2, 2);
  const project = (lat, lon) => {
    const p = crs.latLngToPoint(L.latLng(lat, lon), zoom);
    return [p.x - nw.x, p.y - nw.y];
  };
  ctx.beginPath();
  states.features.forEach(f => {
    const polygons = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates :
      f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : [];
    polygons.forEach(poly => poly.forEach(ring => {
      ring.forEach(([lon,lat], i) => {
        const [x,y] = project(lat,lon);
        if (i === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      });
      ctx.closePath();
    }));
  });
  ctx.clip('evenodd');
  function cell(lat, lon, dy, dx, value) {
    if (mode === 'zones' ? !zoneColors[value] : !Number.isFinite(value)) return;
    const [x,y] = project(lat+dy/2,lon-dx/2);
    const [right,bottom] = project(lat-dy/2,lon+dx/2);
    ctx.fillStyle = mode === 'zones' ? zoneColors[value] : mode === 'change' ? changeColor(value) : mode === 'rain' ? rainColor(value) : color(value);
    ctx.fillRect(x,y,right-x+0.6,bottom-y+0.6);
  }
  if (mode === 'zones' || mode === 'change') {
    normals.forEach(p => cell(p.lat,p.lon,0.5,0.625, mode === 'change' ? p['1991'].temp - p['1981'].temp : p['1991'].zone));
  } else if (mode === 'history' || mode === 'rain') {
    (data.cells || []).forEach(p => cell(p.latitude,p.longitude,data.latitude_step || 0.5,data.longitude_step || 0.625,mode === 'rain' ? p.rain_mm : p.temperature_c));
  } else {
    const points = data.points || [];
    // Interpolate only close to the available Kashmir stations.
    for (let lat=32; lat<=36; lat+=0.15) for (let lon=72.5; lon<=77; lon+=0.15) {
      let sum=0, weight=0;
      points.forEach(p => {
        const d2 = (lat-p.latitude)**2 + ((lon-p.longitude)*Math.cos(lat*Math.PI/180))**2;
        if (d2 > 1.1**2 || !Number.isFinite(p.temperature_c)) return;
        const w = 1/Math.max(d2,0.0001);
        sum += w*p.temperature_c; weight += w;
      });
      if (weight) cell(lat,lon,0.15,0.15,sum/weight);
    }
  }
  return canvas;
}

export default function ClimateStationMap({ data, mode }) {
  const container = useRef(null);
  const map = useRef(null);
  useEffect(() => {
    const instance = L.map(container.current, {
      maxBounds: LIMITS, maxBoundsViscosity: 1, worldCopyJump: false, scrollWheelZoom: false
    }).fitBounds(INDIA, { padding: [12,12] });
    const constrain = () => {
      instance.invalidateSize();
      instance.setMinZoom(instance.getBoundsZoom(INDIA, false, [24,24]));
    };
    constrain();
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18, noWrap: true, attribution: 'Tiles &copy; Esri'
    }).addTo(instance);
    L.geoJSON(states, { interactive: false, style: { color: '#fff', weight: 0.8, fill: false, opacity: 0.8 } }).addTo(instance);
    map.current = instance;
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(constrain) : null;
    observer?.observe(container.current);
    return () => { observer?.disconnect(); instance.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    if (!map.current || !data) return;
    const instance = map.current;
    const canvas = raster(data, mode);
    if (!canvas) return;
    canvas.style.position = 'absolute';
    canvas.style.pointerEvents = 'none';
    canvas.style.opacity = '0.9';
    const pane = instance.getPane('overlayPane');
    pane.appendChild(canvas);
    const position = () => {
      const nw = instance.latLngToLayerPoint([38,67]);
      const se = instance.latLngToLayerPoint([6,100]);
      L.DomUtil.setPosition(canvas, nw);
      canvas.style.width = (se.x - nw.x) + 'px';
      canvas.style.height = (se.y - nw.y) + 'px';
    };
    position();
    instance.on('zoomend viewreset moveend resize', position);
    return () => { instance.off('zoomend viewreset moveend resize', position); canvas.remove(); };
  }, [data, mode]);
  return <div className="space-y-3">
    <div className="relative h-[420px] overflow-hidden rounded-xl border border-slate-200 sm:h-[540px]">
      <div ref={container} className="h-full w-full" aria-label="India temperature color map" />
      <button type="button" onClick={() => map.current?.fitBounds(INDIA, { padding: [12,12] })}
        className="absolute left-12 top-3 z-[500] rounded-lg bg-white px-3 py-2 text-xs font-semibold text-teal-900 shadow">Show all India</button>
    </div>
    {mode === 'rain' ? <div className="flex flex-wrap gap-3">{[['#e2e8d5','<0.1'],['#8fd4bd','0.1–2'],['#43a7bb','2–10'],['#337dc0','10–30'],['#5544ad','≥30']].map(([c,l]) => <span key={l} className="text-xs"><i className="mr-1 inline-block h-3 w-3" style={{background:c}}/>{l} mm</span>)}</div>
    : mode === 'zones' ? <div className="flex flex-wrap gap-3">{ZONES.map(([key,c,label]) => <span key={key} className="text-xs text-slate-700"><i className="mr-1 inline-block h-3 w-3 rounded" style={{background:c}}/>{label}</span>)}</div>
    : mode === 'change' ? <div className="flex flex-wrap gap-3">{[['#397db8','Cooling'],['#f1d58b','0–0.3 °C'],['#e99b46','0.3–0.7 °C'],['#c74636','≥0.7 °C']].map(([c,l]) => <span key={l} className="text-xs"><i className="mr-1 inline-block h-3 w-3" style={{background:c}}/>{l}</span>)}</div>
    : <><div className="h-2 rounded-full" style={{ background: 'linear-gradient(to right, #3153be, #36aac6, #3ba667, #efad31, #c93730)' }} />
    <div className="flex justify-between text-xs text-slate-600"><span>−10 °C</span><span>5 °C</span><span>18 °C</span><span>27 °C</span><span>35 °C</span></div></>}
  </div>;
}
