import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import http from 'http';
import { app } from '../app';
import { SchemeIngestionService } from '../services/schemeIngestionService';
import { verifiedSchemesSeedData } from '../data/seedSchemes';
import { AuthService } from '../services/authService';

let mongod: MongoMemoryServer;
let server: http.Server;
let baseUrl: string;

let citizenToken: string;
let adminToken: string;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);

  await SchemeIngestionService.importSchemesBatch(verifiedSchemesSeedData);

  const citizen = await AuthService.register({
    name: 'Ramesh Naidu',
    email: 'ramesh.naidu@example.com',
    password: 'Password123!',
    role: 'citizen',
    preferredLanguage: 'te',
  });
  citizenToken = citizen.token;

  const admin = await AuthService.register({
    name: 'State Admin',
    email: 'state.admin@ap.gov.in',
    password: 'AdminPassword123!',
    role: 'admin',
  });
  adminToken = admin.token;

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const address = server.address() as any;
      baseUrl = `http://localhost:${address.port}/api/v1`;
      resolve();
    });
  });
});

afterAll(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Phase 2: Scheme & Eligibility API Integration Tests', () => {
  it('GET /api/v1/schemes - should list all verified schemes with pagination', async () => {
    const res = await fetch(`${baseUrl}/schemes?limit=10`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.total).toBeGreaterThanOrEqual(13);
    expect(body.schemes.length).toBeLessThanOrEqual(10);
  });

  it('GET /api/v1/schemes/categories - should list distinct scheme categories', async () => {
    const res = await fetch(`${baseUrl}/schemes/categories`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.categories).toContain('Agriculture and Farmers');
    expect(body.categories).toContain('Healthcare');
    expect(body.categories).toContain('Housing');
  });

  it('GET /api/v1/schemes/state/Andhra Pradesh - should return Central and AP schemes', async () => {
    const res = await fetch(`${baseUrl}/schemes/state/Andhra%20Pradesh`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.total).toBeGreaterThanOrEqual(10);
  });

  it('GET /api/v1/schemes/:idOrSlug - should return scheme details and its eligibility rules', async () => {
    const res = await fetch(`${baseUrl}/schemes/ysr-rythu-bharosa`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.scheme.schemeId).toBe('ysr-rythu-bharosa');
    expect(body.rules.length).toBeGreaterThan(0);
  });

  it('POST /api/v1/schemes/compare - should return side-by-side comparison for 2 schemes', async () => {
    const res = await fetch(`${baseUrl}/schemes/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        schemeIds: ['pm-kisan', 'ysr-rythu-bharosa'],
      }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.comparison).toHaveLength(2);
    expect(body.comparison[0].approvedRules).toBeDefined();
  });

  it('POST /api/v1/eligibility/evaluate - should deterministically evaluate an AP farmer profile', async () => {
    const res = await fetch(`${baseUrl}/eligibility/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        state: 'Andhra Pradesh',
        isFarmer: true,
        landOwnershipAcres: 2.5,
        isIncomeTaxPayer: false,
        annualIncomeINR: 100000,
        isBPLCardHolder: true,
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.summary.totalEligible).toBeGreaterThan(0);

    const eligibleIds = body.results.eligible.map((s: any) => s.schemeId);
    expect(eligibleIds).toContain('ysr-rythu-bharosa');
    expect(eligibleIds).toContain('pm-kisan');
  });

  it('POST /api/v1/recommendations/generate - should return ranked recommendations', async () => {
    const res = await fetch(`${baseUrl}/recommendations/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile: {
          state: 'Andhra Pradesh',
          occupation: 'farmer',
          isFarmer: true,
          landOwnershipAcres: 2.0,
          annualIncomeINR: 90000,
          isBPLCardHolder: true,
          isIncomeTaxPayer: false,
        },
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.recommendations.length).toBeGreaterThan(0);
    expect(body.recommendations[0].priorityRank).toBe(1);
    expect(body.recommendations[0].relevanceScore).toBeGreaterThan(70);
  });

  it('POST /api/v1/admin/schemes - should enforce RBAC and forbid non-admins', async () => {
    const res = await fetch(`${baseUrl}/admin/schemes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`, // Non-admin citizen
      },
      body: JSON.stringify({
        schemeId: 'unauthorized-scheme',
        name: { en: 'Test', hi: 'Test', te: 'Test' },
        officialSourceUrl: 'https://example.com',
      }),
    });

    expect(res.status).toBe(403);
  });
});
