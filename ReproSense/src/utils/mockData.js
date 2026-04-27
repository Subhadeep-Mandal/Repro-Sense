// utils/mockData.js — Simulates GeoVision + CrimeDetector server responses

const KOLKATA_CENTER = [22.5726, 88.3639];

function rand(min, max) { return Math.random() * (max - min) + min; }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

const ZONES = [
  { id: 'Z1', name: 'Park Street', lat: 22.5550, lng: 88.3510, threat: 'HIGH' },
  { id: 'Z2', name: 'Esplanade', lat: 22.5626, lng: 88.3530, threat: 'CRITICAL' },
  { id: 'Z3', name: 'Salt Lake', lat: 22.5800, lng: 88.4200, threat: 'LOW' },
  { id: 'Z4', name: 'Howrah Bridge', lat: 22.5852, lng: 88.3468, threat: 'MEDIUM' },
  { id: 'Z5', name: 'New Market', lat: 22.5673, lng: 88.3524, threat: 'HIGH' },
  { id: 'Z6', name: 'Victoria Memorial', lat: 22.5448, lng: 88.3426, threat: 'LOW' },
  { id: 'Z7', name: 'Jadavpur', lat: 22.4990, lng: 88.3720, threat: 'MEDIUM' },
  { id: 'Z8', name: 'Dum Dum', lat: 22.6440, lng: 88.3990, threat: 'MEDIUM' },
];

const CAMERA_NAMES = [
  'CAM-NORTH-01', 'CAM-SOUTH-02', 'CAM-EAST-03', 'CAM-WEST-04',
  'CAM-CENTRAL-05', 'CAM-BRIDGE-06', 'CAM-MARKET-07', 'CAM-PORT-08',
  'CAM-STATION-09', 'CAM-AIRPORT-10', 'CAM-HOSPITAL-11', 'CAM-PARK-12',
];

const CRIME_TYPES = ['ASSAULT', 'THEFT', 'VANDALISM', 'SUSPICIOUS', 'CROWD_SURGE', 'WEAPON_DETECTED', 'TRESPASSING', 'VEHICLE_THREAT'];
const SEVERITY = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

let incidentCounter = 1000;
let tickCounter = 0;

// Persistent camera states
export const CAMERAS = CAMERA_NAMES.map((name, i) => {
  const zone = ZONES[i % ZONES.length];
  return {
    id: `cam-${i + 1}`,
    name,
    lat: zone.lat + rand(-0.01, 0.01),
    lng: zone.lng + rand(-0.01, 0.01),
    zone: zone.name,
    status: i < 10 ? 'ONLINE' : pick(['ONLINE', 'DEGRADED']),
    fps: randInt(24, 30),
    resolution: pick(['1080p', '4K', '720p']),
    detected: [],
  };
});

// Patrol paths — realistic road-like segments
export const PATROL_ROUTES = [
  {
    id: 'route-alpha',
    name: 'ALPHA',
    color: '#00e5ff',
    points: [
      [22.5550, 88.3510], [22.5580, 88.3540], [22.5610, 88.3560],
      [22.5640, 88.3580], [22.5670, 88.3600], [22.5700, 88.3580],
      [22.5726, 88.3639], [22.5750, 88.3680],
    ],
  },
  {
    id: 'route-bravo',
    name: 'BRAVO',
    color: '#00ff88',
    points: [
      [22.5852, 88.3468], [22.5820, 88.3490], [22.5800, 88.3520],
      [22.5780, 88.3550], [22.5760, 88.3580], [22.5740, 88.3620],
      [22.5726, 88.3639],
    ],
  },
  {
    id: 'route-charlie',
    name: 'CHARLIE',
    color: '#ff6d00',
    points: [
      [22.5448, 88.3426], [22.5480, 88.3460], [22.5510, 88.3490],
      [22.5540, 88.3520], [22.5570, 88.3550], [22.5600, 88.3580],
      [22.5640, 88.3610], [22.5680, 88.3630], [22.5726, 88.3639],
    ],
  },
];

// GeoVision server response
export function getGeoVisionData() {
  tickCounter++;
  
  // Animate patrol positions along routes
  const agents = PATROL_ROUTES.map((route, i) => {
    const pts = route.points;
    const t = (tickCounter * 0.15 + i * 0.33) % (pts.length - 1);
    const idx = Math.floor(t);
    const frac = t - idx;
    const p1 = pts[idx];
    const p2 = pts[Math.min(idx + 1, pts.length - 1)];
    return {
      id: `agent-${i + 1}`,
      name: `UNIT-${String.fromCharCode(65 + i)}`,
      lat: p1[0] + (p2[0] - p1[0]) * frac,
      lng: p1[1] + (p2[1] - p1[1]) * frac,
      route: route.name,
      speed: rand(20, 60).toFixed(1),
      heading: Math.floor(rand(0, 360)),
      status: pick(['PATROLLING', 'PATROLLING', 'PATROLLING', 'RESPONDING', 'STANDBY']),
    };
  });

  // Hotspot radius zones
  const hotspots = ZONES.map(z => ({
    ...z,
    radius: z.threat === 'CRITICAL' ? rand(400, 600) :
             z.threat === 'HIGH' ? rand(250, 400) :
             z.threat === 'MEDIUM' ? rand(150, 250) : rand(80, 150),
    crowdDensity: z.threat === 'CRITICAL' ? randInt(80, 100) :
                  z.threat === 'HIGH' ? randInt(60, 85) :
                  z.threat === 'MEDIUM' ? randInt(35, 60) : randInt(10, 35),
    activeUnits: z.threat === 'CRITICAL' ? randInt(3, 6) : randInt(0, 3),
  }));

  // Coverage sectors (camera coverage arcs)
  const coverage = CAMERAS.slice(0, 8).map(cam => ({
    id: cam.id,
    lat: cam.lat,
    lng: cam.lng,
    radius: rand(150, 300),
    bearing: rand(0, 360),
    fov: 90,
    active: cam.status === 'ONLINE',
  }));

  return { agents, hotspots, coverage, routes: PATROL_ROUTES, timestamp: Date.now() };
}

// CrimeDetector server response
export function getCrimeDetectorData() {
  const incidents = [];
  // Generate 12–18 recent incidents
  const count = randInt(12, 18);
  for (let i = 0; i < count; i++) {
    const zone = pick(ZONES);
    const sev = zone.threat === 'CRITICAL' ? pick(['HIGH', 'CRITICAL']) :
                zone.threat === 'HIGH' ? pick(['MEDIUM', 'HIGH']) :
                pick(SEVERITY);
    incidents.push({
      id: `INC-${incidentCounter - i}`,
      type: pick(CRIME_TYPES),
      severity: sev,
      lat: zone.lat + rand(-0.008, 0.008),
      lng: zone.lng + rand(-0.008, 0.008),
      zone: zone.name,
      confidence: rand(0.72, 0.99).toFixed(2),
      timestamp: Date.now() - randInt(0, 3600000),
      cameraId: pick(CAMERAS).id,
      resolved: Math.random() > 0.7,
      description: generateDescription(pick(CRIME_TYPES), zone.name),
    });
  }

  // Camera detection data
  const cameraDetections = CAMERAS.map(cam => ({
    ...cam,
    personCount: randInt(0, 45),
    vehicleCount: randInt(0, 12),
    alerts: Math.random() > 0.8 ? randInt(1, 4) : 0,
    lastDetection: pick(CRIME_TYPES),
    confidence: rand(0.70, 0.99).toFixed(2),
    online: cam.status !== 'OFFLINE',
    hasEvent: Math.random() > 0.75,
  }));

  // Stats
  const stats = {
    totalIncidents24h: randInt(45, 120),
    resolved: randInt(30, 80),
    activeAlerts: randInt(3, 18),
    criticalZones: ZONES.filter(z => z.threat === 'CRITICAL').length,
    avgResponseTime: rand(4.2, 12.8).toFixed(1),
    detectionAccuracy: rand(91, 99).toFixed(1),
    camerasOnline: CAMERAS.filter(c => c.status === 'ONLINE').length,
    totalCameras: CAMERAS.length,
  };

  // New incident occasionally
  if (Math.random() > 0.6) {
    incidentCounter++;
  }

  return { incidents, cameraDetections, stats, timestamp: Date.now() };
}

function generateDescription(type, zone) {
  const descs = {
    ASSAULT: [`Physical altercation detected near ${zone}`, `Aggression pattern identified in ${zone} vicinity`],
    THEFT: [`Suspicious grab-and-run in ${zone}`, `Unattended property tampering at ${zone}`],
    VANDALISM: [`Property damage detected in ${zone}`, `Graffiti/destruction activity at ${zone}`],
    SUSPICIOUS: [`Loitering behavior flagged at ${zone}`, `Unidentified individual casing ${zone}`],
    CROWD_SURGE: [`Abnormal crowd density in ${zone}`, `Crowd pressure event detected at ${zone}`],
    WEAPON_DETECTED: [`Object resembling weapon identified near ${zone}`, `Threat object pattern match in ${zone}`],
    TRESPASSING: [`Perimeter breach at ${zone}`, `Unauthorized access detected in ${zone}`],
    VEHICLE_THREAT: [`Erratic vehicle behavior near ${zone}`, `Vehicle blocking incident in ${zone}`],
  };
  return pick(descs[type] || [`Incident detected in ${zone}`]);
}
