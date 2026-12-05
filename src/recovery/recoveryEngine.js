
const ALLOWED_ACTIONS = new Set([
  'restart_service'
]);

export async function executeRecovery(incident) {
  if (!incident || typeof incident !== 'object') {
    throw new Error('A valid saved incident is required');
  }

  const {
    incidentId,
    service,
    target,
    recommendedAction,
    decision,
    riskScore,
    approvalRequired,
    approvalStatus,
    approvedBy,
    approvedAt,
    blocked,
    executionAuthorized
  } = incident;

  if (!ALLOWED_ACTIONS.has(recommendedAction)) {
    throw new Error('Action is not allowlisted for recovery');
  }

  if (
    typeof service !== 'string' ||
    !service.trim() ||
    typeof target !== 'string' ||
    target !== service
  ) {
    throw new Error('Invalid recovery target');
  }

  if (blocked === true || decision === 'BLOCK') {
    throw new Error('Recovery is blocked by safety policy');
  }

  if (
    typeof riskScore !== 'number' ||
    !Number.isFinite(riskScore) ||
    riskScore < 0 ||
    riskScore > 100
  ) {
    throw new Error('Invalid recovery risk score');
  }

  const automaticAuthorization =
    decision === 'AUTO_EXECUTE' &&
    executionAuthorized === true &&
    approvalRequired !== true &&
    riskScore < 30;

  const humanAuthorization =
    ['GUARDED_AUTO', 'HUMAN_APPROVAL'].includes(decision) &&
    approvalRequired === true &&
    approvalStatus === 'approved' &&
    Boolean(approvedBy) &&
    Boolean(approvedAt);

  if (!automaticAuthorization && !humanAuthorization) {
    throw new Error(
      'Incident does not have valid recovery authorization'
    );
  }

  return {
    executed: false,
    simulated: true,
    action: recommendedAction,
    target,
    incidentId,
    message:
      `Simulated ${recommendedAction} for ${target}. ` +
      'No real service was modified.',
    completedAt: new Date()
  };
}

export { ALLOWED_ACTIONS };
