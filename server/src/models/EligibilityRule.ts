import mongoose, { Schema, Document, Types } from 'mongoose';
import { ConstraintExpr, RuleStatus } from '../types';

export interface IEligibilityRuleDocument extends Document {
  schemeId: Types.ObjectId;
  clauseId: string;
  clauseText: {
    en: string;
    hi?: string;
    te?: string;
  };
  legalSourceReference: string;
  ruleEffectivePeriod?: string;
  sourceBackedCriteria?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  expression: ConstraintExpr;
  ruleWeight: number;
  isDecisive: boolean; // Whether evaluating this clause is mandatory to decide eligibility
  requiresOfficialVerification?: boolean;
  verificationAgency?: string;
  status: RuleStatus;
  version: number;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const EligibilityRuleSchema = new Schema<IEligibilityRuleDocument>(
  {
    schemeId: { type: Schema.Types.ObjectId, ref: 'Scheme', required: true, index: true },
    clauseId: { type: String, required: true, index: true },
    clauseText: {
      en: { type: String, required: true },
      hi: { type: String },
      te: { type: String },
    },
    legalSourceReference: { type: String, required: true },
    ruleEffectivePeriod: { type: String },
    sourceBackedCriteria: { type: String },
    effectiveFrom: { type: String },
    effectiveTo: { type: String },
    expression: { type: Schema.Types.Mixed, required: true },
    ruleWeight: { type: Number, default: 10 },
    isDecisive: { type: Boolean, default: true },
    requiresOfficialVerification: { type: Boolean, default: false },
    verificationAgency: { type: String },
    status: { 
      type: String, 
      enum: ['draft', 'reviewed', 'approved', 'rejected', 'deprecated'], 
      default: 'approved',
      index: true 
    },
    version: { type: Number, default: 1 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

export const EligibilityRule = mongoose.model<IEligibilityRuleDocument>('EligibilityRule', EligibilityRuleSchema);
