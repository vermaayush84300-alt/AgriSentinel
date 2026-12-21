import React, { useCallback, useEffect, useState } from 'react';
import { getVillageModel, getVillagePoints } from '../services/api';
import VillageDroughtMap from '../components/VillageDroughtMap';

const targets = [
  ['year_drought_index_t+1', 'Annual drought'],
  ['year_severe_drought_index_t+1', 'Annual severe drought'],
  ['kharif_drought_index_t+1', 'Kharif drought'],
  ['kharif_severe_drought_index_t+1', 'Kharif severe drought'],
  ['rabi_drought_index_t+1', 'Rabi drought'],
  ['rabi_severe_drought_index_t+1', 'Rabi severe drought']
];
const legend = [['#26866f', '0–0.25'], ['#d6a12b', '0.25–0.50'], ['#df6930', '0.50–0.75'], ['#a82d35', '0.75–1.00']];
const field = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800';

export default function VillageDroughtPage() {
  const [model, setModel] = useState(null);
  const [target, setTarget] = useState(targets[0][0]);
  const [year, setYear] = useState(2011);
  const [state, setState] = useState('');
  const [partition, setPartition] = useState('test');
  const [bounds, setBounds] = useState(null);
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const selectPoint = useCallback(point => setSelected(point), []);

  useEffect(() => {
    let active = true;
    getVillageModel().then(res => { if (active) setModel(res.data); })
      .catch(() => { if (active) setError('Village model is unavailable. Check the backend connection.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!bounds) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setSelected(null);
    getVillagePoints({ ...bounds, target, year, partition, state: state || undefined }, controller.signal)
      .then(res => { setResult(res.data); setLoading(false); })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult(null); setLoading(false); setError('Could not load village predictions.');
        }
      });
    return () => controller.abort();
  }, [bounds, target, year, state, partition]);

  const metrics = model?.metrics?.test?.[target];
  const points = result?.points || [];
  const counts = [0, 0, 0, 0];
  points.forEach(p => { if (Number.isFinite(p.prediction)) counts[Math.max(0, Math.min(3, Math.floor(p.prediction * 4)))]++; });
  const mean = points.length ? points.reduce((sum, p) => sum + p.prediction, 0) / points.length : null;
  return <div className="mx-auto max-w-[1500px] space-y-5 p-4 sm:p-6">
    <header className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-7">
      <div className="text-xs font-bold uppercase tracking-widest text-emerald-700">Spatial machine learning</div>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Village drought model</h1>
      <p className="mt-2 text-sm text-slate-600">Explore model estimates of the next indexed drought period using historical village indices.</p>
    </header>
    <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-4">
      <label className="grid gap-1 text-xs font-semibold text-slate-600">Index
        <select className={field} value={target} onChange={e => setTarget(e.target.value)}>
          {targets.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-xs font-semibold text-slate-600">Base year
        <select className={field} value={year} onChange={e => setYear(Number(e.target.value))}>
          {(model?.years || [2001, 2011]).map(y => <option key={y}>{y}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-xs font-semibold text-slate-600">State
        <select className={field} value={state} onChange={e => setState(e.target.value)}>
          <option value="">All states</option>
          {model?.states?.map(s => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-xs font-semibold text-slate-600">Data split
        <select className={field} value={partition} onChange={e => setPartition(e.target.value)}>
          <option value="test">Held-out test</option><option value="validation">Validation</option>
          <option value="train">Training</option><option value="all">All records</option>
        </select>
      </label>
    </div>
    {error && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-slate-900">Predicted drought index</h2>
        <span className="text-xs text-slate-600">{loading ? 'Loading points…' : `${result?.shown || 0} of ${result?.total || 0} visible villages`}</span>
      </div>
      <VillageDroughtMap points={result?.points || []} selected={selected} onBounds={setBounds} onSelect={selectPoint} />
      <div className="flex flex-wrap gap-3">{legend.map(([color, label]) => <span key={label} className="flex items-center gap-1.5 text-xs text-slate-600">
        <span className="h-3 w-3 rounded-full" style={{ background: color }} />{label}
      </span>)}</div>
      <p className="text-xs text-slate-500">Zoom or pan to explore more villages. Dense views show a deterministic sample of up to 1,200 points.</p>
      {selected && <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
        <strong>{selected.name}</strong> · {selected.district}, {selected.state}
        <div>Model estimate <strong>{selected.prediction}</strong> · CSV reference {selected.reference}</div>
      </div>}
    </section>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">Visible area analysis</h2>
      <p className="text-sm text-slate-600">Summary of the displayed village sample for {targets.find(t => t[0] === target)?.[1]} · base year {year}.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Mean prediction', mean == null ? '—' : mean.toFixed(3)], ['Sample villages', points.length.toLocaleString()], ['High index (≥0.75)', counts[3].toLocaleString()]].map(([label, value]) =>
          <div key={label} className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-emerald-900">{label}</p><strong className="text-2xl text-slate-900">{value}</strong></div>)}
      </div>
      <div className="space-y-2">{legend.map(([color, label], i) => <div key={label} className="flex items-center gap-3 text-xs text-slate-600">
        <span className="w-20">{label}</span><div className="h-3 flex-1 rounded bg-slate-100"><div className="h-3 rounded" style={{ background: color, width: `${points.length ? counts[i] / points.length * 100 : 0}%` }}/></div><span className="w-10 text-right">{counts[i]}</span>
      </div>)}</div>
      <p className="text-xs text-slate-500">Counts reflect the displayed sample, which can change as you zoom or pan. Higher values indicate greater predicted drought intensity.</p>
    </section>
    {metrics && <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">Held-out evaluation</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {[['MAE', metrics.mae], ['R²', metrics.r2], ['Persistence MAE', metrics.persistence_mae]].map(([label, value]) =>
          <div key={label} className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-600">{label}</div><strong className="text-xl text-slate-900">{value}</strong></div>)}
      </div>
      <p className="mt-3 text-xs text-slate-500">{model.metrics.limitations}</p>
    </section>}
  </div>;
}
