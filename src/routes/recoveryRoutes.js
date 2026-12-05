
import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';

import { Incident } from '../models/Incident.js';
import { Approval } from '../models/Approval.js';
import { AuditLog } from '../models/AuditLog.js';

import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

import { evaluateRisk } from '../security/trustScore.js';
import { assessBlastRadius } from '../recovery/blastRadius.js';
import { executeRecovery } from '../recovery/recoveryEngine.js';
import { verifyRecovery } from '../recovery/verification.js';

import { sendApprovalEmail } from '../utils/email.js';
import { env } from '../config/env.js';

const router = Router();

router.use(authenticate);

const idSchema = z.object({
  incidentId: z.string().min(3).max(100)
});

const approvalSchema = z.object({
  incidentId: z.string().min(3).max(100),
  otp: z.string().regex(/^\d{6}$/)
});

async function writeAudit({
  incidentId,
  actorId,
  action,
  target,
  decision,
  details = {}
}) {
  await AuditLog.create({
    incidentId,
    actorId,
    action,
    target,
    decision,
    details
  });
}

function createOtpHash(otp) {
  const pepper = env.OTP_PEPPER || env.JWT_SECRET;

  if (!pepper) {
    throw new Error('OTP protection is not configured');
  }

  return crypto
    .createHash('sha256')
    .update(`${otp}:${pepper}`)
    .digest('hex');
}

// 1. EVALUATE RISK OF A SAVED INCIDENT
router.post(
  '/evaluate',
  authorize('Admin', 'Engineer'),
  async (req, res, next) => {
    try {
      const { incidentId } = idSchema.parse(req.body);

      const incident = await Incident.findOne({ incidentId });

      if (!incident) {
        return res.status(404).json({
          message: 'Incident not found'
        });
      }

      if (
        incident.recoveryStatus === 'executing' ||
        incident.recoveryStatus === 'completed'
      ) {
        return res.status(409).json({
          message: 'Recovery has already started or completed'
        });
      }

      const blast = assessBlastRadius(incident.service);

      const risk = evaluateRisk({
        service: incident.service,
        serviceKnown: blast.knownService,
        severity: incident.severity,
        recommendedAction: incident.recommendedAction,
        serviceCriticality:
          incident.riskFactors?.serviceCriticality ?? 50,
        blastRadius: blast.blastRadius,
        dataLossPotential:
          incident.riskFactors?.dataLossPotential ?? 0,
        reversibility:
          incident.riskFactors?.reversibility ?? 50
      });

      incident.riskScore = risk.riskScore;
      incident.riskLevel = risk.riskLevel;
      incident.decision = risk.decision;
      incident.approvalRequired = risk.approvalRequired;
      incident.blocked = risk.blocked;
      incident.riskReasons = risk.reasons;

      incident.riskFactors = {
        ...risk.factors,
        blastRadius: blast.blastRadius
      };

      incident.blastRadius = blast.blastRadius;
      incident.affectedServices = blast.affectedServices;
      incident.evaluatedAt = new Date();

      // Only the backend can authorize automatic recovery.
      incident.executionAuthorized =
        risk.decision === 'AUTO_EXECUTE' &&
        incident.recommendedAction === 'restart_service' &&
        blast.knownService &&
        blast.safeForDemoRestart &&
        incident.target === incident.service;

      incident.approvalStatus = risk.approvalRequired
        ? 'pending'
        : 'not_required';

      incident.approvedBy = undefined;
      incident.approvedAt = undefined;

      incident.recoveryStatus = risk.blocked
        ? 'blocked'
        : risk.approvalRequired
          ? 'pending_approval'
          : 'not_started';

      await incident.save();

      await writeAudit({
        incidentId,
        actorId: req.user._id,
        action: 'RISK_EVALUATION',
        target: incident.service,
        decision: risk.decision,
        details: {
          riskScore: risk.riskScore,
          blastRadius: blast
        }
      });

      return res.json({
        message: 'Incident risk evaluation completed',
        risk,
        blast,
        incident
      });
    } catch (error) {
      next(error);
    }
  }
);

// 2. REQUEST HUMAN APPROVAL
router.post(
  '/request-approval',
  authorize('Admin', 'Engineer'),
  async (req, res, next) => {
    try {
      const { incidentId } = idSchema.parse(req.body);

      const incident = await Incident.findOne({ incidentId });

      if (!incident) {
        return res.status(404).json({
          message: 'Incident not found'
        });
      }

      if (incident.blocked || incident.decision === 'BLOCK') {
        return res.status(403).json({
          message: 'Blocked recovery cannot be approved'
        });
      }

      if (
        !incident.approvalRequired ||
        !['GUARDED_AUTO', 'HUMAN_APPROVAL'].includes(incident.decision)
      ) {
        return res.status(400).json({
          message: 'This incident does not require human approval'
        });
      }

      if (incident.recoveryStatus === 'executing' ||
          incident.recoveryStatus === 'completed') {
        return res.status(409).json({
          message: 'Recovery has already started or completed'
        });
      }

      if (
        incident.recommendedAction !== 'restart_service' ||
        !incident.target ||
        incident.target !== incident.service
      ) {
        return res.status(403).json({
          message: 'This recovery action or target is not eligible'
        });
      }

      const blast = assessBlastRadius(incident.service);

      if (!blast.knownService) {
        return res.status(403).json({
          message: 'Unknown services cannot be approved for recovery'
        });
      }

      if (!env.APPROVER_EMAIL) {
        return res.status(503).json({
          message: 'Approver email is not configured'
        });
      }

      const now = new Date();

      const existingApproval = await Approval.findOne({
        incidentId,
        usedAt: null,
        expiresAt: { $gt: now },
        attempts: { $lt: 5 }
      });

      if (existingApproval) {
        return res.status(409).json({
          message: 'An active approval request already exists'
        });
      }

      const otp = String(crypto.randomInt(100000, 1000000));
      const otpHash = createOtpHash(otp);

      const approval = await Approval.create({
        incidentId,
        action: incident.recommendedAction,
        target: incident.target,
        otpHash,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        requestedBy: req.user._id
      });

      let emailSent = false;

      try {
        emailSent = await sendApprovalEmail(
          env.APPROVER_EMAIL,
          {
            incidentId,
            action: incident.recommendedAction,
            target: incident.target,
            otp
          }
        );
      } catch (emailError) {
        console.error(
          '[approval-email] Sending failed:',
          emailError.message
        );
      }

      // Invalidate the approval if email delivery fails.
      if (!emailSent) {
        await Approval.findByIdAndUpdate(approval._id, {
          $set: { usedAt: new Date() }
        });

        return res.status(503).json({
          message: 'Approval email could not be sent'
        });
      }

      incident.approvalStatus = 'pending';
      incident.recoveryStatus = 'pending_approval';
      await incident.save();

      await writeAudit({
        incidentId,
        actorId: req.user._id,
        action: 'REQUEST_APPROVAL',
        target: incident.target,
        decision: 'PENDING'
      });

      return res.status(201).json({
        message: 'Approval request sent. Code expires in five minutes.'
      });
    } catch (error) {
      next(error);
    }
  }
);

// 3. APPROVE RECOVERY
router.post(
  '/approve',
  authorize('Admin'),
  async (req, res, next) => {
    try {
      const data = approvalSchema.parse(req.body);

      const incident = await Incident.findOne({
        incidentId: data.incidentId
      });

      if (!incident) {
        return res.status(404).json({
          message: 'Incident not found'
        });
      }

      if (incident.blocked || incident.decision === 'BLOCK') {
        return res.status(403).json({
          message: 'Blocked recovery cannot be approved'
        });
      }

      if (
        !incident.approvalRequired ||
        !['GUARDED_AUTO', 'HUMAN_APPROVAL'].includes(incident.decision)
      ) {
        return res.status(400).json({
          message: 'Incident does not require approval'
        });
      }

      if (incident.recoveryStatus === 'executing' ||
          incident.recoveryStatus === 'completed') {
        return res.status(409).json({
          message: 'Recovery has already started or completed'
        });
      }

      const approval = await Approval.findOne({
        incidentId: data.incidentId,
        usedAt: null,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: 5 }
      })
        .select('+otpHash')
        .sort({ createdAt: -1 });

      if (!approval) {
        return res.status(400).json({
          message: 'Approval not found, expired or already used'
        });
      }

      if (
        approval.requestedBy.toString() ===
        req.user._id.toString()
      ) {
        return res.status(403).json({
          message: 'You cannot approve your own recovery request'
        });
      }

      if (
        approval.action !== incident.recommendedAction ||
        approval.target !== incident.target ||
        incident.target !== incident.service
      ) {
        return res.status(409).json({
          message: 'Approval details no longer match the incident'
        });
      }

      const submittedHash = createOtpHash(data.otp);
      const submittedBuffer = Buffer.from(submittedHash, 'hex');
      const storedBuffer = Buffer.from(approval.otpHash, 'hex');

      const matches =
        submittedBuffer.length === storedBuffer.length &&
        crypto.timingSafeEqual(submittedBuffer, storedBuffer);

      if (!matches) {
        // Atomic attempt increment; maximum five attempts.
        await Approval.findOneAndUpdate(
          {
            _id: approval._id,
            usedAt: null,
            attempts: { $lt: 5 }
          },
          {
            $inc: { attempts: 1 }
          }
        );

        return res.status(400).json({
          message: 'Invalid approval code'
        });
      }

      // Atomically consume the OTP. It cannot be reused.
      const consumed = await Approval.findOneAndUpdate(
        {
          _id: approval._id,
          usedAt: null,
          expiresAt: { $gt: new Date() },
          attempts: { $lt: 5 }
        },
        {
          $set: { usedAt: new Date() }
        },
        { new: true }
      );

      if (!consumed) {
        return res.status(409).json({
          message: 'Approval code has already been used'
        });
      }

      // Save approval against the trusted database incident.
      incident.approvalStatus = 'approved';
      incident.approvedBy = req.user._id;
      incident.approvedAt = new Date();
      incident.recoveryStatus = 'approved';

      await incident.save();

      await writeAudit({
        incidentId: data.incidentId,
        actorId: req.user._id,
        action: 'RECOVERY_APPROVAL',
        target: incident.target,
        decision: 'APPROVED',
        details: {
          approvalId: approval._id
        }
      });

      return res.json({
        message: 'Approval validated and recorded',
        approved: true,
        incidentId: data.incidentId
      });
    } catch (error) {
      next(error);
    }
  }
);

// 4. EXECUTE AUTHORIZED RECOVERY SIMULATION
router.post(
  '/execute',
  authorize('Admin', 'Engineer'),
  async (req, res, next) => {
    let claimedIncidentId;

    try {
      const { incidentId } = idSchema.parse(req.body);

      const current = await Incident.findOne({ incidentId });

      if (!current) {
        return res.status(404).json({
          message: 'Incident not found'
        });
      }

      const blast = assessBlastRadius(current.service);

      if (!blast.knownService) {
        return res.status(403).json({
          message: 'Unknown services cannot be recovered'
        });
      }

      if (
        current.blocked ||
        current.decision === 'BLOCK' ||
        current.recommendedAction !== 'restart_service' ||
        current.target !== current.service
      ) {
        return res.status(403).json({
          message: 'Recovery is blocked or the target is invalid'
        });
      }

      const automaticEligible =
        current.decision === 'AUTO_EXECUTE' &&
        current.executionAuthorized === true &&
        current.approvalRequired !== true &&
        current.riskScore < 30;

      const approvalEligible =
        ['GUARDED_AUTO', 'HUMAN_APPROVAL'].includes(current.decision) &&
        current.approvalRequired === true &&
        current.approvalStatus === 'approved' &&
        Boolean(current.approvedBy) &&
        Boolean(current.approvedAt);

      if (!automaticEligible && !approvalEligible) {
        return res.status(403).json({
          message: 'Valid recovery authorization is required'
        });
      }

      // Atomic execution claim: only one request can claim the incident.
      const claimConditions = {
        incidentId,
        blocked: false,
        recommendedAction: 'restart_service',
        $expr: { $eq: ['$target', '$service'] },
        recoveryStatus: {
          $nin: ['executing', 'completed']
        },
        $or: [
          {
            decision: 'AUTO_EXECUTE',
            executionAuthorized: true,
            approvalRequired: false,
            riskScore: { $lt: 30 }
          },
          {
            decision: {
              $in: ['GUARDED_AUTO', 'HUMAN_APPROVAL']
            },
            approvalRequired: true,
            approvalStatus: 'approved',
            approvedBy: { $exists: true },
            approvedAt: { $ne: null }
          }
        ]
      };

      const claimed = await Incident.findOneAndUpdate(
        claimConditions,
        {
          $set: {
            recoveryStatus: 'executing',
            executionStartedAt: new Date()
          }
        },
        {
          new: true,
          runValidators: true
        }
      );

      if (!claimed) {
        return res.status(409).json({
          message: 'Recovery was already claimed or authorization changed'
        });
      }

      claimedIncidentId = incidentId;

      const result = await executeRecovery({
        incidentId: claimed.incidentId,
        service: claimed.service,
        target: claimed.target,
        recommendedAction: claimed.recommendedAction,
        decision: claimed.decision,
        riskScore: claimed.riskScore,
        approvalRequired: claimed.approvalRequired,
        approvalStatus: claimed.approvalStatus,
        approvedBy: claimed.approvedBy,
        approvedAt: claimed.approvedAt,
        blocked: claimed.blocked,
        executionAuthorized: claimed.executionAuthorized
      });

      const verification = await verifyRecovery(result);

      claimed.executionResult = result;
      claimed.verification = verification;
      claimed.recoveryStatus = 'completed';
      claimed.status = 'recovery_simulated';

      await claimed.save();

      await writeAudit({
        incidentId,
        actorId: req.user._id,
        action: 'RECOVERY_SIMULATION',
        target: claimed.target,
        decision: 'SIMULATED',
        details: {
          result,
          verification
        }
      });

      return res.json({
        message: 'Recovery simulation completed',
        result,
        verification,
        incident: claimed
      });
    } catch (error) {
      // Do not leave an incident permanently stuck in executing.
      if (claimedIncidentId) {
        try {
          await Incident.findOneAndUpdate(
            {
              incidentId: claimedIncidentId,
              recoveryStatus: 'executing'
            },
            {
              $set: {
                recoveryStatus: 'failed'
              }
            }
          );

          await writeAudit({
            incidentId: claimedIncidentId,
            actorId: req.user?._id,
            action: 'RECOVERY_FAILURE',
            decision: 'FAILED',
            details: {
              message: 'Recovery simulation failed'
            }
          });
        } catch (recordError) {
          console.error(
            '[recovery] Could not record execution failure:',
            recordError.message
          );
        }
      }

      next(error);
    }
  }
);

// 5. READ AUDIT LOGS
router.get(
  '/audit',
  authorize('Admin', 'Engineer'),
  async (req, res, next) => {
    try {
      const querySchema = z.object({
        incidentId: z.string().min(3).max(100).optional()
      });

      const filters = querySchema.parse(req.query);
      const query = {};

      if (filters.incidentId) {
        query.incidentId = filters.incidentId;
      }

      const logs = await AuditLog.find(query)
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

      return res.json({ logs });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
