import React, { useState, useEffect, Component } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import FloatingChatbot from './components/FloatingChatbot';
import LandingPage from './pages/LandingPage';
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
import ModelPerformancePage from './pages/ModelPerformancePage';
import AboutPage from './pages/AboutPage';
import { getRegions, getHealth, getAlerts, DEMO_REGIONS } from './services/api';
import { getStateData } from './services/indiaStateData';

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
        <div className="p-8 max-w-xl mx-auto my-12 bg-white rounded-2xl border border-rose-200 shadow-md text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center font-bold text-xl">
            !
          </div>
          <h3 className="text-lg font-bold text-slate-900">Module Temporarily Unavailable</h3>
          <p className="text-xs text-slate-600">
            {this.state.error?.message || "An unexpected error occurred while rendering this tab."}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              if (this.props.onReset) this.props.onReset();
            }}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('landing');
  const [allRegions, setAllRegions] = useState(DEMO_REGIONS);
  const [filteredRegions, setFilteredRegions] = useState(DEMO_REGIONS);
  const [selectedRegion, setSelectedRegion] = useState(DEMO_REGIONS[0]);
  const [selectedState, setSelectedState] = useState('');
  const [backendOnline, setBackendOnline] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(2);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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

  // Standalone Full-Page Showcase Landing Page
  if (activeTab === 'landing') {
    return (
      <>
        <LandingPage 
          setActiveTab={setActiveTab} 
          onSelectRegion={handleSelectRegion}
          regions={allRegions}
          backendOnline={backendOnline}
        />
        <FloatingChatbot
          selectedRegion={selectedRegion}
          regions={allRegions}
          backendOnline={backendOnline}
        />
      </>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f5f6f2] font-sans antialiased text-[#18221c]">
      
      {/* 1. Forest-Green Left Sidebar (Desktop Fixed + Mobile Drawer) */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        unreadAlertsCount={unreadAlertsCount}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* 2. Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Top Navbar */}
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
        <main className="flex-1">
          <TabErrorBoundary onReset={() => setActiveTab('dashboard')}>
          {activeTab === 'dashboard' && (
            <DashboardPage
              regions={filteredRegions.length > 0 ? filteredRegions : allRegions}
              selectedRegion={selectedRegion}
              onSelectRegion={handleSelectRegion}
              setActiveTab={setActiveTab}
              backendOnline={backendOnline}
            />
          )}

          {activeTab === 'satellite' && (
            <div className="p-6">
              <SatelliteExplorerPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'vegetation' && (
            <div className="p-6">
              <VegetationAnalysisPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'stress' && (
            <div className="p-6">
              <CropStressPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'drought' && (
            <div className="p-6">
              <DroughtMonitorPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'forest' && (
            <div className="p-6">
              <ForestMonitoringPage
                regions={allRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'assistant' && (
            <div className="p-6">
              <AssistantPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
              />
            </div>
          )}

          {activeTab === 'compare' && (
            <div className="p-6">
              <RegionalComparisonPage
                regions={allRegions}
              />
            </div>
          )}

          {activeTab === 'history' && (
            <div className="p-6">
              <AnalysisHistoryPage
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'alerts' && (
            <div className="p-6">
              <AlertsPage
                onSelectRegion={handleSelectRegion}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="p-6">
              <ReportsPage
                regions={filteredRegions}
                selectedRegion={selectedRegion}
                onSelectRegion={handleSelectRegion}
              />
            </div>
          )}

          {activeTab === 'performance' && (
            <div className="p-6">
              <ModelPerformancePage />
            </div>
          )}

          {activeTab === 'about' && (
            <div className="p-6">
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
        backendOnline={backendOnline}
      />

    </div>
  );
}
