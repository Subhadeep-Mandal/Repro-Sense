# 🛡️ HackONit — Integrated AI Surveillance & Geospatial Intelligence Platform

A complete real-time crime detection and tactical intelligence system combining:
- **CrimeDetector** (Python FastAPI): AI-powered crime detection from live video streams
- **GeoVision** (C++): Geospatial analysis and police deployment optimization
- **ReproSense** (React): Real-time tactical operations dashboard

---

## 📋 Quick Start (30 minutes)

### Prerequisites
- **Python 3.10+** (with pip)
- **Node.js 18+** with npm
- **CMake 3.16+** (for GeoVision)
- **Visual Studio 2022** or compiler with C++17 support (for GeoVision)
- **IP cameras** running Android **IP Webcam app** (for real data)

### 1. Install Dependencies

```bash
# CrimeDetector (Python backend)
cd CrimeDetector
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Optional but recommended — full Re-ID support
pip install git+https://github.com/KaiyangZhou/deep-person-reid.git

# ReproSense (React frontend)
cd ../ReproSense
npm install

# GeoVision (C++ engine) — see "Building GeoVision" section below
cd ../GeoVision
# ... see below
```

### 2. Configure Real Cameras

Edit `CrimeDetector/cameras.json` with your actual IP cameras:

```json
[
  {
    "id": "cam_01",
    "url": "http://192.168.1.101:8080/video",
    "metadata": {
      "location_name": "Front Entrance",
      "latitude": 22.5726,
      "longitude": 88.3639
    }
  },
  {
    "id": "cam_02",
    "url": "http://192.168.1.102:8080/video",
    "metadata": {
      "location_name": "Parking Lot",
      "latitude": 22.5731,
      "longitude": 88.3645
    }
  }
]
```

**Getting IP camera URLs:**
- Install [IP Webcam](https://play.google.com/store/apps/details?id=com.pas.webcam) on Android phones
- Settings: Resolution → 640×480, FPS → 15
- Note the IP address shown in the app (e.g., `http://192.168.1.101:8080/video`)

### 3. Run All Services

**Terminal 1 — CrimeDetector (Port 8000)**
```bash
cd CrimeDetector
source venv/bin/activate  # Windows: venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000
```

Output should show:
```
[INFO] === Surveillance Server starting up ===
[INFO] Loading cameras...
[INFO] Registered camera 'cam_01' at http://...
[INFO] Registered camera 'cam_02' at http://...
[INFO] Loading AI models...
[INFO] All models loaded.
[INFO] === Server ready. Listening on 0.0.0.0:8000 ===
```

**Terminal 2 — GeoVision (Port 9000)** *(optional but recommended)*
```bash
cd GeoVision
./build/geovision
```

Output should show:
```
╔══════════════════════════════════╗
║  GeoVision — C++ Intelligence    ║
╚══════════════════════════════════╝

[main] Loading road network...
[StateManager] Started polling localhost:8000
[StateManager] Suspects: total=3 new=3
```

**Terminal 3 — ReproSense (Port 3000)**
```bash
cd ReproSense
npm start
```

The dashboard will open at **http://localhost:3000**

---

## 🏗️ System Architecture

```
IP Cameras (Android IP Webcam)
    ↓ MJPEG streams on :8080/video
    ↓
┌─────────────────────────────────────────────┐
│  CrimeDetector (FastAPI, Port 8000)         │
│  ├─ YOLOv8 Crime Detection                  │
│  ├─ ByteTrack Vehicle Tracking              │
│  ├─ OSNet Re-ID Embeddings                  │
│  ├─ Multi-camera Suspect Correlation        │
│  └─ REST API + WebSocket streams            │
└──────────────┬──────────────────────────────┘
               ↓ HTTP polling (every 5-60s)
┌──────────────────────────────────────────────┐
│  GeoVision (C++, Port 9000)                  │
│  ├─ Position Estimation                     │
│  ├─ Escape Route Probability (simulated     │
│  │   annealing)                              │
│  ├─ Police Deployment Orders                │
│  └─ Fact Provider HTTP Server               │
└──────────────┬───────────────────────────────┘
               ↓ Real-time WebSocket
┌──────────────────────────────────────────────┐
│  ReproSense (React, Port 3000)               │
│  ├─ Live Incident Dashboard                 │
│  ├─ Map with Hotspots & Patrols             │
│  ├─ Camera Grid View                        │
│  ├─ Analytics & KPIs                        │
│  └─ Real-time Alerts                        │
└──────────────────────────────────────────────┘
   Browser User Interface ← http://localhost:3000
```

---

## 📡 Data Flow With Real Cameras

### 1. **Frame Ingestion** (CrimeDetector)
- Per-camera daemon threads pull MJPEG streams every ~67ms (15 FPS)
- Frames buffered in deques (30 frames max per camera)
- Auto-reconnect on stream failure (3s retry delay)

### 2. **Crime Detection** (CrimeDetector)
- Consumer thread processes frames from all cameras
- YOLOv8 runs crime detection on each frame
- Per-camera cooldown prevents alert spam (default: 10s)
- Crime bboxes cropped and fed to Re-ID model
- Embeddings stored in suspects deque (500 max)

### 3. **Cross-Camera Tracking** (CrimeDetector)
- Per-camera tracking threads (ByteTrack + YOLOv8)
- Re-ID embeddings compared across all cameras
- Cosine similarity ≥ 0.70 = suspect match
- Occurrences recorded (2000 max) with timestamp + camera

### 4. **Geospatial Analysis** (GeoVision, optional)
- Polls CrimeDetector API every 5–60s
- Estimates suspect position radius (speed × elapsed time)
- Computes escape route probabilities
- Finds nearest police stations for intercept
- Sends results to React dashboard

### 5. **Real-Time Dashboard** (ReproSense)
- Connects to CrimeDetector `/occurrences` and `/suspects` APIs
- Or connects to GeoVision for enriched spatial data
- Displays incidents on Leaflet map with confidence scores
- Live camera feeds in spotlight + grid
- Analytics: threat timeline, zone breakdown, KPIs

---

## 🎬 Complete Example Workflow

### Scenario: Multi-Camera Suspect Tracking

**Time T=0:** Suspect vehicle drives past **cam_01** (Front Gate)
- Frame ingested, crime detected (confidence 0.92)
- Suspect cropped & embedded (512-dim vector)
- Incident created: `INC-2001`

**Time T=5s:** Same vehicle caught on **cam_02** (Parking Lot)
- Different frame, same vehicle
- Re-ID embedding compared to suspects
- Cosine similarity: 0.75 ✓ (match!)
- Occurrence created linking both cameras
- Dashboard shows **suspect matched across 2 cameras**

**Time T=10s:** GeoVision analyzes
- Last sighting: cam_02 at 22.5731, 88.3645
- Elapsed time: 5 seconds
- Max speed: 60 km/h
- Reachable radius: ~83 meters
- Finds 3 nearby airports, 2 railway stations
- Computes escape probability: Airport A (45%), Border Crossing (35%), Railway B (20%)
- Orders police deployment to intercept points

**Time T=15s:** Dashboard updates
- Incident details with confidence
- Suspect trajectory across cameras
- Deployment recommendations
- Estimated intercept points on map

---

## 🔌 API Endpoints

### CrimeDetector (Port 8000)

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/health` | GET | Server status + queue depths |
| `/cameras` | GET | List all cameras |
| `/cameras/{id}/frame` | GET | Latest JPEG snapshot |
| `/cameras/{id}/stream` | GET | Live MJPEG stream |
| `/suspects` | GET | Recent detected suspects (newest first) |
| `/suspects?since_timestamp=<f>&limit=<n>` | GET | Suspects after timestamp |
| `/suspects/{suspect_id}` | DELETE | Remove one suspect |
| `/occurrences` | GET | Recent tracking matches |
| `/occurrences?since_timestamp=<f>&limit=<n>` | GET | Occurrences after timestamp |
| `/occurrences/suspect/{suspect_id}` | GET | All occurrences for one suspect |
| `/occurrences/camera/{camera_id}` | GET | All occurrences at one camera |

**API Docs:** http://localhost:8000/docs (interactive Swagger UI)

### GeoVision (Port 9000)

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/positions` | GET | Estimated suspect positions & radii |
| `/escape_probabilities` | GET | Escape route probabilities |
| `/deployments` | GET | Police deployment orders |
| `/embedding_matches` | GET | Cross-suspect embedding pairs |
| `/snapshot` | GET | Full analysis snapshot |

---

## ⚙️ Configuration

### CrimeDetector — `config.py`

| Setting | Default | Purpose |
|---------|---------|---------|
| `CAMERAS_FILE` | `cameras.json` | Camera definitions |
| `CRIME_MODEL_PATH` | `model_weights/crime_detect.pt` | YOLOv8 crime weights |
| `FRAME_WIDTH` | `640` | Expected frame width |
| `FRAME_HEIGHT` | `480` | Expected frame height |
| `TARGET_FPS` | `15` | Ingestor target FPS |
| `DEQUE_MAX_LEN` | `30` | Frame buffer depth (~2s @ 15 FPS) |
| `SUSPECTS_MAX_LEN` | `500` | Suspects memory |
| `OCCURRENCES_MAX_LEN` | `2000` | Occurrences memory |
| `PER_CAMERA_COOLDOWN_SEC` | `10` | Min time between alerts per camera |
| `GEO_BOOST_ENABLED` | `true` | Apply location-based priority |
| `RE_ID_THRESHOLD` | `0.70` | Cosine similarity threshold for matches |

**Edit these values in `CrimeDetector/config.py` and restart the server.**

### ReproSense — `src/utils/mockData.js`

To connect to **real backends** instead of mock data:

```javascript
// Replace mockData functions with real API calls
export async function getGeoVisionData() {
  const response = await fetch('http://localhost:9000/snapshot');
  return await response.json();
}

export async function getCrimeDetectorData() {
  const response = await fetch('http://localhost:8000/occurrences?limit=20');
  return await response.json();
}
```

Then update polling intervals in `src/hooks/useServerData.js`:
```javascript
useGeoVision(5000)       // Poll every 5 seconds
useCrimeDetector(2000)   // Poll every 2 seconds
```

---

## 🚨 Troubleshooting

### CrimeDetector Won't Start

**Error: `Error loading ASGI app. Could not import module "main"`**
```bash
# Make sure you're in the right directory
cd CrimeDetector

# Use the venv Python interpreter
source venv/bin/activate  # or: venv\Scripts\activate on Windows
uvicorn main:app --host 0.0.0.0 --port 8000
```

### Cameras Can't Connect

**Error: `[WinError 10013] Socket access denied` or connection timeouts**

Check camera accessibility:
```bash
# Test if a camera is reachable
curl -v http://192.168.1.101:8080/video

# Check firewall rules
# Windows: Settings → Windows Defender Firewall → Allow an app
# macOS: System Preferences → Security & Privacy → Firewall
# Linux: sudo ufw allow 8080
```

**IP Webcam app issues:**
- ✓ Phone on same network as server
- ✓ App not paused (shows "Recording")
- ✓ Port 8080 not blocked by firewall
- ✓ IPv4 address used (not IPv6)

### No Real Data in Dashboard

**Symptom: Dashboard shows mock data even with cameras connected**

**Solution 1: Verify CrimeDetector is receiving frames**
```bash
# Check /health endpoint
curl http://localhost:8000/health
# Look for "queues": {"cam_01": N, ...} — N should be > 0
```

**Solution 2: Check for crimes in the frame**
```bash
# View detected suspects
curl http://localhost:8000/suspects | jq '.[-3:]'
```

**Solution 3: Ensure dashboard is polling real data**
- Edit `ReproSense/src/utils/mockData.js`
- Replace `getGeoVisionData()` and `getCrimeDetectorData()` with real `fetch()` calls
- Restart: `npm start`

### GeoVision Won't Build

**Error: `Visual Studio 17 2022 could not be found`**

Install **Visual Studio 2022 Community** with:
- C++ workload
- CMake tools
- Windows SDK

Or use MinGW:
```bash
cd GeoVision
cmake -B build -G "MinGW Makefiles"
cmake --build build -j4
```

---

## 📊 Expected Output With Real Cameras

Once cameras are connected and streaming:

### CrimeDetector Logs
```
2026-04-27T21:41:19 [INFO] core.frame_ingestor: [cam_01] Connected. Stream active.
2026-04-27T21:41:35 [INFO] core.consumer: Crime detected on cam_01 @ frame 142 (confidence: 0.94)
2026-04-27T21:41:36 [INFO] core.consumer: Suspect #2001 created (vehicle, 512-dim embedding)
2026-04-27T21:41:52 [INFO] core.tracking_module: [cam_02] Match found: suspect #2001 (cosine=0.76)
2026-04-27T21:41:52 [INFO] core.tracking_module: Occurrence #5001 created (cam_01 → cam_02)
```

### Health Check
```bash
$ curl http://localhost:8000/health
{
  "status": "ok",
  "cameras_registered": 2,
  "suspects_count": 4,           ← Real suspects detected
  "occurrences_count": 12,       ← Real cross-camera matches
  "queues": {
    "cam_01": 15,               ← Frames being processed
    "cam_02": 18
  },
  "cameras_live": {
    "cam_01": true,             ← Connected and streaming
    "cam_02": true
  }
}
```

### Dashboard
- Incidents list updates in real-time
- Suspect faces/vehicles appear in live grid
- Map shows incident locations with confidence badges
- Analytics update with hourly trends

---

## 🔍 Monitoring Real-Time Performance

### Watch Frame Processing Rate
```bash
# Terminal 1: Monitor CrimeDetector logs
cd CrimeDetector
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --log-level debug 2>&1 | grep "frame"
```

### Check Suspect Embedding Quality
```bash
# Get latest suspect with highest confidence
curl http://localhost:8000/suspects | jq '.[0]'
# Output includes: id, confidence, embedding (512-dim vector)
```

### Measure Cross-Camera Match Rate
```bash
# Total occurrences = successful cross-camera matches
curl http://localhost:8000/health | jq '.occurrences_count'
```

---

## 🎯 Next Steps

### Phase 1: Verify Real Data Flow (1–2 hours)
1. ✓ Cameras connected and streaming
2. ✓ CrimeDetector receives frames
3. ✓ Dashboard shows real incidents
4. ✓ Cross-camera matches working

### Phase 2: Integrate Geospatial Analysis (2–4 hours)
1. Build GeoVision
2. Verify GeoVision connects to CrimeDetector
3. Check deployment recommendations
4. Integrate into dashboard

### Phase 3: Fine-Tune Detection (ongoing)
1. Adjust `PER_CAMERA_COOLDOWN_SEC` for your environment
2. Train custom crime detection model if needed
3. Optimize Re-ID threshold based on false positive rate
4. Add custom zones/hotspots in GeoVision

---

## 📚 Project Structure

```
HackONit/
├── README.md                    ← You are here
│
├── CrimeDetector/              ← AI Crime Detection (Python)
│   ├── main.py                 # FastAPI entry point
│   ├── config.py               # All tuneable constants
│   ├── cameras.json            # Camera definitions (EDIT THIS)
│   ├── requirements.txt         # Python dependencies
│   ├── core/
│   │   ├── state.py            # Shared state (deques, locks)
│   │   ├── camera_loader.py    # Parses cameras.json
│   │   ├── frame_ingestor.py   # Per-camera MJPEG pull threads
│   │   ├── consumer.py         # Crime detection loop
│   │   ├── tracking_module.py  # Cross-camera tracking threads
│   │   └── priority_manager.py # Geo-boost + decay
│   ├── models/
│   │   ├── model_manager.py    # YOLOv8 + Re-ID loader
│   │   ├── crime_detector.py   # Crime inference wrapper
│   │   ├── car_tracker.py      # ByteTrack + Re-ID per camera
│   │   └── suspect_matcher.py  # Cosine similarity search
│   ├── routers/
│   │   ├── cameras.py          # /cameras endpoints
│   │   ├── suspects.py         # /suspects endpoints
│   │   └── occurrences.py      # /occurrences endpoints
│   ├── utils/
│   │   ├── geo.py              # Haversine distance
│   │   └── embedding.py        # Serialisation helpers
│   └── ui/                     # Basic HTML dashboard
│       ├── index.html
│       ├── app.js
│       └── style.css
│
├── GeoVision/                  ← Geospatial Intelligence (C++)
│   ├── CMakeLists.txt
│   ├── include/
│   │   ├── VisionEngine/
│   │   ├── StateManager/
│   │   ├── FactProvider/
│   │   └── RoadNetwork/
│   ├── src/
│   │   ├── main.cpp
│   │   ├── VisionEngine/
│   │   ├── StateManager/
│   │   ├── FactProvider/
│   │   └── RoadNetwork/
│   └── tools/
│       ├── edge_extractor.py
│       └── node_extractor.py
│
└── ReproSense/                 ← Tactical Dashboard (React)
    ├── package.json
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── App.js
    │   ├── index.js
    │   ├── components/
    │   │   ├── Dashboard.jsx
    │   │   ├── MapView.jsx
    │   │   ├── CameraPage.jsx
    │   │   ├── IncidentsPanel.jsx
    │   │   ├── Analytics.jsx
    │   │   └── ...
    │   ├── hooks/
    │   │   └── useServerData.js # Real/mock data fetching
    │   └── utils/
    │       └── mockData.js      # Mock data generator
    └── build/                   # Production build
```

---

## 📖 Individual Component READMEs

For detailed information on each component:
- **CrimeDetector:** [CrimeDetector/README.md](CrimeDetector/README.md)
- **GeoVision:** [GeoVision/README.md](GeoVision/README.md)
- **ReproSense:** [ReproSense/README.md](ReproSense/README.md)

---

## 🚀 Production Deployment

### Docker Containers (recommended)

Each component can be containerized:

```bash
# CrimeDetector
cd CrimeDetector
docker build -t crimedetector:latest .
docker run -p 8000:8000 -v $(pwd)/cameras.json:/app/cameras.json crimedetector:latest

# ReproSense (production build)
cd ReproSense
npm run build
docker run -p 3000:3000 -v $(pwd)/build:/app/build nginx:latest
```

### Systemd Services (Linux)

Create `/etc/systemd/system/crimedetector.service`:
```ini
[Unit]
Description=CrimeDetector AI Surveillance Server
After=network.target

[Service]
Type=simple
User=surveillance
WorkingDirectory=/opt/crimedetector
ExecStart=/opt/crimedetector/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable crimedetector
sudo systemctl start crimedetector
sudo systemctl status crimedetector
```

---

## 📞 Support & Issues

### Common Issues Checklist

- [ ] Python 3.10+ installed
- [ ] Node.js 18+ installed
- [ ] Cameras have correct URLs in `cameras.json`
- [ ] Cameras are on same network and port 8080 accessible
- [ ] All 3 services started in separate terminals
- [ ] No port conflicts (8000, 3000, 9000 free)
- [ ] GPU available for faster inference (optional)

### Debug Mode

Enable verbose logging:

**CrimeDetector:**
```bash
# In config.py, set:
LOG_LEVEL = "DEBUG"
```

**ReproSense (browser console):**
```javascript
// In browser console
localStorage.setItem('debug', '*');
// Reload page
```

---

## 📄 License & Attribution

Built for **HackONit**. Uses:
- **YOLOv8** by Ultralytics
- **ByteTrack** by Zhang et al.
- **OSNet** by Zhou et al.
- **Leaflet** by Agafonkin et al.
- **FastAPI** by Tiangolo
- **React** by Meta

---

## 🎓 Architecture Papers & References

- YOLOv8: https://docs.ultralytics.com/
- ByteTrack: https://arxiv.org/abs/2110.06864
- OSNet Re-ID: https://arxiv.org/abs/1905.00953
- Simulated Annealing: https://en.wikipedia.org/wiki/Simulated_annealing

---

**Ready to catch criminals? Let's go! 🚔**

Start with **Terminal 1** and follow the "Run All Services" section above.

Questions? Check the individual component READMEs or debug logs.
