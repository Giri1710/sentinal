
const ALLOWED_ACTIONS = [
  'inspect_service',
  'restart_service',
  'human_investigation'
];

export function recommendRecovery(incident) {
  const severity = incident.severity ?? 'medium';
  const type = incident.type ?? 'unknown';
  const metrics = incident.metrics ?? {};

  let recommendedAction = 'inspect_service';
  let rationale = '';

  // Rule 1: Critical incidents always require human investigation.
  if (severity === 'critical') {
    recommendedAction = 'human_investigation';

    rationale =
      'Critical severity detected. Human investigation is required before recovery.';
  }

  // Rule 2: Unavailable services require inspection first.
  else if (type === 'service_unavailable') {
    recommendedAction = 'inspect_service';

    rationale =
      'The service health check failed. Inspect service health and dependencies before selecting recovery.';
  }

  // Rule 3: High CPU may justify a controlled restart recommendation.
  else if (type === 'high_cpu') {
    recommendedAction = 'restart_service';

    rationale =
      `High CPU usage detected (${metrics.cpu ?? 'unknown'}%). A controlled restart is suggested for policy evaluation.`;
  }

  // Rule 4: High memory requires investigation.
  else if (
    type === 'service_degradation' &&
    typeof metrics.memory === 'number' &&
    metrics.memory >= 90
  ) {
    recommendedAction = 'inspect_service';

    rationale =
      `High memory usage detected (${metrics.memory}%). Inspect memory-consuming processes before recovery.`;
  }

  // Rule 5: High latency requires investigation.
  else if (
    type === 'service_degradation' &&
    typeof metrics.latencyMs === 'number' &&
    metrics.latencyMs >= 1500
  ) {
    recommendedAction = 'inspect_service';

    rationale =
      `High latency detected (${metrics.latencyMs}ms). Investigate service performance and dependencies.`;
  }

  // Rule 6: Default safe recommendation.
  else {
    recommendedAction = 'inspect_service';

    rationale =
      `No specific automated recovery rule matched incident type '${type}'. Manual inspection is recommended.`;
  }

  // Validate action against the allowlist.
  if (!ALLOWED_ACTIONS.includes(recommendedAction)) {
    recommendedAction = 'human_investigation';
    rationale = 'Invalid recovery action. Human investigation is required.';
  }

  return {
    recommendedAction,
    target: incident.service ?? 'unknown-service',
    rationale,
    executionAuthorized: false
  };
}
