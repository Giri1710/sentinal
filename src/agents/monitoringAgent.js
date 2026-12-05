
import os from 'node:os';
import si from 'systeminformation';

import {
  cpuUsageGauge,
  memoryUsageGauge,
  serviceAvailabilityGauge,
  serviceLatencyGauge,
  monitoringRunsCounter
} from '../monitoring/metrics.js';

export async function collectSnapshot(overrides = {}) {
  const cpuData = await si.currentLoad();

  const totalMemory = os.totalmem();
  const freeMemory = os.freemem();

  const cpu = overrides.cpu ??
    Number(cpuData.currentLoad.toFixed(2));

  const memory = overrides.memory ??
    Number(
      ((totalMemory - freeMemory) / totalMemory * 100).toFixed(2)
    );

  let latencyMs = overrides.latencyMs ?? 0;
  let availability = overrides.availability ?? 1;

  const healthUrl = overrides.healthUrl ??
    'http://localhost:5000/api/health';

  if (
  overrides.availability === undefined &&
  overrides.checkAvailability !== false
) {
    const start = performance.now();

    try {
      const response = await fetch(healthUrl, {
        signal: AbortSignal.timeout(5000)
      });

      latencyMs = Number(
        (performance.now() - start).toFixed(2)
      );

      availability = response.ok ? 1 : 0;

      await response.body?.cancel();

    } catch {
      availability = 0;
      latencyMs = Number(
        (performance.now() - start).toFixed(2)
      );
    }
  }

  const snapshot = {
    service: overrides.service ?? 'sentinel-api',
    cpu,
    memory,
    latencyMs,
    availability,
    timestamp: new Date().toISOString()
  };

  cpuUsageGauge.set(snapshot.cpu);
  memoryUsageGauge.set(snapshot.memory);

  serviceAvailabilityGauge
    .labels(snapshot.service)
    .set(snapshot.availability);

  serviceLatencyGauge
    .labels(snapshot.service)
    .set(snapshot.latencyMs);

  monitoringRunsCounter.inc();

  return snapshot;
}
