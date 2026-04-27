# API Reference — CrimeDetector & GeoVision

Two servers, two ports, one system.

| Server | Port | Language | Purpose |
|---|---|---|---|
| **CrimeDetector** (FastAPI) | `8000` | Python | Camera feeds, crime detection, suspects, occurrences |
| **GeoVision** (FactProvider) | `9000` | C++ / cpp-httplib | Derived geospatial intelligence |

The React frontend calls **both** servers. The C++ GeoVision server calls CrimeDetector
internally (StateManager) — never the reverse.

---

## Conventions

- All timestamps are **Unix epoch seconds** (float64) unless noted as `_ms` (milliseconds).
- All embeddings are **512-element float arrays**, L2-normalised (cosine similarity ready).
- `suspect_id`, `occurrence_id` — UUID v4 strings.
- `camera_id` — string matching the `id` field in `cameras.json`.
- Pagination: `limit` is clamped to `[1, 1000]`. Default is `100`.
- All JSON responses use `Content-Type: application/json`.
- All CrimeDetector responses include CORS headers (`Access-Control-Allow-Origin: *`).
- All GeoVision responses include CORS headers (`Access-Control-Allow-Origin: *`).
- HTTP errors follow the FastAPI default: `{ "detail": "<message>" }`.

---

# CrimeDetector — FastAPI (port 8000)

Interactive docs: `http://localhost:8000/docs`

---

## Health

### `GET /`

Server liveness check.

**Request:** none

**Response `200`:**
```json
{
  "status": "ok",
  "service": "AI Surveillance Server"
}
```

---

### `GET /health`

Detailed server health including live queue depths for all registered cameras.

**Request:** none

**Response `200`:**
```json
{
  "status": "ok",
  "cameras_registered": 2,
  "suspects_count": 14,
  "occurrences_count": 47,
  "queues": {
    "cam_01": 12,
    "cam_02": 7
  }
}
```

| Field | Type | Description |
|---|---|---|
| `status` | string | Always `"ok"` when the server is up |
| `cameras_registered` | int | Number of cameras loaded from `cameras.json` |
| `suspects_count` | int | Current size of the suspects deque |
| `occurrences_count` | int | Current size of the occurrences deque |
| `queues` | object | Map of `camera_id → current frame buffer depth` (max 30) |

---

## Cameras

### `GET /cameras`

Return all cameras registered from `cameras.json`.

**Request:** none

**Response `200`:** Array of camera objects.
```json
[
  {
    "id": "cam_01",
    "url": "http://192.168.1.101:8080/video",
    "metadata": {
      "location_name": "Main Gate",
      "latitude": 22.5726,
      "longitude": 88.3639
    }
  }
]
```

| Field | Type | Description |
|---|---|---|
| `id` | string | Unique camera identifier |
| `url` | string | IP Webcam MJPEG stream URL |
| `metadata.location_name` | string | Human-readable location name |
| `metadata.latitude` | float | WGS84 latitude |
| `metadata.longitude` | float | WGS84 longitude |

---

### `GET /cameras/{camera_id}/frame`

Return the most recently received frame from a camera as a JPEG image.

**Path parameter:**
- `camera_id` — camera ID string

**Response `200`:** Binary JPEG image.
`Content-Type: image/jpeg`

**Response `204`:** Empty body. Camera is registered but has not received any frames yet
(stream not connected, or connected but no frames pushed).

**Response `404`:**
```json
{ "detail": "Camera 'cam_99' not found." }
```

> Use this endpoint to take a snapshot. For live video, use `/cameras/{id}/stream`.

---

### `GET /cameras/{camera_id}/stream`

Live MJPEG stream from a camera's frame buffer at `TARGET_FPS` (default 15).

**Path parameter:**
- `camera_id` — camera ID string

**Response `200`:**
`Content-Type: multipart/x-mixed-replace; boundary=frame`

Each boundary contains one JPEG frame:
```
--frame
Content-Type: image/jpeg

<binary JPEG data>
```

**Response `404`:** Camera not found.

> Compatible with browser `<img src="...">` tags, VLC, ffmpeg, and OpenCV `VideoCapture`.
> The stream runs indefinitely until the client disconnects.

---

### `DELETE /cameras/{camera_id}/suspect`

Remove all `SuspectEntry` records that were created by this camera's crime detection.
Does not affect suspects added manually via `/suspects/upload` or `/suspects/description`.

**Path parameter:**
- `camera_id` — camera ID string

**Response `200`:**
```json
{
  "camera_id": "cam_01",
  "suspects_removed": 3
}
```

| Field | Type | Description |
|---|---|---|
| `camera_id` | string | The camera ID that was targeted |
| `suspects_removed` | int | Number of suspect entries actually deleted |

**Response `404`:** Camera not found.

---

## Suspects

### `GET /suspects`

Return suspects ordered **newest-first**. Supports delta polling via `since_timestamp`
and result limiting via `limit`.

**Query parameters:**

| Parameter | Type | Required | Default | Description |
|---|---|---|---|---|
| `since_timestamp` | float | No | — | Unix epoch seconds. Return only suspects with `timestamp > this value`. Use the `timestamp` of the most recent item from the previous call for efficient polling. |
| `limit` | int | No | 100 | Max entries to return. Clamped to `[1, 1000]`. |

**Response `200`:** Array of suspect objects, newest-first.
```json
[
  {
    "suspect_id": "0122f78a-4b2c-48c7-8d97-8a7226f0b748",
    "camera_id": "cam_01",
    "car_id": 0,
    "timestamp": 1748001234.56,
    "embedding": [0.0124, -0.0341, 0.0089, "...512 values total..."],
    "source": "crime_detection",
    "description": null
  }
]
```

| Field | Type | Description |
|---|---|---|
| `suspect_id` | string (UUID) | Unique identifier for this suspect entry |
| `camera_id` | string | Camera that triggered crime detection, or `"manual"` |
| `car_id` | int | Synthetic bbox index within the crime frame (`-1` for manual entries) |
| `timestamp` | float | Unix epoch seconds when the suspect was created |
| `embedding` | float[512] | L2-normalised Re-ID embedding vector |
| `source` | string | `"crime_detection"` \| `"manual_upload"` \| `"manual_description"` |
| `description` | string \| null | Free-text description; `null` for auto-detected suspects |

**Polling pattern:**
```
t=0:  GET /suspects                            → items with timestamps [T1, T2, T3]
t=5:  GET /suspects?since_timestamp=T1         → only items newer than T1
t=10: GET /suspects?since_timestamp=<new_max>  → only items since last poll
```

---

### `POST /suspects/upload`

Add a suspect by uploading an image of the vehicle. The server runs the Re-ID model
on the image to compute the 512-d embedding.

**Request:** `multipart/form-data`

| Field | Type | Required | Description |
|---|---|---|---|
| `file` | file | **Yes** | JPEG or PNG image of the suspect vehicle |
| `camera_id` | string | No | Associate with a specific camera ID |
| `description` | string | No | Free-text description of the vehicle |

**Example (curl):**
```bash
curl -X POST http://localhost:8000/suspects/upload \
  -F "file=@red_sedan.jpg" \
  -F "camera_id=cam_01" \
  -F "description=Red sedan, partial plate MH12"
```

**Response `200`:** The created SuspectEntry (same schema as `GET /suspects` items).
```json
{
  "suspect_id": "15b3119f-c128-48c7-8d97-8a7226f0f14d",
  "camera_id": "cam_01",
  "car_id": -1,
  "timestamp": 1748001500.0,
  "embedding": [0.021, -0.011, "..."],
  "source": "manual_upload",
  "description": "Red sedan, partial plate MH12"
}
```

**Response `400`:**
```json
{ "detail": "Could not decode uploaded image." }
```

---

### `POST /suspects/description`

Add a suspect from a text description only. A **zero embedding** is stored —
this entry will not trigger Re-ID matching but is visible in the dashboard and
useful for manual operator notes.

**Request:** `multipart/form-data`

| Field | Type | Required | Description |
|---|---|---|---|
| `description` | string | **Yes** | Text description of the suspect vehicle |
| `camera_id` | string | No | Associate with a specific camera ID |

**Example (curl):**
```bash
curl -X POST http://localhost:8000/suspects/description \
  -F "description=White SUV, tinted windows, last seen near east gate" \
  -F "camera_id=cam_02"
```

**Response `200`:** The created SuspectEntry.
```json
{
  "suspect_id": "a9f2e301-...",
  "camera_id": "cam_02",
  "car_id": -1,
  "timestamp": 1748001600.0,
  "embedding": [0.0, 0.0, "...512 zeros..."],
  "source": "manual_description",
  "description": "White SUV, tinted windows, last seen near east gate"
}
```

> Re-ID matching **will not fire** for description-only suspects because their
> embedding is all zeros. Use `/suspects/upload` for full matching capability.

---

### `DELETE /suspects/{suspect_id}`

Remove a specific suspect by UUID.

**Path parameter:**
- `suspect_id` — UUID string

**Response `200`:**
```json
{
  "suspect_id": "0122f78a-4b2c-48c7-8d97-8a7226f0b748",
  "removed": true
}
```

**Response `404`:**
```json
{ "detail": "Suspect '0122f78a-...' not found." }
```

---

## Occurrences

An occurrence is recorded when the tracking module detects a vehicle on a camera
whose Re-ID embedding matches a suspect with cosine similarity ≥ 0.70.

### `GET /occurrences`

Return occurrences ordered **newest-first**. Supports the same delta-polling pattern
as `/suspects`.

**Query parameters:**

| Parameter | Type | Required | Default | Description |
|---|---|---|---|---|
| `since_timestamp` | float | No | — | Unix epoch seconds. Return only occurrences with `timestamp > this value`. |
| `limit` | int | No | 100 | Max entries to return. Clamped to `[1, 1000]`. |

**Response `200`:** Array of occurrence objects, newest-first.
```json
[
  {
    "occurrence_id": "7c4a9b12-f3e2-4d01-a5b6-0c1d2e3f4a5b",
    "suspect_id": "0122f78a-4b2c-48c7-8d97-8a7226f0b748",
    "camera_id": "cam_02",
    "car_id": 7,
    "embedding": [0.031, -0.018, "...512 values..."],
    "similarity": 0.8841,
    "timestamp": 1748001890.12
  }
]
```

| Field | Type | Description |
|---|---|---|
| `occurrence_id` | string (UUID) | Unique identifier for this sighting |
| `suspect_id` | string (UUID) | The matched suspect's ID |
| `camera_id` | string | Camera that spotted the vehicle |
| `car_id` | int | ByteTrack-assigned track ID for this vehicle in this camera session |
| `embedding` | float[512] | Re-ID embedding of the vehicle at time of sighting |
| `similarity` | float | Cosine similarity score against the matched suspect (0.70–1.00) |
| `timestamp` | float | Unix epoch seconds when the occurrence was recorded |

---

### `GET /occurrences/suspect/{suspect_id}`

Return all occurrences that matched a specific suspect, **oldest-first** (full history,
no pagination).

**Path parameter:**
- `suspect_id` — UUID string

**Response `200`:** Array of occurrence objects (oldest-first).

**Response `200` (no matches):** `[]`

> Use this to trace the full movement history of a specific suspect across all cameras.

---

### `GET /occurrences/camera/{camera_id}`

Return all occurrences recorded by a specific camera, **oldest-first**.

**Path parameter:**
- `camera_id` — camera ID string

**Response `200`:** Array of occurrence objects (oldest-first).

**Response `200` (no matches):** `[]`

> Use this to see what a specific camera has detected over its lifetime.

---

# GeoVision — FactProvider (port 9000)

All endpoints are `GET`. All responses are `application/json` with CORS headers.
Data is refreshed every `VISION_UPDATE_SEC` seconds (default: 8).

---

### `GET /health`

Server liveness check and snapshot freshness indicator.

**Request:** none

**Response `200`:**
```json
{
  "status": "ok",
  "snapshot_age_ms": 2340
}
```

| Field | Type | Description |
|---|---|---|
| `status` | string | Always `"ok"` when the server is accepting requests |
| `snapshot_age_ms` | int | Milliseconds since the last VisionEngine snapshot was pushed. `-1` if no snapshot has been computed yet. Values above ~30000 indicate VisionEngine may be stalled. |

---

### `GET /positions`

Current estimated position bubble for each active suspect. "Active" means the
suspect has an occurrence within the last `MAX_OCCURRENCE_AGE_SEC` seconds (default: 600).

**Request:** none

**Response `200`:** Array of position estimate objects.
```json
[
  {
    "suspect_id": "0122f78a-4b2c-48c7-8d97-8a7226f0b748",
    "center_lat": 22.682602,
    "center_lon": 88.384692,
    "radius_meters": 4444.4,
    "last_seen_ts": 1748001890.12,
    "last_road_node": 18432
  }
]
```

| Field | Type | Description |
|---|---|---|
| `suspect_id` | string (UUID) | Suspect this estimate belongs to |
| `center_lat` | float | Latitude of the camera where the suspect was last seen |
| `center_lon` | float | Longitude of the camera where the suspect was last seen |
| `radius_meters` | float | Maximum distance the suspect could have travelled since `last_seen_ts`, computed as `elapsed_seconds × (80 km/h ÷ 3.6)`. Draw as a circle on the map. |
| `last_seen_ts` | float | Unix epoch seconds of the most recent occurrence |
| `last_road_node` | uint32 | Road graph node index nearest to the last known position |

---

### `GET /escape_probabilities`

Probability distribution over escape targets (airports, railway stations, interstate
crossovers) for each active suspect. Uses a simulated annealing temperature model.

**Request:** none

**Response `200`:** Array sorted by `suspect_id` then `probability` descending.
The **first entry per `suspect_id`** is the highest-probability escape destination.

```json
[
  {
    "suspect_id": "0122f78a-4b2c-48c7-8d97-8a7226f0b748",
    "target": {
      "type": "railway",
      "name": "Howrah Junction",
      "lat": 22.5851,
      "lon": 88.3425,
      "road_node": 7291
    },
    "probability": 0.4312,
    "path": [18432, 18435, 18441, 18502, 7291]
  },
  {
    "suspect_id": "0122f78a-4b2c-48c7-8d97-8a7226f0b748",
    "target": {
      "type": "airport",
      "name": "Netaji Subhas Chandra Bose International Airport",
      "lat": 22.6547,
      "lon": 88.4467,
      "road_node": 21004
    },
    "probability": 0.2891,
    "path": [18432, 18610, 19200, 21004]
  }
]
```

| Field | Type | Description |
|---|---|---|
| `suspect_id` | string (UUID) | Suspect this probability belongs to |
| `target.type` | string | `"airport"` \| `"railway"` \| `"crossover"` |
| `target.name` | string | Human-readable name from CSV |
| `target.lat` | float | Target latitude |
| `target.lon` | float | Target longitude |
| `target.road_node` | uint32 | Nearest road graph node to the target |
| `probability` | float | Softmax probability in [0, 1]. Sum across all targets for a given suspect ≈ 1.0 |
| `path` | uint32[] | Ordered list of road graph node indices from last known position to target. Empty if no path exists. |

**Annealing model:** Temperature `T = INITIAL × DECAY^(10 × (1 - ratio))` where
`ratio = distance_to_target / max_distance_to_any_target`. At high temperature (far
from all targets) the distribution is nearly uniform. As the suspect nears one target
the distribution sharpens toward it.

---

### `GET /deployment_orders`

Police deployment recommendations — one order per active suspect, listing the N
nearest police stations and their road-network routes to the suspect's most probable
escape interception point.

**Request:** none

**Response `200`:** Array of deployment order objects.
```json
[
  {
    "suspect_id": "0122f78a-4b2c-48c7-8d97-8a7226f0b748",
    "intercept_node": 7291,
    "intercept_lat": 22.5851,
    "intercept_lon": 88.3425,
    "units": [
      {
        "station_name": "Howrah Police Station",
        "station_lat": 22.5851,
        "station_lon": 88.3217,
        "station_node": 7100,
        "route": [7100, 7112, 7189, 7220, 7291],
        "route_length_m": 1823.4
      },
      {
        "station_name": "Lalbazar Police HQ",
        "station_lat": 22.5726,
        "station_lon": 88.3494,
        "station_node": 6800,
        "route": [6800, 6890, 7010, 7291],
        "route_length_m": 3102.7
      }
    ]
  }
]
```

| Field | Type | Description |
|---|---|---|
| `suspect_id` | string (UUID) | Suspect for whom this order is issued |
| `intercept_node` | uint32 | Road graph node of the recommended interception point (the suspect's highest-probability escape target's road node) |
| `intercept_lat` | float | Latitude of interception point |
| `intercept_lon` | float | Longitude of interception point |
| `units[].station_name` | string | Police station name from `police.csv` |
| `units[].station_lat` | float | Police station latitude |
| `units[].station_lon` | float | Police station longitude |
| `units[].station_node` | uint32 | Road graph node nearest to the police station |
| `units[].route` | uint32[] | Ordered road graph nodes from station to intercept (shortest path) |
| `units[].route_length_m` | float | Total route length in metres |

Units are sorted nearest-to-farthest. Up to `POLICE_DEPLOY_COUNT` (default: 3) units
are included per order.

---

### `GET /embedding_matches`

Pairs of suspects whose Re-ID embeddings are similar enough (cosine similarity ≥ 0.70)
to be considered the same physical vehicle appearing under different suspect IDs.

**Request:** none

**Response `200`:** Array of match objects.
```json
[
  {
    "suspect_a": "0122f78a-4b2c-48c7-8d97-8a7226f0b748",
    "suspect_b": "d6c50752-9a3b-41c8-b2e1-7f3a8c9d0e1f",
    "similarity": 0.8841
  }
]
```

| Field | Type | Description |
|---|---|---|
| `suspect_a` | string (UUID) | First suspect ID |
| `suspect_b` | string (UUID) | Second suspect ID |
| `similarity` | float | Cosine similarity score in [0.70, 1.00] |

> A match here means two separate suspect entries (possibly from different crime events
> or cameras) likely describe the same vehicle. The frontend should visually link these
> pairs in the dashboard.

---

### `GET /snapshot`

Return the entire `VisionSnapshot` as a single JSON object. Useful for an initial
full load on dashboard startup — one call instead of four.

**Request:** none

**Response `200`:**
```json
{
  "computed_at": 1748001920000,
  "positions": [ /* same as GET /positions */ ],
  "escape_probabilities": [ /* same as GET /escape_probabilities */ ],
  "deployment_orders": [ /* same as GET /deployment_orders */ ],
  "embedding_matches": [ /* same as GET /embedding_matches */ ]
}
```

| Field | Type | Description |
|---|---|---|
| `computed_at` | int64 | Unix milliseconds when VisionEngine finished this computation cycle |
| `positions` | array | See `/positions` |
| `escape_probabilities` | array | See `/escape_probabilities` |
| `deployment_orders` | array | See `/deployment_orders` |
| `embedding_matches` | array | See `/embedding_matches` |

---

## Quick reference — all endpoints

### CrimeDetector (port 8000)

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Server liveness |
| `GET` | `/health` | Detailed status + queue depths |
| `GET` | `/cameras` | List all registered cameras |
| `GET` | `/cameras/{id}/frame` | Latest JPEG snapshot (204 if no frame) |
| `GET` | `/cameras/{id}/stream` | Live MJPEG stream |
| `DELETE` | `/cameras/{id}/suspect` | Remove all suspects from a camera |
| `GET` | `/suspects` | Recent suspects, newest-first (paginated, delta-pollable) |
| `POST` | `/suspects/upload` | Add suspect from image (runs Re-ID) |
| `POST` | `/suspects/description` | Add suspect from text (zero embedding) |
| `DELETE` | `/suspects/{suspect_id}` | Remove a specific suspect |
| `GET` | `/occurrences` | Recent occurrences, newest-first (paginated, delta-pollable) |
| `GET` | `/occurrences/suspect/{suspect_id}` | All occurrences for one suspect |
| `GET` | `/occurrences/camera/{camera_id}` | All occurrences from one camera |

### GeoVision FactProvider (port 9000)

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Server liveness + snapshot age |
| `GET` | `/positions` | Suspect position bubbles (center + radius) |
| `GET` | `/escape_probabilities` | Annealing-weighted escape route probabilities + paths |
| `GET` | `/deployment_orders` | Police deployment assignments + road routes |
| `GET` | `/embedding_matches` | Cross-suspect Re-ID similarity matches |
| `GET` | `/snapshot` | All of the above in one response |
