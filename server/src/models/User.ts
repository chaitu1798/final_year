import mongoose, { Schema, Document } from 'mongoose';
import { UserRole, SupportedLanguage } from '../types';

export interface IUserDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phoneNumber?: string;
  preferredLanguage: SupportedLanguage;
  isEmailVerified: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['citizen', 'admin'], default: 'citizen', index: true },
    phoneNumber: { type: String, trim: true, sparse: true },
    preferredLanguage: { type: String, enum: ['en', 'hi', 'te'], default: 'en' },
    isEmailVerified: { type: Boolean, default: false },
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.model<IUserDocument>('User', UserSchema);

