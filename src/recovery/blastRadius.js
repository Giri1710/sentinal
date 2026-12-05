export const dependencies = Object.freeze({
  'api-gateway': [
    'auth-service',
    'payment-service',
    'notification-service'
  ],
  'payment-service': [
    'auth-service'
  ],
  'notification-service': [],
  'auth-service': []
});

export function getAffectedServices(service) {
  const affected = new Set();

  for (const [dependent, deps] of Object.entries(dependencies)) {
    if (deps.includes(service)) {
      affected.add(dependent);
    }
  }

  return [...affected];
}

export function assessBlastRadius(service) {
  const knownService = Object.hasOwn(dependencies, service);
  const affectedServices = getAffectedServices(service);

  const blastRadius = Math.min(
    100,
    affectedServices.length * 20
  );

  return {
    service,
    knownService,
    affectedServices,
    affectedCount: affectedServices.length,
    blastRadius,
    safeForDemoRestart:
      knownService && affectedServices.length <= 1
  };
}
