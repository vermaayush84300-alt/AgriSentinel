import React from 'react';
import { 
  LayoutDashboard, 
  Map, 
  Layers, 
  AlertTriangle, 
  Flame, 
  Bot, 
  GitCompare, 
  History, 
  Bell, 
  FileText, 
  BrainCircuit, 
  Info, 
  Sprout,
  TreePine,
  ArrowLeft,
  X,
  Satellite
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  setActiveTab,
  unreadAlertsCount = 0,
  mobileOpen = false,
  onCloseMobile = () => {}
}) {
  const navGroups = [
    {
      label: 'Monitoring',
      items: [
        { id: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
        { id: 'satellite', label: 'Satellite Explorer', icon: Map },
        { id: 'vegetation', label: 'Vegetation Analysis', icon: Layers },
        { id: 'forest', label: 'Forest Monitoring', icon: TreePine },
      ]
    },
    {
      label: 'Diagnostics & AI',
      items: [
        { id: 'stress', label: 'Crop Stress Detection', icon: AlertTriangle },
        { id: 'drought', label: 'Drought Assessment', icon: Flame },
        { id: 'assistant', label: 'Agronomist Assistant', icon: Bot },
        { id: 'performance', label: 'Model Performance', icon: BrainCircuit },
      ]
    },
    {
      label: 'Records & System',
      items: [
        { id: 'compare', label: 'Regional Comparison', icon: GitCompare },
        { id: 'history', label: 'Analysis History', icon: History },
        { id: 'alerts', label: 'Stress Warnings', icon: Bell, badge: unreadAlertsCount },
        { id: 'reports', label: 'Reports & Exports', icon: FileText },
        { id: 'about', label: 'Methodology & Setup', icon: Info },
      ]
    }
  ];

  const handleSelect = (id) => {
    setActiveTab(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="w-64 bg-[#0f2218] text-[#cbd5ce] flex flex-col justify-between shrink-0 border-r border-[#1c3829] h-full min-h-screen select-none">
      <div>
        {/* Brand Header */}
        <div className="px-4 py-4 flex items-center justify-between border-b border-[#1c3829]">
          <button
            onClick={() => handleSelect('landing')}
            className="flex items-center space-x-2.5 text-left group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#166534] border border-emerald-500/30 flex items-center justify-center text-emerald-50 shrink-0 group-hover:bg-[#15803d] transition">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-base tracking-tight text-white leading-tight">
                AgriVision <span className="text-emerald-400 font-semibold">AI</span>
              </div>
              <p className="text-[13px] text-[#8fa597] font-medium tracking-wide uppercase mt-0.5">
                Earth Observation
              </p>
            </div>
          </button>

          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-md text-[#8fa597] hover:text-white hover:bg-[#1a3526] cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="p-3 space-y-4 overflow-y-auto max-h-[calc(100vh-195px)]">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-3 mb-1.5 text-[13px] font-semibold uppercase tracking-wider text-[#7f9888]">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13.5px] transition-colors cursor-pointer text-left ${
                        isActive
                          ? 'bg-[#193827] text-white font-semibold border border-emerald-500/25'
                          : 'text-[#b4c4ba] font-medium hover:text-white hover:bg-[#163022]'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 truncate">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-[#7f9888]'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge > 0 ? (
                        <span className="px-1.5 py-0.5 rounded-md text-xs font-semibold bg-amber-600 text-white font-mono tabular-nums">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer Platform Context */}
      <div className="p-3 border-t border-[#1c3829] space-y-2.5 bg-[#0c1c14]">
        <div className="px-2.5 py-2 rounded-lg bg-[#142b1f] border border-[#1f402f] text-[13px] space-y-1">
          <div className="flex items-center justify-between text-[#9bb1a3]">
            <span className="flex items-center gap-1.5 font-medium">
              <Satellite className="w-3.5 h-3.5 text-emerald-400" />
              <span>Coverage</span>
            </span>
            <span className="font-mono text-xs text-emerald-300">Pan-India</span>
          </div>
          <div className="text-xs text-[#789182] leading-snug">
            Sentinel-2 L2A (10m) &bull; CHIRPS &bull; SMAP
          </div>
        </div>

        <button
          onClick={() => handleSelect('landing')}
          className="w-full flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#b4c4ba] hover:text-white bg-[#142b1f] hover:bg-[#1a3728] border border-[#234734] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Platform Overview</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <div className="hidden lg:block shrink-0">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
