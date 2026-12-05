import { collectSnapshot } from '../agents/monitoringAgent.js';
import { detectAnomaly } from '../agents/detectionAgent.js';
import { investigateIncident } from '../agents/investigationAgent.js';
import { recommendRecovery } from '../agents/decisionAgent.js';

import { evaluateRisk } from '../security/trustScore.js';
import { assessBlastRadius } from '../recovery/blastRadius.js';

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

  const investigation = await investigateIncident(detected);

  const recoveryRecommendation = recommendRecovery({
    ...detected,
    ...investigation
  });

  const blastAssessment = assessBlastRadius(detected.service);

  const riskAssessment = evaluateRisk({
    service: detected.service,
    serviceKnown: blastAssessment.knownService,
    severity: detected.severity,
    recommendedAction: recoveryRecommendation.recommendedAction,
    serviceCriticality: 50,
    blastRadius: blastAssessment.blastRadius,
    dataLossPotential: 0,
    reversibility: 50
  });

  const executionAuthorized =
    riskAssessment.decision === 'AUTO_EXECUTE' &&
    recoveryRecommendation.recommendedAction === 'restart_service' &&
    blastAssessment.knownService &&
    blastAssessment.safeForDemoRestart;

  const incident = await saveIncident({
    ...detected,
    ...investigation,
    ...recoveryRecommendation,

    riskScore: riskAssessment.riskScore,
    riskLevel: riskAssessment.riskLevel,
    decision: riskAssessment.decision,
    approvalRequired: riskAssessment.approvalRequired,
    blocked: riskAssessment.blocked,
    riskReasons: riskAssessment.reasons,
    riskFactors: riskAssessment.factors,

    blastRadius: blastAssessment.blastRadius,
    affectedServices: blastAssessment.affectedServices,

    executionAuthorized,

    evaluatedAt: new Date(),

    approvalStatus: riskAssessment.approvalRequired
      ? 'pending'
      : 'not_required',

    recoveryStatus: riskAssessment.blocked
      ? 'blocked'
      : riskAssessment.approvalRequired
        ? 'pending_approval'
        : 'not_started',

    status: 'investigated'
  });

  return {
    detected: true,
    duplicate: false,
    snapshot,
    incident,
    riskAssessment,
    blastAssessment
  };
}
