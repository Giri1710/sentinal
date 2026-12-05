import { env } from '../config/env.js';
import { detectedIncidentsCounter } from '../monitoring/metrics.js';

export function detectAnomaly(snapshot) {
  const evidence = [];

  if (snapshot.cpu >= env.CPU_ALERT_THRESHOLD) {
    evidence.push(
      `CPU usage ${snapshot.cpu}% is at or above configured threshold ${env.CPU_ALERT_THRESHOLD}%.`
    );
  }

  if (snapshot.memory >= 90) {
    evidence.push(`Memory usage is high at ${snapshot.memory}%.`);
  }

  if (snapshot.availability === 0) {
    evidence.push('Service health check failed. Service is unavailable.');
  }

  if (snapshot.latencyMs >= 1500) {
    evidence.push(
      `Observed latency ${snapshot.latencyMs}ms exceeds the demo threshold of 1500ms.`
    );
  }

  if (evidence.length === 0) return null;

  detectedIncidentsCounter.inc();

  const severity =
    snapshot.cpu >= 95 || snapshot.memory >= 97
      ? 'critical'
      : snapshot.availability === 0 ||
        snapshot.cpu >= 90 ||
        snapshot.latencyMs >= 3000
        ? 'high'
        : 'medium';

  return {
    service: snapshot.service,

    type:
      snapshot.availability === 0
        ? 'service_unavailable'
        : snapshot.cpu >= env.CPU_ALERT_THRESHOLD
          ? 'high_cpu'
          : 'service_degradation',

    severity,

    metrics: {
      cpu: snapshot.cpu,
      memory: snapshot.memory,
      latencyMs: snapshot.latencyMs,
      availability: snapshot.availability
    },

    evidence
  };
}