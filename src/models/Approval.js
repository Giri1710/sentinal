import mongoose from 'mongoose';

const approvalSchema = new mongoose.Schema({
  incidentId: {
    type: String,
    required: true,
    index: true
  },
  action: {
    type: String,
    required: true
  },
  target: {
    type: String,
    required: true
  },
  otpHash: {
    type: String,
    required: true,
    select: false
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true
  },
  attempts: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  usedAt: {
    type: Date,
    default: null
  },
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

approvalSchema.index({
  incidentId: 1,
  createdAt: -1
});

export const Approval =
  mongoose.models.Approval ||
  mongoose.model('Approval', approvalSchema);