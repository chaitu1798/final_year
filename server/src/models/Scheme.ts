import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISchemeDocument extends Document {
  schemeId: string;
  name: {
    en: string;
    hi: string;
    te: string;
  };
  shortDescription: {
    en: string;
    hi: string;
    te: string;
  };
  level: 'Central' | 'State';
  state: string; // 'All' or 'Andhra Pradesh'
  department: string;
  category: string; // 'Agriculture and Farmers', 'Education and Scholarships', etc.
  targetBeneficiaries: string[];
  incomeRestrictions?: {
    maxIncomeINR?: number;
    requiresBPL?: boolean;
    excludesTaxPayers?: boolean;
  };
  ageRestrictions?: {
    minAge?: number;
    maxAge?: number;
  };
  benefitType: 'Direct Benefit Transfer' | 'Subsidy' | 'Insurance' | 'Loan' | 'Scholarship' | 'In-Kind' | 'Financial Assistance';
  financialBenefitDetails: {
    en: string;
    hi: string;
    te: string;
  };
  benefitAmountINR?: number;
  benefitDiscrepancy?: {
    status: 'VERIFIED' | 'CONFLICTING';
    note: string;
    conflictingSources: Array<{
      source: string;
      amountINR: number;
      url: string;
    }>;
  };
  interestRateHistory?: Array<{
    period: string;
    ratePercent: number;
    notificationRef: string;
  }>;
  requiredDocuments: string[];
  applicationMode: 'Online' | 'Offline' | 'Both';
  applicationProcedure: {
    en: string;
    hi: string;
    te: string;
  };
  status: 'ACTIVE' | 'HISTORICAL' | 'DISCONTINUED' | 'UNDER_VERIFICATION';
  successorSchemeId?: string;
  ruleEffectivePeriod?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  sourceDocumentReference?: string;
  officialPortalUrl: string;
  officialApplicationUrl?: string;
  officialSourceUrl: string; // Official gazette or portal verification link
  sourcePublicationDate?: Date;
  lastVerifiedDate: Date;
  verificationStatus: 'verified' | 'unverified' | 'draft' | 'archived' | 'UNDER_VERIFICATION' | 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'CONFLICTING' | 'HISTORICAL' | 'UNAVAILABLE';
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  version: number;
  isActive: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const LocalizedStringSchema = new Schema(
  {
    en: { type: String, required: true },
    hi: { type: String, required: true },
    te: { type: String, required: true },
  },
  { _id: false }
);

const SchemeSchema = new Schema<ISchemeDocument>(
  {
    schemeId: { type: String, required: true, unique: true, trim: true, index: true },
    name: { type: LocalizedStringSchema, required: true },
    shortDescription: { type: LocalizedStringSchema, required: true },
    level: { type: String, enum: ['Central', 'State'], required: true, index: true },
    state: { type: String, required: true, default: 'All', index: true },
    department: { type: String, required: true, index: true },
    category: { type: String, required: true, index: true, default: 'Social Welfare' },
    targetBeneficiaries: [{ type: String }],
    incomeRestrictions: {
      maxIncomeINR: { type: Number },
      requiresBPL: { type: Boolean },
      excludesTaxPayers: { type: Boolean },
    },
    ageRestrictions: {
      minAge: { type: Number },
      maxAge: { type: Number },
    },
    benefitType: { 
      type: String, 
      enum: ['Direct Benefit Transfer', 'Subsidy', 'Insurance', 'Loan', 'Scholarship', 'In-Kind', 'Financial Assistance'], 
      required: true 
    },
    financialBenefitDetails: { type: LocalizedStringSchema, required: true },
    benefitAmountINR: { type: Number },
    benefitDiscrepancy: { type: Schema.Types.Mixed },
    interestRateHistory: { type: [Schema.Types.Mixed], default: undefined },
    requiredDocuments: [{ type: String }],
    applicationMode: { type: String, enum: ['Online', 'Offline', 'Both'], default: 'Online' },
    applicationProcedure: { type: LocalizedStringSchema, required: true },
    status: { 
      type: String, 
      enum: ['ACTIVE', 'HISTORICAL', 'DISCONTINUED', 'UNDER_VERIFICATION'], 
      default: 'ACTIVE',
      index: true 
    },
    successorSchemeId: { type: String, trim: true },
    ruleEffectivePeriod: { type: String },
    effectiveFrom: { type: String },
    effectiveTo: { type: String },
    sourceDocumentReference: { type: String },
    officialPortalUrl: { type: String, required: true },
    officialApplicationUrl: { type: String },
    officialSourceUrl: { type: String, required: true },
    sourcePublicationDate: { type: Date },
    lastVerifiedDate: { type: Date, default: Date.now },
    verificationStatus: { 
      type: String, 
      enum: ['verified', 'unverified', 'draft', 'archived', 'UNDER_VERIFICATION', 'VERIFIED', 'PARTIALLY_VERIFIED', 'CONFLICTING', 'HISTORICAL', 'UNAVAILABLE'], 
      default: 'verified',
      index: true 
    },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    version: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true, index: true },
    tags: [{ type: String, index: true }],
  },
  {
    timestamps: true,
  }
);

SchemeSchema.index({
  'name.en': 'text',
  'shortDescription.en': 'text',
  department: 'text',
  category: 'text',
  tags: 'text',
});

export const Scheme = mongoose.model<ISchemeDocument>('Scheme', SchemeSchema);
