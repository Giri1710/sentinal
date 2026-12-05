const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  incidentId: { type: String, required: true, unique: true },
  service: { type: String, required: true },
  type: String,
  severity: String,
  metrics: mongoose.Schema.Types.Mixed,
  rootCause: String,
  evidence: [String],
  recommendedAction: String,
  target: String,
  riskScore: Number,
  decision: String,
  status: { type: String, default: 'EVALUATED' }
}, { timestamps: true });

module.exports = mongoose.model('Incident', incidentSchema);
