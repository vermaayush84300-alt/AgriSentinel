import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  X,
  MapPin,
  Menu,
  Settings,
  Sparkles
} from 'lucide-react';
import BrandIcon from './BrandIcon';
import { INDIAN_STATES } from '../services/api';

const PRIMARY_TABS = [
  { id: 'dashboard', label: 'Overview' },
  { id: 'satellite', label: 'Maps' },
  { id: 'vegetation', label: 'Vegetation' },
  { id: 'stress', label: 'Crop Stress' },
  { id: 'drought', label: 'Severe Drought' },
  { id: 'forest', label: 'Forest' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'reports', label: 'Reports' }
];

export default function Navbar({
  regions = [],
  selectedRegion,
  onSelectRegion = () => {},
  selectedState = '',
  onSelectState = () => {},
  backendOnline = false,
  onRetryConnection = () => {},
  activeTab = 'dashboard',
  setActiveTab = () => {},
  unreadAlertsCount = 0,
  onOpenMobileMenu = () => {}
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const searchContainerRef = useRef(null);
  const lastScrollY = useRef(0);

  useEffect(() => {
    setHiddenOnScroll(false);
    lastScrollY.current = window.scrollY || 0;
  }, [activeTab]);

  useEffect(() => {
    const onScroll = () => {
      if (activeTab === 'dashboard' || isDropdownOpen) {
        setHiddenOnScroll(false);
        return;
      }
      const currentY = window.scrollY || document.documentElement.scrollTop || 0;
      if (currentY <= 72) {
        setHiddenOnScroll(false);
      } else if (currentY > lastScrollY.current + 6) {
        setHiddenOnScroll(true);
      } else if (currentY < lastScrollY.current - 6) {
        setHiddenOnScroll(false);
      }
      lastScrollY.current = currentY;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeTab, isDropdownOpen]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const matchingRegions = regions.filter((r) => {
    const q = searchQuery.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.state?.toLowerCase().includes(q) ||
      r.district?.toLowerCase().includes(q) ||
      r.crop_type?.toLowerCase().includes(q)
    );
  });

  const matchingStates = INDIAN_STATES.filter((s) =>
    s.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectRegion = (region) => {
    onSelectRegion(region);
    setSearchQuery(region.district || region.name);
    setIsDropdownOpen(false);
  };

  const handleSelectStateDirect = (stateName) => {
    onSelectState(stateName);
    setSearchQuery(stateName);
    setIsDropdownOpen(false);
  };

  const clearSearch = () => {
    setSearchQuery('');
    onSelectState('');
  };

  return (
    <header
      className={`bg-[#1c1c1e] text-white sticky top-0 z-40 select-none border-b border-[#2c2c30] pt-[env(safe-area-inset-top)] transition-transform duration-300 ease-in-out ${
        hiddenOnScroll ? '-translate-y-full pointer-events-none' : ''
      }`}
    >
      {/* Row 1: Exact MSN Weather header — Brand + White Pill Search + Settings Gear */}
      <div className="h-[54px] sm:h-[58px] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Wordmark */}
        <button
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-2 shrink-0 cursor-pointer group"
        >
          <BrandIcon size={30} className="transition-transform duration-200 group-hover:scale-105" />
          <span className="hidden min-[440px]:inline text-[17px] sm:text-[20px] tracking-tight font-semibold leading-none text-white">
            agri<span className="font-normal text-white">sentinel</span>
          </span>
        </button>

        {/* Centered Bright White Pill Search Bar (exact MSN Weather style) */}
        <div ref={searchContainerRef} className="flex-1 min-w-0 max-w-[660px] relative mx-auto">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#6b7280] absolute left-3 sm:left-4 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onFocus={() => setIsDropdownOpen(true)}
              placeholder="Search state or district..."
              style={{ color: '#111827', backgroundColor: '#ffffff' }}
              className="w-full h-[38px] sm:h-[42px] bg-white text-[13px] sm:text-[14px] text-[#111827] pl-9 sm:pl-11 pr-8 sm:pr-9 rounded-full border border-transparent focus:outline-none focus:ring-2 focus:ring-sky-400/50 placeholder:text-[#6b7280] shadow-sm transition"
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-3.5 text-[#6b7280] hover:text-[#111827] cursor-pointer"
                aria-label="Clear location search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {isDropdownOpen && (
            <div className="absolute top-[48px] left-0 right-0 bg-[#222226] border border-[#3a3a42] rounded-2xl shadow-2xl z-50 overflow-hidden max-h-80 overflow-y-auto divide-y divide-[#2f2f36] text-zinc-100">
              {matchingStates.length > 0 && (
                <div className="p-3 bg-[#1c1c1e]">
                  <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-1 mb-2">
                    Indian States &amp; Union Territories
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                    {matchingStates.slice(0, 9).map((state) => (
                      <button
                        key={state}
                        onClick={() => handleSelectStateDirect(state)}
                        className={`text-left px-2.5 py-1.5 rounded-lg text-xs transition truncate cursor-pointer ${
                          selectedState === state
                            ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                            : 'text-zinc-200 hover:bg-[#2c2c34]'
                        }`}
                      >
                        {state}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-2.5">
                <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-2 py-1">
                  Monitored Areas ({matchingRegions.length})
                </div>
                {matchingRegions.length > 0 ? (
                  <div className="space-y-0.5">
                    {matchingRegions.slice(0, 7).map((region) => (
                      <button
                        key={region.id}
                        onClick={() => handleSelectRegion(region)}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#2c2c34] cursor-pointer transition text-xs text-left group"
                      >
                        <div className="flex items-center space-x-2.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <div className="truncate">
                            <span className="font-medium text-white group-hover:text-emerald-300">
                              {region.name}
                            </span>
                            <div className="text-[12px] text-zinc-400">
                              {region.state} &bull; {region.district} &bull; {region.crop_type}
                            </div>
                          </div>
                        </div>
                        <span className="text-[12px] font-mono font-semibold text-emerald-300 ml-2 shrink-0 tabular-nums">
                          NDVI {(region.ndvi_mean ?? region.ndvi ?? 0.6).toFixed(2)}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-3 py-3 text-xs text-zinc-400">
                    No matching agricultural zones found.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Minimal Settings Gear (exact MSN Weather style) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              if (!backendOnline) onRetryConnection();
              setActiveTab('about');
            }}
            className="relative p-2 rounded-full hover:bg-[#2c2c32] text-zinc-200 hover:text-white transition cursor-pointer"
            title={backendOnline ? 'Methodology & Settings (API Live)' : 'Methodology & Settings (Sample Mode — click to retry)'}
            aria-label="Settings"
          >
            <Settings className="w-[19px] h-[19px]" />
            <span
              className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                backendOnline ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Row 2: Menu + Discover | Category Tabs + Compare Pill */}
      <div className="h-[40px] sm:h-[42px] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 bg-[#1c1c1e]">
        <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar min-w-0 sm:ml-[68px]" style={{ WebkitOverflowScrolling: 'touch' }}>
          <button
            onClick={onOpenMobileMenu}
            className="flex items-center gap-1.5 sm:gap-2.5 pr-2 sm:pr-3 py-1.5 text-[12.5px] sm:text-[13px] text-zinc-300 hover:text-white transition cursor-pointer shrink-0"
            aria-label="Discover all modules"
            title="Discover all modules"
          >
            <Menu className="w-4 h-4" />
            <span className="hidden min-[400px]:inline">Discover</span>
          </button>

          <span className="h-3.5 w-px bg-[#4a4a52] mx-2 shrink-0" />

          {PRIMARY_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-[13px] whitespace-nowrap transition cursor-pointer shrink-0 ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-[#d4d4d8] hover:text-white font-normal'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {tab.label}
                  {tab.id === 'alerts' && unreadAlertsCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Compare Pill (matches MSN Weather "Personalize" button) */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            onClick={() => setActiveTab('compare')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full border text-[13px] font-medium transition cursor-pointer ${
              activeTab === 'compare'
                ? 'bg-white text-[#1c1c1e] border-white'
                : 'bg-[#2a2a2e] hover:bg-[#34343a] text-zinc-100 border-[#484850]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Compare</span>
          </button>
        </div>
      </div>
    </header>
  );
}
