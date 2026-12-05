
# SENTINEL X - API CONTRACT

## 1. Application URLs

Backend Base URL: http://localhost:5000

Frontend Base URL: http://localhost:5173

## 2. Health Check

### GET /api/health

Checks backend and MongoDB connectivity.

Successful response:

{
  "status": "ok",
  "service": "sentinel-x-member1-api",
  "database": "connected",
  "timestamp": "2026-12-05T13:52:02.843Z"
}

## 3. Prometheus Metrics

### GET /api/metrics

Returns monitoring metrics in Prometheus exposition format.

Metrics include:

- sentinel_observed_cpu_percent
- sentinel_observed_memory_percent
- sentinel_monitoring_runs_total

## 4. Get All Incidents

### GET /api/incidents

Returns stored incident records from MongoDB.

Response structure:

{
  "incidents": [
    {
      "_id": "MongoDB document ID",
      "incidentId": "INC-001",
      "service": "notification-service",
      "type": "high_cpu",
      "severity": "high",
      "metrics": {
        "cpu": 92,
        "memory": 76,
        "latencyMs": 1800,
        "availability": 1
      },
      "evidence": [
        "CPU usage exceeded configured threshold."
      ],
      "rootCause": "Potential high CPU condition.",
      "aiConfidence": 0.35,
      "investigationNotes": "Investigation details",
      "similarIncidentCount": 2,
      "recommendedAction": "restart_service",
      "target": "notification-service",
      "rationale": "A controlled restart is suggested for policy evaluation.",
      "executionAuthorized": false,
      "status": "investigated",
      "createdAt": "2026-12-05T11:46:31.072Z",
      "updatedAt": "2026-12-05T13:52:18.555Z"
    }
  ]
}

## 5. Run Demo Incident

### POST /api/agents/run-demo

Accepts simulated monitoring metrics and processes them through the incident pipeline.

Request body:

{
  "service": "notification-service",
  "cpu": 92,
  "memory": 76,
  "latencyMs": 1800,
  "availability": 1
}

Field descriptions:

- service: Name of the monitored service.
- cpu: CPU usage percentage.
- memory: Memory usage percentage.
- latencyMs: Service response latency in milliseconds.
- availability: 1 means available; 0 means unavailable.

Response structure:

{
  "detected": true,
  "snapshot": {
    "service": "notification-service",
    "cpu": 92,
    "memory": 76,
    "latencyMs": 1800,
    "availability": 1,
    "timestamp": "2026-12-05T13:52:17.930Z"
  },
  "incident": {
    "incidentId": "INC-001",
    "service": "notification-service",
    "type": "high_cpu",
    "severity": "high",
    "recommendedAction": "restart_service",
    "executionAuthorized": false,
    "status": "investigated"
  }
}

If no configured anomaly is detected, the response contains:

{
  "detected": false,
  "message": "No configured anomaly detected."
}

## 6. Incident Object - Field Reference

| Field | Description |
|---|---|
| _id | MongoDB document ID |
| incidentId | Unique incident identifier |
| service | Affected service |
| type | Incident category |
| severity | Incident severity |
| metrics | Collected monitoring metrics |
| evidence | Evidence supporting detection |
| rootCause | Investigation result |
| aiConfidence | Investigation confidence |
| investigationNotes | Investigation details or fallback explanation |
| similarIncidentCount | Number of similar historical incidents |
| recommendedAction | Suggested recovery action |
| target | Target service for the action |
| rationale | Reason for the recommendation |
| executionAuthorized | Whether execution is authorized |
| status | Current incident status |
| createdAt | Incident creation timestamp |
| updatedAt | Last update timestamp |

## 7. Allowed Recovery Recommendations

The current Decision Agent supports:

- inspect_service
- restart_service
- human_investigation

IMPORTANT:
A recommendation does not mean that recovery execution is authorized.
The current Decision Agent returns executionAuthorized: false.
Recovery authorization and execution are handled separately.

## 8. Incident Processing Workflow

1. Monitoring Agent collects service metrics.
2. Detection Agent checks metrics against configured thresholds.
3. Investigation Agent investigates detected anomalies using Gemini.
4. Historical incident information is retrieved.
5. Decision Agent recommends a recovery action.
6. Incident information is stored in MongoDB.
7. The frontend can retrieve incident information through the API.

## 9. Integration Notes

- Both developers use the same Express backend.
- Backend port: 5000.
- Frontend port: 5173.
- MongoDB stores incident records.
- Prometheus collects backend monitoring metrics.
- AI recommendations must not directly execute shell commands.
- TrustScore, approval, recovery execution, verification and audit APIs will be documented when Member 2 integrates those modules.
