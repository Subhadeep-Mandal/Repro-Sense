// components/Analytics.jsx
import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts';

const COLORS = ['#ff1744', '#ff6d00', '#ffd600', '#00ff88', '#00e5ff', '#7c4dff', '#1de9b6', '#ff4081'];

function generateHourlyData() {
  return Array.from({ length: 24 }, (_, i) => ({
    hour: `${String(i).padStart(2, '0')}:00`,
    incidents: Math.floor(Math.random() * 15 + 2),
    resolved: Math.floor(Math.random() * 12 + 1),
    alerts: Math.floor(Math.random() * 8),
  }));
}

function generateZoneData(incidents = []) {
  const zones = {};
  incidents.forEach(inc => {
    zones[inc.zone] = (zones[inc.zone] || 0) + 1;
  });
  return Object.entries(zones).map(([name, count]) => ({ name: name.split(' ')[0], count })).sort((a, b) => b.count - a.count).slice(0, 8);
}

function generateTypeData(incidents = []) {
  const types = {};
  incidents.forEach(inc => { types[inc.type] = (types[inc.type] || 0) + 1; });
  return Object.entries(types).map(([name, value]) => ({ name, value }));
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-panel2)', border: '1px solid var(--border-mid)', borderRadius: 4, padding: '6px 10px' }}>
      <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: p.color || p.fill }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

export default function Analytics({ crimeData }) {
  const [hourlyData] = useState(generateHourlyData);
  const stats = crimeData?.stats;
  const incidents = crimeData?.incidents ?? [];

  const zoneData = generateZoneData(incidents);
  const typeData = generateTypeData(incidents);

  const radarData = [
    { subject: 'DETECTION', A: parseFloat(stats?.detectionAccuracy ?? 90) },
    { subject: 'COVERAGE', A: stats ? (stats.camerasOnline / stats.totalCameras) * 100 : 80 },
    { subject: 'RESPONSE', A: stats ? Math.max(0, 100 - parseFloat(stats.avgResponseTime) * 6) : 70 },
    { subject: 'RESOLUTION', A: stats ? (stats.resolved / stats.totalIncidents24h) * 100 : 65 },
    { subject: 'UPTIME', A: 94 },
    { subject: 'ACCURACY', A: parseFloat(stats?.detectionAccuracy ?? 92) - 2 },
  ];

  return (
    <div style={{ height: '100%', overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
        <KpiCard label="INCIDENTS / 24H" value={stats?.totalIncidents24h ?? '--'} sub="vs 89 yesterday" color="var(--accent-orange)" trend="up" />
        <KpiCard label="RESOLVED" value={stats?.resolved ?? '--'} sub={`${stats ? Math.round(stats.resolved/stats.totalIncidents24h*100) : '--'}% rate`} color="var(--accent-green)" trend="up" />
        <KpiCard label="AVG RESPONSE" value={stats ? `${stats.avgResponseTime}m` : '--'} sub="target: 8.0m" color="var(--accent-cyan)" trend="down" />
        <KpiCard label="DETECTION ACC." value={stats ? `${stats.detectionAccuracy}%` : '--'} sub="AI confidence" color="var(--accent-purple)" trend="up" />
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
        <ChartPanel title="INCIDENT TIMELINE — 24H">
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={hourlyData}>
              <defs>
                <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff6d00" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ff6d00" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="resGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00ff88" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00ff88" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="2 4" stroke="#1a3050" vertical={false} />
              <XAxis dataKey="hour" tick={{ fill: '#3a6080', fontSize: 8, fontFamily: 'Share Tech Mono' }} tickLine={false} interval={3} />
              <YAxis tick={{ fill: '#3a6080', fontSize: 8, fontFamily: 'Share Tech Mono' }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="incidents" stroke="#ff6d00" fill="url(#incGrad)" strokeWidth={2} name="INCIDENTS" />
              <Area type="monotone" dataKey="resolved" stroke="#00ff88" fill="url(#resGrad)" strokeWidth={2} name="RESOLVED" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="THREAT DISTRIBUTION">
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={typeData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={2}>
                {typeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="var(--bg-panel2)" strokeWidth={1} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>

      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <ChartPanel title="INCIDENTS BY ZONE">
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={zoneData} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="#1a3050" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#3a6080', fontSize: 8, fontFamily: 'Share Tech Mono' }} tickLine={false} axisLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fill: '#7ab3d4', fontSize: 8, fontFamily: 'Share Tech Mono' }} tickLine={false} axisLine={false} width={60} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="INCIDENTS" radius={[0, 2, 2, 0]}>
                {zoneData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="SYSTEM PERFORMANCE RADAR">
          <ResponsiveContainer width="100%" height={150}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#1a3050" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#3a6080', fontSize: 8, fontFamily: 'Share Tech Mono' }} />
              <Radar name="METRICS" dataKey="A" stroke="var(--accent-cyan)" fill="var(--accent-cyan)" fillOpacity={0.15} strokeWidth={1.5} />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>

      {/* Alert hourly bars */}
      <ChartPanel title="ALERT VOLUME — HOURLY">
        <ResponsiveContainer width="100%" height={100}>
          <BarChart data={hourlyData}>
            <CartesianGrid strokeDasharray="2 4" stroke="#1a3050" vertical={false} />
            <XAxis dataKey="hour" tick={{ fill: '#3a6080', fontSize: 8, fontFamily: 'Share Tech Mono' }} tickLine={false} interval={3} />
            <YAxis tick={{ fill: '#3a6080', fontSize: 8, fontFamily: 'Share Tech Mono' }} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="alerts" name="ALERTS" fill="#ff1744" opacity={0.8} radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>
    </div>
  );
}

function ChartPanel({ title, children }) {
  return (
    <div style={{
      background: 'var(--bg-panel)',
      border: '1px solid var(--border-dim)',
      borderRadius: 6, padding: '10px 12px',
    }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: 1.5, marginBottom: 10 }}>{title}</div>
      {children}
    </div>
  );
}

function KpiCard({ label, value, sub, color, trend }) {
  return (
    <div style={{
      background: 'var(--bg-panel)',
      border: '1px solid var(--border-dim)',
      borderTop: `2px solid ${color}`,
      borderRadius: 6, padding: '10px 14px',
    }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: 1, marginBottom: 6 }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color, fontWeight: 700, lineHeight: 1 }}>{value}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-dim)', marginTop: 4 }}>
        <span style={{ color: trend === 'up' ? 'var(--accent-green)' : 'var(--accent-red)', marginRight: 4 }}>{trend === 'up' ? '▲' : '▼'}</span>{sub}
      </div>
    </div>
  );
}
