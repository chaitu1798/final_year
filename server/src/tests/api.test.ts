import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import http from 'http';
import { app } from '../app';

let mongod: MongoMemoryServer;
let server: http.Server;
let baseUrl: string;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const address = server.address() as any;
      baseUrl = `http://localhost:${address.port}/api/v1`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Phase 1: REST API Integration Tests', () => {
  let authToken = '';

  it('GET /api/v1/health - should return 200 and healthy status', async () => {
    const res = await fetch(`${baseUrl}/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('healthy');
    expect(body.service).toContain('Government Scheme Eligibility Assistant');
  });

  it('POST /api/v1/auth/register - should create user and return JWT', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Venkata Rao',
        email: 'venkat@example.com',
        password: 'Password987!',
        preferredLanguage: 'te',
        phoneNumber: '9988776655',
      }),
    });

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.token).toBeDefined();
    expect(body.data.user.email).toBe('venkat@example.com');
    authToken = body.data.token;
  });

  it('POST /api/v1/auth/login - should authenticate and return JWT', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'venkat@example.com',
        password: 'Password987!',
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.token).toBeDefined();
  });

  it('GET /api/v1/profile - should fetch citizen profile for authenticated user', async () => {
    const res = await fetch(`${baseUrl}/profile`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.profile.state).toBe('Andhra Pradesh');
  });

  it('PUT /api/v1/profile - should update citizen profile details', async () => {
    const res = await fetch(`${baseUrl}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        age: 45,
        occupation: 'farmer',
        isFarmer: true,
        landOwnershipAcres: 3.2,
        annualIncomeINR: 120000,
        isBPLCardHolder: true,
        rationCardType: 'BPL',
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.profile.age).toBe(45);
    expect(body.data.profile.occupation).toBe('farmer');
    expect(body.data.profile.landOwnershipAcres).toBe(3.2);
    expect(body.data.profile.profileCompletenessPercentage).toBeGreaterThanOrEqual(50);
  });
});

