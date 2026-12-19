import mongoose, { Schema, Document, Types } from 'mongoose';
import { ApplicationStatus } from '../types';

export interface IApplicationRecordDocument extends Document {
  userId: Types.ObjectId;
  schemeId: Types.ObjectId;
  applicationReferenceNumber: string;
  submissionDate: Date;
  status: ApplicationStatus;
  statusHistory: Array<{
    status: ApplicationStatus;
    timestamp: Date;
    note?: string;
  }>;
  deadlineDate?: Date;
  appliedThrough: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ApplicationRecordSchema = new Schema<IApplicationRecordDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    schemeId: { type: Schema.Types.ObjectId, ref: 'Scheme', required: true, index: true },
    applicationReferenceNumber: { type: String, required: true, trim: true, index: true },
    submissionDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'],
      default: 'submitted',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        note: { type: String },
      },
    ],
    deadlineDate: { type: Date },
    appliedThrough: { type: String, default: 'Online Portal' },
    notes: { type: String },
  },
  {
    timestamps: true,
  }
);

export const ApplicationRecord = mongoose.model<IApplicationRecordDocument>('ApplicationRecord', ApplicationRecordSchema);

