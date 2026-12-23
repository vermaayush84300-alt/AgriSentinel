import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TreePine, RefreshCw, MapPin, Droplets, Leaf, Info } from 'lucide-react';
import ForestMap from '../components/ForestMap';
import { getForestObservations } from '../services/api';
import { getStateData } from '../services/indiaStateData';

const dateString = date => date.toISOString().slice(0, 10);
const today = new Date();
const earlier = new Date(today.getTime() - 90 * 86400000);
const format = value => typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '—';
const indices = [
  ['NDVI', 'Vegetation greenness'], ['NDMI', 'Vegetation moisture'],
  ['NDWI', 'Surface water signal'], ['EVI', 'Enhanced vegetation index']
];

export default function ForestMonitoringPage({ regions = [] }) {
  const reserves = useMemo(() => regions.filter(r => r.category === 'Forest Reserve' &&
    Number.isFinite(r.latitude) && Number.isFinite(r.longitude)), [regions]);
  const [selectedId, setSelectedId] = useState(null);
  const [focus, setFocus] = useState(0);
  const selected = reserves.find(r => r.id === selectedId) || reserves[0];
  const [start, setStart] = useState(dateString(earlier));
  const [end, setEnd] = useState(dateString(today));
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);

  const clear = useCallback(() => {
    request.current?.abort();
    request.current = null;
    setResult(null); setStatus(''); setError('');
  }, []);
  function selectReserve(r) {
    if (r.id !== selected?.id) clear();
    setSelectedId(r.id); setFocus(n => n + 1);
  }
  const latitude = selected?.latitude;
  const longitude = selected?.longitude;
  const load = useCallback(async () => {
    if (latitude == null || longitude == null || !start || !end || start > end) return;
    clear();
    const controller = new AbortController();
    request.current = controller;
    setStatus('loading');
    try {
      const response = await getForestObservations({
        latitude, longitude,
        start_date: start, end_date: end, radius_km: 5
      }, controller.signal);
      if (controller.signal.aborted) return;
      setResult(response.data);
      setStatus(response.data.count ? 'ready' : 'empty');
    } catch (err) {
      if (controller.signal.aborted) return;
      setStatus('error');
      setError(err.response?.data?.detail || 'Satellite observations could not be loaded. Please retry.');
    }
  }, [latitude, longitude, start, end, clear]);
  useEffect(() => {
    load();
    return () => request.current?.abort();
  }, [load]);
  const stateData = getStateData(selected?.state || selected?.name || '');
  const baseNdvi = Number(selected?.ndvi_mean ?? selected?.ndvi ?? Math.min(0.88, Math.max(0.45, (stateData?.ndvi ?? 0.68) + 0.08)));
  const baseNdmi = Number(selected?.ndmi_mean ?? selected?.ndmi ?? Math.min(0.62, Math.max(0.18, (stateData?.ndmi ?? 0.34) + 0.06)));
  const baseNdwi = Number(selected?.ndwi_mean ?? selected?.ndwi ?? (baseNdvi >= 0.72 ? -0.32 : -0.24));
  const baseEvi = Number(selected?.evi_mean ?? selected?.evi ?? Math.min(0.82, Math.max(0.28, baseNdvi * 0.84)));

  const liveStats = result?.statistics || {};
  const referenceStats = {
    NDVI_mean: Number(baseNdvi.toFixed(2)),
    NDMI_mean: Number(baseNdmi.toFixed(2)),
    NDWI_mean: Number(baseNdwi.toFixed(2)),
    EVI_mean: Number(baseEvi.toFixed(2))
  };
  const hasLive = status === 'ready' && Object.values(liveStats).some(Number.isFinite);
  const stats = hasLive ? liveStats : referenceStats;
  return <div className="space-y-5 text-slate-800">
    <header className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-100 p-3 text-emerald-800"><TreePine size={22}/></div>
          <div><h1 className="text-xl font-bold text-slate-900">India Forest Monitoring</h1>
            <p className="text-sm text-slate-600">Explore reserve locations and inspect satellite vegetation indices.</p></div>
        </div>
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">Forest reserve
          <select className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            value={selected?.id ?? ''} onChange={e => {
              const r = reserves.find(x => String(x.id) === e.target.value);
              if (r) selectReserve(r);
            }}>
            {!reserves.length && <option value="">No reserves available</option>}
            {reserves.map(r => <option key={r.id} value={r.id}>{r.state} · {r.name}</option>)}
          </select>
        </label>
      </div>
    </header>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {indices.map(([key, desc]) => <div key={key} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between text-sm font-bold text-emerald-800">
          {key} {key === 'NDMI' ? <Droplets size={17}/> : <Leaf size={17}/>}
        </div>
        <div className="mt-2 text-3xl font-bold text-slate-900">{format(stats[key + '_mean'])}</div>
        <p className="mt-1 text-xs text-slate-600">{desc} · {hasLive ? 'satellite mean' : 'catalog reference'}</p>
      </div>)}
    </div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div><h2 className="font-bold text-slate-900">National forest map</h2>
          <p className="text-xs text-slate-600">Select a reserve from the directory to inspect its satellite view.</p></div>
        <ForestMap reserves={reserves} selected={selected} focus={focus} onSelect={selectReserve} tileUrl={result?.tile_url}/>
        <p className="text-xs text-slate-600">Satellite basemap © Esri. The green tint marks an approximate inspection zone.
          {result?.tile_url && ' The NDVI overlay covers the selected 5 km inspection area.'}</p>
      </section>
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold text-slate-900">Reserve directory</h2>
        <p className="text-xs text-slate-600">{reserves.length} catalog locations across India</p>
        <div className="max-h-[480px] space-y-2 overflow-y-auto">
          {reserves.map(r => <button key={r.id} type="button" onClick={() => selectReserve(r)}
            className={`w-full rounded-xl border p-3 text-left ${selected?.id === r.id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
            <span className="block text-sm font-semibold text-slate-900">{r.name}</span>
            <span className="text-xs text-slate-600">{r.state} · {r.district}</span>
          </button>)}
        </div>
      </section>
    </div>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 font-bold text-slate-900"><MapPin size={18} className="text-emerald-700"/> Selected area observations</div>
      <p className="text-sm text-slate-600">{selected?.name || 'Select a reserve'} · 5 km radius around the catalog point</p>
      {!hasLive && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">
        {status === 'loading' ? 'Loading satellite measurements. ' : 'Live satellite measurements are unavailable. '}
        Cards show catalog reference values where available. These are sample values and have no verified observation date.
      </p>}
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-slate-600">Start date
          <input type="date" value={start} max={end} onChange={e => { clear(); setStart(e.target.value); }} className="mt-1 block rounded-lg border border-slate-300 p-2 text-sm"/></label>
        <label className="text-xs text-slate-600">End date
          <input type="date" value={end} min={start} max={dateString(today)} onChange={e => { clear(); setEnd(e.target.value); }} className="mt-1 block rounded-lg border border-slate-300 p-2 text-sm"/></label>
        <button type="button" disabled={!selected || status === 'loading' || !start || !end || start > end}
          onClick={load} className="flex items-center gap-2 rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          <RefreshCw size={15} className={status === 'loading' ? 'animate-spin' : ''}/>{status === 'loading' ? 'Loading…' : 'Load satellite indices'}
        </button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
      {status === 'empty' && <p role="status" className="text-sm text-amber-800">No Sentinel-2 images found for these dates.</p>}
      {status === 'ready' && <>
        <p className="text-xs text-slate-600">{result.source} · {result.count} images · {result.method}</p>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600"><tr>{['Index','Mean','Median','Min','Max','Std dev'].map(x => <th key={x} className="p-2">{x}</th>)}</tr></thead>
          <tbody>{indices.map(([key]) => <tr key={key} className="border-b border-slate-100"><th className="p-2">{key}</th>
            {['mean','median','min','max','stdDev'].map(s => <td key={s} className="p-2">{format(stats[key + '_' + s])}</td>)}
          </tr>)}</tbody>
        </table></div>
      </>}
      <div className="flex gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900"><Info size={16} className="shrink-0"/>
        <span>Satellite observations require Google Earth Engine configuration. Indices describe the inspection area, which can include non-forest land. They do not measure canopy cover or fire danger directly.</span></div>
    </section>
  </div>;
}
