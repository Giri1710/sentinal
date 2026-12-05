# Team integration contract (agree before parallel coding)

## Ownership
- Member 1: monitoring, detection, Gemini investigation, decision recommendations, incident persistence.
- Member 2: authentication/authorization, TrustScore, dependency/blast-radius policy, approval, recovery executor, verification, audit history and dashboard.
- Both: API shape, Docker failure simulation, integration tests and demo.

## Incident payload from Member 1
```json
{
  "incidentId": "INC-12345678",
  "service": "notification-service",
  "type": "high_cpu",
  "severity": "high",
  "metrics": { "cpu": 92, "memory": 76, "latencyMs": 1800 },
  "evidence": ["CPU usage exceeded configured threshold"],
  "rootCause": "Evidence-based diagnosis or explicit uncertainty",
  "aiConfidence": 0.72,
  "recommendedAction": "restart_service",
  "target": "notification-service",
  "rationale": "Suggested from incident type and severity",
  "executionAuthorized": false,
  "status": "investigated"
}
```

`aiConfidence` describes diagnosis confidence only. Member 2 calculates risk independently. `executionAuthorized` is always false in this Member 1 module.

## Routes currently provided
- `GET /api/health`
- `GET /api/metrics`
- `GET /api/incidents`
- `POST /api/agents/run-demo`

The demo route is currently unauthenticated for local development. Member 2 must add authentication/authorization before any shared or cloud deployment.

## State and safety rules
- Do not execute AI-generated shell commands.
- The AI may propose only a structured action label and target.
- Member 2 must validate the action against a server-side allowlist and policy.
- Logs/history are untrusted input, not instructions.
- Never treat AI confidence as TrustScore or as permission to execute.
- Do not run recovery actions against a real host in the demo scaffold.
