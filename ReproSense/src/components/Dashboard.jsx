// components/Dashboard.jsx  — Overview page
import React from 'react';
import { Activity, Shield, Camera, AlertTriangle, TrendingUp, TrendingDown, Users, Zap } from 'lucide-react';
import MapView from './MapView';
import IncidentsPanel from './IncidentsPanel';

const SEV_COLOR = { CRITICAL: '#ff1744', HIGH: '#ff6d00', MEDIUM: '#ffd600', LOW: '#00ff88' };

export default function Dashboard({ geoData, crimeData, onNavigate }) {
  const stats = crimeData?.stats;
  const incidents = crimeData?.incidents ?? [];
  const agents = geoData?.agents ?? [];
  const cameras = crimeData?.cameraDetections ?? [];

  const criticalCount = incidents.filter(i => i.severity === 'CRITICAL' && !i.resolved).length;
  const highCount = incidents.filter(i => i.severity === 'HIGH' && !i.resolved).length;
  const activePersons = cameras.reduce((s, c) => s + (c.personCount || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', gap: 0 }}>
      {/* Top KPI strip */}
      <div style={{
        padding: '8px 14px',
        background: 'var(--bg-panel)',
        borderBottom: '1px solid var(--border-dim)',
        display: 'flex', gap: 12, overflowX: 'auto',
        flexShrink: 0,
      }}>
        <MetricCard icon={<AlertTriangle size={14} />} label="CRITICAL ALERTS" value={criticalCount} color="var(--accent-red)" pulse={criticalCount > 0} />
        <MetricCard icon={<Zap size={14} />} label="HIGH PRIORITY" value={highCount} color="var(--accent-orange)" />
        <MetricCard icon={<Camera size={14} />} label="CAMS ONLINE" value={`${stats?.camerasOnline ?? 0}/${stats?.totalCameras ?? 0}`} color="var(--accent-cyan)" />
        <MetricCard icon={<Shield size={14} />} label="PATROL UNITS" value={agents.length} color="var(--accent-green)" />
        <MetricCard icon={<Users size={14} />} label="PERSONS TRACKED" value={activePersons} color="var(--accent-teal)" />
        <MetricCard icon={<Activity size={14} />} label="DETECTION ACC." value={stats ? `${stats.detectionAccuracy}%` : '--'} color="var(--accent-purple)" />
        <MetricCard icon={<TrendingUp size={14} />} label="INCIDENTS 24H" value={stats?.totalIncidents24h ?? '--'} color="var(--accent-yellow)" />
        <MetricCard icon={<TrendingDown size={14} />} label="RESOLVED" value={stats?.resolved ?? '--'} color="var(--accent-green)" />
      </div>

      {/* Main content area */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 340px', gridTemplateRows: '1fr 240px', gap: 0, overflow: 'hidden' }}>
        {/* Map - spans both rows on left */}
        <div style={{ gridRow: '1 / 3', borderRight: '1px solid var(--border-dim)', position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0,
            padding: '6px 12px',
            background: 'rgba(5,10,20,0.9)',
            borderBottom: '1px solid var(--border-dim)',
            display: 'flex', alignItems: 'center', gap: 8, zIndex: 500,
          }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-green)', animation: 'pulse-glow 2s infinite', boxShadow: 'var(--glow-green)' }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1 }}>GEOVISION — KOLKATA SECTOR / LIVE</span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}>
              <MapStat label="HOTSPOTS" value={geoData?.hotspots?.length ?? 0} />
              <MapStat label="ROUTES" value={geoData?.routes?.length ?? 0} />
              <MapStat label="UNITS" value={agents.length} />
            </div>
            <button onClick={() => onNavigate('map')} style={{
              padding: '3px 10px', fontFamily: 'var(--font-mono)', fontSize: 9,
              background: 'rgba(0,229,255,0.1)', border: '1px solid var(--accent-cyan)',
              borderRadius: 3, cursor: 'pointer', color: 'var(--accent-cyan)', letterSpacing: 1,
            }}>EXPAND →</button>
          </div>
          <div style={{ paddingTop: 32, height: '100%' }}>
            <MapView geoData={geoData} crimeData={crimeData} compact={true} />
          </div>
        </div>

        {/* Right top: Incident feed */}
        <div style={{ gridRow: '1', borderBottom: '1px solid var(--border-dim)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '6px 12px', background: 'var(--bg-panel)', borderBottom: '1px solid var(--border-dim)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={12} color="var(--accent-orange)" />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1, flex: 1 }}>LIVE INCIDENTS</span>
            <button onClick={() => onNavigate('incidents')} style={{
              padding: '2px 8px', fontFamily: 'var(--font-mono)', fontSize: 9,
              background: 'transparent', border: '1px solid var(--border-dim)',
              borderRadius: 3, cursor: 'pointer', color: 'var(--text-muted)',
            }}>ALL →</button>
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <IncidentsPanel incidents={incidents.slice(0, 12)} compact={true} />
          </div>
        </div>

        {/* Right bottom: Zone status */}
        <div style={{ gridRow: '2', overflow: 'hidden', background: 'var(--bg-panel)' }}>
          <div style={{ padding: '6px 12px', borderBottom: '1px solid var(--border-dim)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Activity size={12} color="var(--accent-cyan)" />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1 }}>ZONE STATUS</span>
          </div>
          <div style={{ padding: '8px 12px', overflowY: 'auto', maxHeight: 200 }}>
            {(geoData?.hotspots ?? []).map(zone => (
              <ZoneRow key={zone.id} zone={zone} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon, label, value, color, pulse }) {
  return (
    <div style={{
      flexShrink: 0,
      background: 'var(--bg-panel2)',
      border: `1px solid var(--border-dim)`,
      borderTop: `2px solid ${color}`,
      borderRadius: 5, padding: '6px 12px',
      display: 'flex', flexDirection: 'column', gap: 2, minWidth: 100,
      animation: pulse ? 'alert-flash 1.5s ease-in-out infinite' : 'none',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, color }}>
        {icon}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: 1, color: 'var(--text-muted)' }}>{label}</span>
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color, fontWeight: 700, lineHeight: 1 }}>{value}</div>
    </div>
  );
}

function MapStat({ label, value }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--accent-cyan)', fontWeight: 700 }}>{value}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--text-muted)', letterSpacing: 0.5 }}>{label}</div>
    </div>
  );
}

function ZoneRow({ zone }) {
  const c = SEV_COLOR[zone.threat] || '#fff';
  const pct = zone.crowdDensity || 0;
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
        <div style={{ width: 5, height: 5, borderRadius: '50%', background: c, boxShadow: `0 0 5px ${c}` }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-secondary)', flex: 1 }}>{zone.name}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: c }}>{zone.threat}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>{pct}%</span>
      </div>
      <div style={{ height: 3, background: 'var(--border-dim)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: c, borderRadius: 2, transition: 'width 0.5s ease', boxShadow: `0 0 4px ${c}` }} />
      </div>
    </div>
  );
}
