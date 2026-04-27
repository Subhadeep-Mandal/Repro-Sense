// App.js — ReproSense Root
import React, { useState } from 'react';
import './index.css';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import MapView from './components/MapView';
import CameraPage from './components/CameraPage';
import IncidentsPanel from './components/IncidentsPanel';
import Analytics from './components/Analytics';
import AlertToasts from './components/AlertToasts';
import { useGeoVision, useCrimeDetector } from './hooks/useServerData';

function ScanLineOverlay() {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      pointerEvents: 'none', zIndex: 9998,
      background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.015) 2px, rgba(0,0,0,0.015) 4px)',
    }} />
  );
}

function PageHeader({ title, subtitle, extra }) {
  return (
    <div style={{
      padding: '10px 18px',
      background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border-dim)',
      display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0,
    }}>
      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, color: 'var(--accent-cyan)', letterSpacing: 2 }}>{title}</div>
        {subtitle && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: 1, marginTop: 2 }}>{subtitle}</div>}
      </div>
      {extra && <div style={{ marginLeft: 'auto' }}>{extra}</div>}
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState('dashboard');
  const { data: geoData, connectionStatus: geoStatus } = useGeoVision(2000);
  const { data: crimeData, connectionStatus: crimeStatus, newAlerts, dismissAlert } = useCrimeDetector(3000);

  const renderPage = () => {
    switch (page) {
      case 'dashboard':
        return <Dashboard geoData={geoData} crimeData={crimeData} onNavigate={setPage} />;
      case 'map':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <PageHeader
              title="GEO-INTELLIGENCE MAP"
              subtitle={`GEOVISION SERVER — ${geoStatus} · KOLKATA TACTICAL SECTOR`}
            />
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <MapView geoData={geoData} crimeData={crimeData} compact={false} />
            </div>
          </div>
        );
      case 'cameras':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <PageHeader
              title="LIVE SURVEILLANCE FEEDS"
              subtitle={`CRIMEDETECTOR SERVER — ${crimeStatus} · ${crimeData?.stats?.camerasOnline ?? 0} CAMERAS ACTIVE`}
            />
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <CameraPage crimeData={crimeData} />
            </div>
          </div>
        );
      case 'incidents':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <PageHeader
              title="INCIDENT MANAGEMENT"
              subtitle={`CRIMEDETECTOR — ${crimeData?.incidents?.length ?? 0} ACTIVE RECORDS`}
            />
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <IncidentsPanel incidents={crimeData?.incidents ?? []} compact={false} />
            </div>
          </div>
        );
      case 'analytics':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <PageHeader
              title="ANALYTICS & INTELLIGENCE"
              subtitle="COMBINED FEED — GEOVISION + CRIMEDETECTOR"
            />
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <Analytics crimeData={crimeData} geoData={geoData} />
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-void)', overflow: 'hidden' }}>
      <ScanLineOverlay />

      <TopBar
        geoStatus={geoStatus}
        crimeStatus={crimeStatus}
        stats={crimeData?.stats}
        newAlerts={newAlerts}
      />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <Sidebar active={page} onChange={setPage} />

        <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {renderPage()}
        </main>
      </div>

      <AlertToasts alerts={newAlerts} onDismiss={dismissAlert} />
    </div>
  );
}
