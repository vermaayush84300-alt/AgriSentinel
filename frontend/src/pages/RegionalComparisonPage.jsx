import React, { useState, useEffect } from 'react';
import { 
  GitCompare, 
  MapPin, 
  BarChart3, 
  Layers, 
  CloudRain, 
  Droplets, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingDown, 
  TrendingUp,
  Info,
  RefreshCw,
  Plus,
  X
} from 'lucide-react';
import { compareRegions, getPowerWeather } from '../services/api';
import { indiaStates, indiaUnionTerritories } from '../data/indiaAdministrativeAreas';

function AgriculturalZoneComparison({ regions = [] }) {
  // Default to selecting 3 diverse Indian regions
  const [selectedIds, setSelectedIds] = useState([
    regions[0]?.id || 1, // Maharashtra (Marathwada)
    regions[3]?.id || 4, // Punjab (Ludhiana)
    regions[5]?.id || 6  // Rajasthan (Thar Arid)
  ]);
  const [comparisonData, setComparisonData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchComparison = async () => {
    if (selectedIds.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const res = await compareRegions(selectedIds);
      setComparisonData(res.data);
    } catch (err) {
      console.warn("Backend comparison unavailable:", err);
      setError('Agricultural zone comparison is unavailable. Please retry.');
      setComparisonData(null);
      return;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComparison();
  }, [selectedIds]);

  const toggleRegion = (id) => {
    if (selectedIds.includes(id)) {
      if (selectedIds.length > 1) {
        setSelectedIds(selectedIds.filter(i => i !== id));
      }
    } else {
      if (selectedIds.length < 5) {
        setSelectedIds([...selectedIds, id]);
      }
    }
  };

  const compRegions = comparisonData?.regions || [];

  return (
    <div className="space-y-6 select-none max-w-7xl mx-auto pb-12">
      
      {/* Top Banner */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <GitCompare className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Multi-Region Agricultural & Drought Comparison
                <span className="text-[13px] font-mono px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                  {compRegions.length} Parcels Selected
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Standardized cross-regional benchmarking of canopy vitality, precipitation departures, and composite drought indicators.
              </p>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-400">
          Select 2 to 5 regions below to compare
        </div>
      </div>

      {/* Region Selector Pills */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="text-xs font-semibold text-slate-500 mb-2">Available Indian Agricultural Zones:</div>
        <div className="flex flex-wrap gap-2">
          {regions.map((r) => {
            const isSelected = selectedIds.includes(r.id);
            return (
              <button
                key={r.id}
                onClick={() => toggleRegion(r.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer flex items-center space-x-1.5 ${
                  isSelected
                    ? 'bg-sky-600 text-white font-bold shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{r.state || r.name}</span>
                {isSelected ? (
                  <X className="w-3 h-3 ml-1" />
                ) : (
                  <Plus className="w-3 h-3 text-slate-400 ml-1" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Comparison Metrics Grid / Cards */}
      {error && <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {compRegions.map((m) => {
          const isDrought = m.composite_drought_index >= 0.50;
          return (
            <div key={m.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between">
              <div>
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 leading-tight">
                      {m.name}
                    </h3>
                    <p className="text-[13px] text-slate-400 mt-0.5">
                      {m.state} &bull; {m.district || ''}
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                    isDrought ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    {m.drought_category}
                  </span>
                </div>

                {/* Metrics Matrix */}
                <div className="space-y-2.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200/70 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Mean NDVI (Canopy):</span>
                    <strong className="font-mono text-emerald-700 font-bold">{m.ndvi}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Foliage NDMI (Moisture):</span>
                    <strong className="font-mono text-sky-700 font-bold">{m.ndmi}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Rainfall Departure:</span>
                    <strong className={`font-mono font-bold ${m.rainfall_anomaly_pct < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {m.rainfall_anomaly_pct > 0 ? '+' : ''}{m.rainfall_anomaly_pct}%
                    </strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Soil Moisture (SMAP):</span>
                    <strong className="font-mono text-slate-800">{m.soil_moisture} m³/m³</strong>
                  </div>
                  <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                    <span className="text-slate-700 font-semibold">Composite Drought Index:</span>
                    <strong className={`font-mono font-bold ${isDrought ? 'text-red-700' : 'text-slate-800'}`}>
                      {m.composite_drought_index}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Status pill */}
              <div className="text-[13px] font-semibold text-slate-600 flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${m.ndvi >= 0.6 ? 'bg-emerald-500' : (m.ndvi >= 0.4 ? 'bg-amber-500' : 'bg-red-500')}`} />
                <span>{m.stress_status}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparison Summary Insights */}
      {comparisonData?.summary_insights && (
        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-5 text-xs text-sky-950 space-y-2">
          <div className="flex items-center space-x-2 font-bold text-sky-900">
            <Info className="w-4 h-4 text-sky-600" />
            <span>Automated Comparative Synthesis</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-slate-700 text-xs">
            {comparisonData.summary_insights.map((ins, i) => (
              <li key={i}>{ins}</li>
            ))}
          </ul>
          <p className="text-[13px] text-slate-500 mt-2">
            {comparisonData.correlation_notes}
          </p>
        </div>
      )}

    </div>
  );
}

export default function RegionalComparisonPage({ regions = [] }) {
  const [selected, setSelected] = useState(['Maharashtra', 'Punjab', 'Rajasthan']);
  const [weather, setWeather] = useState({});
  const [attempt, setAttempt] = useState(0);
  const areas = [...indiaStates, ...indiaUnionTerritories];

  useEffect(() => {
    const controller = new AbortController();
    setWeather({});
    selected.forEach(name => {
      const area = [...indiaStates, ...indiaUnionTerritories].find(a => a[0] === name);
      if (!area) return;
      getPowerWeather(area[1], area[2], controller.signal)
        .then(({ data }) => {
          if (!controller.signal.aborted) setWeather(prev => ({ ...prev, [name]: { data } }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setWeather(prev => ({ ...prev, [name]: { error: true } }));
        });
    });
    return () => controller.abort();
  }, [selected, attempt]);

  const toggle = name => setSelected(prev =>
    prev.includes(name) ? prev.filter(n => n !== name) : prev.length < 5 ? [...prev, name] : prev
  );

  return <div className="mx-auto max-w-7xl space-y-5 pb-10">
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h1 className="text-xl font-bold text-slate-900">Regional comparison</h1>
      <p className="mt-1 text-sm text-slate-600">Select up to 5 states or union territories to compare recent weather at representative city locations.</p>
    </section>
    {[[ 'States', indiaStates ], [ 'Union territories', indiaUnionTerritories ]].map(([label, list]) =>
      <section key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-bold text-slate-700">{label} ({list.length})</h2>
        <div className="flex flex-wrap gap-2">
          {list.map(([name]) => {
            const active = selected.includes(name);
            return <button key={name} type="button" aria-pressed={active}
              disabled={!active && selected.length >= 5} onClick={() => toggle(name)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${active ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-teal-50'}`}>
              {name} {active ? '×' : '+'}
            </button>;
          })}
        </div>
      </section>
    )}
    <div className="flex items-center justify-between">
      <h2 className="font-bold text-slate-800">Weather comparison · {selected.length}/5 selected</h2>
      <button type="button" onClick={() => setAttempt(n => n + 1)} className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-800">Refresh</button>
    </div>
    {selected.length < 2 && <p className="text-sm text-slate-600">Select at least two areas to compare.</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {selected.map(name => {
        const result = weather[name];
        const area = areas.find(a => a[0] === name);
        return <article key={name} className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="font-bold text-slate-900">{name}</h3>
          <p className="mt-1 text-xs text-slate-500">Point {area[1]}°, {area[2]}° · NASA POWER</p>
          {result?.data ? <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-teal-50 p-3"><span className="block text-slate-600">30-day rain</span><strong className="text-teal-800">{result.data.rain_total_mm} mm</strong></div>
            <div className="rounded-xl bg-sky-50 p-3"><span className="block text-slate-600">Mean temp.</span><strong className="text-sky-800">{result.data.mean_temp_c} °C</strong></div>
            {result.data.days?.length > 0 && <p className="col-span-2 text-xs text-slate-500">{result.data.days[0].date} – {result.data.days.at(-1).date}</p>}
          </div> : <p role="status" className="mt-4 text-sm text-slate-500">{result?.error ? 'Weather unavailable. Use Refresh to retry.' : 'Loading weather…'}</p>}
        </article>;
      })}
    </div>
    <details className="rounded-2xl border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer font-semibold text-teal-800">Compare monitored agricultural zones</summary>
      <div className="mt-4"><AgriculturalZoneComparison regions={regions} /></div>
    </details>
  </div>;
}
