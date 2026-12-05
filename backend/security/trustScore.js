const ACTION_DANGER = {
  retry_operation: 10,
  restart_service: 20,
  scale_service: 35,
  isolate_service: 55,
  restore_database: 90
};

const HARD_BLOCKED = new Set([
  'delete_database',
  'disable_authentication',
  'disable_security',
  'run_shell_command',
  'execute_command'
]);

const numberInRange = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : fallback;
};

function evaluateRisk(incident) {
  const action = incident.recommendedAction;
  const blocked = !ACTION_DANGER.hasOwnProperty(action) || HARD_BLOCKED.has(action);
  const D = ACTION_DANGER[action] ?? 100;
  const C = numberInRange(incident.serviceCriticality, 50);
  const B = numberInRange(incident.blastRadius, 50);
  const L = numberInRange(incident.dataLossPotential, 0);
  const V = numberInRange(incident.reversibility, 50);

  const riskScore = Math.round((0.30 * D + 0.25 * C + 0.20 * B + 0.15 * L + 0.10 * V) * 100) / 100;
  let decision = riskScore < 30 ? 'AUTO_EXECUTE' : riskScore < 60 ? 'GUARDED_AUTO' : 'HUMAN_APPROVAL';
  const reasons = [];

  if (blocked) {
    decision = 'BLOCK';
    reasons.push('Action is unknown or prohibited by the recovery allowlist');
  }
  if (incident.severity === 'critical' && decision === 'AUTO_EXECUTE') {
    decision = 'HUMAN_APPROVAL';
    reasons.push('Critical-severity incidents require human review');
  }

  return {
    incidentId: incident.incidentId,
    riskScore,
    riskLevel: riskScore < 30 ? 'low' : riskScore < 60 ? 'medium' : 'high',
    decision,
    approvalRequired: decision === 'HUMAN_APPROVAL',
    blocked,
    reasons,
    factors: { actionDanger: D, serviceCriticality: C, blastRadius: B, dataLossPotential: L, reversibility: V }
  };
}

module.exports = { evaluateRisk, ACTION_DANGER, HARD_BLOCKED };
