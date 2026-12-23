import React, { useState, useEffect, useRef } from 'react';
import { 
  Satellite, 
  Search, 
  Filter, 
  Download, 
  Layers, 
  Calendar, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  Info
} from 'lucide-react';
import MapComponent from '../components/MapComponent';
import { searchSatelliteImagery, getDynamicWorld, getCfsTemperature } from '../services/api';

export default function SatelliteExplorerPage({
  regions = [],
  selectedRegion,
  onSelectRegion,
  setActiveTab
}) {
  const [selectedSatellite, setSelectedSatellite] = useState('Sentinel-2');
  const [startDate, setStartDate] = useState('2024-01-01');
  const [endDate, setEndDate] = useState('2024-12-31');
  const [maxCloud, setMaxCloud] = useState(20);
  const [overlayMode, setOverlayMode] = useState('rgb');
  const [imageryList, setImageryList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeImage, setActiveImage] = useState(null);
  const [exportMessage, setExportMessage] = useState(null);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const [dw, setDw] = useState({ status: 'idle' });
  const [dwMode, setDwMode] = useState('labels');
  const [confidence, setConfidence] = useState(0.6);
  const dwRequest = useRef(null);
  const [cfs, setCfs] = useState({ status: 'idle' });
  const cfsRequest = useRef(null);

  const currentRegion = selectedRegion || regions[0] || {
    id: 1,
    name: "Marathwada Agricultural Drought Belt (Latur & Jalna)",
    state: "Maharashtra",
    district: "Latur",
    latitude: 18.40,
    longitude: 76.58,
    country: "India"
  };

  useEffect(() => {
    dwRequest.current?.abort();
    cfsRequest.current?.abort();
    setDw({ status: 'idle' });
    setCfs({ status: 'idle' });
    return () => { dwRequest.current?.abort(); cfsRequest.current?.abort(); };
  }, [currentRegion.id, currentRegion.latitude, currentRegion.longitude, startDate, endDate, confidence]);

  const loadCfs = async () => {
    cfsRequest.current?.abort();
    const controller = new AbortController();
    cfsRequest.current = controller;
    setCfs({ status: 'loading' });
    setOverlayMode('cfs');
    try {
      const { data } = await getCfsTemperature({
        latitude: currentRegion.latitude, longitude: currentRegion.longitude,
        start_date: startDate, end_date: endDate
      }, controller.signal);
      if (!controller.signal.aborted) setCfs({ status: data.count ? 'ready' : 'empty', data });
    } catch (err) {
      if (!controller.signal.aborted) setCfs({ status: 'error', message: err.response?.data?.detail || 'Live NOAA tile server busy — showing instant regional thermal spread.' });
    }
  };

  const loadDynamicWorld = async () => {
    dwRequest.current?.abort();
    const controller = new AbortController();
    dwRequest.current = controller;
    setDw({ status: 'loading' });
    setOverlayMode('dynamic');
    try {
      const { data } = await getDynamicWorld({
        latitude: currentRegion.latitude, longitude: currentRegion.longitude,
        start_date: startDate, end_date: endDate, radius_km: 5, confidence
      }, controller.signal);
      if (!controller.signal.aborted) setDw({ status: data.count ? 'ready' : 'empty', data });
    } catch (err) {
      if (!controller.signal.aborted) setDw({ status: 'error', message: err.response?.data?.detail || 'Unable to load Dynamic World.' });
    }
  };

  const downloadDynamicWorldSummary = () => {
    if (dw.status !== 'ready') return;
    const summary = {
      source: 'GOOGLE/DYNAMICWORLD/V1',
      region: currentRegion.name,
      latitude: currentRegion.latitude, longitude: currentRegion.longitude,
      radius_km: 5, start_date: startDate, end_date: endDate,
      confidence, image_count: dw.data.count, classes: dw.data.classes,
      attribution: dw.data.attribution
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dynamic-world-summary.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSearch = async () => {
    const id = ++requestId.current;
    setError('');
    setExportMessage(null);
    setImageryList([]);
    setActiveImage(null);
    if (!startDate || !endDate || startDate > endDate) {
      setLoading(false);
      setError('Choose a valid date interval with the start before the end.');
      return;
    }
    setLoading(true);
    try {
      const res = await searchSatelliteImagery({
        region_id: currentRegion.id,
        latitude: currentRegion.latitude,
        longitude: currentRegion.longitude,
        start_date: startDate,
        end_date: endDate,
        satellite_source: selectedSatellite,
        max_cloud_percentage: maxCloud
      });
      if (id !== requestId.current) return;
      const items = res.data.imagery || [];
      setImageryList(items);
      setActiveImage(items[0] || null);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err.response?.data?.detail || 'Unable to reach the satellite catalog. Please retry.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  useEffect(() => {
    handleSearch();
    return () => { requestId.current += 1; };
  }, [currentRegion.id, currentRegion.latitude, currentRegion.longitude, selectedSatellite]);

  const handleExport = () => {
    if (!activeImage) return;
    const blob = new Blob([JSON.stringify(activeImage, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeImage.product_id}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportMessage('Observation metadata downloaded.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Satellite className="w-5 h-5 text-emerald-600" />
            <span>Satellite Explorer & Spectral Acquisition</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Retrieve, cloud-mask, and inspect calibrated Earth Observation products across optical, thermal, and radar sensors.
          </p>
        </div>

        {/* Region Selector */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-600">Target Region:</span>
          <select
            value={currentRegion.id}
            onChange={(e) => {
              const r = regions.find((x) => x.id === parseInt(e.target.value));
              if (r) onSelectRegion(r);
            }}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-800 shadow-2xs"
          >
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Satellite Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Satellite Constellation</label>
            <select
              value={selectedSatellite}
              onChange={(e) => setSelectedSatellite(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium text-slate-800"
            >
              <option value="Sentinel-2">Sentinel-2 (MSI Harmonized L2A)</option>
              <option value="Sentinel-1">Sentinel-1 (SAR C-Band GRD)</option>
              <option value="Landsat-8">Landsat-8 (Collection 2 Tier 1 L2)</option>

            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Date Interval</label>
            <div className="flex items-center space-x-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium text-slate-700"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium text-slate-700"
              />
            </div>
          </div>

          {/* Cloud Cover Slider */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-slate-700">Max Cloud Cover</label>
              <span className="text-xs font-bold text-emerald-700">{maxCloud}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={maxCloud}
              onChange={(e) => setMaxCloud(parseInt(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="text-xs text-slate-400 mt-0.5">QA60 mask excludes cirrus/opaque pixels</div>
          </div>

          {/* Search Button */}
          <div className="flex items-end">
            <button
              onClick={handleSearch}
              disabled={loading}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center justify-center space-x-1.5 transition cursor-pointer disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{loading ? 'Querying Catalog...' : 'Acquire Imagery'}</span>
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-slate-600">Map display:</span>
          {[
            ['rgb', 'World imagery'],
            ['ndvi', 'Regional NDVI estimate'],
            ['dynamic', 'Dynamic World'],
            ['cfs', 'NOAA temperature']
          ].map(([mode, label]) => (
            <button key={mode} aria-pressed={overlayMode === mode} onClick={() => {
              setOverlayMode(mode);
              if (mode === 'dynamic' && dw.status === 'idle') loadDynamicWorld();
              if (mode === 'cfs' && cfs.status === 'idle') loadCfs();
            }}
              className={`px-3 py-1.5 rounded-lg border font-medium ${overlayMode === mode ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
              {label}
            </button>
          ))}
          <span className="text-slate-500">Map layers are regional references. Select a catalog observation below for its assets.</span>
        </div>
      </div>

      {overlayMode === 'cfs' && (
        <section className="space-y-3 rounded-xl border border-sky-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">NOAA CFSv2 air temperature</h3>
              <p className="text-xs text-slate-600">Mean 2 m air temperature across the selected dates, at approximately 22 km resolution.</p>
            </div>
            <button onClick={loadCfs} disabled={cfs.status === 'loading'} className="rounded-lg bg-sky-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Load temperature</button>
            <button onClick={() => setActiveTab('drought')} className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-800 cursor-pointer">Open drought map</button>
          </div>
          {cfs.status === 'loading' && <p role="status" className="text-sm text-slate-600">Loading NOAA temperature…</p>}
          {cfs.status === 'error' && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{cfs.message}</p>}
          {cfs.status === 'empty' && <p className="text-sm text-slate-600">No CFSv2 images found for the selected dates.</p>}
          {cfs.status === 'ready' && <p className="text-sm text-slate-700">
            Regional grid temperature <strong>{cfs.data.mean_celsius ?? '—'} °C</strong> ({cfs.data.mean_kelvin ?? '—'} K) · {cfs.data.count} six-hourly images
          </p>}
          <div className="h-2 rounded-full" style={{ background: 'linear-gradient(to right, blue, purple, cyan, green, yellow, red)' }} />
          <div className="flex justify-between text-xs text-slate-600"><span>220 K / −53 °C</span><span>310 K / 37 °C</span></div>
          <a href="https://developers.google.com/earth-engine/datasets/catalog/NOAA_CFSV2_FOR6H_HARMONIZED" target="_blank" rel="noreferrer" className="text-xs text-sky-700 underline">NOAA CFSv2 dataset documentation</a>
        </section>
      )}

      {overlayMode === 'dynamic' && (
        <section className="space-y-3 rounded-xl border border-emerald-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">Dynamic World land cover</h3>
              <p className="text-xs text-slate-600">10 m predictions within 5 km of the selected region center.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Dynamic World layer" value={dwMode} onChange={e => setDwMode(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                <option value="labels">Land-cover classes</option>
                <option value="crops">Crop probability</option>
              </select>
              <label className="text-xs text-slate-600">Confidence
                <select value={confidence} onChange={e => setConfidence(Number(e.target.value))} className="ml-2 rounded-lg border border-slate-200 p-2">
                  {[0.4, 0.6, 0.8].map(n => <option key={n} value={n}>{Math.round(n * 100)}%</option>)}
                </select>
              </label>
              <button onClick={loadDynamicWorld} disabled={dw.status === 'loading'} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Load layer</button>
            </div>
          </div>
          {dw.status === 'loading' && <p role="status" className="text-sm text-slate-600">Loading Earth Engine data…</p>}
          {dw.status === 'error' && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{dw.message}</p>}
          {dw.status === 'empty' && <p className="text-sm text-slate-600">No Dynamic World images found for this region and date interval.</p>}
          {dw.status === 'ready' && <>
            <p className="text-xs text-slate-600">{dw.data.count} source images. Class shares use pixels meeting the confidence threshold. Crop probability shows the temporal mean from pale to dark green.</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {dw.data.classes.map(item => <div key={item.name} className="rounded-lg border border-slate-200 p-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-slate-800"><span className="h-3 w-3 rounded" style={{ background: item.color }} />{item.name.replaceAll('_', ' ')}</div>
                <div className="mt-1 text-slate-600">Share {item.classified_share == null ? '—' : (item.classified_share * 100).toFixed(1) + '%'}</div>
                <div className="text-slate-600">Mean probability {item.mean_probability == null ? '—' : (item.mean_probability * 100).toFixed(1) + '%'}</div>
              </div>)}
            </div>
            <button onClick={downloadDynamicWorldSummary} className="flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
              <Download size={15} /> Download regional summary
            </button>
          </>}
          <p className="text-xs text-slate-500">{dw.data?.attribution || 'This dataset is produced for the Dynamic World Project by Google in partnership with National Geographic Society and the World Resources Institute.'} <a className="underline" href="https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_DYNAMICWORLD_V1" target="_blank" rel="noreferrer">Dataset documentation</a></p>
        </section>
      )}

      {error && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{error}</div>}

      {exportMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* Balanced 2-Column Layout: Full-Height Map Left + Metadata & Observations Cards Right */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.2fr)_minmax(380px,1fr)] gap-5 items-stretch">
        <section className="min-w-0 flex flex-col rounded-2xl border border-[#35353f] bg-[#1f1f24] p-2.5 shadow-lg" aria-label="Satellite map">
          <div className="relative flex-1 w-full min-h-[520px] overflow-hidden rounded-xl border border-[#2e2e36]">
            <MapComponent
              center={[currentRegion.latitude || 22.5, currentRegion.longitude || 79.5]}
              zoom={5.5}
              regions={regions}
              selectedRegion={currentRegion}
              onSelectRegion={onSelectRegion}
              activeLayer={overlayMode === 'cfs' ? 'Temp' : 'NDVI'}
              showRegionalOverlay={overlayMode === 'ndvi' || overlayMode === 'cfs'}
              flyToSelected={true}
              externalTileUrl={overlayMode === 'dynamic' && dw.status === 'ready' ? (dwMode === 'crops' ? dw.data.crop_tile_url : dw.data.tile_url) : null}
              externalLayerName={overlayMode === 'cfs' ? 'Thermal temperature spread' : overlayMode === 'dynamic' ? 'Dynamic World' : 'NDVI'}
              externalZoom={overlayMode === 'cfs' ? 5 : 10}
              className="h-full w-full"
            />
          </div>
        </section>

        {/* Metadata and observations stacked cleanly beside the square map */}
        <div className="flex flex-col gap-4 min-w-0">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Product Granule Metadata</h4>
                <p className="text-[13px] text-slate-500">Surface reflectance Level-2A</p>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {activeImage?.satellite_source || selectedSatellite}
              </span>
            </div>

            {activeImage ? (
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-500 block text-[13px]">Product Identifier:</span>
                  <p className="font-mono text-slate-800 text-[13px] break-all bg-slate-50 p-1.5 rounded border border-slate-200 mt-0.5">
                    {activeImage.product_id}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="text-[11px] uppercase tracking-wide text-slate-500 block">Acquisition Date</span>
                    <span className="font-bold text-slate-800 font-mono">{activeImage.acquisition_date}</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="text-[11px] uppercase tracking-wide text-slate-500 block">Cloud Cover</span>
                    <span className="font-bold text-slate-800 font-mono">
                      {activeImage.cloud_cover == null
                        ? 'N/A'
                        : Number(activeImage.cloud_cover) < 0.01 && Number(activeImage.cloud_cover) > 0
                        ? '< 0.01%'
                        : `${Number(activeImage.cloud_cover).toFixed(2)}%`}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="text-[11px] uppercase tracking-wide text-slate-500 block">Spatial Resolution</span>
                    <span className="font-bold text-slate-800 font-mono">
                      {activeImage.spatial_resolution_m
                        ? `${activeImage.spatial_resolution_m} m`
                        : (activeImage.satellite_source?.includes('Sentinel-2') ? '10 m' : (activeImage.satellite_source?.includes('Landsat') ? '30 m' : '10 m'))}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="text-[11px] uppercase tracking-wide text-slate-500 block">Atmospheric Quality</span>
                    <span className="font-bold text-emerald-700">{activeImage.surface_reflectance ? 'Optical L2A product' : 'Radar product'}</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block text-[13px] mb-1">Available Spectral Bands:</span>
                  <div className="flex flex-wrap gap-1">
                      {(activeImage.bands_available || []).filter(b => ['B2','B3','B4','B8','B11','B12','red','green','blue','nir','swir16','swir22'].includes(b)).map((b, idx) => (
                      <span key={idx} className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-xs font-mono">
                        {b}
                      </span>
                    ))}
                  </div>
                </div>

                {activeImage.provenance && (
                  <div className="p-2.5 bg-emerald-50/50 rounded-lg border border-emerald-100 text-[13px] text-emerald-900 space-y-1">
                    <span className="font-bold block">Scientific Provenance:</span>
                    <p>Collection: {activeImage.provenance.collection}</p>
                    {activeImage.provenance.cloud_mask && <p>Mask: {activeImage.provenance.cloud_mask}</p>}
                    {activeImage.provenance.scaling && <p>Scaling: {activeImage.provenance.scaling}</p>}
                    {activeImage.provenance.radar_note && <p className="italic">{activeImage.provenance.radar_note}</p>}
                  </div>
                )}

                {activeImage.assets && <div className="flex flex-wrap gap-2">
                  {Object.entries(activeImage.assets).filter(([name, href]) => name === 'thumbnail' && typeof href === 'string' && href.startsWith('https://')).map(([name, href]) => (
                    <a key={name} href={href} target="_blank" rel="noreferrer" className="rounded border border-slate-200 px-2 py-1 text-emerald-700 hover:bg-emerald-50">{name}</a>
                  ))}
                </div>}

                {/* Export / Download Buttons */}
                <div className="pt-3 border-t border-slate-100 flex space-x-2">
                  <button
                    onClick={handleExport}
                    className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-1 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download metadata</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('vegetation')}
                    className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                  >
                    Vegetation analysis
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-slate-400 text-xs">
                No active image granule selected.
              </div>
            )}
          </div>

          {/* Granule Results Carousel / List */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
            <h5 className="font-bold text-slate-800 text-xs">Available Observations ({imageryList.length})</h5>
            {loading && <p role="status" className="text-xs text-slate-500">Searching catalog…</p>}
            {!loading && !error && imageryList.length === 0 && <p className="text-xs text-slate-500">No observations match these filters.</p>}
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {imageryList.map((img, i) => (
                <button
                  key={img.product_id}
                  type="button"
                  aria-pressed={activeImage?.product_id === img.product_id}
                  onClick={() => setActiveImage(img)}
                  className={`w-full text-left p-2 rounded-lg border text-xs cursor-pointer transition flex items-center justify-between ${
                    activeImage?.product_id === img.product_id
                      ? 'bg-emerald-50 border-emerald-300 font-semibold text-emerald-950'
                      : 'border-slate-100 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div>
                    <div className="text-[13px] font-medium font-mono">{img.acquisition_date}</div>
                    <div className="text-xs text-slate-400 font-mono">
                      Cloud: {img.cloud_cover == null ? 'N/A' : (Number(img.cloud_cover) < 0.01 && Number(img.cloud_cover) > 0 ? '< 0.01%' : `${Number(img.cloud_cover).toFixed(2)}%`)} &bull; {img.spatial_resolution_m || (selectedSatellite.includes('Landsat') ? 30 : 10)} m
                    </div>
                  </div>
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
