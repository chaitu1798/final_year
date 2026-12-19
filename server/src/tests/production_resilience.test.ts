import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import http from 'http';
import { app } from '../app';
import { VaultService } from '../services/vaultService';
import { DocumentVault } from '../models/DocumentVault';
import { SchemeIngestionService } from '../services/schemeIngestionService';
import { verifiedSchemesSeedData } from '../data/seedSchemes';

let mongod: MongoMemoryServer;
let server: http.Server;
let baseUrl: string;
let token: string;
let userId: string;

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

  const reg = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Resilience Test User',
      email: 'resilience@example.com',
      password: 'Password@123',
    }),
  });
  const regData = await reg.json();
  token = regData.data.token;
  userId = regData.data.user.id;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Production Resilience: GridFS Vault & MongoDB ChatSession', () => {
  it('stores encrypted documents in MongoDB GridFS (vaultFiles), decrypts byte-for-byte, and purges on delete', async () => {
    const samplePayload = Buffer.from('Aadhaar Test Record 9876 Income 120000', 'utf-8');

    const doc = await VaultService.uploadAndProcessDocument(
      userId,
      samplePayload,
      'gridfs_test.txt',
      'text/plain',
      samplePayload.length,
      'income_certificate',
      'eng'
    );

    expect(doc.gridfsFileId).toBeTruthy();
    expect(doc.storagePath).toContain('gridfs://vaultFiles/');

    // Verify encrypted chunk exists in GridFS bucket collection
    const filesCount = await mongoose.connection.db!
      .collection('vaultFiles.files')
      .countDocuments({ _id: doc.gridfsFileId });
    expect(filesCount).toBe(1);

    // Decrypt and verify exact byte-for-byte match
    const decrypted = await VaultService.getDecryptedDocument(userId, doc._id.toString());
    expect(Buffer.compare(decrypted.decryptedBuffer, samplePayload)).toBe(0);

    // Delete and verify purged from both DocumentVault and GridFS
    const deleted = await VaultService.deleteDocument(userId, doc._id.toString());
    expect(deleted).toBe(true);

    const remainingDocs = await DocumentVault.countDocuments({ _id: doc._id });
    const remainingGridFs = await mongoose.connection.db!
      .collection('vaultFiles.files')
      .countDocuments({ _id: doc.gridfsFileId });
    expect(remainingDocs).toBe(0);
    expect(remainingGridFs).toBe(0);
  });

  it('persists AI chat history in MongoDB per user and supports GET/DELETE /chat/history', async () => {
    const unauth = await fetch(`${baseUrl}/chat/history`);
    expect(unauth.status).toBe(401);

    const msgRes = await fetch(`${baseUrl}/chat/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        message: 'I am a farmer in Andhra Pradesh with 2 acres of land',
        language: 'en',
      }),
    });
    expect(msgRes.status).toBe(200);

    const histRes = await fetch(`${baseUrl}/chat/history`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(histRes.status).toBe(200);
    const histData = await histRes.json();
    expect(histData.messages).toHaveLength(2);
    expect(histData.messages[0].role).toBe('user');
    expect(histData.messages[1].role).toBe('assistant');
    expect(histData.extractedProfile.state).toBe('Andhra Pradesh');

    const delRes = await fetch(`${baseUrl}/chat/history`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(delRes.status).toBe(200);

    const afterClear = await fetch(`${baseUrl}/chat/history`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const afterData = await afterClear.json();
    expect(afterData.messages).toHaveLength(0);
  });
});
