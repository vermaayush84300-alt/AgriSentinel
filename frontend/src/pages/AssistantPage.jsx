import React, { useState } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Database, 
  ShieldCheck, 
  Info, 
  User, 
  CheckCircle2,
  HelpCircle,
  ChevronRight
} from 'lucide-react';
import { chatAssistant } from '../services/api';

export default function AssistantPage({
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

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I am AgriSentinel Assistant. I provide evidence-grounded scientific explanations of satellite observations, vegetation indices (NDVI, NDMI), soil moisture, and rainfall anomalies for **${currentRegion.name}**.\n\nAll my responses are strictly anchored in verified database observations without hallucinating measurements. How can I help you?`,
      evidence_package: null
    }
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeEvidence, setActiveEvidence] = useState(null);

  const handleSend = async (queryText = null) => {
    const text = queryText || inputQuery;
    if (!text.trim() || loading) return;

    const userMessage = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMessage]);
    if (!queryText) setInputQuery('');
    setLoading(true);

    try {
      const res = await chatAssistant({
        session_id: 'active-session',
        region_id: currentRegion.id,
        query: text
      });

      const botMessage = {
        role: 'assistant',
        content: res.data.answer,
        evidence_package: res.data.evidence_package,
        disclaimer: res.data.disclaimer
      };
      setMessages((prev) => [...prev, botMessage]);
      if (res.data.evidence_package) {
        setActiveEvidence(res.data.evidence_package);
      }
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'I encountered an error retrieving structured records from the database. Please verify your connection to the AgriSentinel API.',
          evidence_package: null
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = [
    "What does this NDVI value mean?",
    "Why is vegetation stress suspected in this region?",
    "What is the difference between NDVI and NDMI?",
    "Summarize the latest regional assessment."
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 h-[calc(100vh-120px)] min-h-[560px]">
      {/* Chat Column (2 cols) */}
      <div className="lg:col-span-2 bg-white rounded-xl border border-[#dfe4dc] flex flex-col h-full overflow-hidden">
        {/* Chat Header */}
        <div className="p-4 border-b border-[#eef1ec] flex flex-wrap items-center justify-between gap-2 bg-[#fafaf7]">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#14532d] flex items-center justify-center text-white">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-[#18221c] text-sm flex items-center gap-2">
                <span>Agronomist Assistant</span>
                <span className="text-xs font-medium bg-[#eef5f0] text-[#14532d] border border-[#c6dccd] px-2 py-0.5 rounded">
                  Evidence-Bound
                </span>
              </h3>
              <p className="text-[13px] text-[#526056]">Active farm context: {currentRegion.name}</p>
            </div>
          </div>

          {/* Region Switcher */}
          <select
            value={currentRegion.id}
            onChange={(e) => {
              const r = regions.find((x) => x.id === parseInt(e.target.value));
              if (r) onSelectRegion(r);
            }}
            className="text-xs bg-white border border-[#d6ddd2] rounded-lg px-2.5 py-1.5 text-[#18221c] focus:border-[#14532d] focus:outline-none"
          >
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex items-start space-x-2.5 ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-emerald-700 flex items-center justify-center text-white shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white rounded-tr-xs'
                    : 'bg-slate-50 border border-slate-200 text-slate-800 rounded-tl-xs space-y-2'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {msg.evidence_package && (
                  <div className="pt-2 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                      <ShieldCheck className="w-3 h-3" /> Grounded in database evidence
                    </span>
                    <button
                      onClick={() => setActiveEvidence(msg.evidence_package)}
                      className="text-emerald-700 hover:underline font-semibold cursor-pointer"
                    >
                      Inspect Evidence Package
                    </button>
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-white shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center space-x-2 text-slate-400 text-xs pl-2">
              <Bot className="w-4 h-4 animate-bounce text-emerald-600" />
              <span>Synthesizing structured evidence package...</span>
            </div>
          )}
        </div>

        {/* Quick Suggestion Pills */}
        <div className="p-2 border-t border-slate-100 bg-slate-50/70 flex overflow-x-auto gap-2">
          {quickQuestions.map((q, i) => (
            <button
              key={i}
              onClick={() => handleSend(q)}
              className="text-[13px] bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 px-3 py-1.5 rounded-full whitespace-nowrap transition cursor-pointer shadow-2xs shrink-0"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-slate-200 bg-white">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center space-x-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask about NDVI, NDMI, soil moisture, or explain stress in this region..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Structured Evidence Package Inspector (1 col) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 flex flex-col justify-between h-full overflow-y-auto">
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Database className="w-4 h-4 text-emerald-600" />
                <span>Evidence Package</span>
              </h4>
              <p className="text-[13px] text-slate-500">Live database parameters feeding LLM synthesis.</p>
            </div>
            <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full">
              Anti-Hallucination
            </span>
          </div>

          {activeEvidence ? (
            <div className="space-y-2.5 text-xs">
              <div className="p-2 bg-slate-50 rounded border border-slate-100">
                <span className="text-xs text-slate-400 font-semibold uppercase block">Target Parcel</span>
                <span className="font-bold text-slate-900">{activeEvidence.region_name} ({activeEvidence.country})</span>
                <span className="block text-[13px] text-slate-500">{activeEvidence.crop_type}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 bg-slate-50 rounded border border-slate-100">
                  <span className="text-xs text-slate-400 font-semibold uppercase block">Mean NDVI</span>
                  <span className="font-bold text-emerald-700 text-sm font-mono">{activeEvidence.ndvi_mean ?? 'N/A'}</span>
                </div>
                <div className="p-2 bg-slate-50 rounded border border-slate-100">
                  <span className="text-xs text-slate-400 font-semibold uppercase block">Mean NDMI</span>
                  <span className="font-bold text-blue-700 text-sm font-mono">{activeEvidence.ndmi_mean ?? 'N/A'}</span>
                </div>
                <div className="p-2 bg-slate-50 rounded border border-slate-100">
                  <span className="text-xs text-slate-400 font-semibold uppercase block">Rain Anomaly</span>
                  <span className="font-bold text-slate-800 text-sm font-mono">
                    {activeEvidence.rainfall_anomaly_pct ? `${activeEvidence.rainfall_anomaly_pct}%` : 'N/A'}
                  </span>
                </div>
                <div className="p-2 bg-slate-50 rounded border border-slate-100">
                  <span className="text-xs text-slate-400 font-semibold uppercase block">SMAP Moisture</span>
                  <span className="font-bold text-slate-800 text-sm font-mono">
                    {activeEvidence.soil_moisture_m3m3 ? `${activeEvidence.soil_moisture_m3m3} m³/m³` : 'N/A'}
                  </span>
                </div>
              </div>

              <div className="p-2 bg-slate-50 rounded border border-slate-100">
                <span className="text-xs text-slate-400 font-semibold uppercase block">Drought Status</span>
                <span className="font-bold text-amber-700">{activeEvidence.drought_category || 'Normal Indicators'}</span>
              </div>

              <div className="p-2 bg-slate-50 rounded border border-slate-100">
                <span className="text-xs text-slate-400 font-semibold uppercase block">ML Stress Distribution</span>
                <div className="text-[13px] text-slate-700 mt-1 space-y-0.5">
                  <div className="flex justify-between"><span>Healthy:</span><span className="font-bold">{activeEvidence.healthy_pct}%</span></div>
                  <div className="flex justify-between"><span>Moderate:</span><span className="font-bold">{activeEvidence.moderate_stress_pct}%</span></div>
                  <div className="flex justify-between"><span>High Stress:</span><span className="font-bold">{activeEvidence.high_stress_pct}%</span></div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 rounded-lg text-slate-400 text-xs text-center border border-slate-100">
              Submit a question to view the extracted evidence package.
            </div>
          )}
        </div>

        {/* Safeguard Footnote */}
        <div className="pt-4 border-t border-slate-100 text-[13px] text-slate-400 space-y-1">
          <div className="flex items-center gap-1 text-slate-600 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Strict Verification Guardrail</span>
          </div>
          <p className="leading-snug">
            The assistant is constrained from fabricating dates, sensor passes, or pathological diagnoses without ground validation.
          </p>
        </div>
      </div>
    </div>
  );
}
