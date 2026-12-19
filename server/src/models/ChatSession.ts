import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IChatMessageEntry {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  schemes?: Array<{
    id: string;
    slug: string;
    name: string;
    category: string;
    level: string;
    officialPortalUrl: string;
    verdict?: string;
    explanation?: string;
  }>;
  suggestedFollowUp?: string;
  timestamp: Date;
}

export interface IChatSessionDocument extends Document {
  userId: Types.ObjectId;
  messages: IChatMessageEntry[];
  extractedProfile: Record<string, any>;
  updatedAt: Date;
  createdAt: Date;
}

const ChatSessionSchema = new Schema<IChatSessionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    messages: [
      {
        id: { type: String, required: true },
        role: { type: String, enum: ['user', 'assistant'], required: true },
        content: { type: String, required: true },
        schemes: { type: [Schema.Types.Mixed], default: undefined },
        suggestedFollowUp: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    extractedProfile: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const ChatSession = mongoose.model<IChatSessionDocument>('ChatSession', ChatSessionSchema);
