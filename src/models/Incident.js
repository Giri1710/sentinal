
import mongoose from 'mongoose';

const riskFactorsSchema = new mongoose.Schema(
  {
    actionDanger: { type: Number, min: 0, max: 100 },
    serviceCriticality: { type: Number, min: 0, max: 100 },
    blastRadius: { type: Number, min: 0, max: 100 },
    dataLossPotential: { type: Number, min: 0, max: 100 },
    reversibility: { type: Number, min: 0, max: 100 }
  },
  { _id: false }
);

const verificationSchema = new mongoose.Schema(
  {
    verified: { type: Boolean, default: false },
    serviceHealthy: {
      type: Boolean,
      default: null
    },
    checkedAt: Date,
    note: String
  },
  { _id: false }
);

const executionSchema = new mongoose.Schema(
  {
    executed: { type: Boolean, default: false },
    simulated: { type: Boolean, default: true },
    action: String,
    target: String,
    message: String,
    completedAt: Date
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },

    service: {
      type: String,
      required: true,
      index: true
    },

    type: {
      type: String,
      required: true,
      index: true
    },

    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      required: true,
      index: true
    },

    metrics: {
      cpu: Number,
      memory: Number,
      latencyMs: Number,
      availability: Number
    },

    evidence: {
      type: [String],
      default: []
    },

    rootCause: {
      type: String,
      default: ''
    },

    aiConfidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0
    },

    investigationNotes: {
      type: String,
      default: ''
    },

    similarIncidentCount: {
      type: Number,
      default: 0
    },

    recommendedAction: {
      type: String,
      default: 'human_investigation'
    },

    target: String,

    rationale: String,

    executionAuthorized: {
      type: Boolean,
      default: false
    },

    riskScore: {
      type: Number,
      min: 0,
      max: 100
    },

    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high']
    },

    decision: {
      type: String,
      enum: [
        'AUTO_EXECUTE',
        'GUARDED_AUTO',
        'HUMAN_APPROVAL',
        'BLOCK'
      ]
    },

    approvalRequired: {
      type: Boolean,
      default: false
    },

    blocked: {
      type: Boolean,
      default: false
    },

    riskReasons: {
      type: [String],
      default: []
    },

    riskFactors: riskFactorsSchema,

    blastRadius: {
      type: Number,
      min: 0,
      max: 100
    },

    affectedServices: {
      type: [String],
      default: []
    },

    evaluatedAt: Date,

    approvalStatus: {
      type: String,
      enum: [
        'not_required',
        'pending',
        'approved',
        'rejected',
        'expired'
      ],
      default: 'not_required'
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },

    approvedAt: Date,

    recoveryStatus: {
      type: String,
      enum: [
        'not_started',
        'pending_approval',
        'approved',
        'executing',
        'completed',
        'failed',
        'blocked'
      ],
      default: 'not_started'
    },

    executionStartedAt: Date,

    executionResult: executionSchema,

    verification: verificationSchema,

    status: {
      type: String,
      default: 'detected',
      index: true
    }
  },
  {
    timestamps: true
  }
);

export const Incident =
  mongoose.models.Incident ||
  mongoose.model('Incident', incidentSchema);
