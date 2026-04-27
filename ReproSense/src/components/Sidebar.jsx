// components/Sidebar.jsx
import React from 'react';
import { Map, Video, AlertCircle, BarChart2, Settings, Radio, Target, Layers } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', icon: Layers, label: 'OVERVIEW' },
  { id: 'map', icon: Map, label: 'GEO MAP' },
  { id: 'cameras', icon: Video, label: 'LIVE FEEDS' },
  { id: 'incidents', icon: AlertCircle, label: 'INCIDENTS' },
  { id: 'analytics', icon: BarChart2, label: 'ANALYTICS' },
];

export default function Sidebar({ active, onChange }) {
  return (
    <nav style={{
      width: 64,
      background: 'linear-gradient(180deg, #030c18 0%, #020810 100%)',
      borderRight: '1px solid var(--border-dim)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '12px 0',
      gap: 4,
      flexShrink: 0,
      zIndex: 50,
    }}>
      {NAV_ITEMS.map(item => {
        const Icon = item.icon;
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            title={item.label}
            style={{
              width: 48, height: 48,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: 3,
              background: isActive ? 'rgba(0,229,255,0.1)' : 'transparent',
              border: isActive ? '1px solid rgba(0,229,255,0.4)' : '1px solid transparent',
              borderRadius: 6,
              cursor: 'pointer',
              color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)',
              transition: 'all 0.2s',
              position: 'relative',
            }}
            onMouseEnter={e => { if (!isActive) { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; } }}
            onMouseLeave={e => { if (!isActive) { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'transparent'; } }}
          >
            {isActive && (
              <div style={{
                position: 'absolute', left: 0, top: '20%', bottom: '20%',
                width: 2, background: 'var(--accent-cyan)',
                borderRadius: '0 2px 2px 0',
                boxShadow: 'var(--glow-cyan)',
              }} />
            )}
            <Icon size={18} />
            <span style={{ fontSize: 7, fontFamily: 'var(--font-mono)', letterSpacing: 0.5, lineHeight: 1 }}>{item.label.split(' ')[0]}</span>
          </button>
        );
      })}

      <div style={{ flex: 1 }} />

      <button
        title="SETTINGS"
        style={{
          width: 48, height: 48,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'transparent', border: '1px solid transparent',
          borderRadius: 6, cursor: 'pointer',
          color: 'var(--text-muted)',
          transition: 'all 0.2s',
        }}
        onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-secondary)'; }}
        onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; }}
      >
        <Settings size={18} />
      </button>
    </nav>
  );
}
