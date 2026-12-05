import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  incidentId: {
    type: String,
    index: true
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  action: String,
  target: String,
  decision: String,
  details: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

auditLogSchema.index({
  incidentId: 1,
  createdAt: -1
});

export const AuditLog =
  mongoose.models.AuditLog ||
  mongoose.model('AuditLog', auditLogSchema);