import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, IUserDocument } from '../models/User';
import { CitizenProfile } from '../models/CitizenProfile';
import { config } from '../config/env';
import { UserRole, SupportedLanguage, UserTokenPayload } from '../types';

function createHttpError(message: string, statusCode: number): Error {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
}

export class AuthService {
  static async register(data: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
    preferredLanguage?: SupportedLanguage;
    phoneNumber?: string;
  }) {
    const existing = await User.findOne({ email: data.email.toLowerCase().trim() });
    if (existing) {
      throw createHttpError('An account with this email address already exists.', 409);
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const user = await User.create({
      name: data.name.trim(),
      email: data.email.toLowerCase().trim(),
      passwordHash,
      role: data.role || 'citizen',
      preferredLanguage: data.preferredLanguage || 'en',
      phoneNumber: data.phoneNumber?.trim(),
      isEmailVerified: false,
    });

    // Automatically create empty citizen profile
    await CitizenProfile.create({
      userId: user._id,
      state: 'Andhra Pradesh',
      profileCompletenessPercentage: 10,
    });

    const token = this.generateToken(user);

    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  static async login(data: { email: string; password: string }) {
    const user = await User.findOne({ email: data.email.toLowerCase().trim() });
    if (!user) {
      throw createHttpError('Invalid email or password.', 401);
    }

    const isValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!isValid) {
      throw createHttpError('Invalid email or password.', 401);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = this.generateToken(user);

    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  static async getCurrentUser(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw createHttpError('User not found.', 404);
    }
    return this.sanitizeUser(user);
  }

  private static generateToken(user: IUserDocument): string {
    const payload: UserTokenPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    };

    return jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as any,
    });
  }

  private static sanitizeUser(user: IUserDocument) {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      phoneNumber: user.phoneNumber,
      preferredLanguage: user.preferredLanguage,
      createdAt: user.createdAt,
    };
  }
}
