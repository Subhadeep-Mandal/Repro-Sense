# 🛡️ ReproSense — Tactical Intelligence Dashboard

> A real-time geospatial crime detection and surveillance dashboard built for the hackathon. Connects to **GeoVision** (spatial + patrol tracking) and **CrimeDetector** (AI-based incident detection) servers.

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18+ (LTS recommended)
- **npm** v9+ or **yarn**

### 1. Install dependencies

```bash
cd reprosense
npm install
```

### 2. Configure server endpoints (optional)

By default, the app simulates both servers locally. To connect to real servers:

Edit `src/utils/mockData.js` and replace `getGeoVisionData()` and `getCrimeDetectorData()` with actual `fetch()` calls to your server endpoints.

Example for real server integration:
```js
// In src/hooks/useServerData.js
const response = await fetch('http://localhost:5001/api/geovision/data');
const data = await response.json();
```

Expected GeoVision endpoint: `GET /api/geovision/data`  
Expected CrimeDetector endpoint: `GET /api/crimedetector/data`

### 3. Start the app

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🏗️ Build for production

```bash
npm run build
```

Outputs to the `build/` folder. Serve with any static file server:

```bash
npx serve -s build
```

---

## 📐 Project Structure

```
reprosense/
├── public/
│   └── index.html              # App shell with Google Fonts
├── src/
│   ├── index.js                # Entry point
│   ├── index.css               # Global design system (CSS vars, animations)
│   ├── App.js                  # Root component + page router
│   ├── components/
│   │   ├── TopBar.jsx          # Header: server status, clock, quick stats
│   │   ├── Sidebar.jsx         # Navigation rail
│   │   ├── Dashboard.jsx       # Overview page (map + incidents + zones)
│   │   ├── MapView.jsx         # Leaflet map with patrol routes, hotspots, cameras
│   │   ├── CameraPage.jsx      # Live feeds (Zoom-style spotlight + thumbnails)
│   │   ├── IncidentsPanel.jsx  # Sortable/filterable incident list
│   │   ├── Analytics.jsx       # Recharts graphs + KPI cards
│   │   └── AlertToasts.jsx     # Real-time alert notifications
│   ├── hooks/
│   │   └── useServerData.js    # Polling hooks for GeoVision + CrimeDetector
│   └── utils/
│       └── mockData.js         # Server simulation (replace with real API calls)
└── package.json
```

---

## 🗺️ Pages

| Page | Description |
|------|-------------|
| **Overview** | Main dashboard: live map, incident feed, zone status |
| **Geo Map** | Full-screen Leaflet map — patrol routes, hotspot radii, camera coverage, incident pins |
| **Live Feeds** | Spotlight camera (most active) + side panel thumbnails; Grid View modal |
| **Incidents** | Full incident list with severity filter + detail expansion |
| **Analytics** | Hourly timelines, zone breakdown, threat distribution, radar chart |

---

## 🔌 Server API Contract

### GeoVision (Spatial Server)

```json
GET /api/geovision

{
  "agents": [
    { "id": "...", "name": "UNIT-A", "lat": 22.55, "lng": 88.35, "route": "ALPHA", "speed": "42.1", "heading": 180, "status": "PATROLLING" }
  ],
  "hotspots": [
    { "id": "Z1", "name": "Park Street", "lat": 22.55, "lng": 88.35, "threat": "HIGH", "radius": 300, "crowdDensity": 70, "activeUnits": 2 }
  ],
  "coverage": [
    { "id": "cam-1", "lat": 22.55, "lng": 88.36, "radius": 200, "bearing": 45, "fov": 90, "active": true }
  ],
  "routes": [
    { "id": "route-alpha", "name": "ALPHA", "color": "#00e5ff", "points": [[22.55, 88.35], ...] }
  ],
  "timestamp": 1711000000000
}
```

### CrimeDetector (AI Detection Server)

```json
GET /api/crimedetector

{
  "incidents": [
    { "id": "INC-1001", "type": "ASSAULT", "severity": "HIGH", "lat": 22.55, "lng": 88.35, "zone": "Park Street", "confidence": 0.94, "timestamp": 1711000000000, "cameraId": "cam-3", "resolved": false, "description": "..." }
  ],
  "cameraDetections": [
    { "id": "cam-1", "name": "CAM-NORTH-01", "lat": 22.55, "lng": 88.35, "zone": "Park Street", "status": "ONLINE", "personCount": 12, "vehicleCount": 3, "alerts": 1, "lastDetection": "SUSPICIOUS", "confidence": 0.91 }
  ],
  "stats": {
    "totalIncidents24h": 87,
    "resolved": 54,
    "activeAlerts": 8,
    "criticalZones": 1,
    "avgResponseTime": "7.4",
    "detectionAccuracy": "96.2",
    "camerasOnline": 10,
    "totalCameras": 12
  },
  "timestamp": 1711000000000
}
```

---

## ⚙️ Customization

### Polling intervals
In `src/hooks/useServerData.js`:
```js
useGeoVision(2000)       // Poll GeoVision every 2 seconds
useCrimeDetector(3000)   // Poll CrimeDetector every 3 seconds
```

### Map center
In `src/components/MapView.jsx`, change `KOLKATA`:
```js
const KOLKATA = [YOUR_LAT, YOUR_LNG];
```

### Threat colors
In `src/components/MapView.jsx`:
```js
const THREAT_COLORS = { CRITICAL: '#ff1744', HIGH: '#ff6d00', MEDIUM: '#ffd600', LOW: '#00ff88' };
```

---

## 🧑‍💻 Tech Stack

| Library | Use |
|---------|-----|
| React 18 | UI framework |
| Leaflet + react-leaflet | Interactive map |
| Recharts | Analytics charts |
| Lucide React | Icons |
| date-fns | Date utilities |
| Canvas API | Live camera feed simulation |

---

## 👥 Team

Built for hackathon submission. No authentication required — this is a local tactical operations tool.

---

*ReproSense — See everything. Miss nothing.*
