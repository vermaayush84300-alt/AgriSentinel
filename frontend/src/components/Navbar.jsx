import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Calendar, 
  ChevronDown, 
  X, 
  MapPin, 
  RefreshCw,
  Bell,
  Menu,
  CheckCircle2
} from 'lucide-react';
import { INDIAN_STATES } from '../services/api';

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
  const [dateRange, setDateRange] = useState('Apr 2025 - Jun 2025');
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const searchContainerRef = useRef(null);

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

  const dateOptions = [
    'Apr 2025 - Jun 2025',
    'Jan 2025 - Mar 2025',
    'Oct 2024 - Dec 2024',
    'Jul 2024 - Sep 2024 (Kharif)',
    'Apr 2024 - Jun 2024 (Zaid)',
  ];

  return (
    <header className="workspace-navbar bg-[#f8faf9] border-b border-[#d3dfe3] h-14 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-40 select-none">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {/* Mobile Menu Trigger */}
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-[#d3dfe3] bg-white text-[#172d26] hover:bg-[#f2f4ef] cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Location & State Search */}
        <div ref={searchContainerRef} className="flex-1 max-w-lg relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#6d7c71] absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onFocus={() => setIsDropdownOpen(true)}
              placeholder="Search Indian state, district, or crop belt..."
              className="w-full bg-[#f1f6f3] text-sm text-[#172d26] pl-9 pr-8 py-2 rounded-lg border border-[#d0dcd6] focus:border-[#105344] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#105344]/15 placeholder:text-[#7c8a80] transition"
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-2.5 text-[#6d7c71] hover:text-[#172d26] cursor-pointer"
                aria-label="Clear location search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {isDropdownOpen && (
            <div className="absolute top-11 left-0 right-0 bg-white border border-[#d0dcd6] rounded-lg shadow-lg z-50 overflow-hidden max-h-80 overflow-y-auto divide-y divide-[#eef1ec]">
              {matchingStates.length > 0 && (
                <div className="p-2.5 bg-[#fafaf7]">
                  <div className="text-xs font-semibold text-[#6d7c71] uppercase tracking-wider px-1 mb-1.5">
                    Indian States &amp; Union Territories
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                    {matchingStates.slice(0, 9).map((state) => (
                      <button
                        key={state}
                        onClick={() => handleSelectStateDirect(state)}
                        className={`text-left px-2.5 py-1.5 rounded-md text-xs transition truncate cursor-pointer ${
                          selectedState === state
                            ? 'bg-[#e6f0ea] text-[#105344] font-semibold'
                            : 'text-[#2c3a31] hover:bg-[#eef2ec]'
                        }`}
                      >
                        {state}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-2">
                <div className="text-xs font-semibold text-[#6d7c71] uppercase tracking-wider px-2 py-1">
                  Monitored Areas ({matchingRegions.length})
                </div>
                {matchingRegions.length > 0 ? (
                  <div className="space-y-0.5">
                    {matchingRegions.slice(0, 7).map((region) => (
                      <button
                        key={region.id}
                        onClick={() => handleSelectRegion(region)}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-[#f1f6f3] cursor-pointer transition text-xs text-left group"
                      >
                        <div className="flex items-center space-x-2.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#187763] shrink-0" />
                          <div className="truncate">
                            <span className="font-medium text-[#172d26] group-hover:text-[#105344]">
                              {region.name}
                            </span>
                            <div className="text-[13px] text-[#6d7c71]">
                              {region.state} &bull; {region.district} &bull; {region.crop_type}
                            </div>
                          </div>
                        </div>
                        <span className="text-[13px] font-mono font-semibold text-[#546e65] ml-2 shrink-0 tabular-nums">
                          NDVI {(region.ndvi_mean ?? region.ndvi ?? 0.6).toFixed(2)}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-3 py-3 text-xs text-[#6d7c71]">
                    No matching agricultural zones found.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Status & Controls */}
      <div className="flex items-center space-x-2 shrink-0">
        {/* Observation Window Selector */}
        <div className="relative hidden sm:block">
          <button
            onClick={() => setDateMenuOpen(!dateMenuOpen)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#f1f6f3] hover:bg-[#ecefe8] border border-[#d0dcd6] text-xs font-medium text-[#2c3a31] transition cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-[#546e65]" />
            <span>{dateRange}</span>
            <ChevronDown className="w-3 h-3 text-[#6d7c71]" />
          </button>

          {dateMenuOpen && (
            <div className="absolute right-0 top-10 w-52 bg-white border border-[#d0dcd6] rounded-lg shadow-lg z-50 py-1 text-xs">
              {dateOptions.map((opt) => (
                <button
                  key={opt}
                  onClick={() => {
                    setDateRange(opt);
                    setDateMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 hover:bg-[#f1f6f3] transition cursor-pointer ${
                    dateRange === opt ? 'font-semibold text-[#105344] bg-[#e8f3ef]' : 'text-[#2c3a31]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Stress Warnings Button */}
        <button
          onClick={() => setActiveTab('alerts')}
          className="relative p-2 rounded-lg bg-[#f1f6f3] hover:bg-[#ecefe8] border border-[#d0dcd6] text-[#2c3a31] transition cursor-pointer"
          title="View Stress Warnings"
          aria-label="View Stress Warnings"
        >
          <Bell className="w-4 h-4" />
          {unreadAlertsCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-600 text-white text-xs font-semibold flex items-center justify-center font-mono tabular-nums">
              {unreadAlertsCount}
            </span>
          )}
        </button>

        {/* Satellite Source Indicator */}
        <div className="hidden md:flex items-center space-x-1.5 px-2.5 py-1.5 bg-[#e8f3ef] rounded-lg border border-[#bfd9d2] text-[13px] font-medium text-[#105344]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#187763]" />
          <span>Sentinel-2 L2A</span>
        </div>

        {/* Backend Connectivity Status */}
        {backendOnline ? (
          <div 
            className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-white rounded-lg border border-[#d0dcd6] text-[13px] font-medium text-[#2c3a31]"
            title="FastAPI Backend Connected"
          >
            <span className="w-2 h-2 rounded-full bg-[#187763]" />
            <span className="hidden sm:inline">API Connected</span>
            <span className="sm:hidden">Live</span>
          </div>
        ) : (
          <button
            onClick={onRetryConnection}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-300 text-[13px] font-medium text-amber-900 transition cursor-pointer"
            title="Backend unreachable — click to retry"
          >
            <RefreshCw className="w-3 h-3 text-amber-700" />
            <span>Sample Mode</span>
          </button>
        )}
      </div>
    </header>
  );
}
