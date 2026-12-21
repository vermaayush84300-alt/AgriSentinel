import React, { lazy, Suspense, useEffect, useState } from 'react';
import { CloudRain, Thermometer, CalendarDays } from 'lucide-react';
import { getIndiaClimateHistory, getTemperatureMap, getClimateForecast, getClimateModel } from '../services/api';
const ClimateStationMap = lazy(() => import('../components/ClimateStationMap'));

const stations = ['SRX','QAZ','KOK','PAH','GUL','KUP'];
const scenarios = ['SSP2-4.5','SSP5-8.5'];
const field = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800';
const lastHistory = new Date(Math.min(Date.now() - 14*86400000, Date.UTC(2027,11,31))).toISOString().slice(0,10);
const detail = (err, fallback) => typeof err.response?.data?.detail === 'string' ? err.response.data.detail : fallback;
const NORMAL_MAP = {};

export default function ClimateForecastPage() {
  const [draft, setDraft] = useState({ mode: 'history', date: '2024-01-08', scenario: 'SSP2-4.5', station: 'SRX' });
  const [query, setQuery] = useState(draft);
  const [mapData, setMapData] = useState(null);
  const [mapError, setMapError] = useState('');
  const [records, setRecords] = useState([]);
  const [forecastError, setForecastError] = useState('');
  const [model, setModel] = useState(null);
  const [revision, setRevision] = useState(0);
  const [regionalMode, setRegionalMode] = useState('zones');
  const change = (key, value) => setDraft(prev => ({ ...prev, [key]: value }));

  useEffect(() => {
    const controller = new AbortController();
    setMapData(null); setMapError('');
    const request = query.mode === 'history'
      ? getIndiaClimateHistory(query.date, controller.signal)
      : getTemperatureMap({ scenario: query.scenario, date: query.date, source: 'manuscript' }, controller.signal);
    request.then(res => { if (!controller.signal.aborted) setMapData(res.data); })
      .catch(err => { if (!controller.signal.aborted) setMapError(detail(err, 'Temperature map unavailable. Please retry.')); });
    return () => controller.abort();
  }, [query.mode, query.date, query.scenario, revision]);

  useEffect(() => {
    if (query.mode !== 'projection') return;
    const controller = new AbortController();
    setRecords([]); setForecastError('');
    getClimateForecast({ station: query.station, scenario: query.scenario, start_date: query.date, days: 14 }, controller.signal)
      .then(res => { if (!controller.signal.aborted) setRecords(res.data.records || []); })
      .catch(err => { if (!controller.signal.aborted) setForecastError(detail(err, 'Station estimates unavailable.')); });
    return () => controller.abort();
  }, [query.mode, query.station, query.scenario, query.date, revision]);
  useEffect(() => {
    let active = true;
    getClimateModel().then(res => { if (active) setModel(res.data); }).catch(() => {});
    return () => { active = false; };
  }, []);

  function chooseMode(mode) {
    setDraft(prev => ({ ...prev, mode, date: mode === 'history' ? '2024-01-08' : '2027-01-08' }));
  }
  function submit(e) {
    e.preventDefault();
    setQuery({ ...draft });
    setRegionalMode('data');
    setRevision(n => n + 1);
  }
  return <div className="mx-auto max-w-6xl space-y-5 pb-8">
    <header className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
      <div className="text-xs font-bold uppercase tracking-widest text-emerald-700">Climate explorer</div>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">India climate map</h1>
      <p className="mt-2 text-sm text-slate-600">Explore historical temperatures and station projections through 2027.</p>
    </header>
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap gap-2">
        {[['history','Historical climate'],['projection','SSP projections']].map(([key,label]) =>
          <button key={key} type="button" onClick={() => chooseMode(key)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${draft.mode === key ? 'bg-teal-800 text-white' : 'bg-slate-100 text-slate-700'}`}>{label}</button>)}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1 text-xs font-semibold text-slate-600"><span className="flex items-center gap-1"><CalendarDays size={14}/> Date</span>
          <input type="date" required className={field} min={draft.mode === 'history' ? '1981-01-01' : '2020-01-01'}
            max={draft.mode === 'history' ? lastHistory : '2027-12-31'} value={draft.date} onChange={e => change('date', e.target.value)} />
        </label>
        {draft.mode === 'projection' && <>
          <label className="grid gap-1 text-xs font-semibold text-slate-600">Scenario
            <select className={field} value={draft.scenario} onChange={e => change('scenario', e.target.value)}>{scenarios.map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="grid gap-1 text-xs font-semibold text-slate-600">Station
            <select className={field} value={draft.station} onChange={e => change('station', e.target.value)}>{stations.map(s => <option key={s}>{s}</option>)}</select></label>
        </>}
        <button className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white">{draft.mode === 'history' ? 'View history' : 'Run projection'}</button>
      </div>
      <p className="text-xs text-slate-600">{draft.mode === 'history' ? 'NASA POWER daily reanalysis, available from 1981 with a publication buffer.' : 'The manuscript contains six Kashmir stations. Projections are limited to 2020–2027.'}</p>
    </form>
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-bold text-slate-900">Regional climate atlas</h2>
          <p className="text-sm text-slate-600">India · NASA POWER climate normals</p></div>
        <div className="flex flex-wrap gap-2">{[['zones','Climate zones'],['change','Temperature change'],['data','Selected date']].map(([key,label]) =>
          <button key={key} onClick={() => setRegionalMode(key)} className={`rounded-lg px-3 py-2 text-sm ${regionalMode === key ? 'bg-teal-800 text-white' : 'bg-slate-100 text-slate-700'}`}>{label}</button>)}</div>
      </div>
      {regionalMode === 'data' && mapError && <p role="alert" className="text-sm text-amber-800">{mapError}</p>}
      {regionalMode === 'data' && !mapData && !mapError && <p role="status">Loading temperature grid…</p>}
      {(regionalMode !== 'data' || mapData) && <Suspense fallback={<p>Loading climate atlas…</p>}><ClimateStationMap data={regionalMode === 'data' ? mapData : NORMAL_MAP} mode={regionalMode === 'data' ? query.mode : regionalMode}/></Suspense>}
      <p className="text-xs text-slate-600">{regionalMode === 'zones'
        ? 'Simplified Köppen major groups from 1991–2020 monthly temperature and rainfall normals. Grid cells approximate regional climate.'
        : regionalMode === 'change' ? 'Change in mean annual temperature between 1981–2010 and 1991–2020 normals. The periods overlap.'
        : query.mode === 'history' ? 'Daily NASA POWER temperature for ' + query.date : 'Station projections near Kashmir for ' + query.date} Source: {regionalMode === 'data' && query.mode === 'projection' ? 'Manuscript SSP' : 'NASA POWER'}.</p>
    </section>
    {query.mode === 'projection' && <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="font-bold text-slate-900">Station projection · {query.station}</h2>
      {forecastError && <p role="alert" className="text-sm text-amber-800">{forecastError}</p>}
      {records[0] && <>
        <div className="grid gap-3 sm:grid-cols-2">{[[CloudRain,'Rainfall',records[0].rain_prediction,'mm/day'],[Thermometer,'Temperature',records[0].temp_prediction,'°C']].map(([Icon,label,value,unit]) =>
          <article key={label} className="rounded-xl bg-slate-50 p-4"><Icon size={18} className="text-teal-700"/><p className="text-sm text-slate-600">{label}</p><strong className="text-2xl">{value} {unit}</strong></article>)}</div>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Date','Rain estimate','Rain reference','Temp estimate','Temp reference'].map(x => <th key={x} className="p-2">{x}</th>)}</tr></thead>
          <tbody>{records.map(r => <tr key={r.date} className="border-t border-slate-100"><td className="p-2">{r.date}</td><td>{r.rain_prediction}</td><td>{r.rain_reference}</td><td>{r.temp_prediction}</td><td>{r.temp_reference}</td></tr>)}</tbody></table></div>
        <p className="text-xs text-slate-600">One-day estimates use preceding manuscript scenario values. References are projections.</p>
      </>}
    </section>}
    {model && <p className="text-xs text-slate-600">Manuscript model training {model.train_years} · Validation {model.validation_years} · Test {model.test_years}. {model.limitations}</p>}
  </div>;
}
