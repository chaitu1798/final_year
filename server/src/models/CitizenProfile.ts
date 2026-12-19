import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IDependent {
  relation: 'child' | 'spouse' | 'parent';
  age: number;
  gender: 'male' | 'female';
  educationStage?: string;
}

export interface ICitizenProfileDocument extends Document {
  userId: Types.ObjectId;
  age?: number;
  gender?: 'male' | 'female' | 'transgender' | 'other';
  casteCategory?: 'General' | 'OBC' | 'SC' | 'ST' | 'EWS';
  maritalStatus?: 'single' | 'married' | 'widowed' | 'divorced';
  isPhysicallyDisabled?: boolean;
  disabilityPercentage?: number;
  state: string;
  district?: string;
  residenceArea?: 'rural' | 'urban';
  occupation?: string;
  annualIncomeINR?: number;
  isBPLCardHolder?: boolean;
  rationCardType?: 'AAY' | 'BPL' | 'APL' | 'None';
  isIncomeTaxPayer?: boolean;
  isFarmer?: boolean;
  landOwnershipAcres?: number;
  isTenantFarmer?: boolean;
  educationLevel?: 'illiterate' | 'primary' | 'secondary' | 'higher_secondary' | 'graduate' | 'post_graduate';
  isCurrentlyEnrolledStudent?: boolean;
  familySize?: number;
  hasGirlChild?: boolean;
  girlChildAge?: number;
  dependents: IDependent[];
  idLast4?: string;
  aadhaarVerified?: boolean;
  verificationEvidence?: Record<string, 'VERIFIED' | 'UNVERIFIED' | 'PENDING'>;
  profileCompletenessPercentage: number;
  lastUpdatedByOCR?: Date;
  updatedAt: Date;
  createdAt: Date;
}

const DependentSchema = new Schema<IDependent>(
  {
    relation: { type: String, enum: ['child', 'spouse', 'parent'], required: true },
    age: { type: Number, required: true },
    gender: { type: String, enum: ['male', 'female'], required: true },
    educationStage: { type: String },
  },
  { _id: false }
);

const CitizenProfileSchema = new Schema<ICitizenProfileDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    age: { type: Number, min: 0, max: 120 },
    gender: { type: String, enum: ['male', 'female', 'transgender', 'other'] },
    casteCategory: { type: String, enum: ['General', 'OBC', 'SC', 'ST', 'EWS'] },
    maritalStatus: { type: String, enum: ['single', 'married', 'widowed', 'divorced'] },
    isPhysicallyDisabled: { type: Boolean, default: false },
    disabilityPercentage: { type: Number, min: 0, max: 100 },
    state: { type: String, required: true, default: 'Andhra Pradesh' },
    district: { type: String, trim: true },
    residenceArea: { type: String, enum: ['rural', 'urban'], default: 'rural' },
    occupation: { type: String, trim: true },
    annualIncomeINR: { type: Number, min: 0 },
    isBPLCardHolder: { type: Boolean, default: false },
    rationCardType: { type: String, enum: ['AAY', 'BPL', 'APL', 'None'], default: 'None' },
    isIncomeTaxPayer: { type: Boolean, default: false },
    isFarmer: { type: Boolean, default: false },
    landOwnershipAcres: { type: Number, default: 0, min: 0 },
    isTenantFarmer: { type: Boolean, default: false },
    educationLevel: { type: String, enum: ['illiterate', 'primary', 'secondary', 'higher_secondary', 'graduate', 'post_graduate'] },
    isCurrentlyEnrolledStudent: { type: Boolean, default: false },
    familySize: { type: Number, min: 1, default: 1 },
    hasGirlChild: { type: Boolean, default: false },
    girlChildAge: { type: Number },
    dependents: [DependentSchema],
    idLast4: { type: String, trim: true },
    aadhaarVerified: { type: Boolean, default: false },
    verificationEvidence: { type: Schema.Types.Mixed, default: {} },
    profileCompletenessPercentage: { type: Number, default: 0, min: 0, max: 100 },
    lastUpdatedByOCR: { type: Date },
  },
  {
    timestamps: true,
  }
);

export const CitizenProfile = mongoose.model<ICitizenProfileDocument>('CitizenProfile', CitizenProfileSchema);

