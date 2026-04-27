// components/IncidentsPanel.jsx
import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, Clock, Filter, ChevronDown } from 'lucide-react';

const SEV_COLOR = { CRITICAL: '#ff1744', HIGH: '#ff6d00', MEDIUM: '#ffd600', LOW: '#00ff88' };
const TYPE_ICON = { ASSAULT: '⚡', THEFT: '🔓', WEAPON_DETECTED: '⚠', CROWD_SURGE: '👥', SUSPICIOUS: '👁', VANDALISM: '🔨', TRESPASSING: '🚧', VEHICLE_THREAT: '🚗' };

function timeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  return `${Math.floor(diff / 3600000)}h ago`;
}

export default function IncidentsPanel({ incidents = [], compact = false }) {
  const [filter, setFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('time');

  const filters = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'ACTIVE'];

  const filtered = incidents
    .filter(i => {
      if (filter === 'ALL') return true;
      if (filter === 'ACTIVE') return !i.resolved;
      return i.severity === filter;
    })
    .sort((a, b) => {
      if (sortBy === 'time') return b.timestamp - a.timestamp;
      if (sortBy === 'severity') {
        const order = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
        return (order[b.severity] || 0) - (order[a.severity] || 0);
      }
      return 0;
    });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {!compact && (
        <div style={{
          padding: '10px 14px',
          borderBottom: '1px solid var(--border-dim)',
          display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
          background: 'var(--bg-panel)',
        }}>
          <AlertTriangle size={14} color="var(--accent-orange)" />
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--text-primary)', letterSpacing: 1, flex: 1 }}>INCIDENT FEED</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{filtered.length} RECORDS</span>
        </div>
      )}

      {/* Filters */}
      {!compact && (
        <div style={{
          padding: '6px 10px',
          background: 'var(--bg-panel2)',
          borderBottom: '1px solid var(--border-dim)',
          display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap',
        }}>
          {filters.map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '2px 8px',
              fontFamily: 'var(--font-mono)', fontSize: 9,
              background: filter === f ? (SEV_COLOR[f] ? SEV_COLOR[f] + '22' : 'rgba(0,229,255,0.15)') : 'transparent',
              color: filter === f ? (SEV_COLOR[f] || 'var(--accent-cyan)') : 'var(--text-muted)',
              border: `1px solid ${filter === f ? (SEV_COLOR[f] || 'var(--accent-cyan)') : 'var(--border-dim)'}`,
              borderRadius: 3, cursor: 'pointer',
              letterSpacing: 0.5,
            }}>{f}</button>
          ))}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
            <button onClick={() => setSortBy(sortBy === 'time' ? 'severity' : 'time')} style={{
              padding: '2px 8px', fontFamily: 'var(--font-mono)', fontSize: 9,
              background: 'transparent', color: 'var(--text-muted)',
              border: '1px solid var(--border-dim)', borderRadius: 3, cursor: 'pointer',
            }}>SORT: {sortBy.toUpperCase()}</button>
          </div>
        </div>
      )}

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.map((inc, idx) => (
          <IncidentRow key={inc.id} inc={inc} compact={compact} delay={idx * 20} />
        ))}
        {filtered.length === 0 && (
          <div style={{ padding: 24, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
            NO INCIDENTS MATCHING FILTER
          </div>
        )}
      </div>
    </div>
  );
}

function IncidentRow({ inc, compact, delay }) {
  const c = SEV_COLOR[inc.severity] || '#fff';
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      onClick={() => !compact && setExpanded(e => !e)}
      style={{
        padding: compact ? '6px 10px' : '8px 14px',
        borderBottom: '1px solid var(--border-dim)',
        cursor: compact ? 'default' : 'pointer',
        background: inc.severity === 'CRITICAL' && !inc.resolved ? 'rgba(255,23,68,0.04)' : 'transparent',
        transition: 'background 0.15s',
        animation: `fade-in-up 0.3s ease ${delay}ms both`,
      }}
      onMouseEnter={e => { if (!compact) e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
      onMouseLeave={e => { if (!compact) e.currentTarget.style.background = inc.severity === 'CRITICAL' && !inc.resolved ? 'rgba(255,23,68,0.04)' : 'transparent'; }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        {/* Severity indicator */}
        <div style={{
          width: compact ? 3 : 4, alignSelf: 'stretch', flexShrink: 0,
          background: c,
          borderRadius: 2,
          boxShadow: inc.resolved ? 'none' : `0 0 6px ${c}`,
          opacity: inc.resolved ? 0.35 : 1,
        }} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: compact ? 9 : 10, color: c, fontWeight: 600, letterSpacing: 0.5 }}>{inc.severity}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: compact ? 9 : 10, color: 'var(--text-primary)', letterSpacing: 0.5 }}>{TYPE_ICON[inc.type]} {inc.type}</span>
            <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>{timeAgo(inc.timestamp)}</span>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>
            {inc.zone} · {inc.id}
            {!compact && <span style={{ marginLeft: 8 }}>CONF: {(inc.confidence * 100).toFixed(0)}%</span>}
          </div>

          {expanded && !compact && (
            <div style={{ marginTop: 6, padding: '6px 8px', background: 'var(--bg-elevated)', borderRadius: 3, borderLeft: `2px solid ${c}` }}>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{inc.description}</p>
              <div style={{ marginTop: 4, display: 'flex', gap: 12 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>CAM: {inc.cameraId?.toUpperCase()}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: inc.resolved ? 'var(--accent-green)' : 'var(--accent-orange)' }}>
                  {inc.resolved ? '✓ RESOLVED' : '⚡ ACTIVE'}
                </span>
              </div>
            </div>
          )}
        </div>

        {!compact && (
          <ChevronDown size={12} color="var(--text-dim)" style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }} />
        )}
      </div>
    </div>
  );
}
