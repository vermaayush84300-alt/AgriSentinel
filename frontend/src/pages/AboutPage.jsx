import React from 'react';
import { 
  Info, 
  BookOpen, 
  Cpu, 
  Satellite, 
  ShieldAlert, 
  HelpCircle, 
  CheckCircle2,
  Layers,
  Flame,
  FileCheck2
} from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Title */}
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold mb-2">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Research Dossier & Methodology</span>
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          AgriSentinel Research Methodology & Technical Foundations
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Rigorous remote sensing formulations, multi-sensor calibration protocols, and AI reasoning architecture.
        </p>
      </div>

      {/* Research Questions & Objectives */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">1. Research Questions & Core Objectives</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Traditional agricultural drought monitoring frequently relies on delayed field surveys and isolated rain gauge observations. 
          AgriSentinel addresses these gaps by evaluating five fundamental research inquiries:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="font-bold text-slate-900 block mb-1">RQ1: Spectral Temporal Dynamics</span>
            <p className="text-slate-600">
              How do Shortwave Infrared (SWIR, NDMI) and Near-Infrared (NIR, NDVI) absorption signatures decouple during early-stage moisture tension vs. late-stage chlorosis?
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="font-bold text-slate-900 block mb-1">RQ2: Optical & SAR Fusion</span>
            <p className="text-slate-600">
              How can Sentinel-1 C-band Synthetic Aperture Radar (VV/VH backscatter) preserve agricultural structural observation during persistent cloud cover?
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="font-bold text-slate-900 block mb-1">RQ3: Multi-Factor Drought Synthesis</span>
            <p className="text-slate-600">
              Can integrating precipitation anomalies (CHIRPS), soil moisture (SMAP), and surface temperature (LST) produce transparent, reproducible drought indicator classifications?
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="font-bold text-slate-900 block mb-1">RQ4: Grounded LLM Decision Support</span>
            <p className="text-slate-600">
              Can compact instruction-following language models (Qwen2.5-3B) synthesize structured remote sensing evidence without confabulating numbers or dates?
            </p>
          </div>
        </div>
      </div>

      {/* Multispectral Mathematical Formulations */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">2. Remote Sensing Mathematical Formulations</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2">
            <span className="font-bold text-emerald-900 text-sm">NDVI (Normalized Difference Vegetation Index)</span>
            <div className="p-2 bg-white rounded font-mono text-center text-xs font-bold text-emerald-800 border border-emerald-200">
              NDVI = (NIR - Red) / (NIR + Red)
            </div>
            <p className="text-slate-600 leading-relaxed text-[13px]">
              For Sentinel-2: <code>(B8 - B4) / (B8 + B4)</code>. Exploits contrasting reflectance between chlorophyll Red absorption (0.66 µm) 
              and spongy mesophyll Near-Infrared scatter (0.84 µm).
            </p>
          </div>

          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
            <span className="font-bold text-blue-900 text-sm">NDMI (Normalized Difference Moisture Index)</span>
            <div className="p-2 bg-white rounded font-mono text-center text-xs font-bold text-blue-800 border border-blue-200">
              NDMI = (NIR - SWIR) / (NIR + SWIR)
            </div>
            <p className="text-slate-600 leading-relaxed text-[13px]">
              For Sentinel-2: <code>(B8 - B11) / (B8 + B11)</code>. Shortwave Infrared (1.61 µm) is strongly absorbed by liquid water inside foliage cells. 
              Serves as an early water tension indicator.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-cyan-50/60 border border-cyan-200 space-y-2">
            <span className="font-bold text-cyan-900 text-sm">NDWI (Normalized Difference Water Index)</span>
            <div className="p-2 bg-white rounded font-mono text-center text-xs font-bold text-cyan-800 border border-cyan-200">
              NDWI = (Green - NIR) / (Green + NIR)
            </div>
            <p className="text-slate-600 leading-relaxed text-[13px]">
              McFeeters (1996) formulation: <code>(B3 - B8) / (B3 + B8)</code>. Delineates surface water bodies and waterlogged soils from terrestrial canopies.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2">
            <span className="font-bold text-indigo-900 text-sm">EVI (Enhanced Vegetation Index)</span>
            <div className="p-2 bg-white rounded font-mono text-center text-xs font-bold text-indigo-800 border border-indigo-200">
              EVI = 2.5 * (NIR - Red) / (NIR + 6*Red - 7.5*Blue + 1)
            </div>
            <p className="text-slate-600 leading-relaxed text-[13px]">
              Huete et al. (2002): Incorporates the Blue band (B2) to adjust for atmospheric aerosol scattering and reduces soil background reflection.
            </p>
          </div>
        </div>
      </div>

      {/* Earth Engine Datasets & Sensor Specifications */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">3. Satellite & Environmental Dataset Provenance</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-50 text-slate-700 font-semibold">
              <tr>
                <th className="p-3">Sensor / Product</th>
                <th className="p-3">GEE Catalog ID</th>
                <th className="p-3">Resolution</th>
                <th className="p-3">Key Bands & Calibration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-3 font-bold text-slate-900">Sentinel-2 MSI Level-2A</td>
                <td className="p-3 font-mono text-[13px] text-slate-600">COPERNICUS/S2_SR_HARMONIZED</td>
                <td className="p-3">10m / 20m</td>
                <td className="p-3 text-slate-600">B2, B3, B4, B8, B11, B12. Scale: / 10000. QA60 Cloud/Cirrus bitmask.</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">Sentinel-1 C-SAR GRD</td>
                <td className="p-3 font-mono text-[13px] text-slate-600">COPERNICUS/S1_GRD</td>
                <td className="p-3">10m</td>
                <td className="p-3 text-slate-600">IW mode VV/VH. Edge mask &lt; -30dB. Multi-temporal seasonal ASC/DESC mean.</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">Landsat-8 OLI/TIRS L2</td>
                <td className="p-3 font-mono text-[13px] text-slate-600">LANDSAT/LC08/C02/T1_L2</td>
                <td className="p-3">30m / 100m</td>
                <td className="p-3 text-slate-600">Optical: * 0.0000275 - 0.2. Thermal ST_B10: * 0.00341802 + 149.0K.</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">Sentinel-3 OLCI</td>
                <td className="p-3 font-mono text-[13px] text-slate-600">COPERNICUS/S3/OLCI</td>
                <td className="p-3">300m</td>
                <td className="p-3 text-slate-600">Radiance scaling: [0.00876539, 0.0123538, 0.0115198].</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">NASA SMAP Soil Moisture</td>
                <td className="p-3 font-mono text-[13px] text-slate-600">NASA_USDA/SMAP_SM2020</td>
                <td className="p-3">9 km</td>
                <td className="p-3 text-slate-600">Surface soil moisture volumetric fraction (m³/m³) in top 5cm.</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">CHIRPS Precipitation</td>
                <td className="p-3 font-mono text-[13px] text-slate-600">UCSB-CHG/CHIRPS/DAILY</td>
                <td className="p-3">0.05° (~5km)</td>
                <td className="p-3 text-slate-600">Daily rainfall mm; compared against 30-year seasonal baseline.</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">India Agro-Forest Canopy 2026</td>
                <td className="p-3 font-mono text-[13px] text-slate-600">projects/forestdatapartnership/assets/canopy/india_2026</td>
                <td className="p-3">10m</td>
                <td className="p-3 text-slate-600">High-resolution agro-forestry canopy coverage across Western Ghats, Deccan, and Indo-Gangetic basins.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Limitations & Ethical Disclaimer */}
      <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-5 space-y-3 text-xs text-rose-950">
        <div className="flex items-center space-x-2">
          <ShieldAlert className="w-5 h-5 text-rose-700" />
          <h4 className="font-bold text-sm">4. Scientific Limitations & Responsible AI Guidelines</h4>
        </div>

        <ul className="list-disc pl-5 space-y-1.5 text-slate-700 text-xs">
          <li><strong>No Confirmed Crop Pathology:</strong> Optical and moisture stress reflect environmental tension and do not diagnose fungal, bacterial, or viral disease without lab assays.</li>
          <li><strong>Decision Support Only:</strong> Outputs represent prototype analytical indicators; they do not constitute official government or insurance drought declarations.</li>
          <li><strong>Resolution Discrepancies:</strong> Optical Sentinel-2 (10m) is paired with coarse SMAP (9km) and CHIRPS (5km); localized micro-irrigation may buffer individual fields against regional deficits.</li>
          <li><strong>Cloud Masking Integrity:</strong> Observations with &gt;20% cloud cover are flagged, and QA60 masked pixels are treated as NaN rather than artificial zeros.</li>
        </ul>
      </div>
    </div>
  );
}
