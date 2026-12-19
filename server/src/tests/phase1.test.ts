import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { AuthService } from '../services/authService';
import { ProfileService } from '../services/profileService';
import { User } from '../models/User';
import { CitizenProfile } from '../models/CitizenProfile';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Phase 1: Foundation Tests', () => {
  it('should register a new citizen with hashed password and auto-created profile', async () => {
    const citizenData = {
      name: 'Kalyan Ram',
      email: 'kalyan@example.com',
      password: 'SecurePassword123!',
      preferredLanguage: 'te' as const,
      phoneNumber: '9876543210',
    };

    const res = await AuthService.register(citizenData);

    expect(res).toBeDefined();
    expect(res.token).toBeDefined();
    expect(res.user.email).toBe('kalyan@example.com');
    expect(res.user.role).toBe('citizen');
    expect(res.user.preferredLanguage).toBe('te');

    // Verify user in database has hashed password
    const dbUser = await User.findById(res.user.id);
    expect(dbUser).not.toBeNull();
    expect(dbUser!.passwordHash).not.toBe(citizenData.password);
    expect(dbUser!.passwordHash.startsWith('$2')).toBe(true);

    // Verify auto-created profile exists
    const profile = await CitizenProfile.findOne({ userId: res.user.id });
    expect(profile).not.toBeNull();
    expect(profile!.state).toBe('Andhra Pradesh');
    expect(profile!.profileCompletenessPercentage).toBeGreaterThanOrEqual(0);
  });

  it('should reject registration with duplicate email', async () => {
    await expect(
      AuthService.register({
        name: 'Another User',
        email: 'kalyan@example.com',
        password: 'AnotherPassword123!',
      })
    ).rejects.toThrow('already exists');
  });

  it('should authenticate valid user credentials during login', async () => {
    const loginRes = await AuthService.login({
      email: 'kalyan@example.com',
      password: 'SecurePassword123!',
    });

    expect(loginRes.token).toBeDefined();
    expect(loginRes.user.name).toBe('Kalyan Ram');
  });

  it('should reject invalid password during login', async () => {
    await expect(
      AuthService.login({
        email: 'kalyan@example.com',
        password: 'WrongPassword!',
      })
    ).rejects.toThrow('Invalid email or password');
  });

  it('should update citizen profile and correctly recalculate completeness percentage', async () => {
    const user = await User.findOne({ email: 'kalyan@example.com' });
    expect(user).not.toBeNull();

    const updatedProfile = await ProfileService.updateProfile(user!._id.toString(), {
      age: 42,
      gender: 'male',
      occupation: 'farmer',
      isFarmer: true,
      annualIncomeINR: 140000,
      landOwnershipAcres: 2.5,
      isBPLCardHolder: true,
      district: 'Guntur',
      casteCategory: 'OBC',
    } as any);

    expect(updatedProfile).toBeDefined();
    expect(updatedProfile!.age).toBe(42);
    expect(updatedProfile!.occupation).toBe('farmer');
    expect(updatedProfile!.annualIncomeINR).toBe(140000);
    expect(updatedProfile!.landOwnershipAcres).toBe(2.5);
    expect(updatedProfile!.profileCompletenessPercentage).toBeGreaterThan(60);
  });
});

