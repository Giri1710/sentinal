import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { Incident } from '../models/Incident.js';

const demoStore = [];

const inactiveStatuses = ['resolved', 'closed'];

export async function findSimilarIncidents(service, type, limit = 5) {
  if (mongoose.connection.readyState === 1) {
    return Incident.find({ service, type })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  return demoStore
    .filter(item => item.service === service && item.type === type)
    .slice(-limit)
    .reverse();
}

export async function saveIncident(data) {
  const incidentId = `INC-${randomUUID()
    .slice(0, 8)
    .toUpperCase()}`;

  // Do not overwrite the lifecycle status of an existing incident.
  const { status, ...updateData } = data;

  if (mongoose.connection.readyState === 1) {
    const incident = await Incident.findOneAndUpdate(
      {
        service: data.service,
        type: data.type,
        status: { $nin: inactiveStatuses }
      },
      {
        $set: updateData,
        $setOnInsert: {
          incidentId,
          status: status ?? 'detected'
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return incident;
  }

  // Demo-mode duplicate prevention.
  const existingIndex = demoStore.findIndex(item =>
    item.service === data.service &&
    item.type === data.type &&
    !inactiveStatuses.includes(item.status)
  );

  if (existingIndex !== -1) {
    demoStore[existingIndex] = {
      ...demoStore[existingIndex],
      ...updateData,
      updatedAt: new Date()
    };

    return demoStore[existingIndex];
  }

  const record = {
    incidentId,
    ...data,
    status: status ?? 'detected',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  demoStore.push(record);

  return record;
}

export async function listIncidents(limit = 20) {
  if (mongoose.connection.readyState === 1) {
    return Incident.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  return demoStore.slice(-limit).reverse();
}