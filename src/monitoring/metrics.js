
import promClient from 'prom-client';

export const register = new promClient.Registry();

promClient.collectDefaultMetrics({
  register,
  prefix: 'sentinel_'
});

export const cpuUsageGauge = new promClient.Gauge({
  name: 'sentinel_observed_cpu_percent',
  help: 'CPU percentage observed by the Sentinel monitoring agent',
  registers: [register]
});

export const memoryUsageGauge = new promClient.Gauge({
  name: 'sentinel_observed_memory_percent',
  help: 'Memory percentage observed by the Sentinel monitoring agent',
  registers: [register]
});

export const serviceAvailabilityGauge = new promClient.Gauge({
  name: 'sentinel_service_availability',
  help: 'Service availability: 1 means reachable, 0 means unavailable',
  labelNames: ['service'],
  registers: [register]
});

export const serviceLatencyGauge = new promClient.Gauge({
  name: 'sentinel_service_latency_ms',
  help: 'Measured service HTTP response latency in milliseconds',
  labelNames: ['service'],
  registers: [register]
});

export const monitoringRunsCounter = new promClient.Counter({
  name: 'sentinel_monitoring_runs_total',
  help: 'Number of monitoring snapshots collected',
  registers: [register]
});

export const detectedIncidentsCounter = new promClient.Counter({
  name: 'sentinel_detected_incidents_total',
  help: 'Number of anomalies detected',
  registers: [register]
});
