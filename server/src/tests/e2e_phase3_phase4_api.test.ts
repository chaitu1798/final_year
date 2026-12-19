import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import http from 'http';
import { app } from '../app';
import { Scheme } from '../models/Scheme';
import { EligibilityRule } from '../models/EligibilityRule';

let mongod: MongoMemoryServer;
let server: http.Server;
let baseUrl: string;
let citizenToken: string;
let testSchemeMongoId: string;
let testVaultDocId: string;
let testAppId: string;
let testNotifId: string;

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

  // 1. Register test citizen
  const regRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Srinivas Varma',
      email: 'srinivas.varma@example.com',
      password: 'Password123!',
    }),
  });
  const regBody = await regRes.json();
  citizenToken = regBody.data?.token || regBody.token;

  // 2. Seed test scheme with approved rule
  const scheme = await Scheme.create({
    schemeId: 'AP-E2E-TEST-01',
    name: { en: 'YSR Rythu E2E Scheme', hi: 'वाईएसआर रैतु', te: 'వైఎస్సార్ రైతు' },
    shortDescription: { en: 'Direct support for farmers in AP', hi: 'किसानों के लिए', te: 'రైతులకు సహాయం' },
    level: 'State',
    state: 'Andhra Pradesh',
    department: 'Agriculture Department',
    category: 'Agriculture and Farmers',
    targetBeneficiaries: ['Farmers'],
    benefitType: 'Direct Benefit Transfer',
    financialBenefitDetails: { en: 'Rs. 13,500 annually', hi: '13500 प्रति वर्ष', te: 'రూ. 13,500 ప్రతి సంవత్సరం' },
    requiredDocuments: ['Aadhaar Card', 'Land Record (Meebhoomi)'],
    applicationMode: 'Online',
    applicationProcedure: { en: 'Apply online', hi: 'ऑनलाइन', te: 'ఆన్‌లైన్' },
    officialPortalUrl: 'https://ysrrythubharosa.ap.gov.in',
    officialSourceUrl: 'https://ap.gov.in',
    lastVerifiedDate: new Date(),
    verificationStatus: 'verified',
    version: 1,
    isActive: true,
    tags: ['farmer', 'rythu', 'agriculture', 'ysr'],
  });
  testSchemeMongoId = scheme._id.toString();

  await EligibilityRule.create({
    schemeId: scheme._id,
    clauseId: 'E2E_AP_RESIDENCE',
    clauseText: {
      en: 'Applicant must reside in Andhra Pradesh',
      te: 'దరఖాస్తుదారుడు ఆంధ్రప్రదేశ్‌లో నివసిస్తుండాలి',
    },
    legalSourceReference: 'G.O.Ms.No. 42 Agriculture & Cooperation Dept',
    expression: {
      kind: 'predicate',
      subject: { kind: 'self' },
      field: 'state',
      op: 'eq',
      value: 'Andhra Pradesh',
    },
    isDecisive: true,
    status: 'approved',
    version: 1,
  });
});

afterAll(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Phase 3 & Phase 4 REST API End-to-End Suite', () => {
  describe('1. Document Vault APIs (AES-256-GCM & Citizen Verification Gate)', () => {
    it('POST /api/v1/vault/upload - uploads, encrypts, and parses document', async () => {
      const mockDocText = 'GOVERNMENT OF ANDHRA PRADESH - REVENUE DEPT\nANNUAL INCOME Rs. 50,000\nTAHSILDAR VIJAYAWADA';
      const formData = new FormData();
      formData.append('file', new Blob([mockDocText], { type: 'text/plain' }), 'income_cert.txt');
      formData.append('documentType', 'income_certificate');
      formData.append('ocrLanguage', 'eng');

      const res = await fetch(`${baseUrl}/vault/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${citizenToken}`,
        },
        body: formData,
      });

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.document).toBeDefined();
      expect(body.document.isCitizenConfirmed).toBe(false);
      expect(body.document.extractedFields.incomeReportedINR).toBe(50000);

      testVaultDocId = body.document.id;
    });

    it('GET /api/v1/vault - lists citizen vaulted documents', async () => {
      const res = await fetch(`${baseUrl}/vault`, {
        headers: { Authorization: `Bearer ${citizenToken}` },
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(Array.isArray(body.documents)).toBe(true);
      expect(body.documents.length).toBeGreaterThan(0);
    });

    it('POST /api/v1/vault/:id/confirm - confirms verification and updates citizen profile', async () => {
      const res = await fetch(`${baseUrl}/vault/${testVaultDocId}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${citizenToken}`,
        },
        body: JSON.stringify({
          confirmedFields: {
            incomeReportedINR: 50000,
            issuingAuthority: 'Tahsildar Vijayawada',
          },
        }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.document.isCitizenConfirmed).toBe(true);
      expect(body.profile.annualIncomeINR).toBe(50000);
    });

    it('GET /api/v1/vault/:id/download - decrypts and streams document', async () => {
      const res = await fetch(`${baseUrl}/vault/${testVaultDocId}/download`, {
        headers: { Authorization: `Bearer ${citizenToken}` },
      });

      expect(res.status).toBe(200);
      const text = await res.text();
      expect(text).toContain('ANNUAL INCOME Rs. 50,000');
    });

    it('rejects unauthorized access when another citizen attempts to download or confirm documents', async () => {
      // Register unauthorized Citizen B
      const citizenBRes = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Unauthorized Citizen B',
          email: 'citizen.b@example.com',
          password: 'Password999!',
        }),
      });
      const citizenBBody = await citizenBRes.json();
      const citizenBToken = citizenBBody.data.token;

      // Citizen B attempts to access Citizen A's document
      const unauthorizedRes = await fetch(`${baseUrl}/vault/${testVaultDocId}/download`, {
        headers: { Authorization: `Bearer ${citizenBToken}` },
      });

      expect(unauthorizedRes.status).toBe(404); // Scoped query returns 404 unauthorized
    });
  });

  describe('2. Hybrid RAG Conversational Assistant APIs', () => {
    it('POST /api/v1/chat/message - retrieves relevant schemes and extracts profile', async () => {
      const res = await fetch(`${baseUrl}/chat/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${citizenToken}`,
        },
        body: JSON.stringify({
          message: 'I am a rythu with 2 acres in Andhra Pradesh. What schemes do I qualify for?',
          language: 'te',
        }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data).toBeDefined();
      expect(body.data.language).toBe('te');
      expect(body.data.disclaimer).toBeDefined();
      expect(body.data.extractedProfile.occupation).toBe('farmer');
      expect(body.data.extractedProfile.landOwnershipAcres).toBe(2);
      expect(body.data.relevantSchemes.length).toBeGreaterThan(0);
    });

    it('POST /api/v1/chat/extract-profile - standalone conversational profile parser', async () => {
      const res = await fetch(`${baseUrl}/chat/extract-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'My name is Ramesh, I am a student living in Andhra Pradesh. My age is 20.',
        }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.extractedProfile.state).toBe('Andhra Pradesh');
      expect(body.extractedProfile.occupation).toBe('student');
      expect(body.extractedProfile.age).toBe(20);
    });
  });

  describe('3. Application Tracking Lifecycle APIs', () => {
    it('POST /api/v1/applications - tracks new application', async () => {
      const res = await fetch(`${baseUrl}/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${citizenToken}`,
        },
        body: JSON.stringify({
          schemeId: testSchemeMongoId,
          applicationReferenceNumber: 'AP-E2E-RYTHU-1001',
          status: 'submitted',
          appliedThrough: 'Village Sachivalayam',
          deadlineDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
          notes: 'Handed land records to VRO',
        }),
      });

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.application).toBeDefined();
      expect(body.application.status).toBe('submitted');

      testAppId = body.application._id;
    });

    it('GET /api/v1/applications - retrieves user applications', async () => {
      const res = await fetch(`${baseUrl}/applications`, {
        headers: { Authorization: `Bearer ${citizenToken}` },
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.applications.length).toBeGreaterThan(0);
      expect(body.applications[0].applicationReferenceNumber).toBe('AP-E2E-RYTHU-1001');
    });

    it('PATCH /api/v1/applications/:id/status - transitions status', async () => {
      const res = await fetch(`${baseUrl}/applications/${testAppId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${citizenToken}`,
        },
        body: JSON.stringify({
          status: 'under_review',
          note: 'Verification by Mandal Agriculture Officer',
        }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.application.status).toBe('under_review');
      expect(body.application.statusHistory).toHaveLength(2);
    });
  });

  describe('4. Saved Schemes APIs', () => {
    it('POST /api/v1/saved-schemes/:schemeId - bookmarks scheme', async () => {
      const res = await fetch(`${baseUrl}/saved-schemes/${testSchemeMongoId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${citizenToken}` },
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.message).toContain('saved');
    });

    it('GET /api/v1/saved-schemes/ids - returns array of saved IDs', async () => {
      const res = await fetch(`${baseUrl}/saved-schemes/ids`, {
        headers: { Authorization: `Bearer ${citizenToken}` },
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.savedSchemeIds).toContain(testSchemeMongoId);
    });

    it('DELETE /api/v1/saved-schemes/:schemeId - removes bookmark', async () => {
      const res = await fetch(`${baseUrl}/saved-schemes/${testSchemeMongoId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${citizenToken}` },
      });

      expect(res.status).toBe(200);
    });
  });

  describe('5. Notification Center APIs', () => {
    it('GET /api/v1/notifications - lists citizen notifications', async () => {
      const res = await fetch(`${baseUrl}/notifications`, {
        headers: { Authorization: `Bearer ${citizenToken}` },
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(Array.isArray(body.notifications)).toBe(true);
      expect(body.notifications.length).toBeGreaterThan(0);

      testNotifId = body.notifications[0]._id;
    });

    it('PATCH /api/v1/notifications/:id/read - marks notification as read', async () => {
      const res = await fetch(`${baseUrl}/notifications/${testNotifId}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${citizenToken}` },
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.message).toContain('marked as read');
    });
  });
});
