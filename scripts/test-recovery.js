import { executeRecovery } from '../src/recovery/recoveryEngine.js';

const validIncident = {
  incidentId: 'TEST-RECOVERY-01',
  service: 'payment-service',
  target: 'payment-service',
  recommendedAction: 'restart_service',
  decision: 'AUTO_EXECUTE',
  riskScore: 27.5,
  approvalRequired: false,
  blocked: false,
  executionAuthorized: true
};

const result = await executeRecovery(validIncident);

console.log('\nTEST 1 - Authorized recovery simulation:');
console.log(JSON.stringify(result, null, 2));

const blockedIncident = {
  ...validIncident,
  incidentId: 'TEST-RECOVERY-02',
  blocked: true,
  executionAuthorized: false,
  decision: 'BLOCK'
};

try {
  await executeRecovery(blockedIncident);
  console.log('TEST 2 FAILED');
} catch (error) {
  console.log('TEST 2 PASSED - ' + error.message);
}

const approvalIncident = {
  ...validIncident,
  incidentId: 'TEST-RECOVERY-03',
  decision: 'HUMAN_APPROVAL',
  approvalRequired: true,
  executionAuthorized: false
};

try {
  await executeRecovery(approvalIncident);
  console.log('TEST 3 FAILED');
} catch (error) {
  console.log('TEST 3 PASSED - ' + error.message);
}

