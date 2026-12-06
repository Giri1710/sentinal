
const router = require('express').Router();
const crypto = require('crypto');
const { z } = require('zod');

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

const Incident = require('../models/Incident');
const Approval = require('../models/Approval');
const AuditLog = require('../models/AuditLog');

const { evaluateRisk } = require('../security/trustScore');
const { assessBlastRadius } = require('../recovery/blastRadius');
const { executeRecovery } = require('../recovery/recoveryEngine');
const { verifyRecovery } = require('../recovery/verification');
const { sendApprovalEmail } = require('../utils/email');

const incidentSchema = z.object({
  incidentId: z.string().min(3),
  service: z.string().min(1),
  type: z.string().optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  metrics: z.record(z.any()).optional(),
  rootCause: z.string().optional(),
  evidence: z.array(z.string()).optional(),
  recommendedAction: z.string().min(1),
  target: z.string().min(1),
  aiConfidence: z.number().min(0).max(100).optional(),
  serviceCriticality: z.number().min(0).max(100).optional(),
  blastRadius: z.number().min(0).max(100).optional(),
  dataLossPotential: z.number().min(0).max(100).optional(),
  reversibility: z.number().min(0).max(100).optional()
});

// All routes require authentication
router.use(authenticate);

// 1. EVALUATE INCIDENT
router.post('/evaluate', authorize('Admin', 'Engineer'), async (req, res, next) => {
  try {
    const incident = incidentSchema.parse(req.body);

    const blast = assessBlastRadius(incident.service);

    const evaluation = evaluateRisk({
      ...incident,
      blastRadius: incident.blastRadius ?? blast.blastRadius
    });

    const saved = await Incident.findOneAndUpdate(
      { incidentId: incident.incidentId },
      {
        ...incident,
        riskScore: evaluation.riskScore,
        decision: evaluation.decision,
        status: evaluation.decision
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await AuditLog.create({
      incidentId: incident.incidentId,
      actorId: req.user.id,
      action: 'EVALUATE',
      target: incident.target,
      decision: evaluation.decision,
      details: { riskScore: evaluation.riskScore, blast }
    });

    res.json({ ...evaluation, blastRadius: blast, incident: saved });
  } catch (error) {
    next(error);
  }
});

// 2. EXECUTE RECOVERY
router.post('/execute', authorize('Admin', 'Engineer'), async (req, res, next) => {
  try {
    const schema = z.object({
      incidentId: z.string(),
      service: z.string(),
      recommendedAction: z.string(),
      target: z.string(),
      riskDecision: z.enum(['AUTO_EXECUTE', 'GUARDED_AUTO'])
    });

    const data = schema.parse(req.body);

    const result = await executeRecovery(data);
    const verification = await verifyRecovery(result);

    await AuditLog.create({
      incidentId: data.incidentId,
      actorId: req.user.id,
      action: data.recommendedAction,
      target: data.target,
      decision: verification.verified
        ? 'SIMULATED_SUCCESS'
        : 'VERIFICATION_FAILED',
      details: { result, verification }
    });

    res.json({ result, verification });
  } catch (error) {
    next(error);
  }
});

// 3. REQUEST APPROVAL
router.post('/request-approval', authorize('Admin', 'Engineer'), async (req, res, next) => {
  try {
    const schema = z.object({
      incidentId: z.string(),
      recommendedAction: z.string(),
      target: z.string()
    });

    const data = schema.parse(req.body);

    const otp = String(crypto.randomInt(100000, 1000000));

    const pepper = process.env.OTP_PEPPER || process.env.JWT_SECRET;

    const otpHash = crypto
      .createHash('sha256')
      .update(`${otp}:${pepper}`)
      .digest('hex');

    await Approval.create({
      incidentId: data.incidentId,
      action: data.recommendedAction,
      target: data.target,
      otpHash,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      requestedBy: req.user.id
    });

    const approver = process.env.APPROVER_EMAIL;

    if (approver) {
      await sendApprovalEmail(approver, {
        incidentId: data.incidentId,
        action: data.recommendedAction,
        target: data.target,
        otp
      });
    }

    await AuditLog.create({
      incidentId: data.incidentId,
      actorId: req.user.id,
      action: 'REQUEST_APPROVAL',
      target: data.target,
      decision: 'PENDING'
    });

    const response = {
      message: 'Approval request created; code expires in five minutes'
    };

    if (process.env.NODE_ENV !== 'production' && !process.env.EMAIL_USER) {
      response.demoOtp = otp;
    }

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
});

// 4. APPROVE RECOVERY
router.post('/approve', authorize('Admin'), async (req, res, next) => {
  try {
    const { incidentId, otp } = z.object({
      incidentId: z.string().min(3),
      otp: z.string().regex(/^\d{6}$/)
    }).parse(req.body);

    const approval = await Approval.findOne({
      incidentId,
      usedAt: null,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: 5 }
    }).sort({ createdAt: -1 });

    if (!approval) {
      return res.status(400).json({
        message: 'Approval not found, expired or already used'
      });
    }

    // DEBUG LOGS: Compare requester and approver IDs
    console.log('---------- APPROVAL DEBUG ----------');
    console.log('Requester ID:', approval.requestedBy.toString());
    console.log('Approver ID:', req.user.id);
    console.log('Approver Email:', req.user.email);
    console.log('------------------------------------');

    // Prevent self-approval
    if (approval.requestedBy.toString() === req.user.id.toString()) {
      return res.status(403).json({
        message: 'You cannot approve your own recovery request'
      });
    }

    const pepper = process.env.OTP_PEPPER || process.env.JWT_SECRET;

    const submittedHash = crypto
      .createHash('sha256')
      .update(`${otp}:${pepper}`)
      .digest('hex');

    const match = crypto.timingSafeEqual(
      Buffer.from(submittedHash),
      Buffer.from(approval.otpHash)
    );

    if (!match) {
      approval.attempts += 1;
      await approval.save();

      return res.status(400).json({
        message: 'Invalid approval code'
      });
    }

    approval.usedAt = new Date();
    await approval.save();

    await AuditLog.create({
      incidentId,
      actorId: req.user.id,
      action: approval.action,
      target: approval.target,
      decision: 'APPROVED',
      details: { approvalId: approval.id }
    });

    res.json({
      message: 'Approval validated and recorded',
      approved: true,
      action: approval.action,
      target: approval.target
    });
  } catch (error) {
    next(error);
  }
});

// 5. AUDIT LOGS
router.get('/audit', authorize('Admin', 'Engineer'), async (req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ logs });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
