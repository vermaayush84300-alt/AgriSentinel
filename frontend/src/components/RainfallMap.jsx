import React, { lazy, Suspense, useEffect, useState } from 'react';
import { getIndiaRainMap } from '../services/api';
const ClimateStationMap = lazy(() => import('./ClimateStationMap'));

export default function RainfallMap({ days }) {
  const [day, setDay] = useState(days.at(-1)?.date || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!day) return;
    const controller = new AbortController();
    setData(null); setError('');
    getIndiaRainMap(day, controller.signal).then(res => {
      if (!controller.signal.aborted) setData(res.data);
    }).catch(() => {
      if (!controller.signal.aborted) setError('NASA POWER rainfall grid is unavailable. Try another date.');
    });
    return () => controller.abort();
  }, [day]);
  return <div className="mt-3 space-y-3">
    <label className="grid gap-1 text-xs font-semibold text-slate-600">Rainfall map date
      <select value={day} onChange={e => setDay(e.target.value)} className="rounded-lg border border-slate-200 bg-white p-2 text-sm">
        {[...days].reverse().map(d => <option key={d.date} value={d.date}>{d.date}</option>)}
      </select>
    </label>
    {error ? <p role="alert" className="text-sm text-amber-800">{error}</p>
      : data ? <Suspense fallback={<p>Loading map…</p>}><ClimateStationMap data={data} mode="rain" /></Suspense>
      : <p role="status" className="text-sm text-slate-600">Loading rainfall grid…</p>}
    <p className="text-xs text-slate-500">Daily NASA POWER rainfall across India. Colors represent grid estimates in mm for the selected date.</p>
  </div>;
}
