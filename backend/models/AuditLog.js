const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  incidentId: String,
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: String,
  target: String,
  decision: String,
  details: mongoose.Schema.Types.Mixed
}, { timestamps: true });

module.exports = mongoose.model('AuditLog', auditLogSchema);
