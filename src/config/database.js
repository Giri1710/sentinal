
import mongoose from 'mongoose';
import { env } from './env.js';
import dns from 'node:dns';
import { Incident } from '../models/Incident.js';
dns.setServers(['8.8.8.8', '8.8.4.4']);

export async function connectDatabase() {
  if (!env.MONGODB_URI) {
    console.log('[database] MONGODB_URI not set. Using in-memory demo storage.');
    return false;
  }

  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log('[database] Database name:', mongoose.connection.name);
console.log('[database] Collection:', Incident.collection.name);
    console.log('[database] MongoDB connected successfully.');
    return true;
  } catch (error) {
    console.error('[database] Connection failed:', error.message);
    throw error;
  }
}
