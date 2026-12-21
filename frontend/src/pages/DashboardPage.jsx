import React, { useEffect, useState } from 'react';
import {
  Activity, ArrowRight, CloudRain, Droplets, Leaf, MapPin,
  Satellite, Sprout, Thermometer, TriangleAlert
} from 'lucide-react';
import MapComponent from '../components/MapComponent';
import RainfallMap from '../components/RainfallMap';
import { getPowerWeather } from '../services/api';

const formatNumber = (value, digits = 1) =>
  value == null || !Number.isFinite(Number(value)) ? '—' : Number(value).toFixed(digits);

function WeatherChart({ days }) {
  const width = 430;
  const peak = Math.max(0, ...days.map(day => day.rain_mm));
  const max = peak > 0 ? peak * 1.1 : 1;
  const step = width / days.length;
  return (
    <svg viewBox="0 0 480 145" className="w-full h-40" role="img" aria-label="Daily rainfall in millimeters from NASA POWER">
      {[0, 1, 2, 3].map(i => {
        const y = 120 - i * 36;
        return <g key={i}><line x1="45" x2="475" y1={y} y2={y} stroke="#dce7e5" strokeDasharray="3 4" />
          <text x="39" y={y+4} textAnchor="end" fontSize="10" fill="#52676a">{(max*i/3).toFixed(max < 2 ? 2 : 1)}</text></g>;
      })}
      {days.map((day, i) => {
        const h = day.rain_mm / max * 108;
        return <rect key={day.date} x={45 + i * step + 2} y={120 - h} width={Math.max(1, step - 4)} height={h} rx="2" fill="#27867f"><title>{day.date}: {day.rain_mm} mm</title></rect>;
      })}
      <text x="45" y="140" fontSize="10" fill="#52676a">Rainfall (mm/day)</text>
    </svg>
  );
}

export default function DashboardPage({
  regions = [], selectedRegion, onSelectRegion = () => {}, setActiveTab = () => {}
}) {
  const region = selectedRegion || regions[0];
  const [layer, setLayer] = useState('NDVI');
  const [weather, setWeather] = useState({ status: 'idle' });
  const [weatherAttempt, setWeatherAttempt] = useState(0);
  const [rainMapOpen, setRainMapOpen] = useState(false);
  const lat = region?.latitude;
  const lon = region?.longitude;

  useEffect(() => {
    if (lat == null || lon == null) return;
    const controller = new AbortController();
    setWeather({ status: 'loading' });
    getPowerWeather(lat, lon, controller.signal)
      .then(({ data }) => setWeather({ status: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setWeather({ status: 'unavailable' });
      });
    return () => controller.abort();
  }, [lat, lon, weatherAttempt]);

  if (!region) return <div className="p-6 text-slate-600">Select a monitoring region to view the dashboard.</div>;

  const ndvi = region.ndvi_mean ?? region.ndvi;
  const ndmi = region.ndmi_mean ?? region.ndmi;
  const moisture = region.soil_moisture == null ? null : region.soil_moisture * 100;
  const risk = region.drought_category || 'Unclassified';
  const high = /high|severe/i.test(risk);
  const moderate = /moderate|watch/i.test(risk);
  const cards = [
    { label: 'Vegetation health', value: formatNumber(ndvi, 2), unit: 'NDVI', icon: Sprout, tone: 'teal', detail: 'Canopy greenness' },
    { label: 'Canopy moisture', value: formatNumber(ndmi, 2), unit: 'NDMI', icon: Leaf, tone: 'blue', detail: 'Vegetation water signal' },
    { label: 'Soil moisture', value: formatNumber(moisture), unit: '%', icon: Droplets, tone: 'violet', detail: 'Volumetric moisture' },
    { label: 'Drought status', value: risk, unit: '', icon: TriangleAlert, tone: high ? 'red' : moderate ? 'amber' : 'teal', detail: 'Regional classification' }
  ];

  return (
    <div className="dashboard-shell min-h-screen px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <section className="dashboard-hero relative overflow-hidden rounded-3xl px-5 py-6 sm:px-8 sm:py-8">
          <div className="hero-contours" aria-hidden="true" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#b9d9cc] bg-white/60 px-3 py-1 text-xs font-semibold tracking-wide text-[#28665e]">
                <Satellite size={14} /> Earth observation workspace
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-[#173e31] sm:text-4xl">Agricultural overview</h1>
              <p className="mt-2 max-w-xl text-sm text-[#46665e] sm:text-base">Monitor vegetation, moisture and drought signals across your selected region.</p>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-[#b9d9cc] bg-white/65 px-4 py-3 text-[#173e31]">
              <MapPin size={18} className="mt-0.5 shrink-0 text-[#26776b]" />
              <div>
                <div className="text-xs text-[#4a6c62]">Monitoring region</div>
                <div className="font-semibold">{region.state || region.name}</div>
                <div className="text-xs text-[#4a6c62]">{region.district || region.name}</div>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Regional indicators" className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ label, value, unit, icon: Icon, tone, detail }) => (
            <article key={label} className={`dashboard-card metric-card metric-${tone} rounded-2xl p-5`}>
              <div className="flex items-start justify-between gap-3">
                <span className="metric-icon flex h-11 w-11 items-center justify-center rounded-xl"><Icon size={22} /></span>
                <span className="metric-unit rounded-full px-2.5 py-1 text-xs font-semibold">{unit || 'Risk'}</span>
              </div>
              <h2 className="mt-4 text-sm font-semibold text-slate-600">{label}</h2>
              <div className="metric-value mt-1 text-2xl font-bold tracking-tight tabular-nums">{value}</div>
              <p className="mt-1 text-xs text-slate-500">{detail}</p>
            </article>
          ))}
        </section>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
          <section className="dashboard-card flex min-w-0 flex-col rounded-2xl p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="section-kicker">Spatial monitoring</div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">Regional map</h2>
              </div>
              <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1" aria-label="Map layer">
                {['NDVI', 'EVI', 'LST', 'Soil Moisture'].map(item => (
                  <button key={item} aria-pressed={layer === item} onClick={() => setLayer(item)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${layer === item ? 'bg-[#105344] text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}>{item}</button>
                ))}
              </div>
            </div>
            <div className="relative min-h-[340px] flex-1 overflow-hidden rounded-xl border border-[#d0dcd6] sm:min-h-[420px]">
              <div className="absolute inset-0">
              <MapComponent center={[22.5, 79.5]} zoom={4.4} regions={regions} selectedRegion={region}
                onSelectRegion={onSelectRegion} activeLayer={layer} className="h-full w-full" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">Select a map marker to inspect its regional indicators.</p>
          </section>

          <div className="space-y-5">
            <section className="dashboard-card rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="section-kicker">Weather history</div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900">Daily rainfall</h2>
                </div>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">NASA POWER</span>
              </div>
              {weather.status === 'ready' ? (
                <>
                  <div className="mt-4 flex flex-wrap gap-5">
                    <div><div className="flex items-center gap-1.5 text-xs text-slate-500"><CloudRain size={15} /> Total rainfall</div>
                      <div className="text-2xl font-bold text-[#105344]">{weather.data.rain_total_mm} <span className="text-sm">mm</span></div></div>
                    <div><div className="flex items-center gap-1.5 text-xs text-slate-500"><Thermometer size={15} /> Mean temperature</div>
                      <div className="text-2xl font-bold text-slate-800">{weather.data.mean_temp_c} <span className="text-sm">°C</span></div></div>
                  </div>
                  <WeatherChart days={weather.data.days} />
                  <p className="text-xs text-slate-600">{region.name} · {lat.toFixed(2)}°, {lon.toFixed(2)}°</p>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-teal-800">View weather location</summary>
                    <div className="mt-2 h-56 overflow-hidden rounded-xl">
                      <MapComponent key={`${lat},${lon}`} center={[lat, lon]} zoom={8}
                        regions={[region]} selectedRegion={region} onSelectRegion={onSelectRegion}
                        showRegionalOverlay={false} className="h-full w-full" />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">NASA POWER estimates apply to the selected point.</p>
                  </details>
                  <button type="button" onClick={() => setRainMapOpen(v => !v)} aria-expanded={rainMapOpen}
                    className="mt-3 rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-800">
                    {rainMapOpen ? 'Hide rainfall colors' : 'Show rainfall color map'}
                  </button>
                  {rainMapOpen && <RainfallMap key={`${lat},${lon}`} days={weather.data.days} />}
                  <details className="mt-3 text-sm text-slate-700">
                    <summary className="cursor-pointer font-semibold text-teal-800">Daily values</summary>
                    <div className="mt-2 max-h-40 overflow-auto">
                      <table className="w-full text-left text-xs"><thead><tr><th>Date</th><th>Rain (mm)</th><th>Temp (°C)</th></tr></thead>
                        <tbody>{weather.data.days.map(d => <tr key={d.date} className="border-t border-slate-100"><td>{d.date}</td><td>{d.rain_mm}</td><td>{d.temp_c}</td></tr>)}</tbody></table>
                    </div>
                  </details>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{weather.data.days[0].date}</span><span>{weather.data.days.at(-1).date}</span>
                  </div>
                </>
              ) : (
                <div className="my-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600" role="status">
                  {weather.status === 'loading' ? 'Loading daily weather…' : 'Weather data is currently unavailable.'}
                  {weather.status === 'unavailable' && (
                    <button onClick={() => setWeatherAttempt(n => n + 1)} className="ml-2 font-semibold text-[#105344] underline">Retry</button>
                  )}
                </div>
              )}
              <p className="mt-3 text-xs text-slate-500">30-day point estimates, with a 14-day publication buffer.</p>
            </section>

            <section className="dashboard-card rounded-2xl p-5">
              <div className="section-kicker">Regional briefing</div>
              <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900"><Activity size={20} className="text-[#187763]" /> Monitoring summary</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {region.name} has a regional drought classification of <strong className="text-slate-800">{risk}</strong>.
                Review the detailed assessment before making field decisions.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button onClick={() => setActiveTab('drought')} className="flex items-center justify-center gap-2 rounded-xl bg-[#105344] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#104c50]">Drought assessment <ArrowRight size={15} /></button>
                <button onClick={() => setActiveTab('vegetation')} className="rounded-xl border border-[#c9d9d4] bg-white px-3 py-2.5 text-sm font-semibold text-[#105344] hover:bg-teal-50">Vegetation analysis</button>
                  <button onClick={() => setActiveTab('village-drought')} className="rounded-xl border border-[#c9d9d4] bg-white px-3 py-2.5 text-sm font-semibold text-[#105344] hover:bg-teal-50 sm:col-span-2">Explore trained village drought map</button>
              </div>
            </section>
          </div>
        </div>
        <section className="dashboard-card rounded-2xl p-5">
          <div className="section-kicker">Monitoring network</div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Available regions</h2>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {regions.map(item => (
              <button key={item.id ?? item.name} onClick={() => onSelectRegion(item)}
                className={`rounded-xl border px-4 py-3 text-left transition ${item.id === region.id ? 'border-[#70ada4] bg-teal-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <div className="text-sm font-semibold text-slate-800">{item.name}</div>
                <div className="mt-1 text-xs text-slate-500">{item.state || 'Region'} · NDVI {formatNumber(item.ndvi_mean ?? item.ndvi, 2)}</div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
