import React, { useState } from 'react';
import { 
  TreePine, 
  Flame, 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  ShieldCheck, 
  Droplets, 
  TrendingDown, 
  TrendingUp, 
  Wind, 
  MapPin,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import MapComponent from '../components/MapComponent';

export default function ForestMonitoringPage({
  regions = [],
  selectedRegion,
  onSelectRegion = () => {},
  setActiveTab = () => {}
}) {
  const forestRegions = regions.filter(r => r.category === 'Forest Reserve' || (r.forest_cover_pct && r.forest_cover_pct > 40));
  const activeForest = (selectedRegion?.category === 'Forest Reserve' ? selectedRegion : null) || forestRegions[0] || regions[2] || {
    name: "Mahabaleshwar & Koyna Western Ghats Forest Reserve",
    state: "Maharashtra",
    district: "Satara",
    forest_cover_pct: 82.5,
    ndvi: 0.78,
    ndmi: 0.44,
    latitude: 17.9237,
    longitude: 73.6586
  };

  const [canopyThreshold, setCanopyThreshold] = useState(70);

  // Canopy density classification based on ISFR (India State of Forest Report) standards
  const getCanopyClassification = (pct) => {
    if (pct >= 70) return { label: "Very Dense Forest (VDF)", color: "text-emerald-400 bg-emerald-950/80 border-emerald-700", desc: "Canopy cover > 70%, closed canopy rainforest / moist evergreen." };
    if (pct >= 40) return { label: "Moderately Dense Forest (MDF)", color: "text-lime-400 bg-lime-950/80 border-lime-700", desc: "Canopy cover 40% - 70%, mixed deciduous teak/sal forest." };
    if (pct >= 10) return { label: "Open Forest (OF)", color: "text-yellow-400 bg-yellow-950/80 border-yellow-700", desc: "Canopy cover 10% - 40%, degraded forest or agroforestry buffer." };
    return { label: "Scrub / Degraded", color: "text-orange-400 bg-orange-950/80 border-orange-700", desc: "Canopy cover < 10%, stunted vegetation or thorny scrub." };
  };

  const canopyInfo = getCanopyClassification(activeForest.forest_cover_pct || 75);

  // Fire weather and dry fuel risk index computed from NDMI & temperature
  const fireRisk = (activeForest.ndmi || 0.4) < 0.20 
    ? { level: "High Vulnerability", color: "text-red-400 bg-red-950/80 border-red-700", alert: "Dry foliage fuel load, high flammability during dry season" }
    : (activeForest.ndmi || 0.4) < 0.35 
    ? { level: "Moderate Watch", color: "text-yellow-400 bg-yellow-950/80 border-yellow-700", alert: "Moisture tension developing in understory scrub" }
    : { level: "Low Fire Danger", color: "text-emerald-400 bg-emerald-950/80 border-emerald-700", alert: "High canopy moisture content, low ignition probability" };

  return (
    <div className="space-y-6 select-none">
      
      {/* Top Banner */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-emerald-600 rounded-xl text-white shadow-md">
              <TreePine className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2">
                Indian Forest Canopy & Biosphere Ecosystem Monitor
                <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400">
                  ISFR Standards
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Multi-temporal canopy cover tracking, forest degradation detection, and dry fuel fire risk alerts across Western Ghats, Central Highlands, Sundarbans & Himalayas.
              </p>
            </div>
          </div>
        </div>

        {/* Forest Selector */}
        <div className="flex items-center space-x-2 shrink-0 w-full md:w-auto">
          <label className="text-xs text-slate-400">Select Forest Reserve:</label>
          <select
            value={activeForest.id}
            onChange={(e) => {
              const f = regions.find(r => r.id === parseInt(e.target.value));
              if (f) onSelectRegion(f);
            }}
            className="bg-slate-900 border border-slate-700 text-xs text-white rounded-lg px-3 py-1.5 focus:border-emerald-500 focus:outline-none"
          >
            {forestRegions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.state} &bull; {f.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Canopy Cover % */}
        <div className="bg-[#0f172a] p-4 rounded-xl border border-slate-800 shadow-md">
          <div className="text-[13px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Canopy Density</span>
            <TreePine className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-white mt-2">
            {activeForest.forest_cover_pct || 75.0}%
          </div>
          <div className={`mt-2 text-xs px-2 py-0.5 rounded-md font-bold inline-block border ${canopyInfo.color}`}>
            {canopyInfo.label}
          </div>
        </div>

        {/* Canopy Greenness NDVI */}
        <div className="bg-[#0f172a] p-4 rounded-xl border border-slate-800 shadow-md">
          <div className="text-[13px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Canopy NDVI Vigor</span>
            <Layers className="w-4 h-4 text-lime-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400 mt-2 font-mono">
            {activeForest.ndvi_mean ?? activeForest.ndvi ?? 0.78}
          </div>
          <div className="text-[13px] text-slate-400 mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>High Chlorophyll Absorption</span>
          </div>
        </div>

        {/* Foliage Moisture NDMI */}
        <div className="bg-[#0f172a] p-4 rounded-xl border border-slate-800 shadow-md">
          <div className="text-[13px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Foliage Moisture (NDMI)</span>
            <Droplets className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-extrabold text-sky-400 mt-2 font-mono">
            {activeForest.ndmi_mean ?? activeForest.ndmi ?? 0.44}
          </div>
          <div className="text-[13px] text-slate-400 mt-1">
            SWIR Water Absorption Band
          </div>
        </div>

        {/* Forest Fire / Dry Fuel Vulnerability */}
        <div className="bg-[#0f172a] p-4 rounded-xl border border-slate-800 shadow-md">
          <div className="text-[13px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Dry Fuel Vulnerability</span>
            <Flame className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-base font-bold text-white mt-2">
            {fireRisk.level}
          </div>
          <div className={`mt-2 text-xs px-2 py-0.5 rounded-md font-semibold inline-block border ${fireRisk.color}`}>
            {fireRisk.alert}
          </div>
        </div>

      </div>

      {/* Main Grid: Forest Map & Detailed Analytical Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Interactive Map */}
        <div className="lg:col-span-2 bg-[#0f172a] border border-slate-800 rounded-2xl overflow-hidden shadow-xl h-[520px] flex flex-col">
          <div className="p-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-bold text-white">{activeForest.name}</span>
              <span className="text-slate-400">&bull; {activeForest.state}</span>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800">
              {activeForest.zone || 'Forest Reserve'}
            </span>
          </div>

          <div className="flex-1 min-h-0 relative">
            <MapComponent
              center={[activeForest.latitude, activeForest.longitude]}
              zoom={11}
              regions={regions}
              selectedRegion={activeForest}
              onSelectRegion={onSelectRegion}
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Right: Forest Tracts Explorer & Conservation Alerts */}
        <div className="space-y-4">
          
          {/* Indian Forest Benchmark Reserves */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Key Indian Biosphere Reserves
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {forestRegions.length} Monitored
              </span>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {forestRegions.map((f) => {
                const isSelected = f.id === activeForest.id;
                return (
                  <div
                    key={f.id}
                    onClick={() => onSelectRegion(f)}
                    className={`p-2.5 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800 border-emerald-500 shadow-md ring-1 ring-emerald-500/50'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-white truncate max-w-[180px]">
                        {f.name}
                      </span>
                      <span className="font-mono text-xs text-emerald-400 font-bold">
                        {f.forest_cover_pct || 80}% Cover
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400 mt-1">
                      <span>{f.state} &bull; {f.district}</span>
                      <span>NDVI {f.ndvi_mean ?? f.ndvi}</span>
                    </div>

                    <div className="text-xs text-slate-500 truncate mt-1">
                      {f.crop_type}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Conservation Decision-Support Note */}
          <div className="bg-emerald-950/40 border border-emerald-800/80 rounded-2xl p-4 text-xs text-emerald-300 space-y-2">
            <div className="flex items-center space-x-2 font-bold text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Forest Degradation Alert Protocol</span>
            </div>
            <p className="text-[13px] text-slate-300 leading-relaxed">
              When Sentinel-2 delta-NDVI declines by &gt;0.15 over a 16-day window without cloud occlusion, an automated canopy thinning alert is flagged for ground-truthing under the Indian Forest Survey mandate.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
