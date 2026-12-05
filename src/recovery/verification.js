export async function verifyRecovery(executionResult) {
  if (
    !executionResult ||
    typeof executionResult !== 'object'
  ) {
    throw new Error('A valid recovery execution result is required');
  }

  const simulated = executionResult.simulated === true;
  const executed = executionResult.executed === true;

  // A simulation cannot prove that the real service is healthy.
  if (simulated || !executed) {
    return {
      verified: false,
      serviceHealthy: null,
      simulated,
      checkedAt: new Date(),
      note: simulated
        ? 'Recovery was simulated. Actual service health has not been verified.'
        : 'Recovery was not executed. Service health remains unknown.'
    };
  }

  // No real health-check adapter is connected yet.
  return {
    verified: false,
    serviceHealthy: null,
    simulated: false,
    checkedAt: new Date(),
    note: 'Execution was reported, but no health-check adapter is configured. Service health remains unknown.'
  };
}