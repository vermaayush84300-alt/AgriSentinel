import React from 'react';
import { 
  Sprout, 
  ArrowRight, 
  BrainCircuit, 
  Layers, 
  CloudRain, 
  FileText, 
  Bot, 
  Globe2, 
  MapPin,
  ChevronRight,
  Database,
  Satellite,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';

export default function LandingPage({ 
  setActiveTab = () => {}, 
  onSelectRegion = () => {}, 
  regions = [],
  backendOnline = true 
}) {
  const capabilities = [
    {
      title: "Vegetation Index Analysis",
      desc: "Surface reflectance computation of NDVI (chlorophyll vigor), NDMI (canopy water content), and NDWI (moisture stress) from Sentinel-2 Level-2A bands.",
      icon: Layers,
      badge: "10m / 20m Bands",
    },
    {
      title: "Crop Stress Classification",
      desc: "Random Forest baseline trained on spatially separated partitions across Indian agro-climates to classify healthy, moderate, and severe stress zones.",
      icon: BrainCircuit,
      badge: "Spatial Hold-Out",
    },
    {
      title: "Explainable Feature Attribution",
      desc: "Quantifies relative variable contributions (NDVI, NDMI, rainfall departure, soil moisture) in plain language without claiming causal pathology.",
      icon: ShieldAlert,
      badge: "XAI Transparent",
    },
    {
      title: "Multi-Indicator Drought Engine",
      desc: "Integrates CHIRPS precipitation anomalies, NASA SMAP root-zone soil moisture, Sentinel-2 VCI, and ERA5 temperature into a Composite Drought Index.",
      icon: CloudRain,
      badge: "4-Source Fusion",
    },
    {
      title: "Grounded Agronomist Assistant",
      desc: "Conversational interface strictly bounded to structured regional telemetry and satellite records to prevent ungrounded numerical claims.",
      icon: Bot,
      badge: "Context-Bound",
    },
    {
      title: "Analytical Dossiers & Exports",
      desc: "Generates structured PDF monitoring reports containing regional maps, index distributions, observation dates, and operational summaries.",
      icon: FileText,
      badge: "PDF / CSV Export",
    }
  ];

  const indianTestbeds = [
    {
      name: "Punjab Wheat & Rice Granary",
      state: "Punjab",
      district: "Ludhiana",
      type: "Intensive Irrigated Cropland",
      ndvi: "0.72",
      status: "Normal Indicators",
      statusColor: "text-[#14532d] bg-[#eef5f0] border-[#c6dccd]"
    },
    {
      name: "Marathwada Agricultural Drought Belt",
      state: "Maharashtra",
      district: "Latur & Jalna",
      type: "Rainfed Soybean & Pulses",
      ndvi: "0.48",
      status: "Moderate Stress",
      statusColor: "text-amber-800 bg-amber-50 border-amber-200"
    },
    {
      name: "Thar Desert Arid Agricultural Tract",
      state: "Rajasthan",
      district: "Jaisalmer & Barmer",
      type: "Arid Millet & Fallow",
      ndvi: "0.31",
      status: "Severe Deficit",
      statusColor: "text-rose-800 bg-rose-50 border-rose-200"
    },
    {
      name: "Cauvery Delta Paddy Basin",
      state: "Tamil Nadu",
      district: "Thanjavur",
      type: "River Delta Paddy Ecosystem",
      ndvi: "0.64",
      status: "Normal / Watch",
      statusColor: "text-[#14532d] bg-[#eef5f0] border-[#c6dccd]"
    },
    {
      name: "Vidarbha Rainfed Cotton Basin",
      state: "Maharashtra",
      district: "Yavatmal",
      type: "Rainfed Black Cotton Soils",
      ndvi: "0.46",
      status: "Moderate Stress",
      statusColor: "text-amber-800 bg-amber-50 border-amber-200"
    },
    {
      name: "Upper Assam Brahmaputra Valley",
      state: "Assam",
      district: "Jorhat",
      type: "Tea Estates & Alluvial Rice",
      ndvi: "0.81",
      status: "Dense Canopy",
      statusColor: "text-[#14532d] bg-[#eef5f0] border-[#c6dccd]"
    }
  ];

  const sensorSpecs = [
    { name: "Copernicus Sentinel-2 L2A", metric: "B3, B4, B8 (10m) & B11 (20m)", role: "NDVI, NDMI, NDWI" },
    { name: "UCSB CHIRPS v2.0", metric: "0.05° Daily Gridded", role: "Rainfall Departure" },
    { name: "NASA SMAP L4", metric: "9 km Root-Zone Assimilation", role: "Soil Moisture (%)" },
    { name: "ECMWF ERA5-Land", metric: "0.1° Hourly Reanalysis", role: "Thermal Anomaly (°C)" },
  ];

  return (
    <div className="min-h-screen bg-[#f5f6f2] text-[#18221c] font-sans antialiased flex flex-col">
      {/* Top Navigation */}
      <header className="bg-[#fdfdfc] border-b border-[#dfe4dc] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-[#14532d] flex items-center justify-center text-white">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base text-[#18221c] tracking-tight">
                  AgriSentinel
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#eef5f0] text-[#14532d] border border-[#c6dccd] uppercase tracking-wider font-mono">
                  India
                </span>
              </div>
              <p className="text-[13px] text-[#526056]">
                Satellite Agricultural &amp; Drought Intelligence
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-7 text-sm font-medium text-[#526056]">
            <a href="#capabilities" className="hover:text-[#14532d] transition">Capabilities</a>
            <a href="#testbeds" className="hover:text-[#14532d] transition">Indian Testbeds</a>
            <a href="#sensors" className="hover:text-[#14532d] transition">Data Sources</a>
          </nav>

          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-1.5 text-xs font-medium bg-[#eef5f0] text-[#14532d] border border-[#c6dccd] px-3 py-1.5 rounded-lg">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d]" />
              <span>{backendOnline ? 'API Connected' : 'Sample Mode'}</span>
            </div>

            <button
              onClick={() => setActiveTab('dashboard')}
              className="px-4 py-2 rounded-lg bg-[#14532d] hover:bg-[#166534] text-white font-semibold text-sm transition flex items-center space-x-1.5 cursor-pointer"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16 w-full">
        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-md bg-white border border-[#dfe4dc] text-[13px] font-semibold text-[#14532d]">
              <Satellite className="w-3.5 h-3.5 text-[#15803d]" />
              <span>Copernicus Sentinel-2 &bull; NASA SMAP &bull; CHIRPS</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#18221c] tracking-tight leading-[1.15]">
              Satellite-Based Agricultural Drought &amp; Crop Stress Monitoring
            </h1>

            <p className="text-sm sm:text-base text-[#526056] leading-relaxed max-w-2xl">
              An operational remote sensing and machine learning workspace for India. Combine 10-meter multispectral vegetation indices, root-zone soil moisture, and precipitation departures with explainable stress diagnostics.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                onClick={() => setActiveTab('dashboard')}
                className="px-5 py-2.5 rounded-lg bg-[#14532d] hover:bg-[#166534] text-white font-semibold text-xs sm:text-sm transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>Open Monitoring Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setActiveTab('satellite')}
                className="px-5 py-2.5 rounded-lg bg-white hover:bg-[#fafaf7] text-[#18221c] font-semibold text-xs sm:text-sm border border-[#d6ddd2] transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Globe2 className="w-4 h-4 text-[#15803d]" />
                <span>Satellite Explorer</span>
              </button>

              <button
                onClick={() => setActiveTab('about')}
                className="px-5 py-2.5 rounded-lg bg-white hover:bg-[#fafaf7] text-[#526056] font-medium text-xs sm:text-sm border border-[#d6ddd2] transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>Methodology</span>
              </button>
            </div>

            {/* Key Specifications Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              <div className="bg-white p-3.5 rounded-lg border border-[#dfe4dc]">
                <div className="text-xl font-bold text-[#18221c] font-mono tabular-nums">36</div>
                <div className="text-[13px] text-[#526056] font-medium mt-0.5">States &amp; UTs Covered</div>
              </div>
              <div className="bg-white p-3.5 rounded-lg border border-[#dfe4dc]">
                <div className="text-xl font-bold text-[#14532d] font-mono tabular-nums">10 m</div>
                <div className="text-[13px] text-[#526056] font-medium mt-0.5">Sentinel-2 Resolution</div>
              </div>
              <div className="bg-white p-3.5 rounded-lg border border-[#dfe4dc]">
                <div className="text-xl font-bold text-[#18221c] font-mono tabular-nums">4-Sensor</div>
                <div className="text-[13px] text-[#526056] font-medium mt-0.5">Drought Fusion Engine</div>
              </div>
              <div className="bg-white p-3.5 rounded-lg border border-[#dfe4dc]">
                <div className="text-xl font-bold text-[#18221c] font-mono tabular-nums">OSM</div>
                <div className="text-[13px] text-[#526056] font-medium mt-0.5">Keyless Base Mapping</div>
              </div>
            </div>
          </div>

          {/* Right: Multi-Sensor Specification Panel */}
          <div id="sensors" className="lg:col-span-5 bg-white rounded-xl border border-[#dfe4dc] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#eef1ec] pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#18221c]">Observation Data Pipeline</h2>
                <p className="text-[13px] text-[#526056]">Active remote sensing &amp; hydroclimatic feeds</p>
              </div>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[#eef5f0] text-[#14532d] border border-[#c6dccd]">
                L2A Surface Reflectance
              </span>
            </div>

            <div className="space-y-2.5">
              {sensorSpecs.map((spec) => (
                <div
                  key={spec.name}
                  className="p-3 rounded-lg bg-[#fafaf7] border border-[#e6ebe3] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-[#18221c]">{spec.name}</div>
                    <div className="text-[13px] text-[#526056] font-mono mt-0.5">{spec.metric}</div>
                  </div>
                  <span className="text-[13px] font-medium text-[#14532d] bg-white px-2.5 py-1 rounded border border-[#dfe4dc] shrink-0">
                    {spec.role}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-1 text-[13px] text-[#6d7c71] leading-relaxed">
              Cloud-masked Level-2A bands are resampled to a common spatial grid prior to NDVI, NDMI, and NDWI calculation.
            </div>
          </div>
        </section>

        {/* Capabilities Section */}
        <section id="capabilities" className="space-y-6 scroll-mt-20">
          <div className="max-w-2xl">
            <span className="text-[13px] font-semibold text-[#15803d] uppercase tracking-wider block mb-1">
              Platform Capabilities
            </span>
            <h2 className="text-2xl font-bold text-[#18221c] tracking-tight">
              Analytical Modules for Crop &amp; Drought Assessment
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {capabilities.map((c, i) => {
              const Icon = c.icon;
              return (
                <div
                  key={i}
                  className="bg-white p-5 rounded-xl border border-[#dfe4dc] hover:border-[#b7c4b2] transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="p-2.5 rounded-lg bg-[#eef5f0] text-[#14532d] border border-[#c6dccd]">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[#f5f6f2] text-[#526056] border border-[#e2e6df]">
                        {c.badge}
                      </span>
                    </div>
                    <h3 className="font-semibold text-base text-[#18221c] mb-1.5">
                      {c.title}
                    </h3>
                    <p className="text-sm text-[#526056] leading-relaxed">
                      {c.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Indian Benchmark Testbeds */}
        <section id="testbeds" className="bg-white rounded-xl border border-[#dfe4dc] p-6 sm:p-8 scroll-mt-20">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-[13px] font-semibold text-[#15803d] uppercase tracking-wider block mb-1">
                Regional Monitoring
              </span>
              <h2 className="text-xl font-bold text-[#18221c] tracking-tight flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#15803d]" />
                <span>Indian Agro-Climatic Testbeds</span>
              </h2>
              <p className="text-xs text-[#526056] mt-1">
                Select any monitored zone to open its latest satellite indices and drought indicators in the dashboard.
              </p>
            </div>

            <button
              onClick={() => setActiveTab('dashboard')}
              className="text-xs font-semibold text-[#14532d] hover:bg-[#e5efe8] flex items-center space-x-1.5 cursor-pointer bg-[#eef5f0] px-3.5 py-2 rounded-lg border border-[#c6dccd] transition"
            >
              <span>View All Regions</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {indianTestbeds.map((tb, idx) => (
              <button
                key={idx}
                onClick={() => {
                  const matched = regions.find(r => r.name.includes(tb.state) || r.state === tb.state);
                  if (matched) onSelectRegion(matched);
                  setActiveTab('dashboard');
                }}
                className="p-4 rounded-lg bg-[#fafaf7] border border-[#dfe4dc] hover:border-[#15803d] hover:bg-[#f2f7f4] cursor-pointer transition group text-left flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[13px] font-semibold text-[#526056] uppercase tracking-wider">
                      {tb.state}
                    </span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${tb.statusColor}`}>
                      {tb.status}
                    </span>
                  </div>
                  <h4 className="font-semibold text-sm text-[#18221c] group-hover:text-[#14532d]">
                    {tb.name}
                  </h4>
                  <p className="text-[13px] text-[#526056] mt-1">
                    {tb.type} &bull; {tb.district}
                  </p>
                </div>

                <div className="mt-4 pt-2.5 border-t border-[#e6ebe3] flex items-center justify-between text-xs">
                  <span className="font-mono text-[#526056] tabular-nums">Mean NDVI: <strong className="text-[#18221c]">{tb.ndvi}</strong></span>
                  <span className="text-[#14532d] font-semibold flex items-center">
                    Inspect <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Bottom Workspace Callout */}
        <section className="bg-[#0f2218] text-white rounded-xl p-6 sm:p-8 border border-[#1c3829] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-1.5 text-[13px] font-medium text-emerald-300">
              <Database className="w-3.5 h-3.5" />
              <span>National Monitoring Workspace</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
              Inspect live vegetation indices and regional drought indicators
            </h3>
            <p className="text-xs text-[#b4c4ba] max-w-2xl leading-relaxed">
              Access Sentinel-2 multispectral passes, 4-indicator Composite Drought Index assessments, model validation metrics, and exportable PDF reports.
            </p>
          </div>

          <button
            onClick={() => setActiveTab('dashboard')}
            className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition cursor-pointer flex items-center space-x-2 shrink-0"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#fdfdfc] border-t border-[#dfe4dc] py-8 text-xs text-[#526056]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-md bg-[#14532d] flex items-center justify-center text-white">
              <Sprout className="w-4 h-4" />
            </div>
            <div>
              <strong className="text-[#18221c] text-xs">AgriSentinel</strong>
              <p className="text-[13px] text-[#6d7c71]">Agricultural Drought &amp; Crop Stress Monitoring Prototype</p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-5 font-medium text-[#526056]">
            <button onClick={() => setActiveTab('dashboard')} className="hover:text-[#14532d] cursor-pointer">Dashboard</button>
            <button onClick={() => setActiveTab('satellite')} className="hover:text-[#14532d] cursor-pointer">Satellite Explorer</button>
            <button onClick={() => setActiveTab('vegetation')} className="hover:text-[#14532d] cursor-pointer">Vegetation Analysis</button>
            <button onClick={() => setActiveTab('stress')} className="hover:text-[#14532d] cursor-pointer">Crop Stress</button>
            <button onClick={() => setActiveTab('drought')} className="hover:text-[#14532d] cursor-pointer">Drought Assessment</button>
            <button onClick={() => setActiveTab('about')} className="hover:text-[#14532d] cursor-pointer">Methodology</button>
          </div>

          <div className="text-[13px] text-[#6d7c71]">
            Copernicus Sentinel-2 &bull; NASA SMAP &bull; CHIRPS
          </div>
        </div>
      </footer>
    </div>
  );
}
