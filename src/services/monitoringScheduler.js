import { processSnapshot } from './incidentPipeline.js';

let monitoringTimer = null;
let isMonitoring = false;

export function startMonitoringScheduler(intervalMs = 10000) {
  if (monitoringTimer) {
    console.log('[scheduler] Monitoring scheduler is already running.');
    return;
  }

  console.log(
    `[scheduler] Automatic monitoring started. Interval: ${intervalMs / 1000} seconds.`
  );

  monitoringTimer = setInterval(async () => {
    if (isMonitoring) {
      console.log('[scheduler] Previous cycle still running. Skipping this cycle.');
      return;
    }

    isMonitoring = true;

    try {
      console.log('[scheduler] Starting monitoring cycle...');

      const result = await processSnapshot({
        service: 'sentinel-api'
      });

      if (result.detected) {
        console.log('[scheduler] Anomaly detected:', {
          service: result.incident.service,
          type: result.incident.type,
          severity: result.incident.severity
        });
      } else {
        console.log('[scheduler] No anomaly detected.');
      }
    } catch (error) {
      console.error('[scheduler] Monitoring cycle failed:', error.message);
    } finally {
      isMonitoring = false;
    }
  }, intervalMs);
}

export function stopMonitoringScheduler() {
  if (monitoringTimer) {
    clearInterval(monitoringTimer);
    monitoringTimer = null;
    console.log('[scheduler] Automatic monitoring stopped.');
  }
}