import mongoose from 'mongoose';
import { env } from './src/config/env.js';
import { investigateIncident } from './src/agents/investigationAgent.js';

try {
  await mongoose.connect(env.MONGODB_URI);

  const testIncident = {
    service: 'sentinel-api',
    type: 'service_degradation',
    severity: 'medium',
    metrics: {
      cpu: 45,
      memory: 92,
      latencyMs: 100,
      availability: 1
    },
    evidence: ['Memory usage is high at 92%.']
  };

  console.log('\n===== FIRST INVESTIGATION =====');

  const first = await investigateIncident(testIncident);
  console.log('Similar incidents:', first.similarIncidentCount);

  console.log('\n===== SECOND INVESTIGATION =====');

  const second = await investigateIncident(testIncident);
  console.log('Similar incidents:', second.similarIncidentCount);

} catch (error) {
  console.error('Test failed:', error.message);
} finally {
  await mongoose.disconnect();
}