import React, { useState } from 'react';
import {
  LayoutDashboard, Map, Layers, AlertTriangle, Flame, GitCompare, History,
  Bell, FileText, Info, Sprout, TreePine, X, Satellite, CloudRain, MapPin, ChevronDown, PanelLeftClose, PanelLeftOpen
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, unreadAlertsCount = 0, mobileOpen = false, onCloseMobile = () => {} }) {
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const toggleGroup = label => setCollapsedGroups(previous => ({ ...previous, [label]: !previous[label] }));
  const groups = [
    { label: 'Monitoring', items: [
      ['dashboard', 'Overview Dashboard', LayoutDashboard], ['satellite', 'Satellite Explorer', Map],
      ['vegetation', 'Vegetation Analysis', Layers], ['forest', 'Forest Monitoring', TreePine]
    ] },
    { label: 'Diagnostics & AI', items: [
      ['stress', 'Crop Stress Detection', AlertTriangle], ['drought', 'Drought Assessment', Flame],
      ['climate', 'Climate Forecast', CloudRain],
      ['village-drought', 'Village Drought Map', MapPin]
    ] },
    { label: 'Records & System', items: [
      ['compare', 'Regional Comparison', GitCompare], ['history', 'Analysis History', History],
      ['alerts', 'Stress Warnings', Bell], ['reports', 'Reports & Exports', FileText],
      ['about', 'Methodology & Setup', Info]
    ] }
  ];
  const select = id => { setActiveTab(id); onCloseMobile(); };
  const content = (
    <aside className="workspace-sidebar flex h-full w-64 shrink-0 flex-col border-r border-[#d3dfe3] bg-[#f8faf9] text-[#324a59]">
      <div className="flex items-center justify-between border-b border-[#d3dfe3] px-4 py-5">
        <button onClick={() => select('dashboard')} className="flex items-center gap-3 text-left">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e0edf1] text-[#347894]"><Sprout size={23} /></span>
          <span><span className="block text-lg font-bold tracking-tight text-[#192e3e]">AgriSentinel</span>
            <span className="block text-xs font-medium text-[#4d6471]">Earth Observation</span></span>
        </button>
        <button onClick={onCloseMobile} className="rounded-lg p-2 text-slate-600 lg:hidden" aria-label="Close navigation"><X size={18} /></button>
      </div>
      <nav className="sidebar-navigation flex-1 space-y-4 overflow-y-auto p-3">
        {groups.map(group => (
          <div key={group.label} className="sidebar-group" data-group={group.label}>
            <button type="button" onClick={() => toggleGroup(group.label)}
              aria-expanded={!collapsedGroups[group.label]}
              aria-controls={`sidebar-group-${group.items[0][0]}`}
              className="sidebar-group-toggle mb-2 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold uppercase tracking-wider">
              <span>{group.label}</span>
              <ChevronDown size={16} className={`shrink-0 transition-transform ${collapsedGroups[group.label] ? '-rotate-90' : ''}`} />
            </button>
            <div id={`sidebar-group-${group.items[0][0]}`} hidden={!!collapsedGroups[group.label]} className="space-y-1">
              {group.items.map(([id, label, Icon]) => (
                <button key={id} onClick={() => select(id)} aria-current={activeTab === id ? 'page' : undefined}
                  className={`sidebar-link flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${activeTab === id ? 'is-active font-semibold' : 'font-medium'}`}>
                  <span className="sidebar-link-icon"><Icon size={17} className="shrink-0" /></span><span className="flex-1">{label}</span>
                  {id === 'alerts' && unreadAlertsCount > 0 && <span className="rounded-full bg-amber-100 px-2 text-xs font-bold text-amber-800">{unreadAlertsCount}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-[#d3dfe3] p-4">
        <div className="sidebar-coverage rounded-xl p-3 text-xs">
          <div className="mb-1 flex items-center gap-2 font-bold"><Satellite size={15} /> Pan-India coverage</div>
          Sentinel-2  /  CHIRPS  /  SMAP
        </div>
      </div>
    </aside>
  );
  return <><div className="sticky top-0 hidden h-dvh shrink-0 self-start lg:block">
    {sidebarCollapsed ? <aside className="flex h-full w-14 flex-col items-center gap-3 border-r border-[#d3dfe3] bg-[#f8faf9] py-4">
      <button type="button" onClick={() => setSidebarCollapsed(false)} aria-label="Expand sidebar" title="Expand sidebar"
        className="rounded-lg p-2 text-[#347894] hover:bg-[#e8f0f3]"><PanelLeftOpen size={21}/></button>
      <button type="button" onClick={() => select('dashboard')} title="Overview Dashboard" aria-label="Overview Dashboard"
        className="rounded-lg bg-[#e0edf1] p-2 text-[#347894]"><Sprout size={21}/></button>
    </aside> : <div className="relative h-full">
      {content}
      <button type="button" onClick={() => setSidebarCollapsed(true)} aria-label="Collapse sidebar" title="Collapse sidebar"
        className="absolute right-2 top-6 rounded-lg bg-[#e8f0f3] p-1.5 text-[#347894] hover:bg-[#dcebf0]"><PanelLeftClose size={18}/></button>
    </div>}
    </div>
    {mobileOpen && <div className="fixed inset-0 z-50 flex lg:hidden">
      <button className="absolute inset-0 bg-slate-900/30" onClick={onCloseMobile} aria-label="Close navigation overlay" />
      <div className="relative h-full">{content}</div>
    </div>}</>;
}
