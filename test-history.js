import mongoose from 'mongoose';
import { env } from './src/config/env.js';
import { findSimilarIncidents } from './src/services/incidentService.js';

try {
  await mongoose.connect(env.MONGODB_URI);

  const incidents = await findSimilarIncidents(
    'sentinel-api',
    'service_degradation',
    5
  );

  console.log('Historical incidents found:', incidents.length);

  for (const incident of incidents) {
    console.log({
      incidentId: incident.incidentId,
      service: incident.service,
      type: incident.type,
      status: incident.status
    });
  }
} catch (error) {
  console.error('Error:', error.message);
} finally {
  await mongoose.disconnect();
}