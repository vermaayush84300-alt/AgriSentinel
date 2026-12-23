import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Droplets,
  Home,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  Satellite,
  Search,
  Sprout,
  Sun,
  Thermometer,
  TreePine,
  Wind
} from 'lucide-react';
import MapComponent from '../components/MapComponent';
import { getPowerWeather, INDIAN_STATES } from '../services/api';

const formatNumber = (value, digits = 2) =>
  value == null || !Number.isFinite(Number(value)) ? '—' : Number(value).toFixed(digits);

const LAYER_TOOLS = [
  { id: 'Temp', label: 'Live Thermal & Wind', desc: 'Regional temperature gradient, city hubs & wind streamlines', icon: Wind, accent: 'bg-amber-400 text-[#111317]' },
  { id: 'Drought', label: 'Drought & Severe Stress', desc: 'State-level drought severity: Mild, Moderate, Severe, Extreme', icon: AlertTriangle, accent: 'bg-amber-400 text-[#111317]' },
  { id: 'NDVI', label: 'Vegetation (NDVI)', desc: 'Sentinel-2 crop & canopy greenness intensity across India', icon: Sprout, accent: 'bg-emerald-400 text-[#111317]' },
  { id: 'Soil Moisture', label: 'Soil Moisture (SMAP)', desc: 'Top-layer soil water content and moisture deficit zones', icon: Droplets, accent: 'bg-sky-400 text-[#111317]' },
  { id: 'LST', label: 'Thermal Anomaly (LST)', desc: 'Land surface temperature hotspots vs seasonal baseline', icon: Thermometer, accent: 'bg-orange-400 text-[#111317]' }
];

export default function DashboardPage({
  regions = [],
  allRegions = [],
  selectedRegion,
  onSelectRegion = () => {},
  onSelectState = () => {},
  setActiveTab = () => {},
  unreadAlertsCount = 0
}) {
  const region = selectedRegion || regions[0] || allRegions[0];
  const [layer, setLayer] = useState('Temp');
  const [basemapMode, setBasemapMode] = useState('map'); // 'map' (Esri Street Map) | 'satellite'
  const [windAnimation, setWindAnimation] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeOffsetHours, setTimeOffsetHours] = useState(0);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapSearch, setMapSearch] = useState('');
  const [mapSearchOpen, setMapSearchOpen] = useState(false);
  const [weather, setWeather] = useState({ status: 'idle' });

  const mapInstanceRef = useRef(null);
  const containerRef = useRef(null);
  const searchBoxRef = useRef(null);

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
  }, [lat, lon]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setMapSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Re-sync Leaflet map size when left panel collapses/expands
  useEffect(() => {
    const t = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize({ animate: true });
    }, 220);
    return () => clearTimeout(t);
  }, [panelCollapsed, isFullscreen]);

  // Timeline playback animation
  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      setTimeOffsetHours((h) => (h >= 24 ? 0 : h + 1));
    }, 850);
    return () => clearInterval(id);
  }, [isPlaying]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    } else {
      setIsFullscreen((prev) => !prev);
    }
  };

  if (!region) {
    return (
      <div className="p-8 text-zinc-300 bg-[#18181c] min-h-[calc(100vh-6.25rem)]">
        Select a monitoring region to view the map workspace.
      </div>
    );
  }

  const ndvi = region.ndvi_mean ?? region.ndvi;
  const ndmi = region.ndmi_mean ?? region.ndmi;
  const moisture = region.soil_moisture == null ? null : region.soil_moisture * 100;
  const risk = region.drought_category || 'Normal Indicators';
  const isHigh = /high|severe|extreme/i.test(risk);
  const isModerate = /moderate|watch/i.test(risk);

  const searchPool = allRegions.length > 0 ? allRegions : regions;
  const filteredSearchRegions = searchPool.filter((r) => {
    const q = mapSearch.toLowerCase();
    return (
      r.name?.toLowerCase().includes(q) ||
      r.state?.toLowerCase().includes(q) ||
      r.district?.toLowerCase().includes(q)
    );
  });
  const filteredSearchStates = INDIAN_STATES.filter((s) =>
    s.toLowerCase().includes(mapSearch.toLowerCase())
  );

  const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div
      ref={containerRef}
      className="flex flex-col lg:flex-row lg:h-[calc(100dvh-100px)] min-h-[calc(100dvh-96px)] bg-[#18181c] lg:overflow-hidden relative"
    >
      {/* Left Dark MSN-Style Sidebar Panel (stacks cleanly below map on mobile) */}
      {!panelCollapsed && (
        <aside className="order-2 lg:order-1 w-full lg:w-[310px] xl:w-[325px] shrink-0 bg-[#1f1f24] text-white border-t lg:border-t-0 lg:border-r border-[#2e2e36] lg:overflow-y-auto p-3.5 space-y-4 z-20">
          {/* Active Region Conditions Card */}
          <section className="bg-[#28282e] rounded-2xl p-4 border border-[#35353f] shadow-md">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-white truncate">
                  <span className="truncate">{region.district || region.state || region.name}</span>
                  <Home className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">
                  As of {nowLabel} IST &middot; {region.state}
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                  isHigh
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : isModerate
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {isHigh ? 'Severe' : isModerate ? 'Watch' : 'Normal'}
              </span>
            </div>

            {/* Main Metric Readout */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#32323b] flex items-center justify-center shrink-0">
                  {isHigh ? (
                    <AlertTriangle className="w-6 h-6 text-orange-400" />
                  ) : isModerate ? (
                    <Sun className="w-6 h-6 text-amber-400" />
                  ) : (
                    <Sprout className="w-6 h-6 text-emerald-400" />
                  )}
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-light tracking-tight tabular-nums text-white">
                      {weather.status === 'ready'
                        ? `${Math.round(weather.data.mean_temp_c)}°`
                        : formatNumber(ndvi, 2)}
                    </span>
                    <span className="text-xs text-zinc-400">
                      {weather.status === 'ready' ? 'C' : 'NDVI'}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-300 font-medium">{risk}</div>
                </div>
              </div>

              <div className="text-right text-[11px] text-zinc-400 space-y-0.5 tabular-nums">
                <div>
                  NDVI <strong className="text-zinc-200">{formatNumber(ndvi, 2)}</strong>
                </div>
                <div>
                  NDMI <strong className="text-zinc-200">{formatNumber(ndmi, 2)}</strong>
                </div>
                <div>
                  Soil <strong className="text-zinc-200">{formatNumber(moisture, 0)}%</strong>
                </div>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('drought')}
              className="mt-4 w-full py-1.5 px-4 rounded-full bg-[#34343c] hover:bg-[#40404a] border border-[#454550] text-xs font-medium text-zinc-100 transition cursor-pointer"
            >
              See full analysis
            </button>
          </section>

          {/* Alerts Section */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-xs font-semibold text-zinc-200">Alerts</h2>
              {unreadAlertsCount > 0 && (
                <span className="text-[11px] text-amber-400 font-medium">
                  {unreadAlertsCount} active
                </span>
              )}
            </div>

            <button
              onClick={() => setActiveTab('alerts')}
              className="w-full text-left bg-[#28282e] hover:bg-[#313139] border border-[#35353f] rounded-xl p-3 flex items-center justify-between gap-2.5 transition cursor-pointer group"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="mt-0.5 w-7 h-7 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {isHigh ? 'Drought Stress - Severe' : isModerate ? 'Vegetation Watch - Moderate' : 'Regional Advisory - Normal'}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                    {region.state} &middot; {weather.status === 'ready' ? `Rain ${weather.data.rain_total_mm} mm` : 'Sentinel-2 L2A'}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white shrink-0 transition" />
            </button>
          </section>

          {/* Related Maps Section */}
          <section className="space-y-2">
            <h2 className="text-xs font-semibold text-zinc-200 px-0.5">Related Maps</h2>

            <button
              onClick={() => setLayer('NDVI')}
              className={`w-full text-left rounded-xl p-3 border transition cursor-pointer relative overflow-hidden group ${
                layer === 'NDVI'
                  ? 'border-emerald-400/70 bg-gradient-to-r from-[#1f3a2e] via-[#263f33] to-[#28282e]'
                  : 'border-[#35353f] bg-gradient-to-r from-[#1c2e26] to-[#28282e] hover:border-zinc-500'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    VEGETATION
                  </div>
                  <div className="text-xs text-zinc-200 mt-0.5">
                    Check NDVI &amp; canopy health
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-white shrink-0" />
              </div>
            </button>

            <button
              onClick={() => setLayer('Soil Moisture')}
              className={`w-full text-left rounded-xl p-3 border transition cursor-pointer relative overflow-hidden group ${
                layer === 'Soil Moisture'
                  ? 'border-sky-400/70 bg-gradient-to-r from-[#1b3142] via-[#223644] to-[#28282e]'
                  : 'border-[#35353f] bg-gradient-to-r from-[#1b2936] to-[#28282e] hover:border-zinc-500'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                    SOIL MOISTURE
                  </div>
                  <div className="text-xs text-zinc-200 mt-0.5">
                    Check SMAP root-zone moisture
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-white shrink-0" />
              </div>
            </button>

            <button
              onClick={() => setLayer('LST')}
              className={`w-full text-left rounded-xl p-3 border transition cursor-pointer relative overflow-hidden group ${
                layer === 'LST'
                  ? 'border-orange-400/70 bg-gradient-to-r from-[#3f251b] via-[#3a2821] to-[#28282e]'
                  : 'border-[#35353f] bg-gradient-to-r from-[#30201a] to-[#28282e] hover:border-zinc-500'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-orange-300">
                    THERMAL HEAT
                  </div>
                  <div className="text-xs text-zinc-200 mt-0.5">
                    Check surface heat anomalies
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-white shrink-0" />
              </div>
            </button>
          </section>

          {/* Bottom Summary / Quick Action Card */}
          <section className="bg-[#25252b] rounded-xl p-3.5 border border-[#32323b] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Quick Actions
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">GEE · SMAP</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setActiveTab('stress')}
                className="px-2.5 py-2 rounded-lg bg-[#303038] hover:bg-[#3b3b45] text-xs font-medium text-zinc-100 text-center transition cursor-pointer"
              >
                Crop Stress ML
              </button>
              <button
                onClick={() => setActiveTab('reports')}
                className="px-2.5 py-2 rounded-lg bg-[#303038] hover:bg-[#3b3b45] text-xs font-medium text-zinc-100 text-center transition cursor-pointer"
              >
                Export Dossier
              </button>
            </div>
          </section>
        </aside>
      )}

      {/* Right Full-Viewport Interactive Map (first on mobile with generous height) */}
      <div className="order-1 lg:order-2 flex-1 relative min-w-0 h-[58dvh] min-h-[360px] lg:h-full">
        <MapComponent
          center={[22.5, 79.5]}
          zoom={4.5}
          regions={regions}
          selectedRegion={region}
          onSelectRegion={onSelectRegion}
          activeLayer={layer}
          basemapMode={basemapMode}
          hideDefaultControls={true}
          windAnimation={windAnimation}
          showCityBadges={layer === 'Temp'}
          timeOffsetHours={timeOffsetHours}
          onMapReady={(map) => {
            mapInstanceRef.current = map;
          }}
          className="w-full h-full"
        />

        {/* Edge Panel Collapse/Expand Toggle (like `<` in MSN Weather) */}
        <button
          onClick={() => setPanelCollapsed((prev) => !prev)}
          className="hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 z-30 w-5 h-10 items-center justify-center bg-[#1f1f24]/95 hover:bg-[#2c2c34] text-zinc-200 border border-l-0 border-[#383842] rounded-r-lg shadow-lg cursor-pointer transition"
          title={panelCollapsed ? 'Expand sidebar panel' : 'Collapse sidebar panel'}
          aria-label={panelCollapsed ? 'Expand sidebar panel' : 'Collapse sidebar panel'}
        >
          {panelCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>

        {/* Top-Left Floating Dark Layer Toolbar + Active Layer Info Pill */}
        <div className="absolute top-3 left-3 z-30 flex flex-col items-start gap-2">
          <div className="flex flex-wrap items-center gap-1 bg-[#1f1f24]/95 p-1 rounded-xl border border-[#363640] shadow-xl">
            {LAYER_TOOLS.map(({ id, label, icon: Icon, accent }) => {
              const active = layer === id;
              return (
                <div key={id} className="relative group">
                  <button
                    onClick={() => setLayer(id)}
                    aria-label={label}
                    aria-pressed={active}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
                      active ? accent : 'text-zinc-300 hover:text-white hover:bg-[#2e2e36]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                  <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 top-10 whitespace-nowrap rounded-md bg-[#18181c] border border-[#3a3a44] px-2 py-1 text-[11px] font-medium text-white shadow-lg z-40">
                    {label}
                  </span>
                </div>
              );
            })}

            <div className="w-px h-5 bg-[#363640] mx-0.5" />

            <div className="relative group">
              <button
                onClick={() => setActiveTab('forest')}
                aria-label="Forest Monitoring"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-300 hover:text-white hover:bg-[#2e2e36] transition cursor-pointer"
              >
                <TreePine className="w-4 h-4" />
              </button>
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 top-10 whitespace-nowrap rounded-md bg-[#18181c] border border-[#3a3a44] px-2 py-1 text-[11px] font-medium text-white shadow-lg z-40">
                Forest Monitoring
              </span>
            </div>

            <div className="relative group">
              <button
                onClick={() => setBasemapMode((m) => (m === 'map' ? 'satellite' : 'map'))}
                aria-label="Toggle Satellite / Map Basemap"
                aria-pressed={basemapMode === 'satellite'}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
                  basemapMode === 'satellite'
                    ? 'bg-teal-400 text-[#111317]'
                    : 'text-zinc-300 hover:text-white hover:bg-[#2e2e36]'
                }`}
              >
                <Satellite className="w-4 h-4" />
              </button>
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 top-10 whitespace-nowrap rounded-md bg-[#18181c] border border-[#3a3a44] px-2 py-1 text-[11px] font-medium text-white shadow-lg z-40">
                {basemapMode === 'map' ? 'Switch to Satellite' : 'Switch to Street Map'}
              </span>
            </div>
          </div>

          {/* Clear Active Layer Info Badge */}
          {(() => {
            const activeTool = LAYER_TOOLS.find((t) => t.id === layer);
            if (!activeTool) return null;
            const ActiveIcon = activeTool.icon;
            return (
              <div className="flex items-center gap-2 rounded-lg bg-[#1f1f24]/95 border border-[#363640] px-3 py-1.5 shadow-lg text-xs max-w-[320px]">
                <ActiveIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <span className="font-semibold text-white">{activeTool.label}</span>
                  <span className="hidden sm:inline text-zinc-400"> · {activeTool.desc}</span>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Top-Right Floating Map Search + Zoom/Fullscreen Stack */}
        <div className="absolute top-3 right-3 z-30 flex flex-col items-end gap-2">
          <div ref={searchBoxRef} className="hidden sm:block relative w-56 sm:w-64">
            <div className="flex items-center bg-[#1f1f24] border border-[#3a3a44] rounded-full px-3.5 py-1.5 shadow-xl">
              <input
                type="text"
                value={mapSearch}
                onChange={(e) => {
                  setMapSearch(e.target.value);
                  setMapSearchOpen(true);
                }}
                onFocus={() => setMapSearchOpen(true)}
                placeholder={region.district || region.state || 'Search map region...'}
                style={{ color: '#ffffff' }}
                className="w-full bg-transparent text-xs text-white placeholder:text-zinc-300 focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-zinc-300 shrink-0 ml-1.5" />
            </div>

            {mapSearchOpen && (
              <div className="absolute top-10 left-0 right-0 bg-[#1f1f24] border border-[#3a3a44] rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto text-xs text-zinc-100">
                {filteredSearchStates.slice(0, 6).map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      onSelectState(st);
                      setMapSearch(st);
                      setMapSearchOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#2c2c34] border-b border-[#2b2b33] cursor-pointer"
                  >
                    {st}
                  </button>
                ))}
                {filteredSearchRegions.slice(0, 5).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      onSelectRegion(r);
                      setMapSearch(r.district || r.name);
                      setMapSearchOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#2c2c34] text-emerald-300 cursor-pointer truncate"
                  >
                    {r.name} ({r.state})
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Vertical Fullscreen / Zoom Controls */}
          <div className="flex flex-col bg-[#1f1f24] border border-[#363640] rounded-xl overflow-hidden shadow-xl text-zinc-200">
            <button
              onClick={toggleFullscreen}
              title="Toggle Fullscreen"
              aria-label="Toggle Fullscreen"
              className="w-8 h-8 flex items-center justify-center hover:bg-[#2e2e36] hover:text-white border-b border-[#32323b] cursor-pointer transition"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => mapInstanceRef.current?.zoomIn()}
              title="Zoom In"
              aria-label="Zoom In"
              className="w-8 h-8 flex items-center justify-center hover:bg-[#2e2e36] hover:text-white border-b border-[#32323b] cursor-pointer transition"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={() => mapInstanceRef.current?.zoomOut()}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="w-8 h-8 flex items-center justify-center hover:bg-[#2e2e36] hover:text-white border-b border-[#32323b] cursor-pointer transition"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={() => mapInstanceRef.current?.flyTo([22.5, 79.5], 4.5, { duration: 0.9 })}
              title="Recenter India"
              aria-label="Recenter India"
              className="w-8 h-8 flex items-center justify-center hover:bg-[#2e2e36] text-emerald-400 cursor-pointer transition"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Bottom-Left Floating Wind Animation + Timeline Scrubber */}
        <div className="absolute bottom-3 left-3 z-30 flex flex-col items-start gap-2 max-w-[calc(100%-16rem)]">
          <label className="flex items-center gap-2 bg-[#1f1f24] text-zinc-100 px-3 py-1.5 rounded-lg border border-[#363640] shadow-xl text-xs font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={windAnimation}
              onChange={() => setWindAnimation((v) => !v)}
              className="rounded border-zinc-600 bg-zinc-800 text-amber-400 focus:ring-0"
            />
            <span>Wind Animation</span>
          </label>

          <div className="hidden sm:flex items-center gap-2.5 bg-[#1f1f24] text-zinc-100 px-3 py-1.5 rounded-xl border border-[#363640] shadow-xl text-xs">
            <button
              onClick={() => setIsPlaying((p) => !p)}
              title={isPlaying ? 'Pause forecast' : 'Play forecast'}
              aria-label={isPlaying ? 'Pause forecast' : 'Play forecast'}
              className="w-6 h-6 rounded-full bg-[#303038] hover:bg-[#3f3f4a] flex items-center justify-center text-white cursor-pointer transition shrink-0"
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
            </button>
            <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#111317] text-[10px] font-bold uppercase tracking-wide shrink-0">
              {timeOffsetHours === 0 ? 'NOW' : `+${timeOffsetHours}h`}
            </span>
            <input
              type="range"
              min={0}
              max={24}
              step={1}
              value={timeOffsetHours}
              onChange={(e) => setTimeOffsetHours(Number(e.target.value))}
              aria-label="Forecast time scrubber"
              className="w-36 md:w-52 accent-amber-400 cursor-pointer"
            />
            <span className="text-[11px] text-zinc-400 font-mono tabular-nums shrink-0">
              +24h
            </span>
          </div>
        </div>

        {/* Bottom-Right Floating Legend Bar */}
        <div className="absolute bottom-3 right-3 z-30 flex flex-col items-end gap-2">
          <div className="bg-[#1f1f24] px-3 py-1.5 rounded-xl border border-[#363640] shadow-xl">
            {layer === 'Temp' ? (
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <span className="text-zinc-300 font-mono">°C</span>
                <div className="flex items-center rounded overflow-hidden">
                  <span className="px-1.5 py-0.5 bg-[#4f46e5] text-white">-20</span>
                  <span className="px-1.5 py-0.5 bg-[#6366f1] text-white">-10</span>
                  <span className="px-1.5 py-0.5 bg-[#3b82f6] text-white">0</span>
                  <span className="px-1.5 py-0.5 bg-[#10b981] text-[#0f172a]">10</span>
                  <span className="px-1.5 py-0.5 bg-[#84cc16] text-[#0f172a]">20</span>
                  <span className="px-1.5 py-0.5 bg-[#f59e0b] text-[#0f172a]">30</span>
                  <span className="px-1.5 py-0.5 bg-[#ef4444] text-white">40</span>
                </div>
              </div>
            ) : layer === 'Drought' ? (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span className="px-2 py-0.5 rounded bg-[#60a5fa] text-[#0f172a]">Mild</span>
                <span className="px-2 py-0.5 rounded bg-[#facc15] text-[#0f172a]">Moderate</span>
                <span className="px-2 py-0.5 rounded bg-[#fb923c] text-[#0f172a]">Severe</span>
                <span className="px-2 py-0.5 rounded bg-[#ef4444] text-white">Extreme</span>
              </div>
            ) : layer === 'LST' ? (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span className="px-2 py-0.5 rounded bg-[#0284c7] text-white">Cool</span>
                <span className="px-2 py-0.5 rounded bg-[#eab308] text-[#0f172a]">Moderate</span>
                <span className="px-2 py-0.5 rounded bg-[#ea580c] text-white">Warm</span>
                <span className="px-2 py-0.5 rounded bg-[#dc2626] text-white">Hot</span>
              </div>
            ) : layer === 'Soil Moisture' ? (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span className="px-2 py-0.5 rounded bg-[#0284c7] text-white">Moist</span>
                <span className="px-2 py-0.5 rounded bg-[#0d9488] text-white">Adequate</span>
                <span className="px-2 py-0.5 rounded bg-[#ea580c] text-white">Dry</span>
                <span className="px-2 py-0.5 rounded bg-[#dc2626] text-white">Deficit</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span className="px-2 py-0.5 rounded bg-[#15803d] text-white">Healthy</span>
                <span className="px-2 py-0.5 rounded bg-[#84cc16] text-[#0f172a]">Moderate</span>
                <span className="px-2 py-0.5 rounded bg-[#eab308] text-[#0f172a]">Stressed</span>
                <span className="px-2 py-0.5 rounded bg-[#dc2626] text-white">Severe</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
