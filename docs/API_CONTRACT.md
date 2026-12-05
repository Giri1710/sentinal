# 

# \# SENTINEL X - API CONTRACT

# 

# \## 1. Application URLs

# 

# \- Backend Base URL: `http://localhost:5000`

# \- Frontend Base URL: `http://localhost:5173`

# 

# \## 2. Health Check

# 

# \*\*Endpoint:\*\* `GET /api/health`

# 

# Checks backend and MongoDB connectivity.

# 

# Successful response:

# 

# ```json

# {

# &#x20; "status": "ok",

# &#x20; "service": "sentinel-x-member1-api",

# &#x20; "database": "connected",

# &#x20; "timestamp": "2026-12-05T13:52:02.843Z"

# }

# ```

# 

# \## 3. Prometheus Metrics

# 

# \*\*Endpoint:\*\* `GET /api/metrics`

# 

# Returns monitoring metrics in Prometheus exposition format.

# 

# Metrics include:

# 

# \- `sentinel\_observed\_cpu\_percent`

# \- `sentinel\_observed\_memory\_percent`

# \- `sentinel\_monitoring\_runs\_total`

# 

# \## 4. Get All Incidents

# 

# \*\*Endpoint:\*\* `GET /api/incidents`

# 

# Returns stored incident records from MongoDB.

# 

# Response structure:

# 

# ```json

# {

# &#x20; "incidents": \[

# &#x20;   {

# &#x20;     "\_id": "MongoDB document ID",

# &#x20;     "incidentId": "INC-001",

# &#x20;     "service": "notification-service",

# &#x20;     "type": "high\_cpu",

# &#x20;     "severity": "high",

# &#x20;     "metrics": {

# &#x20;       "cpu": 92,

# &#x20;       "memory": 76,

# &#x20;       "latencyMs": 1800,

# &#x20;       "availability": 1

# &#x20;     },

# &#x20;     "evidence": \[

# &#x20;       "CPU usage exceeded configured threshold."

# &#x20;     ],

# &#x20;     "rootCause": "Potential high CPU condition.",

# &#x20;     "aiConfidence": 0.35,

# &#x20;     "investigationNotes": "Investigation details",

# &#x20;     "similarIncidentCount": 2,

# &#x20;     "recommendedAction": "restart\_service",

# &#x20;     "target": "notification-service",

# &#x20;     "rationale": "A controlled restart is suggested for policy evaluation.",

# &#x20;     "executionAuthorized": false,

# &#x20;     "status": "investigated",

# &#x20;     "createdAt": "2026-12-05T11:46:31.072Z",

# &#x20;     "updatedAt": "2026-12-05T13:52:18.555Z"

# &#x20;   }

# &#x20; ]

# }

# ```

# 

# \## 5. Run Demo Incident

# 

# \*\*Endpoint:\*\* `POST /api/agents/run-demo`

# 

# Accepts simulated monitoring metrics and processes them through the incident pipeline.

# 

# \### Request body

# 

# ```json

# {

# &#x20; "service": "notification-service",

# &#x20; "cpu": 92,

# &#x20; "memory": 76,

# &#x20; "latencyMs": 1800,

# &#x20; "availability": 1

# }

# ```

# 

# \### Field descriptions

# 

# | Field | Description |

# |---|---|

# | `service` | Name of the monitored service |

# | `cpu` | CPU usage percentage |

# | `memory` | Memory usage percentage |

# | `latencyMs` | Service response latency in milliseconds |

# | `availability` | `1` means available; `0` means unavailable |

# 

# \### Successful response

# 

# ```json

# {

# &#x20; "detected": true,

# &#x20; "duplicate": false,

# &#x20; "snapshot": {

# &#x20;   "service": "notification-service",

# &#x20;   "cpu": 92,

# &#x20;   "memory": 76,

# &#x20;   "latencyMs": 1800,

# &#x20;   "availability": 1,

# &#x20;   "timestamp": "2026-12-05T13:52:17.930Z"

# &#x20; },

# &#x20; "incident": {

# &#x20;   "incidentId": "INC-001",

# &#x20;   "service": "notification-service",

# &#x20;   "type": "high\_cpu",

# &#x20;   "severity": "high",

# &#x20;   "recommendedAction": "restart\_service",

# &#x20;   "executionAuthorized": false,

# &#x20;   "status": "investigated"

# &#x20; }

# }

# ```

# 

# \### Duplicate incident response

# 

# If an active incident already exists for the same service and incident type, the pipeline skips duplicate investigation and returns the existing incident.

# 

# ```json

# {

# &#x20; "detected": true,

# &#x20; "duplicate": true,

# &#x20; "snapshot": {},

# &#x20; "incident": {}

# }

# ```

# 

# \- `duplicate: true` means an existing active incident was found.

# \- `duplicate: false` means a new incident was investigated and saved.

# 

# \### No anomaly response

# 

# If no configured anomaly is detected:

# 

# ```json

# {

# &#x20; "detected": false,

# &#x20; "message": "No configured anomaly detected."

# }

# ```

# 

# \## 6. Actual Monitoring

# 

# \*\*Endpoint:\*\* `POST /api/agents/monitor`

# 

# Collects actual host CPU and memory usage and checks backend health.

# 

# \### Request body

# 

# ```json

# {

# &#x20; "service": "sentinel-api"

# }

# ```

# 

# \### Description

# 

# \- Collects actual host CPU usage.

# \- Collects actual host memory usage.

# \- Checks backend health and measures response latency.

# \- Sends collected metrics through the incident pipeline.

# \- Returns the monitoring snapshot and incident details if an anomaly is detected.

# 

# \## 7. Incident Object - Field Reference

# 

# | Field | Description |

# |---|---|

# | `\_id` | MongoDB document ID |

# | `incidentId` | Unique incident identifier |

# | `service` | Affected service |

# | `type` | Incident category |

# | `severity` | Incident severity |

# | `metrics` | Collected monitoring metrics |

# | `evidence` | Evidence supporting detection |

# | `rootCause` | Investigation result |

# | `aiConfidence` | Investigation confidence |

# | `investigationNotes` | Investigation details or fallback explanation |

# | `similarIncidentCount` | Number of similar historical incidents |

# | `recommendedAction` | Suggested recovery action |

# | `target` | Target service for the action |

# | `rationale` | Reason for the recommendation |

# | `executionAuthorized` | Whether execution is authorized |

# | `status` | Current incident status |

# | `createdAt` | Incident creation timestamp |

# | `updatedAt` | Last update timestamp |

# 

# \## 8. Allowed Recovery Recommendations

# 

# The current Decision Agent supports:

# 

# \- `inspect\_service`

# \- `restart\_service`

# \- `human\_investigation`

# 

# \*\*Important:\*\*

# 

# A recommendation does not mean that recovery execution is authorized.

# 

# The current Decision Agent returns:

# 

# ```json

# {

# &#x20; "executionAuthorized": false

# }

# ```

# 

# Recovery authorization and execution are handled separately.

# 

# \## 9. Incident Processing Workflow

# 

# 1\. Monitoring Agent collects service metrics.

# 2\. Detection Agent checks metrics against configured thresholds.

# 3\. Investigation Agent investigates detected anomalies using Gemini.

# 4\. Historical incident information is retrieved from MongoDB.

# 5\. Decision Agent recommends a recovery action.

# 6\. Incident information is stored in MongoDB.

# 7\. The frontend can retrieve incident information through the API.

# 

# \## 10. Integration Notes

# 

# \- Both developers use the same Express backend.

# \- Backend port: `5000`.

# \- Frontend port: `5173`.

# \- MongoDB stores incident records.

# \- Prometheus collects backend monitoring metrics.

# \- AI recommendations must not directly execute shell commands.

# \- Member 1 is responsible for monitoring, detection, investigation and decision recommendations.

# \- Member 2 is responsible for TrustScore, approval, controlled recovery execution, verification and audit history.

# \- TrustScore, approval, recovery execution, verification and audit APIs will be documented when Member 2 integrates those modules.

# 

# \## 11. Safety and Authorization Rules

# 

# 1\. AI recommendations are suggestions only.

# 2\. Gemini must never directly execute shell commands.

# 3\. Only explicitly allowlisted recovery actions may be considered for execution.

# 4\. Recovery execution must pass the separate risk and authorization checks.

# 5\. Critical actions must follow the human approval or blocking policy.

# 6\. Recovery results must be verified before an incident is marked resolved.

# 7\. Recovery actions and approval decisions must be recorded in the audit history.

# 

