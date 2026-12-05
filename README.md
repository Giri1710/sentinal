# SENTINEL X — Member 1: AI & Operations Starter

This is the **Member 1 backend starter**. It provides a shared, predictable foundation for the AI incident-intelligence workstream.

## Fixed team toolchain

- Editor: Visual Studio Code
- Runtime: Node.js 26 LTS (use the same major version on both computers)
- Package manager: npm (comes with Node.js)
- Backend: Express 5
- Monitoring metrics: prom-client (Prometheus scrape endpoint)
- Database: MongoDB / MongoDB Atlas through Mongoose
- AI: Google Gemini through `@google/genai`
- Version control: GitHub

Do not use Node.js Current/Alpha releases. Both developers should use Node 26 LTS and commit `package-lock.json` after the first `npm install`.

## Requirements

1. Install Node.js 26 LTS from https://nodejs.org/
2. Install Visual Studio Code from https://code.visualstudio.com/
3. Install Git from https://git-scm.com/
4. Optional for local monitoring: Docker Desktop from https://www.docker.com/products/docker-desktop/
5. Create a MongoDB Atlas database or run MongoDB locally.
6. Create a Gemini API key from https://aistudio.google.com/apikey

Restart VS Code after installing Node.js.

## Open and run

Open this folder (`sentinel-x-member1`) in VS Code. Open Terminal > New Terminal and run:

```powershell
node --version
npm --version
```

The Node version should start with `v26.`. Then:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Edit `.env` and add your own values. The server starts at http://localhost:5000.

Test these URLs:
- http://localhost:5000/api/health
- http://localhost:5000/api/metrics
- http://localhost:5000/api/incidents

Prometheus metrics are exposed in the standard scrape format at `/api/metrics`.

## Environment variables

- `PORT`: backend port (default 5000)
- `MONGODB_URI`: MongoDB connection string. If omitted, the API runs in demo/in-memory mode.
- `GEMINI_API_KEY`: Gemini key. Without it, the investigation agent returns a clearly marked local fallback result.
- `GEMINI_MODEL`: model name configured by the team (default `gemini-2.5-flash`).
- `CPU_ALERT_THRESHOLD`: CPU percentage threshold for the demo detector (default 80).

Never commit `.env`, API keys, database credentials, or OTPs.

## Demo workflow

Run the server, then in a second terminal:

```powershell
npm run demo:incident
```

This sends a simulated high-CPU incident through:
1. Monitoring Agent
2. Detection Agent
3. Investigation Agent (Gemini if configured)
4. Decision Agent
5. MongoDB persistence (if configured)

The demo does **not** execute shell commands or restart real services. Recovery execution belongs to Member 2 and must be connected through the agreed API contract and allowlisted actions.

## Member 2 integration contract

Member 1's demo endpoint:

`POST /api/agents/run-demo`

Response shape:

```json
{
  "incident": {
    "incidentId": "INC-...",
    "service": "notification-service",
    "type": "high_cpu",
    "severity": "high",
    "metrics": { "cpu": 92, "memory": 75, "latencyMs": 1800 },
    "evidence": ["..."],
    "rootCause": "...",
    "aiConfidence": 0.0,
    "recommendedAction": "restart_service",
    "target": "notification-service",
    "status": "investigated"
  }
}
```

Member 2 should consume the incident and pass `recommendedAction`, `target`, service criticality, dependency information and evidence to its deterministic TrustScore/policy engine. **AI confidence is not the recovery risk score.** Member 1 does not authorize or execute recovery.

Suggested integration ownership:
- Member 1 owns `server.js`, monitoring, detection, investigation, decision and incident model.
- Member 2 adds security middleware/routes and recovery modules to this same backend after agreeing on route names and shared data shape.
- Keep the frontend in a separate `frontend/` folder at the repository root when the two branches are combined.

## Shared version rules (important)

- Both developers install Node.js **26 LTS**, not different major versions.
- Use npm only; do not mix npm, yarn and pnpm.
- Member 1 runs `npm install` first and commits `package-lock.json`.
- Member 2 clones/pulls the repository and runs `npm ci` (after the lockfile is committed).
- Do not independently upgrade packages during the hackathon.
- Use the same `.env.example`; each developer has their own private `.env`.
- Use Git branches and merge small changes frequently.

## Current scope / limitations

This is a runnable starter scaffold, not the completed SENTINEL X product. The monitoring endpoint exports backend process metrics; the demo injects a simulated incident. Full host/container monitoring, real application log ingestion, robust anomaly detection, multi-service dependency graph, production hardening, Member 2's recovery workflow and cloud deployment still need implementation and testing.
