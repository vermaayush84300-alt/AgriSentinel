import React, { useState, useEffect } from 'react';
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
import { searchSatelliteImagery, exportSatelliteTile } from '../services/api';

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

  const currentRegion = selectedRegion || regions[0] || {
    id: 1,
    name: "Marathwada Agricultural Drought Belt (Latur & Jalna)",
    state: "Maharashtra",
    district: "Latur",
    latitude: 18.40,
    longitude: 76.58,
    country: "India"
  };

  const handleSearch = async () => {
    setLoading(true);
    setExportMessage(null);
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
      const items = res.data.imagery || [];
      setImageryList(items);
      if (items.length > 0) {
        setActiveImage(items[0]);
      }
    } catch (err) {
      console.error('Error searching imagery:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleSearch();
  }, [currentRegion, selectedSatellite]);

  const handleExport = async (format = 'GeoTIFF') => {
    try {
      const res = await exportSatelliteTile({
        product_id: activeImage?.product_id,
        format: format,
        region_id: currentRegion.id
      });
      setExportMessage(`Successfully exported ${format} tile metadata package!`);
      setTimeout(() => setExportMessage(null), 4000);
    } catch (err) {
      console.error(err);
    }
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
              <option value="Sentinel-3">Sentinel-3 (OLCI Radiance)</option>
              <option value="India-Canopy-Model">India Agro-Forest Canopy 2026 (Sentinel-2 + SAR)</option>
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

        {/* Visualization composite selector */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-600">Spectral Composite:</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                onClick={() => setOverlayMode('rgb')}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition ${
                  overlayMode === 'rgb' ? 'bg-white shadow-xs text-slate-900 font-bold' : 'text-slate-600'
                }`}
              >
                RGB (True Color 4-3-2)
              </button>
              <button
                onClick={() => setOverlayMode('false_color')}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition ${
                  overlayMode === 'false_color' ? 'bg-white shadow-xs text-slate-900 font-bold' : 'text-slate-600'
                }`}
              >
                Color Infrared (NIR-Red-Green 8-4-3)
              </button>
              <button
                onClick={() => setOverlayMode('ndvi')}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition ${
                  overlayMode === 'ndvi' ? 'bg-white shadow-xs text-slate-900 font-bold' : 'text-slate-600'
                }`}
              >
                NDVI Density Palette
              </button>
            </div>
          </div>

          <div className="text-slate-500 text-[13px] flex items-center gap-1">
            <Info className="w-3 h-3 text-emerald-600" />
            <span>Displaying surface reflectance scaled to [0.0 - 0.3] dynamic range.</span>
          </div>
        </div>
      </div>

      {exportMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* Main Map & Granules Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map View (2 cols) */}
        <div className="lg:col-span-2 space-y-2">
          <MapComponent
            regions={regions}
            selectedRegion={currentRegion}
            onSelectRegion={onSelectRegion}
            overlayType={overlayMode}
            className="h-[480px]"
          />
        </div>

        {/* Selected Granule Details & Provenance (1 col) */}
        <div className="space-y-4">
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

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 bg-slate-50 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 block">Acquisition Date</span>
                    <span className="font-bold text-slate-800">{activeImage.acquisition_date}</span>
                  </div>
                  <div className="p-2 bg-slate-50 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 block">Cloud Cover</span>
                    <span className="font-bold text-slate-800">{activeImage.cloud_cover}%</span>
                  </div>
                  <div className="p-2 bg-slate-50 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 block">Spatial Resolution</span>
                    <span className="font-bold text-slate-800">{activeImage.spatial_resolution_m}m</span>
                  </div>
                  <div className="p-2 bg-slate-50 rounded border border-slate-100">
                    <span className="text-xs text-slate-500 block">Atmospheric Quality</span>
                    <span className="font-bold text-emerald-700">Validated L2A</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block text-[13px] mb-1">Available Spectral Bands:</span>
                  <div className="flex flex-wrap gap-1">
                    {(activeImage.bands_available || ["B2", "B3", "B4", "B8", "B11", "B12"]).map((b, idx) => (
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

                {/* Export / Download Buttons */}
                <div className="pt-3 border-t border-slate-100 flex space-x-2">
                  <button
                    onClick={() => handleExport('GeoTIFF')}
                    className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-1 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download GeoTIFF</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('vegetation')}
                    className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                  >
                    Compute NDVI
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
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {imageryList.map((img, i) => (
                <div
                  key={i}
                  onClick={() => setActiveImage(img)}
                  className={`p-2 rounded-lg border text-xs cursor-pointer transition flex items-center justify-between ${
                    activeImage?.product_id === img.product_id
                      ? 'bg-emerald-50 border-emerald-300 font-semibold text-emerald-950'
                      : 'border-slate-100 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div>
                    <div className="text-[13px] font-medium">{img.acquisition_date}</div>
                    <div className="text-xs text-slate-400">Cloud: {img.cloud_cover}% &bull; {img.spatial_resolution_m}m</div>
                  </div>
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
