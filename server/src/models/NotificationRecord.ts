import mongoose, { Schema, Document, Types } from 'mongoose';

export interface INotificationRecordDocument extends Document {
  userId: Types.ObjectId;
  title: string;
  message: string;
  type: 'deadline_alert' | 'scheme_matched' | 'document_expiry' | 'application_status_update' | 'system';
  relatedSchemeId?: Types.ObjectId;
  relatedApplicationId?: Types.ObjectId;
  isRead: boolean;
  scheduledFor?: Date;
  sentAt?: Date;
  deliveryChannel: 'in_app' | 'email' | 'both';
  emailDeliveryStatus?: 'pending' | 'sent' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

const NotificationRecordSchema = new Schema<INotificationRecordDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['deadline_alert', 'scheme_matched', 'document_expiry', 'application_status_update', 'system'],
      default: 'system',
      index: true,
    },
    relatedSchemeId: { type: Schema.Types.ObjectId, ref: 'Scheme' },
    relatedApplicationId: { type: Schema.Types.ObjectId, ref: 'ApplicationRecord' },
    isRead: { type: Boolean, default: false, index: true },
    scheduledFor: { type: Date },
    sentAt: { type: Date },
    deliveryChannel: { type: String, enum: ['in_app', 'email', 'both'], default: 'in_app' },
    emailDeliveryStatus: { type: String, enum: ['pending', 'sent', 'failed'] },
  },
  {
    timestamps: true,
  }
);

export const NotificationRecord = mongoose.model<INotificationRecordDocument>('NotificationRecord', NotificationRecordSchema);

