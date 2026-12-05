
import { collectSnapshot } from '../agents/monitoringAgent.js';
import { detectAnomaly } from '../agents/detectionAgent.js';
import { investigateIncident } from '../agents/investigationAgent.js';
import { recommendRecovery } from '../agents/decisionAgent.js';

import {
  saveIncident,
  findActiveIncident
} from './incidentService.js';

export async function processSnapshot(input) {
  const snapshot = await collectSnapshot(input);

  const detected = detectAnomaly(snapshot);

  if (!detected) {
    return {
      detected: false,
      snapshot,
      message: 'No configured anomaly detected.'
    };
  }

  // Check whether this incident is already active.
  const existingIncident = await findActiveIncident(
    detected.service,
    detected.type
  );

  if (existingIncident) {
    console.log(
      '[pipeline] Existing active incident found. Skipping duplicate investigation:',
      detected.service,
      detected.type
    );

    return {
      detected: true,
      duplicate: true,
      snapshot,
      incident: existingIncident
    };
  }

  console.log(
    '[pipeline] New anomaly detected. Starting investigation:',
    detected.service,
    detected.type
  );

  // Investigate only new incidents.
  const investigation = await investigateIncident(detected);

  const decision = recommendRecovery({
    ...detected,
    ...investigation
  });

  const incident = await saveIncident({
    ...detected,
    ...investigation,
    ...decision,
    status: 'investigated'
  });

  return {
    detected: true,
    duplicate: false,
    snapshot,
    incident
  };
}
