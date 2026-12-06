
import React, { useState, useEffect, useCallback } from 'react';

const API =
  import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [token, setToken] = useState(
    localStorage.getItem('sentinelToken') || ''
  );

  const [user, setUser] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState('');
  const [result, setResult] = useState(null);

  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  async function apiRequest(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    };

    let response;

    try {
      response = await fetch(`${API}${endpoint}`, {
        ...options,
        headers
      });
    } catch {
      throw new Error(
        'Cannot connect to backend. Check whether server is running on port 5000.'
      );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  }

  const logout = useCallback(() => {
    localStorage.removeItem('sentinelToken');

    setToken('');
    setUser(null);
    setIncidents([]);
    setAuditLogs([]);
    setSelectedIncidentId('');
    setResult(null);
    setMessage('Logged out successfully');
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!token) return;

    setLoadingDashboard(true);

    try {
      const [meResult, incidentResult, auditResult] =
        await Promise.allSettled([
          apiRequest('/api/auth/me'),
          apiRequest('/api/incidents'),
          apiRequest('/api/recovery/audit')
        ]);

      if (meResult.status === 'rejected') {
        throw meResult.reason;
      }

      if (incidentResult.status === 'rejected') {
        throw incidentResult.reason;
      }

      const incidentList =
        incidentResult.value.incidents || [];

      setUser(meResult.value.user);
      setIncidents(incidentList);

      setSelectedIncidentId((previous) => {
        if (
          previous &&
          incidentList.some(
            (incident) => incident.incidentId === previous
          )
        ) {
          return previous;
        }

        return incidentList[0]?.incidentId || '';
      });

      if (auditResult.status === 'fulfilled') {
        setAuditLogs(auditResult.value.logs || []);
        setMessage('Dashboard data loaded successfully');
      } else {
        setAuditLogs([]);
        setMessage(
          'Dashboard loaded. Recovery audit is unavailable.'
        );
      }
    } catch (error) {
      setMessage(error.message);

      if (
        error.message.toLowerCase().includes('token') ||
        error.message.toLowerCase().includes('authentication')
      ) {
        logout();
      }
    } finally {
      setLoadingDashboard(false);
    }
  }, [token, logout]);

  useEffect(() => {
    if (token) {
      loadDashboard();
    }
  }, [token, loadDashboard]);

  async function login(event) {
    event.preventDefault();

    setBusy(true);
    setMessage('');

    try {
      const response = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      localStorage.setItem('sentinelToken', data.token);

      setUser(data.user);
      setToken(data.token);
      setPassword('');
      setMessage('Login successful');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const selectedIncident = incidents.find(
    (incident) =>
      incident.incidentId === selectedIncidentId
  ) || null;

  function selectIncident(incident) {
    setSelectedIncidentId(incident.incidentId);
    setResult(null);
    setMessage(`Selected ${incident.incidentId}`);
  }

  async function evaluateSelectedIncident() {
    if (!selectedIncident) {
      setMessage('Select an incident first.');
      return;
    }

    setBusy(true);
    setMessage('');
    setResult(null);

    try {
      const data = await apiRequest('/api/recovery/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          incidentId: selectedIncident.incidentId
        })
      });

      setResult(data);
      setMessage('Incident risk evaluation completed');

      await loadDashboard();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const risk = result?.risk || null;
  const blast = result?.blast || null;

  const displayIncident =
    result?.incident || selectedIncident;

  const factors = risk?.factors ||
    displayIncident?.riskFactors || null;

  const verification =
    displayIncident?.verification || null;

  const execution =
    displayIncident?.executionResult || null;

  function decisionColor(decision) {
    if (
      decision === 'AUTO_EXECUTE' ||
      decision === 'completed'
    ) return '#22c55e';

    if (
      decision === 'BLOCK' ||
      decision === 'failed'
    ) return '#ef4444';

    if (
      decision === 'HUMAN_APPROVAL' ||
      decision === 'GUARDED_AUTO'
    ) return '#f59e0b';

    return 'inherit';
  }

  function Detail({ label, value }) {
    return (
      <div className="detail-item">
        <small>{label}</small>
        <strong>{value ?? 'N/A'}</strong>
      </div>
    );
  }

  return (
    <main className="shell">

      {/* HEADER */}

      <header className="topbar">
        <div>
          <div className="eyebrow">
            AUTONOMOUS INFRASTRUCTURE DEFENCE
          </div>

          <h1>
            SENTINEL <span>X</span>
          </h1>
        </div>

        <div className="status">
          <i></i>
          SECURITY & RECOVERY
        </div>
      </header>

      {!token ? (

        /* LOGIN PAGE */

        <section className="panel login">
          <p className="eyebrow">SECURE ACCESS</p>

          <h2>Sign in to command centre</h2>

          <form onSubmit={login}>
            <label>
              Email
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>

            <button type="submit" disabled={busy}>
              {busy ? 'Please wait...' : 'Sign in'}
            </button>
          </form>

          <p className="hint">
            Login using your registered Engineer or Admin account.
          </p>
        </section>

      ) : (

        /* DASHBOARD */

        <>

          {/* WELCOME */}

          <section className="welcome">
            <div>
              <p className="eyebrow">CONTROL PLANE</p>

              <h2>Recovery Intelligence Dashboard</h2>

              <p>
                Monitor incidents, evaluate risk and manage
                controlled infrastructure recovery.
              </p>

              {user && (
                <p>
                  Welcome, <strong>{user.name}</strong>
                  {' '}({user.role})
                </p>
              )}
            </div>

            <div>
              <button
                className="secondary"
                onClick={loadDashboard}
                disabled={loadingDashboard}
              >
                {loadingDashboard ? 'Refreshing...' : 'Refresh'}
              </button>

              <button
                className="secondary"
                onClick={logout}
              >
                Sign out
              </button>
            </div>
          </section>

          {/* METRICS */}

          <section className="metrics">
            <article className="metric">
              <small>TOTAL INCIDENTS</small>
              <strong>{incidents.length}</strong>
              <span>Recorded incidents</span>
            </article>

            <article className="metric">
              <small>AUDIT RECORDS</small>
              <strong>{auditLogs.length}</strong>
              <span>Security activity records</span>
            </article>

            <article className="metric">
              <small>USER ROLE</small>
              <strong>{user?.role || 'User'}</strong>
              <span>Authenticated access</span>
            </article>
          </section>

          {/* INCIDENT EVALUATION */}

          <section className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">TRUST ENGINE</p>
                <h2>Incident Evaluation</h2>
              </div>

              <button
                onClick={evaluateSelectedIncident}
                disabled={busy || !selectedIncident}
              >
                {busy ? 'Evaluating...' : 'Evaluate Selected Incident'}
              </button>
            </div>

            <p className="hint">
              Select a recorded incident and evaluate its
              risk using the backend TrustScore engine.
            </p>

            {selectedIncident && (
              <div className="selected-banner">
                <small>SELECTED INCIDENT</small>
                <h3>{selectedIncident.incidentId}</h3>
                <p>
                  {selectedIncident.service} ·{' '}
                  {selectedIncident.severity}
                </p>
              </div>
            )}

            {!selectedIncident && (
              <p className="hint">
                No incident is available for evaluation.
              </p>
            )}

            {result && (
              <div className="result">

                <div className="score">
                  <small>TRUST SCORE</small>

                  <strong>
                    {risk?.riskScore ?? 'N/A'}
                  </strong>

                  <span>
                    {risk?.riskLevel || 'Unknown'} risk
                  </span>
                </div>

                <div>
                  <small>POLICY DECISION</small>

                  <h3
                    style={{
                      color: decisionColor(risk?.decision)
                    }}
                  >
                    {risk?.decision || 'N/A'}
                  </h3>

                  <p>
                    {risk?.approvalRequired
                      ? 'Human approval required'
                      : risk?.blocked
                        ? 'Recovery action blocked'
                        : 'Policy evaluation complete'}
                  </p>
                </div>

                <div>
                  <small>INCIDENT</small>
                  <h3>
                    {result.incident?.incidentId || 'N/A'}
                  </h3>
                  <p>
                    {result.incident?.recommendedAction || 'N/A'}
                  </p>
                </div>
              </div>
            )}

          </section>

          {/* SELECTED INCIDENT INTELLIGENCE */}

          <section className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">RECOVERY INTELLIGENCE</p>
                <h2>Evaluation Details</h2>
              </div>
            </div>

            {!displayIncident ? (
              <p className="hint">
                Select an incident from Incident History to
                inspect its recovery intelligence.
              </p>
            ) : (
              <>
                <div className="detail-grid">
                  <Detail
                    label="INCIDENT ID"
                    value={displayIncident.incidentId}
                  />

                  <Detail
                    label="SERVICE"
                    value={displayIncident.service}
                  />

                  <Detail
                    label="SEVERITY"
                    value={displayIncident.severity}
                  />

                  <Detail
                    label="RECOMMENDED ACTION"
                    value={displayIncident.recommendedAction}
                  />

                  <Detail
                    label="TARGET"
                    value={displayIncident.target}
                  />

                  <Detail
                    label="TRUST SCORE"
                    value={risk?.riskScore ?? displayIncident.riskScore}
                  />

                  <Detail
                    label="RISK LEVEL"
                    value={risk?.riskLevel ?? displayIncident.riskLevel}
                  />

                  <Detail
                    label="POLICY DECISION"
                    value={risk?.decision ?? displayIncident.decision}
                  />

                  <Detail
                    label="APPROVAL REQUIRED"
                    value={
                      (risk?.approvalRequired ??
                        displayIncident.approvalRequired)
                        ? 'Yes'
                        : 'No'
                    }
                  />

                  <Detail
                    label="EXECUTION AUTHORIZED"
                    value={
                      displayIncident.executionAuthorized
                        ? 'Yes'
                        : 'No'
                    }
                  />

                  <Detail
                    label="RECOVERY STATUS"
                    value={displayIncident.recoveryStatus}
                  />

                  <Detail
                    label="APPROVAL STATUS"
                    value={displayIncident.approvalStatus}
                  />
                </div>

                <div className="subsection">
                  <h3>TrustScore Risk Factors</h3>

                  {factors ? (
                    <div className="detail-grid">
                      <Detail
                        label="ACTION DANGER"
                        value={factors.actionDanger}
                      />
                      <Detail
                        label="SERVICE CRITICALITY"
                        value={factors.serviceCriticality}
                      />
                      <Detail
                        label="BLAST RADIUS"
                        value={factors.blastRadius}
                      />
                      <Detail
                        label="DATA LOSS POTENTIAL"
                        value={factors.dataLossPotential}
                      />
                      <Detail
                        label="REVERSIBILITY"
                        value={factors.reversibility}
                      />
                    </div>
                  ) : (
                    <p className="hint">
                      Evaluate this incident to calculate its risk factors.
                    </p>
                  )}
                </div>

                <div className="subsection">
                  <h3>Blast-Radius Intelligence</h3>

                  <div className="detail-grid">
                    <Detail
                      label="KNOWN SERVICE"
                      value={
                        blast
                          ? blast.knownService ? 'Yes' : 'No'
                          : 'Stored evaluation required'
                      }
                    />

                    <Detail
                      label="BLAST RADIUS"
                      value={
                        blast?.blastRadius ??
                        displayIncident.blastRadius
                      }
                    />

                    <Detail
                      label="AFFECTED SERVICE COUNT"
                      value={
                        blast?.affectedCount ??
                        displayIncident.affectedServices?.length
                      }
                    />

                    <Detail
                      label="SAFE FOR DEMO RESTART"
                      value={
                        blast
                          ? blast.safeForDemoRestart ? 'Yes' : 'No'
                          : 'N/A'
                      }
                    />
                  </div>

                  <p>
                    <strong>Affected services:</strong>{' '}
                    {(
                      blast?.affectedServices ||
                      displayIncident.affectedServices ||
                      []
                    ).join(', ') || 'None recorded'}
                  </p>
                </div>

                <div className="subsection">
                  <h3>Recovery Execution</h3>

                  {execution ? (
                    <div className="detail-grid">
                      <Detail
                        label="ACTION"
                        value={execution.action}
                      />
                      <Detail
                        label="TARGET"
                        value={execution.target}
                      />
                      <Detail
                        label="EXECUTED"
                        value={execution.executed ? 'Yes' : 'No'}
                      />
                      <Detail
                        label="SIMULATED"
                        value={execution.simulated ? 'Yes' : 'No'}
                      />
                      <Detail
                        label="COMPLETED AT"
                        value={
                          execution.completedAt
                            ? new Date(
                                execution.completedAt
                              ).toLocaleString()
                            : 'N/A'
                        }
                      />
                    </div>
                  ) : (
                    <p className="hint">
                      No recovery execution result has been recorded.
                    </p>
                  )}

                  {execution?.message && (
                    <p className="hint">{execution.message}</p>
                  )}
                </div>

                <div className="subsection">
                  <h3>Recovery Verification</h3>

                  {verification ? (
                    <div className="detail-grid">
                      <Detail
                        label="VERIFIED"
                        value={verification.verified ? 'Yes' : 'No'}
                      />
                      <Detail
                        label="SERVICE HEALTHY"
                        value={
                          verification.serviceHealthy === null
                            ? 'Unknown'
                            : verification.serviceHealthy
                              ? 'Yes'
                              : 'No'
                        }
                      />
                      <Detail
                        label="SIMULATED"
                        value={verification.simulated ? 'Yes' : 'No'}
                      />
                    </div>
                  ) : (
                    <p className="hint">
                      No verification record is available.
                    </p>
                  )}

                  {verification?.note && (
                    <p className="hint">{verification.note}</p>
                  )}
                </div>

                {displayIncident.riskReasons?.length > 0 && (
                  <div className="subsection">
                    <h3>Policy Reasons</h3>
                    {displayIncident.riskReasons.map(
                      (reason, index) => (
                        <p className="warning" key={index}>
                          {reason}
                        </p>
                      )
                    )}
                  </div>
                )}
              </>
            )}
          </section>

          {/* INCIDENT HISTORY */}

          <section className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">MONITORING</p>
                <h2>Incident History</h2>
              </div>
            </div>

            {incidents.length === 0 ? (
              <p className="hint">No incidents found.</p>
            ) : (
              incidents.map((incident) => (
                <article
                  className="metric incident-card"
                  key={incident._id}
                  onClick={() => selectIncident(incident)}
                  style={{
                    cursor: 'pointer',
                    border:
                      selectedIncidentId === incident.incidentId
                        ? '2px solid #22c55e'
                        : undefined
                  }}
                >
                  <small>INCIDENT</small>

                  <h3>{incident.incidentId}</h3>

                  <p>Service: {incident.service}</p>
                  <p>Severity: {incident.severity || 'N/A'}</p>
                  <p>Risk Score: {incident.riskScore ?? 'N/A'}</p>

                  <p>
                    Decision:{' '}
                    <strong
                      style={{
                        color: decisionColor(incident.decision)
                      }}
                    >
                      {incident.decision || 'N/A'}
                    </strong>
                  </p>

                  <p>
                    Recovery: {incident.recoveryStatus || 'Not started'}
                  </p>

                  <button
                    className="secondary"
                    onClick={(event) => {
                      event.stopPropagation();
                      selectIncident(incident);
                    }}
                  >
                    View Evaluation Details
                  </button>
                </article>
              ))
            )}
          </section>

          {/* AUDIT HISTORY */}

          <section className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">SECURITY RECORDS</p>
                <h2>Audit History</h2>
              </div>
            </div>

            {auditLogs.length === 0 ? (
              <p className="hint">No audit records found.</p>
            ) : (
              auditLogs.map((log) => (
                <article className="metric" key={log._id}>
                  <small>AUDIT EVENT</small>

                  <h3>{log.action}</h3>

                  <p>Incident: {log.incidentId}</p>
                  <p>Target: {log.target}</p>
                  <p>Decision: {log.decision}</p>

                  {log.details?.riskScore !== undefined && (
                    <p>
                      Risk Score: {log.details.riskScore}
                    </p>
                  )}

                  {log.details?.verification && (
                    <p>
                      Verification:{' '}
                      {log.details.verification.verified
                        ? 'Verified'
                        : 'Not verified'}
                    </p>
                  )}

                  <p>
                    Date: {log.createdAt
                      ? new Date(log.createdAt).toLocaleString()
                      : 'N/A'}
                  </p>
                </article>
              ))
            )}
          </section>

        </>
      )}

      {message && (
        <div className="toast">
          {message}
        </div>
      )}

      <footer>
        SENTINEL X | Trust-Aware Autonomous Self-Healing Infrastructure
      </footer>

    </main>
  );
}
