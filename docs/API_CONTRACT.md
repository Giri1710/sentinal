# SENTINEL X - API CONTRACT

## Backend
Base URL: http://localhost:5000

## Frontend
Base URL: http://localhost:5173

## Health
GET /api/health

## Metrics
GET /api/metrics

## Incidents
GET /api/incidents

## Run Demo Incident
POST /api/agents/run-demo

## Incident Object

{
  "incidentId": "INC-001",
  "service": "notification-service",
  "type": "high_cpu",
  "severity": "high",
  "metrics": {
    "cpu": 92,
    "memory": 76,
    "latencyMs": 1800
  },
  "evidence": [],
  "rootCause": null,
  "aiConfidence": null,
  "recommendedAction": null,
  "target": null,
  "status": "detected"
}