import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAuditLogDocument extends Document {
  actorId?: Types.ObjectId;
  actorRole: 'citizen' | 'admin' | 'system' | 'guest';
  action: string;
  targetResource?: string;
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, any>;
  timestamp: Date;
}

const AuditLogSchema = new Schema<IAuditLogDocument>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    actorRole: { type: String, enum: ['citizen', 'admin', 'system', 'guest'], required: true },
    action: { type: String, required: true, index: true },
    targetResource: { type: String },
    ipAddress: { type: String },
    userAgent: { type: String },
    details: { type: Schema.Types.Mixed },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  {
    timestamps: false,
  }
);

// Immutability Guardrail: Block update and delete operations at Mongoose ODM layer
AuditLogSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany'] as any, function () {
  throw new Error('Security Violation: Audit logs are immutable and cannot be updated or deleted.');
});

export const AuditLog = mongoose.model<IAuditLogDocument>('AuditLog', AuditLogSchema);

