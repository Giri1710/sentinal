
const ALLOWED_ACTIONS = new Set([
  'retry_operation',
  'restart_service',
  'restart',
  'scale_service'
]);

async function executeRecovery({ recommendedAction, target, riskDecision }) {
  if (!ALLOWED_ACTIONS.has(recommendedAction)) {
    throw new Error('Action is not allowlisted for automatic execution');
  }

  if (!target || typeof target !== 'string') {
    throw new Error('A valid target is required');
  }

  if (!['AUTO_EXECUTE', 'GUARDED_AUTO'].includes(riskDecision)) {
    throw new Error('Recovery policy does not permit automatic execution');
  }

  // Safe hackathon prototype: simulate the action instead of running shell commands.
  return {
    executed: true,
    simulated: true,
    action: recommendedAction,
    target,
    message: `Simulated ${recommendedAction} for ${target}`,
    completedAt: new Date().toISOString()
  };
}

module.exports = { executeRecovery, ALLOWED_ACTIONS };
