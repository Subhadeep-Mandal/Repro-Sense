// components/MapView.jsx
import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, ZoomIn, ZoomOut, Crosshair } from 'lucide-react';

const THREAT_COLORS = {
  CRITICAL: '#ff1744',
  HIGH: '#ff6d00',
  MEDIUM: '#ffd600',
  LOW: '#00ff88',
};

const KOLKATA = [22.5726, 88.3639];

export default function MapView({ geoData, crimeData, compact = false }) {
  const mapRef = useRef(null);
  const leafletRef = useRef(null);
  const layersRef = useRef({ agents: [], hotspots: [], coverage: [], routes: [], incidents: [] });
  const [mapLayer, setMapLayer] = useState('tactical');
  const [showLayers, setShowLayers] = useState({ hotspots: true, routes: true, coverage: true, incidents: true, agents: true });

  const TILE_LAYERS = {
    tactical: {
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; CartoDB',
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri',
    },
    terrain: {
      url: 'https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png',
      attribution: '&copy; CartoDB',
    },
  };

  // Init map
  useEffect(() => {
    if (leafletRef.current) return;
    const map = L.map(mapRef.current, {
      center: KOLKATA,
      zoom: compact ? 13 : 13,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer(TILE_LAYERS.tactical.url, {
      attribution: TILE_LAYERS.tactical.attribution,
      maxZoom: 19,
    }).addTo(map);

    // Custom zoom control
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Grid overlay
    addGridOverlay(map);

    leafletRef.current = map;
    return () => { map.remove(); leafletRef.current = null; };
    // eslint-disable-next-line
  }, []);

  // Update map layer
  useEffect(() => {
    const map = leafletRef.current;
    if (!map) return;
    map.eachLayer(l => { if (l instanceof L.TileLayer) map.removeLayer(l); });
    const cfg = TILE_LAYERS[mapLayer];
    L.tileLayer(cfg.url, { attribution: cfg.attribution, maxZoom: 19 }).addTo(map);
    // eslint-disable-next-line
  }, [mapLayer]);

  // Render GeoVision data
  useEffect(() => {
    const map = leafletRef.current;
    if (!map || !geoData) return;
    const layers = layersRef.current;

    // Clear previous layers
    layers.agents.forEach(l => map.removeLayer(l));
    layers.routes.forEach(l => map.removeLayer(l));
    layers.coverage.forEach(l => map.removeLayer(l));
    layers.agents = []; layers.routes = []; layers.coverage = [];

    // Routes
    if (showLayers.routes) {
      geoData.routes.forEach(route => {
        const line = L.polyline(route.points, {
          color: route.color,
          weight: 2.5,
          opacity: 0.85,
          dashArray: '8 4',
        }).addTo(map);
        line.bindPopup(`<div style="font-family:monospace;font-size:11px;color:#00e5ff">ROUTE ${route.name}</div>`);

        // Animated dot on route
        layers.routes.push(line);
      });
    }

    // Coverage sectors
    if (showLayers.coverage) {
      geoData.coverage.forEach(cam => {
        if (!cam.active) return;
        const c = L.circle([cam.lat, cam.lng], {
          radius: cam.radius,
          color: '#00e5ff',
          fillColor: '#00e5ff',
          fillOpacity: 0.04,
          weight: 1,
          opacity: 0.3,
          dashArray: '3 6',
        }).addTo(map);
        layers.coverage.push(c);
      });
    }

    // Agents (patrol units)
    if (showLayers.agents) {
      geoData.agents.forEach(agent => {
        const statusColor = agent.status === 'RESPONDING' ? '#ff1744' : agent.status === 'STANDBY' ? '#ffd600' : '#00ff88';
        const icon = L.divIcon({
          html: `<div style="
            width:20px;height:20px;
            border-radius:50%;
            background:${statusColor}22;
            border:2px solid ${statusColor};
            box-shadow:0 0 12px ${statusColor}88;
            display:flex;align-items:center;justify-content:center;
            font-size:8px;font-weight:bold;color:${statusColor};
            font-family:monospace;
          ">▲</div>`,
          className: '',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });
        const m = L.marker([agent.lat, agent.lng], { icon }).addTo(map);
        m.bindPopup(`
          <div style="font-family:monospace;font-size:11px;min-width:160px">
            <div style="color:#00e5ff;font-weight:bold;margin-bottom:4px">${agent.name}</div>
            <div style="color:#7ab3d4">ROUTE: <span style="color:#fff">${agent.route}</span></div>
            <div style="color:#7ab3d4">STATUS: <span style="color:${statusColor}">${agent.status}</span></div>
            <div style="color:#7ab3d4">SPEED: <span style="color:#fff">${agent.speed} km/h</span></div>
            <div style="color:#7ab3d4">HEADING: <span style="color:#fff">${agent.heading}°</span></div>
          </div>
        `);
        layers.agents.push(m);
      });
    }
  }, [geoData, showLayers]);

  // Render CrimeDetector data
  useEffect(() => {
    const map = leafletRef.current;
    if (!map || !crimeData) return;
    const layers = layersRef.current;

    layers.hotspots.forEach(l => map.removeLayer(l));
    layers.incidents.forEach(l => map.removeLayer(l));
    layers.hotspots = []; layers.incidents = [];

    // Hotspot zones
    if (showLayers.hotspots && crimeData.stats) {
      // Re-use hotspot data from geo
    }

    // Incidents
    if (showLayers.incidents) {
      crimeData.incidents.forEach(inc => {
        const color = THREAT_COLORS[inc.severity] || '#ffffff';
        const icon = L.divIcon({
          html: `<div style="
            width:${inc.severity === 'CRITICAL' ? 16 : 12}px;
            height:${inc.severity === 'CRITICAL' ? 16 : 12}px;
            background:${color};
            border-radius:${inc.severity === 'CRITICAL' ? '2px' : '50%'};
            box-shadow:0 0 10px ${color};
            opacity:${inc.resolved ? 0.3 : 0.9};
            transform:${inc.severity === 'CRITICAL' ? 'rotate(45deg)' : 'none'};
          "></div>`,
          className: '',
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        const m = L.marker([inc.lat, inc.lng], { icon }).addTo(map);
        m.bindPopup(`
          <div style="font-family:monospace;font-size:11px;min-width:200px">
            <div style="color:${color};font-weight:bold;margin-bottom:4px">${inc.id} — ${inc.type}</div>
            <div style="color:#7ab3d4">ZONE: <span style="color:#fff">${inc.zone}</span></div>
            <div style="color:#7ab3d4">SEVERITY: <span style="color:${color}">${inc.severity}</span></div>
            <div style="color:#7ab3d4">CONFIDENCE: <span style="color:#fff">${(inc.confidence * 100).toFixed(0)}%</span></div>
            <div style="color:#7ab3d4;margin-top:4px;font-size:10px">${inc.description}</div>
            <div style="color:${inc.resolved ? '#00ff88' : '#ff6d00'};margin-top:4px">${inc.resolved ? '✓ RESOLVED' : '⚡ ACTIVE'}</div>
          </div>
        `);
        layers.incidents.push(m);
      });
    }
  }, [crimeData, showLayers]);

  // Render hotspots from geoData
  useEffect(() => {
    const map = leafletRef.current;
    if (!map || !geoData) return;
    const layers = layersRef.current;
    layers.hotspots.forEach(l => map.removeLayer(l));
    layers.hotspots = [];

    if (showLayers.hotspots) {
      geoData.hotspots.forEach(zone => {
        const color = THREAT_COLORS[zone.threat];
        const c = L.circle([zone.lat, zone.lng], {
          radius: zone.radius,
          color,
          fillColor: color,
          fillOpacity: zone.threat === 'CRITICAL' ? 0.15 : zone.threat === 'HIGH' ? 0.1 : 0.05,
          weight: zone.threat === 'CRITICAL' ? 2 : 1,
          opacity: zone.threat === 'CRITICAL' ? 0.9 : 0.6,
        }).addTo(map);
        c.bindPopup(`
          <div style="font-family:monospace;font-size:11px;min-width:160px">
            <div style="color:${color};font-weight:bold;margin-bottom:4px">${zone.name}</div>
            <div style="color:#7ab3d4">THREAT: <span style="color:${color}">${zone.threat}</span></div>
            <div style="color:#7ab3d4">CROWD: <span style="color:#fff">${zone.crowdDensity}%</span></div>
            <div style="color:#7ab3d4">UNITS: <span style="color:#fff">${zone.activeUnits}</span></div>
          </div>
        `);
        layers.hotspots.push(c);
      });
    }
  }, [geoData, showLayers]);

  const recenter = () => { if (leafletRef.current) leafletRef.current.setView(KOLKATA, 13); };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />

      {/* Map controls overlay */}
      {!compact && (
        <>
          {/* Layer toggles */}
          <div style={{
            position: 'absolute', top: 12, left: 12, zIndex: 1000,
            background: 'rgba(5,10,20,0.92)',
            border: '1px solid var(--border-mid)',
            borderRadius: 6, padding: 10, display: 'flex', flexDirection: 'column', gap: 6,
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: 1, marginBottom: 4 }}>LAYERS</div>
            {Object.entries(showLayers).map(([key, val]) => (
              <LayerToggle key={key} label={key.toUpperCase()} active={val} onChange={() => setShowLayers(p => ({ ...p, [key]: !p[key] }))} />
            ))}
          </div>

          {/* Tile layer switcher */}
          <div style={{
            position: 'absolute', top: 12, right: 12, zIndex: 1000,
            background: 'rgba(5,10,20,0.92)',
            border: '1px solid var(--border-mid)',
            borderRadius: 6, padding: 8, display: 'flex', gap: 6,
          }}>
            {['tactical', 'satellite', 'terrain'].map(l => (
              <button key={l} onClick={() => setMapLayer(l)} style={{
                padding: '3px 8px',
                fontFamily: 'var(--font-mono)', fontSize: 9,
                background: mapLayer === l ? 'var(--accent-cyan)' : 'transparent',
                color: mapLayer === l ? '#000' : 'var(--text-muted)',
                border: `1px solid ${mapLayer === l ? 'var(--accent-cyan)' : 'var(--border-dim)'}`,
                borderRadius: 3, cursor: 'pointer',
                letterSpacing: 1,
              }}>{l.toUpperCase()}</button>
            ))}
          </div>

          {/* Recenter */}
          <button onClick={recenter} style={{
            position: 'absolute', bottom: 80, right: 12, zIndex: 1000,
            width: 32, height: 32,
            background: 'rgba(5,10,20,0.92)',
            border: '1px solid var(--border-mid)',
            borderRadius: 4, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--text-secondary)',
          }}>
            <Crosshair size={14} />
          </button>

          {/* Legend */}
          <div style={{
            position: 'absolute', bottom: 12, left: 12, zIndex: 1000,
            background: 'rgba(5,10,20,0.92)',
            border: '1px solid var(--border-dim)',
            borderRadius: 6, padding: '8px 12px',
            display: 'flex', gap: 12, alignItems: 'center',
          }}>
            {Object.entries(THREAT_COLORS).map(([level, color]) => (
              <div key={level} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: `0 0 6px ${color}` }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: 0.5 }}>{level}</span>
              </div>
            ))}
            <div style={{ width: 1, height: 16, background: 'var(--border-dim)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 16, height: 2, background: 'var(--accent-cyan)', opacity: 0.8 }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>PATROL</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'transparent', border: '1px dashed #00e5ff', opacity: 0.8 }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>COVERAGE</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function LayerToggle({ label, active, onChange }) {
  const colors = {
    HOTSPOTS: 'var(--accent-red)',
    ROUTES: 'var(--accent-cyan)',
    COVERAGE: 'var(--accent-cyan-dim)',
    INCIDENTS: 'var(--accent-orange)',
    AGENTS: 'var(--accent-green)',
  };
  const c = colors[label] || 'var(--accent-cyan)';
  return (
    <button onClick={onChange} style={{
      display: 'flex', alignItems: 'center', gap: 6,
      background: 'none', border: 'none', cursor: 'pointer', padding: 0,
    }}>
      <div style={{
        width: 10, height: 10, borderRadius: 2,
        background: active ? c : 'transparent',
        border: `1px solid ${c}`,
        boxShadow: active ? `0 0 6px ${c}` : 'none',
        transition: 'all 0.15s',
      }} />
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: active ? 'var(--text-secondary)' : 'var(--text-dim)', letterSpacing: 0.5 }}>{label}</span>
    </button>
  );
}

function addGridOverlay(map) {
  // Tactical grid overlay using SVG pane
  const gridPane = map.createPane('gridPane');
  gridPane.style.zIndex = 200;
  gridPane.style.pointerEvents = 'none';
}
