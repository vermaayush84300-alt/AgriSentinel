import React, { useState, useEffect, Component } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import FloatingChatbot from './components/FloatingChatbot';
import DashboardPage from './pages/DashboardPage';
import SatelliteExplorerPage from './pages/SatelliteExplorerPage';
import VegetationAnalysisPage from './pages/VegetationAnalysisPage';
import CropStressPage from './pages/CropStressPage';
import DroughtMonitorPage from './pages/DroughtMonitorPage';
import ForestMonitoringPage from './pages/ForestMonitoringPage';
import AssistantPage from './pages/AssistantPage';
import RegionalComparisonPage from './pages/RegionalComparisonPage';
import AnalysisHistoryPage from './pages/AnalysisHistoryPage';
import AlertsPage from './pages/AlertsPage';
import ReportsPage from './pages/ReportsPage';
import VillageDroughtPage from './pages/VillageDroughtPage';
import AboutPage from './pages/AboutPage';
import { getRegions, getHealth, getAlerts, DEMO_REGIONS } from './services/api';
import { getStateData } from './services/indiaStateData';

const workspaceTitles = {
  satellite: 'Satellite Explorer', vegetation: 'Vegetation Analysis', forest: 'Forest Monitoring',
  stress: 'Crop Stress Detection', drought: 'Drought Assessment',
  'village-drought': 'Village Drought Map', compare: 'Regional Comparison', history: 'Analysis History',
  alerts: 'Stress Warnings', reports: 'Reports & Exports', about: 'Methodology & Setup',
  assistant: 'Agronomist Assistant'
};

class TabErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Tab Error Caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-xl mx-auto my-12 bg-[#1f1f24] rounded-2xl border border-rose-500/40 shadow-xl text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-500/15 text-rose-400 mx-auto flex items-center justify-center font-bold text-xl">
            !
          </div>
          <h3 className="text-lg font-bold text-white">Module Temporarily Unavailable</h3>
          <p className="text-xs text-zinc-400">
            {this.state.error?.message || "An unexpected error occurred while rendering this tab."}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              if (this.props.onReset) this.props.onReset();
            }}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#111317] rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            Return to Overview
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [allRegions, setAllRegions] = useState(DEMO_REGIONS);
  const [filteredRegions, setFilteredRegions] = useState(DEMO_REGIONS);
  const [selectedRegion, setSelectedRegion] = useState(DEMO_REGIONS[0]);
  const [selectedState, setSelectedState] = useState('');
  const [backendOnline, setBackendOnline] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(2);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  // Load regions, alerts, and health from backend
  const checkConnectionAndLoad = async () => {
    setIsCheckingConnection(true);
    try {
      const healthRes = await getHealth();
      if (healthRes.data && healthRes.data.status === 'healthy') {
        setBackendOnline(true);
      } else {
        setBackendOnline(false);
      }
    } catch (err) {
      setBackendOnline(false);
    }

    try {
      const regRes = await getRegions({
        state: selectedState || undefined
      });
      if (regRes.data && regRes.data.length > 0) {
        setAllRegions(regRes.data);
        setFilteredRegions(regRes.data);
        if (!selectedRegion) {
          setSelectedRegion(regRes.data[0]);
        }
      }
    } catch (err) {
      console.warn("Using fallback demo regions:", err);
      setAllRegions(DEMO_REGIONS);
      setFilteredRegions(DEMO_REGIONS);
    }

    try {
      const alertsRes = await getAlerts();
      if (alertsRes.data) {
        const unread = alertsRes.data.filter(a => !a.is_read).length;
        setUnreadAlertsCount(unread);
      }
    } catch (err) {
      // Retain default count
    } finally {
      setIsCheckingConnection(false);
    }
  };

  useEffect(() => {
    checkConnectionAndLoad();
    const interval = setInterval(checkConnectionAndLoad, 30000);
    return () => clearInterval(interval);
  }, []);

  // Filter when state changes
  useEffect(() => {
    if (selectedState) {
      const q = selectedState.toLowerCase();
      const filtered = allRegions.filter(
        r => r.state?.toLowerCase() === q || (r.name && r.name.toLowerCase().includes(q))
      );
      if (filtered.length > 0) {
        setFilteredRegions(filtered);
        setSelectedRegion(filtered[0]);
      } else {
        const stateInfo = getStateData(selectedState);
        if (stateInfo) {
          const syntheticRegion = {
            id: 8888,
            name: `${selectedState} Agro-Climatic Belt`,
            state: selectedState,
            district: selectedState,
            latitude: stateInfo.latitude,
            longitude: stateInfo.longitude,
            ndvi: stateInfo.ndvi,
            ndvi_mean: stateInfo.ndvi,
            ndmi: stateInfo.ndmi,
            ndmi_mean: stateInfo.ndmi,
            rainfall_anomaly: stateInfo.rain_anom,
            soil_moisture: stateInfo.soil_m,
            drought_category: stateInfo.status.includes('Severe') ? 'High' : (stateInfo.status.includes('Moderate') ? 'Moderate' : 'Low')
          };
          setFilteredRegions([syntheticRegion]);
          setSelectedRegion(syntheticRegion);
        } else {
          setFilteredRegions(allRegions);
        }
      }
    } else {
      setFilteredRegions(allRegions);
    }
  }, [selectedState, allRegions]);

  const handleSelectState = (stateName) => {
    setSelectedState(stateName);
    const q = stateName.toLowerCase();
    const matched = allRegions.find(
      r => r.state?.toLowerCase() === q || (r.name && r.name.toLowerCase().includes(q))
    );
    if (matched) {
      setSelectedRegion(matched);
    } else {
      const stateInfo = getStateData(stateName);
      if (stateInfo) {
        setSelectedRegion({
          id: Math.floor(Math.random() * 8000) + 1000,
          name: `${stateName} Agro-Climatic Belt`,
          state: stateName,
          district: stateName,
          latitude: stateInfo.latitude,
          longitude: stateInfo.longitude,
          ndvi: stateInfo.ndvi,
          ndvi_mean: stateInfo.ndvi,
          ndmi: stateInfo.ndmi,
          ndmi_mean: stateInfo.ndmi,
          rainfall_anomaly: stateInfo.rain_anom,
          soil_moisture: stateInfo.soil_m,
          drought_category: stateInfo.status.includes('Severe') ? 'High' : (stateInfo.status.includes('Moderate') ? 'Moderate' : 'Low')
        });
      }
    }
  };

  const handleSelectRegion = (region) => {
    setSelectedRegion(region);
    if (region.state) {
      setSelectedState(region.state);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#18181c] font-sans antialiased text-zinc-100">
      
      {/* Slide-out All Modules Drawer (triggered from top-left Menu button) */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        unreadAlertsCount={unreadAlertsCount}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top MSN-Weather-style 2-tier Dark Navbar */}
        <Navbar
          regions={allRegions}
          selectedRegion={selectedRegion}
          onSelectRegion={handleSelectRegion}
          selectedState={selectedState}
          onSelectState={handleSelectState}
          backendOnline={backendOnline}
          onRetryConnection={checkConnectionAndLoad}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          unreadAlertsCount={unreadAlertsCount}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
        />

        {/* Dynamic Page Views */}
        <main className={`workspace-main min-w-0 flex-1 ${activeTab === 'dashboard' ? 'bg-[#18181c]' : ''}`} data-workspace={activeTab}>
          {activeTab !== 'dashboard' && <div className="workspace-banner">
            <div><div className="workspace-eyebrow">AgriSentinel / Earth observation</div>
              <div className="workspace-title">{workspaceTitles[activeTab]}</div></div>
            <div className="workspace-accent-band" aria-hidden="true"><span /><span /><span /><span /><span /></div>
          </div>}
          <TabErrorBoundary key={activeTab} onReset={() => setActiveTab('dashboard')}>
          {activeTab === 'dashboard' && (
            <DashboardPage
              regions={filteredRegions.length > 0 ? filteredRegions : allRegions}
              allRegions={allRegions}
              selectedRegion={selectedRegion}
              onSelectRegion={handleSelectRegion}
              onSelectState={handleSelectState}
              setActiveTab={setActiveTab}
              backendOnline={backendOnline}
              unreadAlertsCount={unreadAlertsCount}
            />
          )}

          {activeTab === 'satellite' && (
            <div className="p-4 sm:p-6">
              <SatelliteExplorerPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'vegetation' && (
            <div className="p-4 sm:p-6">
              <VegetationAnalysisPage
                regions={allRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'stress' && (
            <div className="p-4 sm:p-6">
              <CropStressPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'drought' && (
            <div className="p-4 sm:p-6">
              <DroughtMonitorPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'forest' && (
            <div className="p-4 sm:p-6">
              <ForestMonitoringPage
                regions={allRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'assistant' && (
            <div className="p-4 sm:p-6">
              <AssistantPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
              />
            </div>
          )}

          {activeTab === 'compare' && (
            <div className="p-4 sm:p-6">
              <RegionalComparisonPage
                regions={allRegions}
              />
            </div>
          )}

          {activeTab === 'history' && (
            <div className="p-4 sm:p-6">
              <AnalysisHistoryPage
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'alerts' && (
            <div className="p-4 sm:p-6">
              <AlertsPage
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="p-4 sm:p-6">
              <ReportsPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
              />
            </div>
          )}


          {activeTab === 'village-drought' && <VillageDroughtPage />}

          {activeTab === 'about' && (
            <div className="p-4 sm:p-6">
              <AboutPage />
            </div>
          )}
          </TabErrorBoundary>
        </main>

      </div>

      {/* 3. Floating AI Assistant Chatbot (Bottom-Right) */}
      <FloatingChatbot
        selectedRegion={selectedRegion}
        regions={allRegions}
        onSelectRegion={handleSelectRegion}
        backendOnline={backendOnline}
      />

    </div>
  );
}
