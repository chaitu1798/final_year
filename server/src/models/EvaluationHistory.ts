import mongoose, { Schema, Document, Types } from 'mongoose';
import { SchemeVerdict } from '../types';

export interface IEvaluationHistoryDocument extends Document {
  userId?: Types.ObjectId;
  profileSnapshot: Record<string, any>;
  resultsCount: {
    eligible: number;
    potentiallyEligible: number;
    notEligible: number;
    totalEvaluated: number;
  };
  evaluatedSchemes: Array<{
    schemeId: string;
    schemeName: string;
    verdict: SchemeVerdict;
    reasons: string[];
    missingFields: string[];
  }>;
  evaluatedAt: Date;
}

const EvaluationHistorySchema = new Schema<IEvaluationHistoryDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    profileSnapshot: { type: Schema.Types.Mixed, required: true },
    resultsCount: {
      eligible: { type: Number, default: 0 },
      potentiallyEligible: { type: Number, default: 0 },
      notEligible: { type: Number, default: 0 },
      totalEvaluated: { type: Number, default: 0 },
    },
    evaluatedSchemes: [
      {
        schemeId: { type: String, required: true },
        schemeName: { type: String, required: true },
        verdict: { type: String, required: true },
        reasons: [{ type: String }],
        missingFields: [{ type: String }],
      },
    ],
    evaluatedAt: { type: Date, default: Date.now, index: true },
  },
  {
    timestamps: true,
  }
);

export const EvaluationHistory = mongoose.model<IEvaluationHistoryDocument>(
  'EvaluationHistory',
  EvaluationHistorySchema
);

