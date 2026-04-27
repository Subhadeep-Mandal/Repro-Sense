// components/TopBar.jsx
import React from 'react';
import { Activity, Wifi, WifiOff, AlertTriangle, Shield, Radio } from 'lucide-react';
import { useSystemClock } from '../hooks/useServerData';

function pad(n) { return String(n).padStart(2, '0'); }

export default function TopBar({ geoStatus, crimeStatus, stats, newAlerts }) {
  const time = useSystemClock();
  const activeAlerts = stats?.activeAlerts ?? 0;
  const hasCritical = activeAlerts > 5;

  const statusColor = (s) => s === 'LIVE' ? 'var(--accent-green)' : s === 'CONNECTING' ? 'var(--accent-yellow)' : 'var(--accent-red)';

  return (
    <header style={{
      height: 56,
      background: 'linear-gradient(90deg, #020810 0%, #071525 40%, #020810 100%)',
      borderBottom: '1px solid var(--border-mid)',
      display: 'flex',
      alignItems: 'center',
      padding: '0 20px',
      gap: 0,
      position: 'relative',
      overflow: 'hidden',
      zIndex: 100,
      flexShrink: 0,
    }}>
      {/* Scan line */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 1,
        background: 'linear-gradient(90deg, transparent, var(--accent-cyan), transparent)',
        opacity: 0.6,
      }} />

      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginRight: 32 }}>
        <div style={{
          width: 32, height: 32,
          border: '2px solid var(--accent-cyan)',
          borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          position: 'relative',
          boxShadow: 'var(--glow-cyan)',
        }}>
          <Shield size={16} color="var(--accent-cyan)" />
          <div style={{
            position: 'absolute', inset: -4,
            border: '1px solid var(--accent-cyan)',
            borderRadius: '50%',
            opacity: 0.3,
            animation: 'rotate-ring 8s linear infinite',
          }} />
        </div>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--accent-cyan)', letterSpacing: 3 }}>REPROSENSE</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: 2, marginTop: -2 }}>TACTICAL INTELLIGENCE v2.4</div>
        </div>
      </div>

      {/* Server statuses */}
      <div style={{ display: 'flex', gap: 16, marginRight: 'auto' }}>
        <ServerBadge label="GEOVISION" status={geoStatus} icon={<Radio size={11} />} />
        <ServerBadge label="CRIMEDETECTOR" status={crimeStatus} icon={<Activity size={11} />} />
      </div>

      {/* Alert count */}
      {activeAlerts > 0 && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '4px 12px',
          background: hasCritical ? 'rgba(255,23,68,0.15)' : 'rgba(255,109,0,0.12)',
          border: `1px solid ${hasCritical ? 'var(--accent-red)' : 'var(--accent-orange)'}`,
          borderRadius: 3,
          marginRight: 16,
          animation: hasCritical ? 'alert-flash 1.5s ease-in-out infinite' : 'none',
        }}>
          <AlertTriangle size={13} color={hasCritical ? 'var(--accent-red)' : 'var(--accent-orange)'} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: hasCritical ? 'var(--accent-red)' : 'var(--accent-orange)', fontWeight: 600 }}>
            {activeAlerts} ACTIVE ALERT{activeAlerts !== 1 ? 'S' : ''}
          </span>
        </div>
      )}

      {/* Quick stats */}
      <div style={{ display: 'flex', gap: 24, marginRight: 24 }}>
        <QuickStat label="CAMERAS" value={`${stats?.camerasOnline ?? '--'}/${stats?.totalCameras ?? '--'}`} color="var(--accent-cyan)" />
        <QuickStat label="INCIDENTS/24H" value={stats?.totalIncidents24h ?? '--'} color="var(--accent-orange)" />
        <QuickStat label="ACCURACY" value={stats ? `${stats.detectionAccuracy}%` : '--'} color="var(--accent-green)" />
      </div>

      {/* Clock */}
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text-primary)', letterSpacing: 2 }}>
          {pad(time.getHours())}:{pad(time.getMinutes())}:{pad(time.getSeconds())}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
          {time.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}
        </div>
      </div>
    </header>
  );
}

function ServerBadge({ label, status, icon }) {
  const c = status === 'LIVE' ? 'var(--accent-green)' : status === 'CONNECTING' ? 'var(--accent-yellow)' : 'var(--accent-red)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 6, height: 6, borderRadius: '50%', background: c, boxShadow: `0 0 8px ${c}`, animation: status === 'LIVE' ? 'pulse-glow 2s infinite' : 'none' }} />
      <span style={{ color: icon, display: 'flex' }}>{icon}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1 }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: c, letterSpacing: 1 }}>{status}</span>
    </div>
  );
}

function QuickStat({ label, value, color }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, color, fontWeight: 700 }}>{value}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: 1, marginTop: 1 }}>{label}</div>
    </div>
  );
}
