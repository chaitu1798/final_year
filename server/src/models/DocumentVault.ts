import mongoose, { Schema, Document, Types } from 'mongoose';
import { DocumentType } from '../types';

export interface IDocumentVaultDocument extends Document {
  userId: Types.ObjectId;
  documentType: DocumentType;
  originalFileName: string;
  storagePath?: string;
  gridfsFileId?: Types.ObjectId;
  mimeType: string;
  fileSizeBytes: number;
  ocrConfidence: number;
  rawExtractedText?: string;
  extractedFields: {
    fullName?: string;
    dob?: string;
    gender?: string;
    idLast4?: string;
    incomeReportedINR?: number;
    casteCategory?: string;
    landAcres?: number;
    issueDate?: string;
    expiryDate?: string;
    issuingAuthority?: string;
  };
  isCitizenConfirmed: boolean;
  confirmedAt?: Date;
  userCorrectionApplied: boolean;
  encryptionAlgorithm: 'AES-256-GCM';
  ivHex: string;
  authTagHex: string;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentVaultSchema = new Schema<IDocumentVaultDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    documentType: {
      type: String,
      enum: [
        'aadhaar',
        'pan',
        'income_certificate',
        'caste_certificate',
        'ration_card',
        'land_record',
        'bank_passbook',
        'birth_certificate',
        'other',
      ],
      required: true,
    },
    originalFileName: { type: String, required: true },
    storagePath: { type: String },
    gridfsFileId: { type: Schema.Types.ObjectId, index: true },
    mimeType: { type: String, required: true },
    fileSizeBytes: { type: Number, required: true },
    ocrConfidence: { type: Number, default: 0 },
    rawExtractedText: { type: String },
    extractedFields: {
      fullName: { type: String },
      dob: { type: String },
      gender: { type: String },
      idLast4: { type: String },
      incomeReportedINR: { type: Number },
      casteCategory: { type: String },
      landAcres: { type: Number },
      issueDate: { type: String },
      expiryDate: { type: String },
      issuingAuthority: { type: String },
    },
    isCitizenConfirmed: { type: Boolean, default: false, index: true },
    confirmedAt: { type: Date },
    userCorrectionApplied: { type: Boolean, default: false },
    encryptionAlgorithm: { type: String, default: 'AES-256-GCM' },
    ivHex: { type: String, required: true },
    authTagHex: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

export const DocumentVault = mongoose.model<IDocumentVaultDocument>('DocumentVault', DocumentVaultSchema);

