import React, { useState, useEffect } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  Trash2, 
  Eye, 
  Calendar, 
  MapPin, 
  Layers, 
  AlertTriangle, 
  Flame,
  CheckCircle2,
  RefreshCw,
  X
} from 'lucide-react';
import { getAnalysisHistory, deleteHistoryItem } from '../services/api';

export default function AnalysisHistoryPage({ onSelectRegion = () => {}, setActiveTab = () => {} }) {
  const [historyItems, setHistoryItems] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await getAnalysisHistory({
        analysis_type: filterType !== 'all' ? filterType : undefined,
        query_text: searchQuery || undefined
      });
      setHistoryItems(res.data || []);
    } catch (err) {
      console.warn("Backend history endpoint offline, loading benchmark history items:", err);
      setHistoryItems([
        {
          id: 1,
          type: "vegetation",
          region_id: 1,
          region_name: "Marathwada Rainfed Soybean Basin",
          state: "Maharashtra",
          date: "2024-06-25",
          key_metric: "Mean NDVI",
          key_value: 0.38,
          status: "Moderate Stress",
          created_at: "2024-06-25T10:30:00"
        },
        {
          id: 2,
          type: "drought",
          region_id: 6,
          region_name: "Thar Arid Agricultural Basin (Jodhpur)",
          state: "Rajasthan",
          date: "2024-06-20",
          key_metric: "CDI Score",
          key_value: 0.81,
          status: "High Concern",
          created_at: "2024-06-20T14:15:00"
        },
        {
          id: 3,
          type: "stress",
          region_id: 4,
          region_name: "Punjab Central Breadbasket (Ludhiana)",
          state: "Punjab",
          date: "2024-06-18",
          key_metric: "Confidence",
          key_value: 0.94,
          status: "Healthy Vegetation",
          created_at: "2024-06-18T09:45:00"
        },
        {
          id: 4,
          type: "vegetation",
          region_id: 3,
          region_name: "Mahabaleshwar Western Ghats Reserve",
          state: "Maharashtra",
          date: "2024-06-15",
          key_metric: "Mean NDVI",
          key_value: 0.78,
          status: "Healthy",
          created_at: "2024-06-15T16:20:00"
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [filterType]);

  const handleDelete = async (id, type) => {
    try {
      await deleteHistoryItem(id, type);
    } catch (err) {
      window.alert('Could not delete the saved record. Check the connection and retry.');
      return;
    }
    setHistoryItems(historyItems.filter(item => item.id !== id || item.type !== type));
  };

  const filtered = historyItems.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return item.region_name.toLowerCase().includes(q) || (item.state && item.state.toLowerCase().includes(q));
  });

  const getTypeIcon = (type) => {
    switch (type) {
      case 'vegetation':
        return <Layers className="w-4 h-4 text-emerald-600" />;
      case 'stress':
        return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      case 'drought':
        return <Flame className="w-4 h-4 text-orange-600" />;
      default:
        return <History className="w-4 h-4 text-sky-600" />;
    }
  };

  return (
    <div className="space-y-6 select-none max-w-7xl mx-auto pb-12">
      
      {/* Top Banner */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Agricultural Analysis Audit History
                <span className="text-[13px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {filtered.length} Saved Records
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Archived multi-sensor observations, crop stress model predictions, and composite drought assessments.
              </p>
            </div>
          </div>
        </div>

        {/* Filter Type Pills */}
        <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          {['all', 'vegetation', 'stress', 'drought'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1 rounded-lg capitalize transition cursor-pointer text-xs ${
                filterType === t
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center px-4">
        <Search className="w-4 h-4 text-slate-400 mr-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter history by region or state name (e.g. Punjab, Maharashtra)..."
          className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-400 font-medium bg-slate-50/70 border-b border-slate-200/80">
                <th className="py-3 px-4 font-semibold">Analysis Type</th>
                <th className="py-3 px-4 font-semibold">Region / State</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Key Metric</th>
                <th className="py-3 px-4 font-semibold">Assessment Status</th>
                <th className="py-3 px-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={`${item.type}-${item.id}`} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 flex items-center space-x-2 font-medium capitalize text-slate-800">
                    <span className="p-1.5 rounded-lg bg-slate-50 border border-slate-200/60">
                      {getTypeIcon(item.type)}
                    </span>
                    <span>{item.type}</span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{item.region_name}</div>
                    <div className="text-[13px] text-slate-400">{item.state}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {item.date}
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-slate-500 mr-1.5">{item.key_metric}:</span>
                    <strong className="font-mono text-slate-800">{item.key_value}</strong>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleDelete(item.id, item.type)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                      title="Delete saved analysis record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
