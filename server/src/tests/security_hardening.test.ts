import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../app';
import { SchemeIngestionService } from '../services/schemeIngestionService';
import { verifiedSchemesSeedData } from '../data/seedSchemes';
import http from 'http';

let mongod: MongoMemoryServer;
let server: http.Server;
let baseUrl: string;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await SchemeIngestionService.importSchemesBatch(verifiedSchemesSeedData);

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address() as any;
      baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Phase 3 Security Hardening Regression Tests', () => {
  it('safely handles regex metacharacters and ReDoS payloads in /schemes?search=', async () => {
    const res = await fetch(`${baseUrl}/schemes?search=${encodeURIComponent('((((a+)+)+)+)[invalid')}`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(Array.isArray(data.schemes)).toBe(true);
  });

  it('rejects unauthenticated access to protected citizen and admin routes', async () => {
    const [p, v, a] = await Promise.all([
      fetch(`${baseUrl}/profile`),
      fetch(`${baseUrl}/vault`),
      fetch(`${baseUrl}/admin/audit-logs`),
    ]);
    expect(p.status).toBe(401);
    expect(v.status).toBe(401);
    expect(a.status).toBe(401);
  });

  it('rejects invalid login with HTTP 401 rather than HTTP 500', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nonexistent@example.com', password: 'WrongPassword1!' }),
    });
    expect(res.status).toBe(401);
  });
});
