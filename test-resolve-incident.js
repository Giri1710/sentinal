import mongoose from 'mongoose';
import { env } from './src/config/env.js';
import { Incident } from './src/models/Incident.js';

try {
  await mongoose.connect(env.MONGODB_URI);

  const result = await Incident.updateOne(
    { incidentId: 'INC-98AB2EE1' },
    { $set: { status: 'resolved' } }
  );

  console.log('Matched:', result.matchedCount);
  console.log('Updated:', result.modifiedCount);

  const incident = await Incident.findOne({
    incidentId: 'INC-98AB2EE1'
  });

  console.log('Incident status:', incident?.status);

} catch (error) {
  console.error('Error:', error.message);
} finally {
  await mongoose.disconnect();
}