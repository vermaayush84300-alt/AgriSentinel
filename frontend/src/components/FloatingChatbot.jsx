import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  X,
  Minus,
  RotateCcw,
  Sparkles,
  Satellite,
  Database,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { chatAssistant, clearAssistantHistory } from '../services/api';

export default function FloatingChatbot({
  selectedRegion,
  regions = [],
  backendOnline = false
}) {
  const currentRegion = selectedRegion || regions[0] || {
    id: 1,
    name: "Marathwada Agricultural Drought Belt (Latur & Jalna)",
    state: "Maharashtra",
    district: "Latur",
    crop_type: "Soybean, Pigeon Pea (Tur), Cotton"
  };

  const [isOpen, setIsOpen] = useState(false);
  const [sessionId, setSessionId] = useState(() => `session-${Date.now()}`);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandedEvidenceIdx, setExpandedEvidenceIdx] = useState(null);
  const [showQuickQuestions, setShowQuickQuestions] = useState(true);

  const initialGreeting = {
    role: 'assistant',
    content: `**AgriSentinel AI Assistant Online**\n\nI am configured for **${currentRegion.name}** (${currentRegion.crop_type || 'Mixed Crops'}).\n\nAll responses are grounded in verified satellite observations (Sentinel-2, SMAP, CHIRPS) without fabricating metrics.\n\nAsk me about:\n- **Indices:** What does current NDVI or NDMI mean?\n- **Stress:** Why is crop stress suspected here?\n- **Sensors:** Sentinel-2 bands, revisit cycles, or SAR radar.\n- **Farm Monitoring:** How parcel boundary tracking operates.`,
    evidence_package: null,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('agrisentinel_chat_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      // ignore
    }
    return [initialGreeting];
  });

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Sync messages to localStorage to preserve history across navigation/minimize
  useEffect(() => {
    try {
      localStorage.setItem('agrisentinel_chat_history', JSON.stringify(messages));
    } catch (e) {
      // ignore
    }
  }, [messages]);

  // Scroll to bottom when messages update or panel opens
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const handleSend = async (queryText = null) => {
    const text = (queryText || inputQuery).trim();
    if (!text || loading) return;

    const userMessage = {
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    if (!queryText) setInputQuery('');
    setLoading(true);

    const historyPayload = newMessages.slice(-6).map(m => ({
      role: m.role,
      content: m.content
    }));

    try {
      const res = await chatAssistant({
        session_id: sessionId,
        region_id: currentRegion.id,
        query: text,
        history: historyPayload
      });

      const botMessage = {
        role: 'assistant',
        content: res.data.answer,
        evidence_package: res.data.evidence_package,
        disclaimer: res.data.disclaimer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      console.error("Chatbot error:", err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'I encountered an issue connecting to the AgriSentinel analytical API. Please verify backend service connectivity.',
          evidence_package: null,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = async () => {
    if (sessionId) {
      try {
        await clearAssistantHistory(sessionId);
      } catch (e) {
        // ignore
      }
    }
    const freshSession = `session-${Date.now()}`;
    setSessionId(freshSession);
    const freshGreeting = {
      ...initialGreeting,
      content: `**New Conversation Started**\n\nI am configured for **${currentRegion.name}**.\n\nHow can I help you analyze satellite observations, vegetation health, or drought indicators today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages([freshGreeting]);
    localStorage.removeItem('agrisentinel_chat_history');
    setExpandedEvidenceIdx(null);
  };

  const quickQuestions = [
    "What is the difference between NDVI and NDMI?",
    "Why is vegetation stress suspected in this region?",
    "What is Sentinel-2 and what bands does it have?",
    "How does the early crop stress warning work?",
    "What should farmers do about this?",
    "Summarize the latest status for this region"
  ];

  // Clean inline formatting: **bold**, *italic*, and `code`
  const renderInlineFormatting = (text) => {
    const parts = text.split(/(\*\*.*?\*\*|`.*?`|\*[^*\n]+?\*)/g);
    return parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return <em key={pIdx} className="italic text-slate-600">{part.slice(1, -1)}</em>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={pIdx}
            className="bg-sky-50 text-sky-800 px-1.5 py-0.5 rounded text-[12px] font-mono border border-sky-200"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  // Render readable markdown blocks
  const renderFormattedContent = (content) => {
    if (!content) return null;
    const lines = content.split('\n');

    return (
      <div className="space-y-1.5 leading-relaxed">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) {
            return <div key={idx} className="h-1.5" />;
          }

          // Table header or rows
          if (line.includes('|')) {
            if (line.includes('---')) return null;
            const cells = line.split('|').filter(c => c.trim().length > 0);
            return (
              <div
                key={idx}
                className="grid grid-cols-2 sm:grid-cols-3 gap-1 text-xs py-1.5 px-2 bg-slate-50 text-slate-700 rounded border border-slate-200 my-1 font-mono"
              >
                {cells.map((cell, cIdx) => (
                  <span key={cIdx} className="truncate">{cell.trim()}</span>
                ))}
              </div>
            );
          }

          // Bullet point (must have space after - or *, so *italic* lines are not mistaken for bullets)
          if (/^(•|[-\*]\s+)/.test(trimmed)) {
            const clean = trimmed.replace(/^(•|[-\*]\s+)\s*/, '');
            return (
              <div key={idx} className="flex items-start gap-2 ml-1 text-[13px] text-slate-700">
                <span className="text-sky-600 font-bold shrink-0 mt-0.5">•</span>
                <span>{renderInlineFormatting(clean)}</span>
              </div>
            );
          }

          // Numbered point
          if (/^\d+\.\s/.test(trimmed)) {
            return (
              <div key={idx} className="flex items-start gap-2 ml-1 text-[13px] text-slate-700">
                <span className="text-sky-600 font-semibold shrink-0">{trimmed.match(/^\d+\./)[0]}</span>
                <span>{renderInlineFormatting(trimmed.replace(/^\d+\.\s*/, ''))}</span>
              </div>
            );
          }

          // Heading
          if (trimmed.startsWith('###')) {
            return (
              <h4 key={idx} className="font-semibold text-slate-900 text-xs uppercase tracking-wider mt-2 mb-1">
                {trimmed.replace(/^###\s*/, '')}
              </h4>
            );
          }

          return (
            <p key={idx} className="text-[13px] text-slate-700">
              {renderInlineFormatting(line)}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* 1. CHROME-ATTACHED RIGHT-EDGE FLOATING LAUNCHER (Light Theme) */}
      {!isOpen && (
        <div className="fixed bottom-6 right-0 z-50">
          <button
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 bg-white hover:bg-sky-50 text-slate-800 rounded-l-full shadow-lg shadow-slate-300/50 border border-r-0 border-slate-200 hover:border-sky-300 transition-all duration-200 cursor-pointer group select-none"
            aria-label="Open AgriSentinel AI Assistant"
          >
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-600 group-hover:bg-sky-200/70 transition">
                <Bot className="w-4 h-4 text-sky-600" />
              </div>
              <span
                className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                  backendOnline ? 'bg-sky-500 animate-pulse' : 'bg-amber-400'
                }`}
              />
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-slate-900 tracking-wide">AgriSentinel AI</div>
              <div className="text-[10.5px] text-sky-600 font-medium leading-none mt-0.5">
                {currentRegion.district || currentRegion.name.split(' ')[0]} Context
              </div>
            </div>
          </button>
        </div>
      )}

      {/* 2. CHROME SIDE-PANEL DOCKED CHATBOT (Light Sky & Clean White Palette) */}
      {isOpen && (
        <div
          className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] md:w-[450px]
                     bg-white text-slate-800 shadow-2xl shadow-slate-400/30 border-l border-slate-200
                     flex flex-col overflow-hidden select-text transition-all duration-200"
        >
          {/* Light Airy Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-sky-50 via-white to-indigo-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-8 h-8 rounded-lg bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
                <Bot className="w-4 h-4 text-sky-600" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-sky-500 border border-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm text-slate-900 truncate">AgriSentinel Assistant</h3>
                  <span className="text-[10px] font-mono uppercase bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded border border-sky-200 font-semibold">
                    Grounded
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                  <Satellite className="w-3 h-3 text-sky-600 shrink-0" />
                  <span className="truncate">{currentRegion.name}</span>
                </p>
              </div>
            </div>

            {/* Window Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleNewChat}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                title="Start New Chat"
                aria-label="Start New Chat"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                title="Minimize Chatbot"
                aria-label="Minimize Chatbot"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                title="Close Chatbot"
                aria-label="Close Chatbot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Evidence Context Bar */}
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 flex items-center justify-between gap-2 shrink-0">
            <span className="flex items-center gap-1.5 truncate">
              <Database className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span className="truncate">
                Crop: <span className="text-slate-900 font-semibold">{currentRegion.crop_type || 'Field Crops'}</span>
              </span>
            </span>
            <span className="text-[10.5px] text-sky-700 font-mono font-semibold shrink-0">
              Sentinel-2 &bull; SMAP &bull; CHIRPS
            </span>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#f8fafc]">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const hasEvidence = msg.evidence_package && Object.keys(msg.evidence_package).length > 0;
              const isEvidenceExpanded = expandedEvidenceIdx === index;

              return (
                <div key={index} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed max-w-[90%] shadow-xs ${
                      isUser
                        ? 'bg-sky-600 text-white rounded-tr-xs border border-sky-500'
                        : 'bg-white text-slate-700 rounded-tl-xs border border-slate-200'
                    }`}
                  >
                    {!isUser && renderFormattedContent(msg.content)}
                    {isUser && <div>{msg.content}</div>}

                    {/* Verified Satellite Evidence Package Accordion */}
                    {hasEvidence && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => setExpandedEvidenceIdx(isEvidenceExpanded ? null : index)}
                          className="flex items-center justify-between w-full text-[11.5px] font-semibold text-sky-700 hover:text-sky-800 py-0.5 cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5">
                            <Database className="w-3.5 h-3.5" />
                            <span>Verified Satellite Evidence Records</span>
                          </span>
                          {isEvidenceExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>

                        {isEvidenceExpanded && (
                          <div className="mt-1.5 p-2.5 rounded-lg bg-sky-50/70 border border-sky-100 text-[11px] space-y-1 font-mono text-slate-600">
                            {msg.evidence_package.region_name && (
                              <div>Region: <span className="text-slate-900 font-semibold">{msg.evidence_package.region_name}</span></div>
                            )}
                            {msg.evidence_package.ndvi_mean !== undefined && (
                              <div>NDVI (Mean): <span className="text-sky-800 font-semibold">{msg.evidence_package.ndvi_mean}</span></div>
                            )}
                            {msg.evidence_package.ndmi_mean !== undefined && (
                              <div>NDMI (Moisture): <span className="text-sky-800 font-semibold">{msg.evidence_package.ndmi_mean}</span></div>
                            )}
                            {msg.evidence_package.soil_moisture_m3m3 !== undefined && (
                              <div>Soil Moisture: <span className="text-sky-800 font-semibold">{msg.evidence_package.soil_moisture_m3m3} m³/m³</span></div>
                            )}
                            {msg.evidence_package.rainfall_anomaly_pct !== undefined && (
                              <div>Rainfall Anomaly: <span className="text-sky-800 font-semibold">{msg.evidence_package.rainfall_anomaly_pct}%</span></div>
                            )}
                            {msg.evidence_package.overall_stress_level && (
                              <div>Stress Model: <span className="text-sky-800 font-semibold">{msg.evidence_package.overall_stress_level}</span></div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <span className="text-[10.5px] text-slate-400 mt-1 px-1">
                    {msg.timestamp || ''}
                  </span>
                </div>
              );
            })}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2 w-fit shadow-xs">
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-bounce" />
                </div>
                <span>Analyzing multispectral observations...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Always-Accessible Frequent Questions Bar */}
          {!loading && (
            <div className="px-3.5 py-2 bg-white border-t border-slate-200 shrink-0">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10.5px] uppercase font-semibold text-slate-500 tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-sky-600" />
                  <span>Frequent Questions</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowQuickQuestions(!showQuickQuestions)}
                  className="text-[10.5px] text-sky-600 hover:text-sky-700 font-medium cursor-pointer"
                >
                  {showQuickQuestions ? 'Hide' : 'Show'}
                </button>
              </div>
              {showQuickQuestions && (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {quickQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(q)}
                      className="whitespace-nowrap px-2.5 py-1 rounded-full text-[11.5px] bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 transition cursor-pointer shrink-0"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Input Box Footer */}
          <div className="p-3.5 bg-white border-t border-slate-200 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Ask about NDVI, NDMI, Sentinel-2, crop stress..."
                disabled={loading}
                className="flex-1 bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white text-slate-800 placeholder-slate-400 text-[13px] rounded-xl px-3.5 py-2.5 outline-none transition disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputQuery.trim() || loading}
                className="p-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:hover:bg-sky-600 text-white shadow-xs transition cursor-pointer shrink-0"
                aria-label="Send query"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            <div className="mt-1.5 text-center text-[10.5px] text-slate-400 truncate">
              Anchored in Sentinel-2, NASA SMAP &amp; CHIRPS. No fabricated measurements.
            </div>
          </div>
        </div>
      )}
    </>
  );
}
