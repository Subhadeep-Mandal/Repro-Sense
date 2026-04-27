// components/CameraPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Grid, Maximize2, X, AlertTriangle, Eye, Wifi, WifiOff, ExternalLink } from 'lucide-react';

const SEVERITY_COLOR = { CRITICAL: '#ff1744', HIGH: '#ff6d00', MEDIUM: '#ffd600', LOW: '#00ff88' };
const EVENT_LABEL_COLOR = { ASSAULT: '#ff1744', THEFT: '#ff6d00', WEAPON_DETECTED: '#ff1744', CROWD_SURGE: '#ffd600', SUSPICIOUS: '#ffd600', VANDALISM: '#7c4dff', TRESPASSING: '#00e5ff', VEHICLE_THREAT: '#ff6d00' };

// Canvas-based fake camera feed renderer
function CameraCanvas({ cam, width, height, active }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const frameRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const draw = () => {
      frameRef.current++;
      const f = frameRef.current;

      // Background scene
      ctx.fillStyle = '#030d1a';
      ctx.fillRect(0, 0, width, height);

      if (!cam.online) {
        // Offline pattern
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, width, height);
        for (let i = 0; i < width; i += 8) {
          for (let j = 0; j < height; j += 8) {
            if ((i + j) % 16 === 0) {
              ctx.fillStyle = '#111';
              ctx.fillRect(i, j, 4, 4);
            }
          }
        }
        ctx.fillStyle = '#333';
        ctx.font = `${Math.max(10, width * 0.08)}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('NO SIGNAL', width / 2, height / 2);
        ctx.font = `${Math.max(8, width * 0.05)}px monospace`;
        ctx.fillText(cam.name, width / 2, height / 2 + 20);
        return;
      }

      // Animated dark city scene
      const seed = cam.id.charCodeAt(cam.id.length - 1);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.6);
      sky.addColorStop(0, '#020810');
      sky.addColorStop(1, '#0a1520');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height * 0.6);

      // Ground
      ctx.fillStyle = '#080f18';
      ctx.fillRect(0, height * 0.6, width, height * 0.4);

      // Buildings silhouette
      ctx.fillStyle = '#0d1d2e';
      const bCount = 6 + (seed % 4);
      for (let i = 0; i < bCount; i++) {
        const bx = (i / bCount) * width * 1.2 - width * 0.1;
        const bw = (width / bCount) * (0.6 + (seed * i % 5) * 0.1);
        const bh = height * (0.2 + (seed * (i + 1) % 10) * 0.025);
        const by = height * 0.6 - bh;
        ctx.fillRect(bx, by, bw, bh);

        // Windows
        ctx.fillStyle = '#1a3550';
        const wCols = Math.floor(bw / 10);
        const wRows = Math.floor(bh / 14);
        for (let r = 0; r < wRows; r++) {
          for (let c = 0; c < wCols; c++) {
            if (Math.sin(seed * r * 7 + c * 13 + f * 0.005) > 0.2) {
              ctx.fillStyle = Math.random() > 0.998 ? '#ffd600' : '#1a3550';
              ctx.fillRect(bx + c * 10 + 2, by + r * 14 + 3, 6, 8);
            }
          }
        }
        ctx.fillStyle = '#0d1d2e';
      }

      // Road
      ctx.fillStyle = '#0c1824';
      ctx.fillRect(0, height * 0.7, width, height * 0.3);
      // Road lines
      ctx.strokeStyle = '#ffd60033';
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.moveTo(0, height * 0.78);
      ctx.lineTo(width, height * 0.78);
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving people blobs
      if (cam.personCount > 0) {
        const pCount = Math.min(cam.personCount, active ? 8 : 4);
        for (let i = 0; i < pCount; i++) {
          const px = ((f * (0.3 + i * 0.1) + i * 47 + seed * 3) % (width * 1.2)) - width * 0.1;
          const py = height * (0.72 + (seed * i % 5) * 0.04);
          ctx.fillStyle = '#aaccdd';
          ctx.beginPath();
          ctx.ellipse(px, py, 3, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px, py - 9, 4, 0, Math.PI * 2);
          ctx.fill();

          // Bounding box for detected persons
          if (active && cam.alerts > 0 && i < cam.alerts) {
            ctx.strokeStyle = '#ff1744';
            ctx.lineWidth = 1;
            ctx.strokeRect(px - 8, py - 20, 16, 22);
            ctx.fillStyle = '#ff1744';
            ctx.font = '7px monospace';
            ctx.fillText('PERSON', px - 12, py - 22);
          } else if (active) {
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth = 0.5;
            ctx.strokeRect(px - 8, py - 20, 16, 22);
          }
        }
      }

      // Vehicle
      if (cam.vehicleCount > 0) {
        const vx = ((f * 0.8 + seed * 23) % (width * 1.4)) - width * 0.2;
        ctx.fillStyle = '#1a3060';
        ctx.fillRect(vx, height * 0.71, 28, 12);
        ctx.fillRect(vx + 4, height * 0.68, 18, 8);
        // Headlights
        ctx.fillStyle = '#ffffaa44';
        ctx.fillRect(vx + 24, height * 0.72, 6, 4);
        if (active) {
          ctx.strokeStyle = '#ffd600';
          ctx.lineWidth = 1;
          ctx.strokeRect(vx - 2, height * 0.67, 34, 18);
          ctx.fillStyle = '#ffd600';
          ctx.font = '7px monospace';
          ctx.fillText('VEHICLE', vx, height * 0.66);
        }
      }

      // Scan lines (CRT effect)
      for (let y = 0; y < height; y += 3) {
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.fillRect(0, y, width, 1);
      }

      // Alert overlay
      if (cam.alerts > 0 && Math.floor(f / 15) % 2 === 0) {
        ctx.strokeStyle = '#ff1744';
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, width - 4, height - 4);
        ctx.fillStyle = 'rgba(255,23,68,0.08)';
        ctx.fillRect(0, 0, width, height);
      }

      // Timestamp
      if (active) {
        ctx.fillStyle = '#00ff8888';
        ctx.font = '9px monospace';
        ctx.textAlign = 'left';
        const d = new Date();
        ctx.fillText(`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`, 6, height - 6);
        ctx.textAlign = 'right';
        ctx.fillText(`${cam.name}`, width - 6, height - 6);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [cam, width, height, active]);

  return <canvas ref={canvasRef} width={width} height={height} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />;
}

export default function CameraPage({ crimeData }) {
  const cameras = crimeData?.cameraDetections ?? [];
  const [spotlightId, setSpotlightId] = useState(null);
  const [gridOpen, setGridOpen] = useState(false);

  // Auto-spotlight: camera with most alerts
  useEffect(() => {
    if (!cameras.length) return;
    const withAlerts = cameras.filter(c => c.alerts > 0 && c.online);
    if (withAlerts.length > 0) {
      const top = withAlerts.reduce((a, b) => a.alerts > b.alerts ? a : b);
      setSpotlightId(top.id);
    } else if (!spotlightId) {
      setSpotlightId(cameras[0]?.id);
    }
  // eslint-disable-next-line
  }, [cameras]);

  const spotlight = cameras.find(c => c.id === spotlightId) ?? cameras[0];
  const thumbs = cameras.filter(c => c.id !== spotlight?.id);

  if (!cameras.length) {
    return <LoadingScreen label="CONNECTING TO CAMERA FEEDS..." />;
  }

  return (
    <div style={{ display: 'flex', height: '100%', background: 'var(--bg-void)', gap: 0, position: 'relative', overflow: 'hidden' }}>

      {/* Grid overlay modal */}
      {gridOpen && (
        <GridModal cameras={cameras} onClose={() => setGridOpen(false)} onSelect={id => { setSpotlightId(id); setGridOpen(false); }} />
      )}

      {/* Main spotlight */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Spotlight header */}
        <div style={{
          padding: '8px 14px',
          background: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-dim)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: spotlight?.alerts > 0 ? 'var(--accent-red)' : 'var(--accent-green)', animation: 'pulse-glow 2s infinite', boxShadow: spotlight?.alerts > 0 ? 'var(--glow-red)' : 'var(--glow-green)' }} />
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 13, color: 'var(--accent-cyan)', letterSpacing: 2 }}>{spotlight?.name ?? 'NO FEED'}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{spotlight?.zone}</span>
          {spotlight?.alerts > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 8px', background: 'rgba(255,23,68,0.15)', border: '1px solid var(--accent-red)', borderRadius: 3 }}>
              <AlertTriangle size={10} color="var(--accent-red)" />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-red)' }}>{spotlight.alerts} ALERT{spotlight.alerts !== 1 ? 'S' : ''} — {spotlight.lastDetection}</span>
            </div>
          )}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
            <StatChip label="PERSONS" value={spotlight?.personCount ?? 0} color="var(--accent-cyan)" />
            <StatChip label="VEHICLES" value={spotlight?.vehicleCount ?? 0} color="var(--accent-yellow)" />
            <StatChip label="CONF" value={spotlight ? `${(spotlight.confidence * 100).toFixed(0)}%` : '-'} color="var(--accent-green)" />
            <button onClick={() => setGridOpen(true)} style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '4px 10px',
              background: 'rgba(0,229,255,0.1)', border: '1px solid var(--accent-cyan)',
              borderRadius: 4, cursor: 'pointer', color: 'var(--accent-cyan)',
              fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1,
            }}>
              <Grid size={12} /> GRID VIEW
            </button>
          </div>
        </div>

        {/* Spotlight feed */}
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#000' }}>
          {spotlight && <CameraCanvas cam={spotlight} width={960} height={540} active={true} />}

          {/* Overlay HUD */}
          <div style={{ position: 'absolute', top: 10, left: 10, pointerEvents: 'none' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--accent-cyan)', opacity: 0.7, letterSpacing: 2 }}>LIVE ● REC</div>
          </div>
          <div style={{ position: 'absolute', top: 10, right: 10, pointerEvents: 'none', textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-green)', opacity: 0.8 }}>{spotlight?.resolution}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', opacity: 0.8 }}>{spotlight?.fps} FPS</div>
          </div>

          {/* Corner brackets */}
          {['TL', 'TR', 'BL', 'BR'].map(pos => (
            <CornerBracket key={pos} pos={pos} hasAlert={spotlight?.alerts > 0} />
          ))}
        </div>
      </div>

      {/* Thumbnail strip */}
      <div style={{
        width: 200,
        background: 'var(--bg-panel)',
        borderLeft: '1px solid var(--border-dim)',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
      }}>
        <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-dim)', fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: 2 }}>
          ALL FEEDS ({cameras.length})
        </div>
        {cameras.map(cam => (
          <ThumbFeed
            key={cam.id}
            cam={cam}
            isActive={cam.id === spotlightId}
            onClick={() => setSpotlightId(cam.id)}
          />
        ))}
      </div>
    </div>
  );
}

function ThumbFeed({ cam, isActive, onClick }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', flexDirection: 'column',
      padding: 0,
      background: isActive ? 'rgba(0,229,255,0.08)' : 'transparent',
      border: 'none',
      borderBottom: '1px solid var(--border-dim)',
      borderLeft: isActive ? '2px solid var(--accent-cyan)' : '2px solid transparent',
      cursor: 'pointer',
      textAlign: 'left',
      transition: 'all 0.15s',
    }}>
      {/* Thumb canvas */}
      <div style={{ width: '100%', height: 90, position: 'relative', overflow: 'hidden', background: '#000' }}>
        <CameraCanvas cam={cam} width={200} height={90} active={false} />
        {!cam.online && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <WifiOff size={14} color="#666" />
          </div>
        )}
        {cam.alerts > 0 && (
          <div style={{ position: 'absolute', top: 4, right: 4, background: 'var(--accent-red)', borderRadius: 2, padding: '1px 4px', fontFamily: 'var(--font-mono)', fontSize: 9, color: '#fff', fontWeight: 700 }}>
            {cam.alerts}
          </div>
        )}
        <div style={{ position: 'absolute', bottom: 4, left: 4, width: 6, height: 6, borderRadius: '50%', background: cam.online ? 'var(--accent-green)' : '#555', boxShadow: cam.online ? 'var(--glow-green)' : 'none' }} />
      </div>
      {/* Info */}
      <div style={{ padding: '5px 8px' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: isActive ? 'var(--accent-cyan)' : 'var(--text-secondary)', letterSpacing: 0.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cam.name}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--text-muted)', marginTop: 2 }}>{cam.zone} • {cam.personCount}P {cam.vehicleCount}V</div>
      </div>
    </button>
  );
}

function CornerBracket({ pos, hasAlert }) {
  const color = hasAlert ? 'var(--accent-red)' : 'var(--accent-cyan)';
  const size = 20;
  const style = {
    position: 'absolute',
    width: size, height: size,
    pointerEvents: 'none',
  };
  const borderStyle = `2px solid ${color}`;
  const positions = {
    TL: { top: 8, left: 8, borderTop: borderStyle, borderLeft: borderStyle },
    TR: { top: 8, right: 8, borderTop: borderStyle, borderRight: borderStyle },
    BL: { bottom: 8, left: 8, borderBottom: borderStyle, borderLeft: borderStyle },
    BR: { bottom: 8, right: 8, borderBottom: borderStyle, borderRight: borderStyle },
  };
  return <div style={{ ...style, ...positions[pos] }} />;
}

function StatChip({ label, value, color }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <span style={{ fontFamily: 'var(--font-display)', fontSize: 13, color, fontWeight: 700 }}>{value}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--text-muted)', letterSpacing: 0.5 }}>{label}</span>
    </div>
  );
}

function GridModal({ cameras, onClose, onSelect }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 200,
      background: 'rgba(2,5,10,0.97)',
      backdropFilter: 'blur(4px)',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{
        padding: '12px 20px',
        borderBottom: '1px solid var(--border-mid)',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <Grid size={16} color="var(--accent-cyan)" />
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--accent-cyan)', letterSpacing: 2 }}>ALL CAMERA FEEDS — GRID VIEW</span>
        <div style={{ flex: 1 }} />
        <button onClick={onClose} style={{ background: 'none', border: '1px solid var(--border-mid)', borderRadius: 4, cursor: 'pointer', padding: '4px 10px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-mono)', fontSize: 10 }}>
          <X size={12} /> CLOSE
        </button>
      </div>
      <div style={{
        flex: 1, overflowY: 'auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: 8, padding: 12,
      }}>
        {cameras.map(cam => (
          <div key={cam.id} onClick={() => onSelect(cam.id)} style={{
            background: 'var(--bg-panel)',
            border: `1px solid ${cam.alerts > 0 ? 'var(--accent-red)' : 'var(--border-dim)'}`,
            borderRadius: 6, overflow: 'hidden', cursor: 'pointer',
            transition: 'border-color 0.2s',
            boxShadow: cam.alerts > 0 ? 'var(--glow-red)' : 'none',
          }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent-cyan)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = cam.alerts > 0 ? 'var(--accent-red)' : 'var(--border-dim)'}
          >
            <div style={{ height: 140, position: 'relative', background: '#000', overflow: 'hidden' }}>
              <CameraCanvas cam={cam} width={280} height={140} active={cam.alerts > 0} />
              {cam.alerts > 0 && (
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '4px 6px', background: 'rgba(255,23,68,0.85)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <AlertTriangle size={10} color="#fff" />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#fff', fontWeight: 700 }}>{cam.lastDetection} DETECTED</span>
                </div>
              )}
            </div>
            <div style={{ padding: '6px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-primary)', letterSpacing: 0.5 }}>{cam.name}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--text-muted)', marginTop: 1 }}>{cam.zone}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: cam.online ? 'var(--accent-green)' : 'var(--accent-red)' }}>{cam.online ? 'ONLINE' : 'OFFLINE'}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--text-muted)' }}>{cam.personCount}P · {cam.vehicleCount}V</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LoadingScreen({ label }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <div style={{ width: 40, height: 40, border: '2px solid var(--border-dim)', borderTop: '2px solid var(--accent-cyan)', borderRadius: '50%', animation: 'rotate-ring 1s linear infinite' }} />
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', letterSpacing: 2 }}>{label}</div>
    </div>
  );
}
