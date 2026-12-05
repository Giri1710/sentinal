// Demo dependency graph. Extend this with the team's agreed service map.
const dependencies = {
  'api-gateway': ['auth-service', 'payment-service', 'notification-service'],
  'payment-service': ['auth-service'],
  'notification-service': [],
  'auth-service': []
};

function getAffectedServices(service) {
  const affected = new Set();
  for (const [dependent, deps] of Object.entries(dependencies)) {
    if (deps.includes(service)) affected.add(dependent);
  }
  return [...affected];
}

function assessBlastRadius(service) {
  const affectedServices = getAffectedServices(service);
  return {
    service,
    affectedServices,
    blastRadius: Math.min(100, affectedServices.length * 20),
    safeForDemoRestart: affectedServices.length <= 1
  };
}

module.exports = { assessBlastRadius, dependencies };
