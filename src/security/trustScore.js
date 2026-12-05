const ACTION_DANGER = Object.freeze({
  inspect_service: 10,
  retry_operation: 10,
  restart_service: 20,
  scale_service: 35,
  isolate_service: 55,
  restore_database: 90
});

const HARD_BLOCKED = new Set([
  'delete_database',
  'disable_authentication',
  'disable_security',
  'run_shell_command',
  'execute_command',
  'human_investigation'
]);

function numberInRange(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number)
    ? Math.min(100, Math.max(0, number))
    : fallback;
}

export function evaluateRisk(incident) {
  const action = incident.recommendedAction;

  const unknownAction = !Object.hasOwn(ACTION_DANGER, action);
  const prohibitedAction = HARD_BLOCKED.has(action);
  const unknownService = incident.serviceKnown === false;

  const blocked =
    unknownAction ||
    prohibitedAction ||
    unknownService;

  const D = ACTION_DANGER[action] ?? 100;
  const C = numberInRange(incident.serviceCriticality, 50);
  const B = numberInRange(incident.blastRadius, 50);
  const L = numberInRange(incident.dataLossPotential, 0);
  const V = numberInRange(incident.reversibility, 50);

  const riskScore = Math.round(
    (
      0.30 * D +
      0.25 * C +
      0.20 * B +
      0.15 * L +
      0.10 * V
    ) * 100
  ) / 100;

  let decision =
    riskScore < 30
      ? 'AUTO_EXECUTE'
      : riskScore < 60
        ? 'GUARDED_AUTO'
        : 'HUMAN_APPROVAL';

  const reasons = [];

  if (unknownAction) {
    reasons.push('Unknown action is not included in the recovery allowlist');
  }

  if (prohibitedAction) {
    reasons.push('Action is explicitly prohibited');
  }

  if (unknownService) {
    reasons.push('Unknown service is not registered in the dependency map');
  }

  if (blocked) {
    decision = 'BLOCK';
  } else if (incident.severity === 'critical') {
    decision = 'HUMAN_APPROVAL';
    reasons.push('Critical-severity incidents require human review');
  }

  if (decision === 'GUARDED_AUTO') {
    reasons.push('Guarded recovery requires human approval');
  }

  if (decision === 'HUMAN_APPROVAL') {
    reasons.push('Human approval is required before recovery');
  }

  return {
    incidentId: incident.incidentId,
    riskScore,
    riskLevel:
      riskScore < 30 ? 'low' : riskScore < 60 ? 'medium' : 'high',
    decision,
    approvalRequired:
      decision === 'GUARDED_AUTO' ||
      decision === 'HUMAN_APPROVAL',
    blocked,
    reasons,
    factors: {
      actionDanger: D,
      serviceCriticality: C,
      blastRadius: B,
      dataLossPotential: L,
      reversibility: V
    }
  };
}

export { ACTION_DANGER, HARD_BLOCKED };
