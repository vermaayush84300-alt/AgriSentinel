import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Plus, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  FileSpreadsheet, 
  Clock,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import { getReports, generateReport, getReportDownloadUrl } from '../services/api';

export default function ReportsPage({
  regions = [],
  selectedRegion,
  onSelectRegion
}) {
  const currentRegion = selectedRegion || regions[0] || {
    id: 1,
    name: "Marathwada Agricultural Drought Belt (Latur & Jalna)",
    state: "Maharashtra",
    district: "Latur",
    latitude: 18.40,
    longitude: 76.58,
    country: "India"
  };

  const [reports, setReports] = useState([]);
  const [format, setFormat] = useState('PDF');
  const [generating, setGenerating] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchReports = async () => {
    try {
      const res = await getReports();
      setReports(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setSuccessMsg(null);
    setErrorMsg('');
    try {
      const res = await generateReport({
        region_id: currentRegion.id,
        format: format
      });
      setSuccessMsg(`Generated ${format} dossier successfully! (${res.data.file_name})`);
      await fetchReports();
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setErrorMsg('Report generation failed. Check the API connection and retry.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            <span>Agricultural Monitoring Dossiers & Analysis History</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit-ready scientific PDF dossiers and CSV exports synthesizing multispectral indices and drought indicators.
          </p>
        </div>

        {/* Generate Card / Controls */}
        <div className="flex items-center space-x-2">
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

          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-800 shadow-2xs"
          >
            <option value="PDF">PDF Dossier</option>
            <option value="CSV">CSV Data Export</option>
          </select>

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center space-x-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{generating ? 'Compiling Dossier...' : `Generate ${format}`}</span>
          </button>
        </div>
      </div>

      {errorMsg && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{errorMsg}</p>}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Dossier Preview Highlights */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Target Dossier Configuration ({currentRegion.name})</h4>
            <p className="text-xs text-slate-500">Every report incorporates strict data provenance, sensor specifications, and limitations.</p>
          </div>
          <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            ReportLab Clean Typography
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-xs text-slate-400 font-semibold uppercase block">1. Sensor Provenance</span>
            <p className="text-slate-800 font-medium">Sentinel-2 L2A BOA Reflectance</p>
            <p className="text-slate-500 text-[13px]">QA60 Cloud Bitmask &bull; 10m Spatial</p>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-xs text-slate-400 font-semibold uppercase block">2. Spectral & Hydro Indices</span>
            <p className="text-slate-800 font-medium">NDVI, NDMI, NDWI, EVI</p>
            <p className="text-slate-500 text-[13px]">CHIRPS Precipitation &bull; SMAP Soil Moisture</p>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-xs text-slate-400 font-semibold uppercase block">3. Decision-Support Summary</span>
            <p className="text-slate-800 font-medium">Random Forest Stress & CDI</p>
            <p className="text-slate-500 text-[13px]">Grounded LLM Reasoning & Limitations</p>
          </div>
        </div>
      </div>

      {/* Reports History Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Archived Analysis Dossiers</h4>
            <p className="text-xs text-slate-500">Stored monitoring dossiers ready for immediate download.</p>
          </div>
          <button
            onClick={fetchReports}
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Dossier Title</th>
                <th className="py-3 px-4">Format</th>
                <th className="py-3 px-4">Summary Status</th>
                <th className="py-3 px-4">Generation Timestamp</th>
                <th className="py-3 px-4 text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.length > 0 ? (
                reports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                      {rep.report_type === 'PDF' ? (
                        <FileText className="w-4 h-4 text-rose-600" />
                      ) : (
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      )}
                      <span>{rep.title}</span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-600">{rep.report_type}</td>
                    <td className="py-3 px-4 text-slate-600">{rep.summary || 'Compiled dossier.'}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[13px]">
                      {new Date(rep.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <a
                        href={getReportDownloadUrl(rep.id)}
                        download
                        className="inline-flex items-center space-x-1 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold transition"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </a>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-400 text-xs">
                    No dossiers generated yet. Click "Generate PDF" or "Generate CSV" above to compile your first report.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
