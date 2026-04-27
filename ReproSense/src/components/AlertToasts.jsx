// components/AlertToasts.jsx
import React, { useEffect, useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';

const SEV_COLOR = { CRITICAL: '#ff1744', HIGH: '#ff6d00', MEDIUM: '#ffd600', LOW: '#00ff88' };

export default function AlertToasts({ alerts = [], onDismiss }) {
  const visible = alerts.slice(0, 4);

  return (
    <div style={{
      position: 'fixed', bottom: 20, right: 20, zIndex: 9999,
      display: 'flex', flexDirection: 'column-reverse', gap: 8,
      pointerEvents: 'none',
    }}>
      {visible.map((alert, i) => (
        <Toast key={alert.id + i} alert={alert} onDismiss={() => onDismiss(alert.id)} />
      ))}
    </div>
  );
}

function Toast({ alert, onDismiss }) {
  const [visible, setVisible] = useState(false);
  const c = SEV_COLOR[alert.severity] || '#fff';

  useEffect(() => {
    setTimeout(() => setVisible(true), 50);
    const t = setTimeout(() => { setVisible(false); setTimeout(onDismiss, 300); }, 5000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div style={{
      width: 300,
      background: 'var(--bg-panel2)',
      border: `1px solid ${c}`,
      borderLeft: `4px solid ${c}`,
      borderRadius: 5,
      padding: '10px 12px',
      boxShadow: `0 4px 20px rgba(0,0,0,0.5), 0 0 12px ${c}33`,
      transition: 'all 0.3s ease',
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateX(0)' : 'translateX(20px)',
      pointerEvents: 'auto',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <AlertTriangle size={14} color={c} style={{ flexShrink: 0, marginTop: 1 }} />
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: c, fontWeight: 600 }}>{alert.severity}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-primary)' }}>{alert.type}</span>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>{alert.zone} · {alert.id}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-secondary)', marginTop: 3, lineHeight: 1.4 }}>{alert.description}</div>
        </div>
        <button onClick={onDismiss} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dim)', padding: 0 }}>
          <X size={12} />
        </button>
      </div>
    </div>
  );
}
