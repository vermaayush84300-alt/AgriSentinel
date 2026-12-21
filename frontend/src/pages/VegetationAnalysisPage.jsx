import React, { useEffect, useState } from 'react';
import { Layers, RefreshCw } from 'lucide-react';
import { getForestObservations } from '../services/api';

const date = d => d.toISOString().slice(0, 10);
const endDate = date(new Date());
const startDate = date(new Date(Date.now() - 90 * 86400000));
const metrics = [
  ['NDVI', 'Vegetation greenness'], ['NDMI', 'Vegetation moisture'],
  ['NDWI', 'Surface water signal'], ['EVI', 'Enhanced vegetation index']
];
const format = value => typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '—';

export default function VegetationAnalysisPage({ regions = [], selectedRegion, onSelectRegion }) {
  const region = selectedRegion || regions[0];
  const [start, setStart] = useState(startDate);
  const [end, setEnd] = useState(endDate);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const lat = region?.latitude;
  const lon = region?.longitude;
  const queryKey = JSON.stringify([lat, lon, start, end, revision]);
  const currentData = data?.key === queryKey ? data.response : null;
  useEffect(() => {
    if (lat == null || lon == null || !start || !end || start > end) return;
    const controller = new AbortController();
    getForestObservations({ latitude: lat, longitude: lon, start_date: start, end_date: end, radius_km: 5 }, controller.signal)
      .then(res => {
        if (controller.signal.aborted) return;
        setData({ key: queryKey, response: res.data });
        setMessage(res.data.count ? '' : 'No Sentinel-2 images found for this period.');
      })
      .catch(err => {
        if (!controller.signal.aborted) setMessage(err.response?.data?.detail || 'Unable to load satellite observations.');
      });
    return () => controller.abort();
  }, [lat, lon, start, end, revision, queryKey]);
  function reset() { setData(null); setMessage('Loading satellite observations…'); }
  return <div className="space-y-5 text-slate-800">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="flex items-center gap-2 text-xl font-bold"><Layers size={20}/> Vegetation Index Analysis</h1>
        <p className="text-sm text-slate-600">Sentinel-2 observations for the selected inspection area.</p></div>
      <select value={region?.id ?? ''} onChange={e => {
        const next = regions.find(r => String(r.id) === e.target.value);
        if (next) { reset(); onSelectRegion(next); }
      }} className="max-w-full rounded-lg border border-slate-300 bg-white p-2 text-sm">
        {regions.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
    </header>
    <section className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <label className="text-xs">Start date<input type="date" value={start} max={end} onChange={e => { reset(); setStart(e.target.value); }} className="mt-1 block rounded border border-slate-300 p-2"/></label>
      <label className="text-xs">End date<input type="date" value={end} min={start} max={endDate} onChange={e => { reset(); setEnd(e.target.value); }} className="mt-1 block rounded border border-slate-300 p-2"/></label>
      <button disabled={!region || !start || !end || start > end} onClick={() => { reset(); setRevision(n => n + 1); }}
        className="flex items-center gap-2 rounded-lg bg-teal-800 px-4 py-2 text-sm text-white disabled:opacity-50"><RefreshCw size={15}/> Recalculate indices</button>
      <p className="w-full text-xs text-slate-600">5 km radius around {region?.name || 'the selected location'}. Google Earth Engine connection required.</p>
    </section>
    {message && <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{message}</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(([key, desc]) => <article key={key} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-teal-800">{key}</h2>
        <p className="mt-2 text-3xl font-bold">{format(currentData?.statistics?.[key + '_mean'])}</p>
        <p className="mt-1 text-sm text-slate-600">{desc}</p>
      </article>)}
    </div>
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="mb-2 font-bold">Spatial statistics</h2>
      {currentData?.count > 0 ? <>
        <p className="mb-3 text-xs text-slate-600">{currentData.source} · {currentData.count} images · {currentData.method}</p>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="bg-slate-50"><tr>{['Index','Mean','Median','Min','Max','Std dev'].map(x => <th key={x} className="p-2">{x}</th>)}</tr></thead>
          <tbody>{metrics.map(([key]) => <tr key={key} className="border-b border-slate-100"><th className="p-2">{key}</th>
            {['mean','median','min','max','stdDev'].map(s => <td key={s} className="p-2">{format(currentData.statistics?.[key + '_' + s])}</td>)}
          </tr>)}</tbody>
        </table></div>
      </> : <p className="text-sm text-slate-600">Statistics appear when satellite observations are available.</p>}
    </section>
  </div>;
}
