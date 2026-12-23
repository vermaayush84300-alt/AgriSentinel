import React, { useState } from 'react';
import {
  LayoutDashboard, Map, Layers, AlertTriangle, Flame, GitCompare, History,
  Bell, FileText, Info, Sprout, TreePine, X, Satellite, MapPin, ChevronDown, Bot
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, unreadAlertsCount = 0, mobileOpen = false, onCloseMobile = () => {} }) {
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const toggleGroup = label => setCollapsedGroups(previous => ({ ...previous, [label]: !previous[label] }));

  const groups = [
    {
      label: 'Monitoring',
      items: [
        ['dashboard', 'Overview Map', LayoutDashboard],
        ['satellite', 'Satellite Explorer', Map],
        ['vegetation', 'Vegetation Analysis', Layers],
        ['forest', 'Forest Monitoring', TreePine]
      ]
    },
    {
      label: 'Diagnostics & AI',
      items: [
        ['stress', 'Crop Stress Detection', AlertTriangle],
        ['drought', 'Drought Assessment', Flame],
        ['village-drought', 'Village Drought Map', MapPin],
        ['assistant', 'AI Agronomist', Bot]
      ]
    },
    {
      label: 'Records & System',
      items: [
        ['compare', 'Regional Comparison', GitCompare],
        ['history', 'Analysis History', History],
        ['alerts', 'Stress Warnings', Bell],
        ['reports', 'Reports & Exports', FileText],
        ['about', 'Methodology & Setup', Info]
      ]
    }
  ];

  const select = id => {
    setActiveTab(id);
    onCloseMobile();
  };

  if (!mobileOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <button
        className="absolute inset-0 bg-black/60 backdrop-blur-xs cursor-pointer"
        onClick={onCloseMobile}
        aria-label="Close navigation overlay"
      />
      <aside className="relative z-10 flex h-full w-72 shrink-0 flex-col border-r border-[#2e2e36] bg-[#18181c] text-zinc-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2b2b33] px-4 py-4">
          <button onClick={() => select('dashboard')} className="flex items-center gap-3 text-left cursor-pointer">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-amber-400 text-[#111317]">
              <Sprout size={20} />
            </span>
            <span>
              <span className="block text-base font-bold tracking-tight text-white">AgriSentinel</span>
              <span className="block text-xs font-medium text-zinc-400">Earth Observation</span>
            </span>
          </button>
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-[#2a2a31] hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto p-3">
          {groups.map(group => (
            <div key={group.label}>
              <button
                type="button"
                onClick={() => toggleGroup(group.label)}
                aria-expanded={!collapsedGroups[group.label]}
                className="mb-1.5 flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] font-bold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <span>{group.label}</span>
                <ChevronDown
                  size={15}
                  className={`shrink-0 transition-transform ${collapsedGroups[group.label] ? '-rotate-90' : ''}`}
                />
              </button>
              <div hidden={!!collapsedGroups[group.label]} className="space-y-0.5">
                {group.items.map(([id, label, Icon]) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      onClick={() => select(id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition cursor-pointer ${
                        isActive
                          ? 'bg-[#2a2a33] text-white font-semibold border border-[#3c3c48]'
                          : 'text-zinc-300 hover:bg-[#23232a] hover:text-white font-medium'
                      }`}
                    >
                      <Icon size={16} className={`shrink-0 ${isActive ? 'text-amber-400' : 'text-zinc-400'}`} />
                      <span className="flex-1 truncate">{label}</span>
                      {id === 'alerts' && unreadAlertsCount > 0 && (
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                          {unreadAlertsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[#2b2b33] p-4">
          <div className="rounded-xl bg-[#222228] border border-[#32323b] p-3 text-xs text-zinc-300">
            <div className="mb-1 flex items-center gap-2 font-semibold text-white">
              <Satellite size={14} className="text-emerald-400" /> Pan-India Coverage
            </div>
            <span className="text-zinc-400">Sentinel-2 · CHIRPS · NASA SMAP</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
