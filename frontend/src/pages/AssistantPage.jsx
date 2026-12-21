import React, { useEffect, useRef, useState } from 'react';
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
  ChevronRight, MessageSquarePlus, Paperclip
} from 'lucide-react';
import { chatAssistant } from '../services/api';
import AssistantMessage from '../components/AssistantMessage';

export default function AssistantPage({
  regions = [],
  selectedRegion,
  onSelectRegion,
  compact = false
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
  const makeSessionId = () => globalThis.crypto?.randomUUID?.() || `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const sessionId = useRef(makeSessionId());
  const messageEnd = useRef(null);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [reference, setReference] = useState('');
  useEffect(() => {
    messageEnd.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, loading]);

  const startNewChat = () => {
    sessionId.current = makeSessionId();
    setMessages([{ role: 'assistant', content: `New chat started for **${currentRegion.name}**. What would you like to explore?`, evidence_package: null }]);
    setInputQuery('');
    setReference('');
    setReferenceOpen(false);
    setActiveEvidence(null);
  };

  const handleSend = async (queryText = null) => {
    const text = queryText || inputQuery;
    if (!text.trim() || loading) return;

    const userMessage = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMessage]);
    if (!queryText) setInputQuery('');
    setLoading(true);

    try {
      const res = await chatAssistant({
        session_id: sessionId.current,
        region_id: currentRegion.id,
        query: text,
        reference: reference.trim() || null
      });
      setReference('');
      setReferenceOpen(false);

      const botMessage = {
        role: 'assistant',
        content: res.data.answer,
        evidence_package: res.data.evidence_package,
        disclaimer: res.data.disclaimer
      };
      setMessages((prev) => [...prev, botMessage]);
      if (res.data.evidence_package && !compact) {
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
    <div className={compact ? 'relative flex h-full min-h-0 min-w-0 flex-col' : 'grid grid-cols-1 lg:grid-cols-3 gap-5 h-[calc(100vh-120px)] min-h-[560px]'}>
      {/* Chat Column (2 cols) */}
      <div className={`${compact ? 'flex-1 min-h-0' : 'lg:col-span-2 h-full'} bg-white rounded-xl border border-[#d9e1dc] flex flex-col overflow-hidden`}>
        {/* Chat Header */}
        <div className={compact ? 'shrink-0 space-y-2 border-b border-slate-200 bg-slate-50 p-3' : 'p-4 border-b border-[#eef1ec] flex flex-wrap items-center justify-between gap-2 bg-[#fafaf7]'}>
          {!compact && <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#105344] flex items-center justify-center text-white">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-[#172d26] text-sm flex items-center gap-2">
                <span>Agronomist Assistant</span>
                <span className="text-xs font-medium bg-[#e8f3ef] text-[#105344] border border-[#bfd9d2] px-2 py-0.5 rounded">
                  Evidence-Bound
                </span>
              </h3>
              <p className="text-[13px] text-[#546e65]">Active farm context: {currentRegion.name}</p>
            </div>
          </div>}

          <button type="button" onClick={startNewChat} disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50">
            <MessageSquarePlus size={15}/> New chat
          </button>
          {/* Region Switcher */}
          <select
            value={currentRegion.id}
            onChange={(e) => {
              const r = regions.find((x) => x.id === parseInt(e.target.value));
              if (r) onSelectRegion(r);
            }}
            className={`${compact ? 'w-full min-w-0' : ''} text-xs bg-white border border-[#d0dcd6] rounded-lg px-2.5 py-1.5 text-[#172d26] focus:border-[#105344] focus:outline-none`}
          >
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        {/* Messages Scroll Area */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-4 text-xs">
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
                {msg.role === 'assistant' ? <AssistantMessage content={msg.content} /> : <div className="whitespace-pre-wrap">{msg.content}</div>}

                {msg.evidence_package && (
                  <div className="pt-2 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                      <ShieldCheck className="w-3 h-3" /> Grounded in database evidence
                    </span>
                    <button
                      onClick={() => setActiveEvidence(msg.evidence_package)}
                      className="text-emerald-700 hover:underline font-semibold cursor-pointer"
                    >
                      View references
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
          <div ref={messageEnd} />
        </div>

        {/* Quick Suggestion Pills */}
        <div className={compact ? 'max-h-24 shrink-0 overflow-y-auto border-t border-slate-100 bg-slate-50/70 p-2 flex flex-wrap gap-1.5' : 'p-2 border-t border-slate-100 bg-slate-50/70 flex overflow-x-auto gap-2'}>
          {quickQuestions.map((q, i) => (
            <button
              key={i}
              onClick={() => handleSend(q)}
              className={`${compact ? 'text-xs' : 'text-[13px] whitespace-nowrap shrink-0'} bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 px-3 py-1.5 rounded-full transition cursor-pointer shadow-2xs`}
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="shrink-0 p-3 border-t border-slate-200 bg-white">
          {referenceOpen && <div className="mb-2 space-y-1">
            <label htmlFor={compact ? 'chat-reference-compact' : 'chat-reference'} className="text-xs font-semibold text-teal-800">Reference for next question</label>
            <textarea id={compact ? 'chat-reference-compact' : 'chat-reference'} value={reference}
              onChange={e => setReference(e.target.value)} maxLength={6000} rows={3}
              placeholder="Paste a source excerpt or notes (optional)"
              className="w-full resize-y rounded-lg border border-teal-200 bg-slate-50 p-2 text-xs" />
            <p className="text-xs text-slate-500">Shared as unverified context with the next question.</p>
          </div>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center space-x-2"
          >
            <button type="button" onClick={() => setReferenceOpen(!referenceOpen)}
              aria-expanded={referenceOpen} title="Add reference"
              className="shrink-0 rounded-lg border border-teal-200 p-2 text-teal-800 hover:bg-teal-50">
              <span className="flex items-center gap-1"><Paperclip size={16}/><span className="text-xs">Reference</span></span>
            </button>
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask about NDVI, NDMI, soil moisture, or explain stress in this region..."
              className="min-w-0 flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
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
      <div className={compact ? (activeEvidence ? 'absolute inset-0 z-10 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-lg' : 'hidden') : 'bg-white rounded-xl border border-slate-200 shadow-2xs p-5 flex flex-col justify-between h-full overflow-y-auto'}>
        {compact && <button type="button" onClick={() => setActiveEvidence(null)} className="mb-3 rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-700">Back to chat</button>}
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
