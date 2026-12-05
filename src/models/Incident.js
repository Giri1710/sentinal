
import mongoose from 'mongoose';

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
      required: true
    },

    metrics: {
  cpu: Number,
  memory: Number,
  latencyMs: Number,
  availability: Number
},

    evidence: [String],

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

    status: {
      type: String,
      default: 'detected'
    }
  },
  {
    timestamps: true
  }
);

export const Incident = mongoose.model('Incident', incidentSchema);
