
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
  const [result, setResult] = useState(null);

  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  // Common API request function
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
    } catch (error) {
      throw new Error(
        'Cannot connect to backend. Check whether server is running on port 3000.'
      );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  }

  // Load dashboard data
  const loadDashboard = useCallback(async () => {
    if (!token) return;

    setLoadingDashboard(true);

    try {
      const [meData, incidentData, auditData] =
        await Promise.all([
          apiRequest('/api/auth/me'),
          apiRequest('/api/incidents'),
          apiRequest('/api/recovery/audit')
        ]);

      setUser(meData.user);
      setIncidents(incidentData.incidents || []);
      setAuditLogs(auditData.logs || []);

      setMessage('Dashboard data loaded successfully');
    } catch (error) {
      setMessage(error.message);

      if (
        error.message.includes('token') ||
        error.message.includes('Authentication')
      ) {
        logout();
      }
    } finally {
      setLoadingDashboard(false);
    }
  }, [token]);

  // Load dashboard after login
  useEffect(() => {
    if (token) {
      loadDashboard();
    }
  }, [token, loadDashboard]);

  // Login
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
        body: JSON.stringify({
          email,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      localStorage.setItem('sentinelToken', data.token);
      setToken(data.token);

      setUser(data.user);
      setMessage('Login successful');

      setPassword('');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  // Evaluate demo incident
  // Create and evaluate a demo incident
async function evaluateDemo() {
  setBusy(true);
  setMessage('');
  setResult(null);

  try {
    // 1. Create and save the demo incident through the agent pipeline
    const demo = await apiRequest('/api/agents/run-demo', {
      method: 'POST',
      body: JSON.stringify({
        service: 'notification-service',
        cpu: 92,
        memory: 82,
        latencyMs: 1800,
        availability: 1
      })
    });

    if (!demo.detected || !demo.incident?.incidentId) {
      setMessage(demo.message || 'No incident was detected.');
      return;
    }

    // 2. Evaluate the saved incident using its actual database ID
    const evaluation = await apiRequest('/api/recovery/evaluate', {
      method: 'POST',
      body: JSON.stringify({
        incidentId: demo.incident.incidentId
      })
    });

    // 3. Display both pipeline and recovery evaluation results
    setResult({
  riskScore: evaluation.risk?.riskScore,
  riskLevel: evaluation.risk?.riskLevel,
  decision: evaluation.risk?.decision,
  approvalRequired: evaluation.risk?.approvalRequired,
  blocked: evaluation.risk?.blocked,
  reasons: evaluation.risk?.reasons,

  blastRadius: evaluation.blast,
  riskFactors: evaluation.risk?.factors,

  incident: evaluation.incident,
  incidentId: evaluation.incident?.incidentId,
  snapshot: demo.snapshot
});

    setMessage(
      demo.duplicate
        ? 'Existing incident evaluated successfully.'
        : 'Demo incident created and evaluated successfully.'
    );

    await loadDashboard();
  } catch (error) {
    setMessage(error.message);
  } finally {
    setBusy(false);
  }
}

  // Logout
  function logout() {
    localStorage.removeItem('sentinelToken');

    setToken('');
    setUser(null);
    setIncidents([]);
    setAuditLogs([]);
    setResult(null);
    setMessage('Logged out successfully');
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

          {/* WELCOME SECTION */}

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
                onClick={evaluateDemo}
                disabled={busy}
              >
                {busy ? 'Evaluating...' : 'Run Demo Incident'}
              </button>

            </div>

            <p className="hint">
              Evaluate a sample incident using the backend
              TrustScore and risk-based decision engine.
            </p>

            {result && (

              <div className="result">

                <div className="score">
                  <small>RISK SCORE</small>

                  <strong>
                    {result.riskScore ?? 'N/A'}
                  </strong>

                  <span>
                    {result.riskLevel || 'Unknown'}
                  </span>
                </div>

                <div>
                  <small>POLICY DECISION</small>

                  <h3>{result.decision || 'N/A'}</h3>

                  <p>
                    {result.approvalRequired
                      ? 'Human approval required'
                      : result.blocked
                      ? 'Recovery action blocked'
                      : 'Policy evaluation complete'}
                  </p>
                </div>

                <div>
                  <small>INCIDENT ID</small>

                  <h3>
                    {result.incidentId ||
                      result.incident?.incidentId ||
                      'Demo incident'}
                  </h3>

                  <p>
                    Blast radius:{' '}
                    {result.blastRadius?.blastRadius ?? 'N/A'}
                  </p>
                </div>

                {result.reasons?.length > 0 && (
                  <p className="warning">
                    {result.reasons.join('; ')}
                  </p>
                )}

              </div>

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

              <p className="hint">
                No incidents found.
              </p>

            ) : (

              incidents.map((incident) => (

                <article className="metric" key={incident._id}>

                  <small>INCIDENT</small>

                  <h3>
                    {incident.incidentId}
                  </h3>

                  <p>
                    Service: {incident.service}
                  </p>

                  <p>
                    Severity: {incident.severity || 'N/A'}
                  </p>

                  <p>
                    Risk Score: {incident.riskScore ?? 'N/A'}
                  </p>

                  <p>
                    Decision: {incident.decision || 'N/A'}
                  </p>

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

              <p className="hint">
                No audit records found.
              </p>

            ) : (

              auditLogs.map((log) => (

                <article className="metric" key={log._id}>

                  <small>AUDIT EVENT</small>

                  <h3>{log.action}</h3>

                  <p>
                    Incident: {log.incidentId}
                  </p>

                  <p>
                    Target: {log.target}
                  </p>

                  <p>
                    Decision: {log.decision}
                  </p>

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

      {/* MESSAGE */}

      {message && (
        <div className="toast">
          {message}
        </div>
      )}

      {/* FOOTER */}

      <footer>
        SENTINEL X | Trust-Aware Autonomous Self-Healing Infrastructure
      </footer>

    </main>
  );
}

