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
  ChevronUp, 
  Layers, 
  AlertTriangle,
  Info,
  Maximize2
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

  const initialGreeting = {
    role: 'assistant',
    content: `**AgriSentinel AI Assistant Online**\n\nI am configured for **${currentRegion.name}** (${currentRegion.crop_type || 'Mixed Crops'}).\n\nAll my responses are grounded in verified satellite observations (Sentinel-2, SMAP, CHIRPS) without hallucinating metrics.\n\nAsk me about:\n- **Indices:** What does current NDVI or NDMI mean?\n- **Stress:** Why is crop stress suspected here?\n- **Sensors:** Sentinel-2 bands, revisit cycles, or SAR radar.\n- **Farm Monitoring:** How parcel boundary tracking operates.`,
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

    // Build history for backend multi-turn context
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

  // Helper to render basic markdown formatting cleanly
  const renderFormattedContent = (content) => {
    if (!content) return null;
    const lines = content.split('\n');

    return (
      <div className="space-y-1.5 leading-relaxed">
        {lines.map((line, idx) => {
          if (!line.trim()) {
            return <div key={idx} className="h-1.5" />;
          }

          // Table header or rows
          if (line.includes('|')) {
            if (line.includes('---')) return null;
            const cells = line.split('|').filter(c => c.trim().length > 0);
            return (
              <div key={idx} className="grid grid-cols-2 sm:grid-cols-3 gap-1 text-xs py-1 px-1.5 bg-[#0a1811] rounded border border-[#1b3d2b] my-1 font-mono">
                {cells.map((cell, cIdx) => (
                  <span key={cIdx} className="truncate">{cell.trim()}</span>
                ))}
              </div>
            );
          }

          // Bullet point
          if (line.trim().startsWith('•') || line.trim().startsWith('-') || line.trim().startsWith('*')) {
            const clean = line.trim().replace(/^[•\-\*]\s*/, '');
            return (
              <div key={idx} className="flex items-start gap-1.5 ml-1 text-[13px]">
                <span className="text-emerald-400 font-bold shrink-0 mt-0.5">•</span>
                <span>{renderInlineFormatting(clean)}</span>
              </div>
            );
          }

          // Numbered point
          if (/^\d+\.\s/.test(line.trim())) {
            return (
              <div key={idx} className="flex items-start gap-1.5 ml-1 text-[13px]">
                <span className="text-emerald-400 font-semibold shrink-0">{line.trim().match(/^\d+\./)[0]}</span>
                <span>{renderInlineFormatting(line.trim().replace(/^\d+\.\s*/, ''))}</span>
              </div>
            );
          }

          // Heading
          if (line.trim().startsWith('###')) {
            return (
              <h4 key={idx} className="font-semibold text-emerald-300 text-xs uppercase tracking-wider mt-2 mb-1">
                {line.replace(/^###\s*/, '')}
              </h4>
            );
          }

          return (
            <p key={idx} className="text-[13px]">
              {renderInlineFormatting(line)}
            </p>
          );
        })}
      </div>
    );
  };

  const renderInlineFormatting = (text) => {
    // Process bold **text** and code `text`
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx} className="font-semibold text-white">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={pIdx} className="bg-[#0b1c13] text-emerald-300 px-1 py-0.5 rounded text-[12px] font-mono border border-[#1b3f2c]">{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  return (
    <>
      {/* 1. FLOATING ACTION BUTTON (Always accessible at bottom-right) */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2.5 px-4 py-3 bg-[#0f281b] hover:bg-[#163826] text-white rounded-full shadow-xl shadow-black/40 border border-emerald-500/40 hover:border-emerald-400/70 transition-all duration-200 transform hover:scale-105 cursor-pointer group select-none"
            aria-label="Open AgriSentinel AI Assistant"
          >
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-emerald-600/30 flex items-center justify-center text-emerald-300 group-hover:bg-emerald-600/50 transition">
                <Bot className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse border-2 border-[#0f281b]" />
            </div>
            <div className="text-left hidden sm:block pr-1">
              <div className="text-xs font-bold text-white tracking-wide">AgriSentinel AI</div>
              <div className="text-[10.5px] text-emerald-400/90 font-medium leading-none">
                {currentRegion.district || currentRegion.name.split(' ')[0]} Context
              </div>
            </div>
          </button>
        </div>
      )}

      {/* 2. CHAT PANEL (Right-Side / Bottom-Right Floating Window) */}
      {isOpen && (
        <div 
          className="fixed z-50 transition-all duration-200
                     /* Mobile */
                     inset-x-2 bottom-3 top-16
                     /* Desktop & Tablet */
                     sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[450px] md:w-[480px] sm:h-[620px] sm:max-h-[85vh]
                     bg-[#0c1e14] text-[#cbd5ce] rounded-2xl shadow-2xl shadow-black/60 border border-[#1f422e] flex flex-col overflow-hidden select-text"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#08170f] border-b border-[#1c3c29] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-8 h-8 rounded-lg bg-[#14532d] border border-emerald-500/40 flex items-center justify-center text-white shrink-0">
                <Bot className="w-4 h-4 text-emerald-300" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-[#08170f]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm text-white truncate">AgriSentinel Assistant</h3>
                  <span className="text-[10px] font-mono uppercase bg-emerald-950/80 text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-500/30">
                    Grounded
                  </span>
                </div>
                <p className="text-[11.5px] text-[#86a392] truncate flex items-center gap-1">
                  <Satellite className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="truncate">{currentRegion.name}</span>
                </p>
              </div>
            </div>

            {/* Window Controls */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleNewChat}
                className="p-1.5 rounded-lg text-[#86a392] hover:text-white hover:bg-[#153322] transition cursor-pointer"
                title="Start New Chat"
                aria-label="Start New Chat"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-[#86a392] hover:text-white hover:bg-[#153322] transition cursor-pointer"
                title="Minimize Chatbot"
                aria-label="Minimize Chatbot"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-[#86a392] hover:text-white hover:bg-[#153322] transition cursor-pointer"
                title="Close Chatbot"
                aria-label="Close Chatbot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Evidence Bar (Context preview) */}
          <div className="px-3.5 py-1.5 bg-[#0f281b] border-b border-[#183624] text-[11px] text-[#97b5a2] flex items-center justify-between shrink-0">
            <span className="flex items-center gap-1 truncate">
              <Database className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">Crop: <span className="text-white font-medium">{currentRegion.crop_type || 'Field Crops'}</span></span>
            </span>
            <span className="text-[10.5px] text-emerald-400 font-mono shrink-0">
              Sentinel-2 &bull; SMAP &bull; CHIRPS
            </span>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#0a1810]">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const hasEvidence = msg.evidence_package && Object.keys(msg.evidence_package).length > 0;
              const isEvidenceExpanded = expandedEvidenceIdx === index;

              return (
                <div key={index} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed max-w-[88%] shadow-sm ${
                      isUser
                        ? 'bg-[#155e34] text-white rounded-tr-xs border border-emerald-400/20'
                        : 'bg-[#112418] text-[#d6ded8] rounded-tl-xs border border-[#1f422e]'
                    }`}
                  >
                    {!isUser && renderFormattedContent(msg.content)}
                    {isUser && <div>{msg.content}</div>}

                    {/* Verified Satellite Evidence Package Accordion */}
                    {hasEvidence && (
                      <div className="mt-2.5 pt-2 border-t border-[#1a3826]">
                        <button
                          onClick={() => setExpandedEvidenceIdx(isEvidenceExpanded ? null : index)}
                          className="flex items-center justify-between w-full text-[11px] font-medium text-emerald-400 hover:text-emerald-300 py-0.5 cursor-pointer"
                        >
                          <span className="flex items-center gap-1">
                            <Database className="w-3 h-3" />
                            <span>Verified Satellite Evidence Records</span>
                          </span>
                          {isEvidenceExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>

                        {isEvidenceExpanded && (
                          <div className="mt-1.5 p-2 rounded-lg bg-[#07130c] border border-[#163321] text-[11px] space-y-1 font-mono text-[#a2bfaa]">
                            {msg.evidence_package.region_name && (
                              <div>Region: <span className="text-white">{msg.evidence_package.region_name}</span></div>
                            )}
                            {msg.evidence_package.ndvi_mean !== undefined && (
                              <div>NDVI (Mean): <span className="text-emerald-300">{msg.evidence_package.ndvi_mean}</span></div>
                            )}
                            {msg.evidence_package.ndmi_mean !== undefined && (
                              <div>NDMI (Moisture): <span className="text-emerald-300">{msg.evidence_package.ndmi_mean}</span></div>
                            )}
                            {msg.evidence_package.soil_moisture_m3m3 !== undefined && (
                              <div>Soil Moisture: <span className="text-emerald-300">{msg.evidence_package.soil_moisture_m3m3} m³/m³</span></div>
                            )}
                            {msg.evidence_package.rainfall_anomaly_pct !== undefined && (
                              <div>Rainfall Anomaly: <span className="text-emerald-300">{msg.evidence_package.rainfall_anomaly_pct}%</span></div>
                            )}
                            {msg.evidence_package.overall_stress_level && (
                              <div>Stress Model: <span className="text-emerald-300">{msg.evidence_package.overall_stress_level}</span></div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <span className="text-[10px] text-[#6b8575] mt-1 px-1">
                    {msg.timestamp || ''}
                  </span>
                </div>
              );
            })}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#86a392] bg-[#112418] border border-[#1f422e] rounded-xl px-3 py-2 w-fit">
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" />
                </div>
                <span>Analyzing multispectral observations...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Questions Suggestions */}
          {messages.length <= 3 && !loading && (
            <div className="px-3 py-2 bg-[#08170f] border-t border-[#173322] shrink-0">
              <div className="text-[10.5px] uppercase font-semibold text-[#6d8a78] tracking-wider mb-1.5 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-400" />
                <span>Suggested Questions</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {quickQuestions.slice(0, 4).map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(q)}
                    className="whitespace-nowrap px-2.5 py-1 rounded-full text-[11.5px] bg-[#112b1d] hover:bg-[#183d29] text-[#b3ccbd] hover:text-white border border-[#204a32] transition cursor-pointer shrink-0"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Box Footer */}
          <div className="p-3 bg-[#08170f] border-t border-[#1c3c29] shrink-0">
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
                className="flex-1 bg-[#0f2418] border border-[#1d412d] focus:border-emerald-500/70 text-white placeholder-[#688272] text-[13px] rounded-xl px-3.5 py-2.5 outline-none transition disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputQuery.trim() || loading}
                className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:hover:bg-emerald-600 text-white shadow-sm transition cursor-pointer shrink-0"
                aria-label="Send query"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            <div className="mt-1.5 text-center text-[10px] text-[#637d6d] truncate">
              Anchored in Sentinel-2, NASA SMAP & CHIRPS. No fabricated measurements.
            </div>
          </div>
        </div>
      )}
    </>
  );
}
