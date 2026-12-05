const mongoose = require('mongoose');

const approvalSchema = new mongoose.Schema({
  incidentId: { type: String, required: true },
  action: { type: String, required: true },
  target: { type: String, required: true },
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  usedAt: { type: Date, default: null },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Approval', approvalSchema);
