import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Send,
  Database,
  ShieldCheck,
  User,
  CheckCircle2,
  MessageSquarePlus,
  Paperclip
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
    name: 'Marathwada Agricultural Drought Belt (Latur & Jalna)',
    state: 'Maharashtra',
    district: 'Latur',
    latitude: 18.40,
    longitude: 76.58,
    country: 'India'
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
    'What does this NDVI value mean?',
    'Why is vegetation stress suspected in this region?',
    'What is the difference between NDVI and NDMI?',
    'Summarize the latest regional assessment.'
  ];

  return (
    <div className={compact ? 'relative flex h-full min-h-0 min-w-0 flex-col' : 'grid grid-cols-1 lg:grid-cols-3 gap-5 h-[calc(100vh-120px)] min-h-[560px]'}>
      {/* Chat Column */}
      <div className={`${compact ? 'flex-1 min-h-0' : 'lg:col-span-2 h-full'} bg-[#1f1f24] rounded-xl border border-[#35353f] flex flex-col overflow-hidden text-zinc-100`}>
        {/* Chat Header */}
        <div className={compact ? 'shrink-0 space-y-2 border-b border-[#2e2e36] bg-[#18181c] p-3' : 'p-4 border-b border-[#2e2e36] flex flex-wrap items-center justify-between gap-2 bg-[#18181c]'}>
          {!compact && <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-white text-sm flex items-center gap-2">
                <span>Agronomist Assistant</span>
                <span className="text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded">
                  Evidence-Bound
                </span>
              </h3>
              <p className="text-[13px] text-zinc-400">Active context: {currentRegion.name}</p>
            </div>
          </div>}

          <button type="button" onClick={startNewChat} disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3a3a44] bg-[#28282e] px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:bg-[#34343c] disabled:opacity-50 cursor-pointer transition">
            <MessageSquarePlus size={15} className="text-emerald-400"/> New chat
          </button>
          {/* Region Switcher */}
          <select
            value={currentRegion.id}
            onChange={(e) => {
              const r = regions.find((x) => x.id === parseInt(e.target.value));
              if (r) onSelectRegion(r);
            }}
            style={{ color: '#f4f4f5', backgroundColor: '#28282e' }}
            className={`${compact ? 'w-full min-w-0' : ''} text-xs bg-[#28282e] border border-[#3a3a44] rounded-lg px-2.5 py-1.5 text-zinc-100 focus:border-emerald-400 focus:outline-none`}
          >
            {regions.map((r) => (
              <option key={r.id} value={r.id} style={{ backgroundColor: '#1f1f24', color: '#f4f4f5' }}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        {/* Messages Scroll Area */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-4 text-xs bg-[#1f1f24]">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex items-start space-x-2.5 ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white rounded-tr-xs'
                    : 'bg-[#28282e] border border-[#35353f] text-zinc-200 rounded-tl-xs space-y-2'
                }`}
              >
                {msg.role === 'assistant' ? <AssistantMessage content={msg.content} /> : <div className="whitespace-pre-wrap">{msg.content}</div>}

                {msg.evidence_package && (
                  <div className="pt-2 border-t border-[#3a3a44] text-xs text-zinc-400 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                      <ShieldCheck className="w-3 h-3" /> Grounded in database evidence
                    </span>
                    <button
                      onClick={() => setActiveEvidence(msg.evidence_package)}
                      className="text-emerald-300 hover:underline font-semibold cursor-pointer"
                    >
                      View references
                    </button>
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-full bg-[#34343c] border border-[#454550] flex items-center justify-center text-zinc-100 shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center space-x-2 text-zinc-400 text-xs pl-2">
              <Bot className="w-4 h-4 animate-bounce text-emerald-400" />
              <span>Synthesizing structured evidence package...</span>
            </div>
          )}
          <div ref={messageEnd} />
        </div>

        {/* Quick Suggestion Pills */}
        <div className={compact ? 'max-h-24 shrink-0 overflow-y-auto border-t border-[#2e2e36] bg-[#18181c] p-2 flex flex-wrap gap-1.5' : 'p-2 border-t border-[#2e2e36] bg-[#18181c] flex overflow-x-auto gap-2'}>
          {quickQuestions.map((q, i) => (
            <button
              key={i}
              onClick={() => handleSend(q)}
              className={`${compact ? 'text-xs' : 'text-[13px] whitespace-nowrap shrink-0'} bg-[#28282e] border border-[#3a3a44] hover:border-emerald-400 hover:text-white text-zinc-200 px-3 py-1.5 rounded-full transition cursor-pointer`}
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="shrink-0 p-3 border-t border-[#2e2e36] bg-[#18181c]">
          {referenceOpen && <div className="mb-2 space-y-1">
            <label htmlFor={compact ? 'chat-reference-compact' : 'chat-reference'} className="text-xs font-semibold text-emerald-300">Reference for next question</label>
            <textarea id={compact ? 'chat-reference-compact' : 'chat-reference'} value={reference}
              onChange={e => setReference(e.target.value)} maxLength={6000} rows={3}
              placeholder="Paste a source excerpt or notes (optional)"
              style={{ color: '#f4f4f5', backgroundColor: '#28282e' }}
              className="w-full resize-y rounded-lg border border-[#3a3a44] bg-[#28282e] p-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none" />
            <p className="text-xs text-zinc-400">Shared as unverified context with the next question.</p>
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
              className="shrink-0 rounded-lg border border-[#3a3a44] bg-[#28282e] p-2 text-zinc-200 hover:bg-[#34343c] hover:text-white cursor-pointer transition">
              <span className="flex items-center gap-1"><Paperclip size={16} className="text-emerald-400"/><span className="text-xs">Reference</span></span>
            </button>
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask about NDVI, NDMI, soil moisture, or explain stress in this region..."
              style={{ color: '#f4f4f5', backgroundColor: '#28282e' }}
              className="min-w-0 flex-1 bg-[#28282e] border border-[#3a3a44] rounded-lg px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="p-2 bg-emerald-500 hover:bg-emerald-400 text-[#111317] rounded-lg transition cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Structured Evidence Package Inspector */}
      <div className={compact ? (activeEvidence ? 'absolute inset-0 z-10 overflow-y-auto rounded-xl border border-[#35353f] bg-[#1f1f24] p-4 shadow-2xl text-zinc-100' : 'hidden') : 'bg-[#1f1f24] rounded-xl border border-[#35353f] p-5 flex flex-col justify-between h-full overflow-y-auto text-zinc-100'}>
        {compact && <button type="button" onClick={() => setActiveEvidence(null)} className="mb-3 rounded-lg bg-[#28282e] border border-[#3a3a44] px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-[#34343c] cursor-pointer">Back to chat</button>}
        <div className="space-y-4">
          <div className="border-b border-[#2e2e36] pb-3 flex items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                <Database className="w-4 h-4 text-emerald-400" />
                <span>Evidence Package</span>
              </h4>
              <p className="text-[13px] text-zinc-400">Live database parameters feeding LLM synthesis.</p>
            </div>
            <span className="text-xs bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold px-2 py-0.5 rounded-full shrink-0">
              Anti-Hallucination
            </span>
          </div>

          {activeEvidence ? (
            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 bg-[#28282e] rounded-lg border border-[#35353f]">
                <span className="text-xs text-zinc-400 font-semibold uppercase block">Target Parcel</span>
                <span className="font-bold text-white">{activeEvidence.region_name} ({activeEvidence.country})</span>
                <span className="block text-[13px] text-zinc-400">{activeEvidence.crop_type}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 bg-[#28282e] rounded-lg border border-[#35353f]">
                  <span className="text-xs text-zinc-400 font-semibold uppercase block">Mean NDVI</span>
                  <span className="font-bold text-emerald-400 text-sm font-mono">{activeEvidence.ndvi_mean ?? 'N/A'}</span>
                </div>
                <div className="p-2.5 bg-[#28282e] rounded-lg border border-[#35353f]">
                  <span className="text-xs text-zinc-400 font-semibold uppercase block">Mean NDMI</span>
                  <span className="font-bold text-sky-400 text-sm font-mono">{activeEvidence.ndmi_mean ?? 'N/A'}</span>
                </div>
                <div className="p-2.5 bg-[#28282e] rounded-lg border border-[#35353f]">
                  <span className="text-xs text-zinc-400 font-semibold uppercase block">Rain Anomaly</span>
                  <span className="font-bold text-zinc-100 text-sm font-mono">
                    {activeEvidence.rainfall_anomaly_pct ? `${activeEvidence.rainfall_anomaly_pct}%` : 'N/A'}
                  </span>
                </div>
                <div className="p-2.5 bg-[#28282e] rounded-lg border border-[#35353f]">
                  <span className="text-xs text-zinc-400 font-semibold uppercase block">SMAP Moisture</span>
                  <span className="font-bold text-zinc-100 text-sm font-mono">
                    {activeEvidence.soil_moisture_m3m3 ? `${activeEvidence.soil_moisture_m3m3} m³/m³` : 'N/A'}
                  </span>
                </div>
              </div>

              <div className="p-2.5 bg-[#28282e] rounded-lg border border-[#35353f]">
                <span className="text-xs text-zinc-400 font-semibold uppercase block">Drought Status</span>
                <span className="font-bold text-amber-400">{activeEvidence.drought_category || 'Normal Indicators'}</span>
              </div>

              <div className="p-2.5 bg-[#28282e] rounded-lg border border-[#35353f]">
                <span className="text-xs text-zinc-400 font-semibold uppercase block">ML Stress Distribution</span>
                <div className="text-[13px] text-zinc-200 mt-1 space-y-0.5">
                  <div className="flex justify-between"><span>Healthy:</span><span className="font-bold text-emerald-400">{activeEvidence.healthy_pct}%</span></div>
                  <div className="flex justify-between"><span>Moderate:</span><span className="font-bold text-amber-400">{activeEvidence.moderate_stress_pct}%</span></div>
                  <div className="flex justify-between"><span>High Stress:</span><span className="font-bold text-rose-400">{activeEvidence.high_stress_pct}%</span></div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-[#28282e] rounded-lg text-zinc-400 text-xs text-center border border-[#35353f]">
              Submit a question to view the extracted evidence package.
            </div>
          )}
        </div>

        {/* Safeguard Footnote */}
        <div className="pt-4 mt-4 border-t border-[#2e2e36] text-[13px] text-zinc-400 space-y-1">
          <div className="flex items-center gap-1 text-zinc-200 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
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
