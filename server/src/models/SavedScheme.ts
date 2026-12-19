import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISavedSchemeDocument extends Document {
  userId: Types.ObjectId;
  schemeId: Types.ObjectId;
  savedAt: Date;
  notes?: string;
}

const SavedSchemeSchema = new Schema<ISavedSchemeDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    schemeId: { type: Schema.Types.ObjectId, ref: 'Scheme', required: true, index: true },
    savedAt: { type: Date, default: Date.now },
    notes: { type: String },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate bookmarks
SavedSchemeSchema.index({ userId: 1, schemeId: 1 }, { unique: true });

export const SavedScheme = mongoose.model<ISavedSchemeDocument>('SavedScheme', SavedSchemeSchema);

