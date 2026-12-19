import crypto from 'crypto';
import mongoose, { Types } from 'mongoose';
import { Readable } from 'stream';
import { DocumentVault, IDocumentVaultDocument } from '../models/DocumentVault';
import { CitizenProfile } from '../models/CitizenProfile';
import { DocumentType } from '../types';
import { config } from '../config/env';
import { extractTextFromBuffer } from './ocrService';

// Derive a 256-bit encryption key using scrypt
const VAULT_SALT = 'yojana_sahayak_vault_kdf_salt_2026';
const ENCRYPTION_KEY = crypto.scryptSync(config.jwtSecret, VAULT_SALT, 32);

function getGridFSBucket() {
  if (!mongoose.connection.db) {
    throw new Error('MongoDB connection is not initialized for GridFS');
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'vaultFiles',
  });
}

export class VaultService {
  /**
   * AES-256-GCM Buffer Encryption
   */
  public static encryptBuffer(buffer: Buffer): {
    encryptedBuffer: Buffer;
    ivHex: string;
    authTagHex: string;
  } {
    // 96-bit (12 bytes) IV standard for AES-GCM
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);

    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      encryptedBuffer: encrypted,
      ivHex: iv.toString('hex'),
      authTagHex: authTag.toString('hex'),
    };
  }

  /**
   * AES-256-GCM Buffer Decryption
   */
  public static decryptBuffer(encryptedBuffer: Buffer, ivHex: string, authTagHex: string): Buffer {
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
    decipher.setAuthTag(authTag);

    return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
  }

  /**
   * Uploads, executes OCR, encrypts and stores a document in the Zero-Trust vault.
   * Marked as unconfirmed until citizen verifies via the Citizen Verification Gate.
   */
  public static async uploadAndProcessDocument(
    userId: string,
    fileBuffer: Buffer,
    originalFileName: string,
    mimeType: string,
    fileSizeBytes: number,
    documentType: DocumentType,
    ocrLanguage: 'eng' | 'hin' | 'tel' | 'eng+hin' | 'eng+tel' = 'eng'
  ): Promise<IDocumentVaultDocument> {
    // 1. Run OCR and field parsing
    const ocrResult = await extractTextFromBuffer(fileBuffer, documentType, ocrLanguage);

    // 2. Encrypt the file buffer with AES-256-GCM
    const { encryptedBuffer, ivHex, authTagHex } = this.encryptBuffer(fileBuffer);

    // 3. Stream encrypted blob into MongoDB GridFS (bucket: vaultFiles)
    const uniqueId = new Types.ObjectId();
    const gridFsFileName = `${uniqueId.toString()}.enc`;
    const bucket = getGridFSBucket();

    const gridfsFileId = await new Promise<Types.ObjectId>((resolve, reject) => {
      const uploadStream = bucket.openUploadStream(gridFsFileName, {
        metadata: { userId, documentType, mimeType, originalFileName },
      });
      uploadStream.on('finish', () => resolve(uploadStream.id as Types.ObjectId));
      uploadStream.on('error', reject);
      Readable.from(encryptedBuffer).pipe(uploadStream);
    });

    // 4. Save metadata record to MongoDB
    const vaultRecord = new DocumentVault({
      _id: uniqueId,
      userId: new Types.ObjectId(userId),
      documentType,
      originalFileName,
      storagePath: `gridfs://vaultFiles/${gridfsFileId.toString()}`,
      gridfsFileId,
      mimeType,
      fileSizeBytes,
      ocrConfidence: ocrResult.confidence,
      rawExtractedText: ocrResult.rawText,
      extractedFields: ocrResult.extractedFields,
      isCitizenConfirmed: false,
      userCorrectionApplied: false,
      encryptionAlgorithm: 'AES-256-GCM',
      ivHex,
      authTagHex,
    });

    await vaultRecord.save();
    return vaultRecord;
  }

  /**
   * Mandatory Citizen Verification Gate:
   * Citizen reviews OCR extracted fields, corrects any inaccuracies, and confirms.
   * Verified fields are safely synchronized to the CitizenProfile.
   */
  public static async confirmAndApplyDocument(
    userId: string,
    vaultDocumentId: string,
    confirmedFields: {
      fullName?: string;
      dob?: string;
      gender?: string;
      idLast4?: string;
      incomeReportedINR?: number;
      casteCategory?: string;
      landAcres?: number;
      issuingAuthority?: string;
    }
  ): Promise<{ document: IDocumentVaultDocument; updatedProfile: any }> {
    const doc = await DocumentVault.findOne({
      _id: new Types.ObjectId(vaultDocumentId),
      userId: new Types.ObjectId(userId),
    });

    if (!doc) {
      throw new Error('Vault document not found or unauthorized access');
    }

    // Merge verified fields
    doc.extractedFields = {
      ...doc.extractedFields,
      ...confirmedFields,
    };
    doc.isCitizenConfirmed = true;
    doc.confirmedAt = new Date();
    doc.userCorrectionApplied = true;
    await doc.save();

    // Synchronize to citizen profile
    const profile = await CitizenProfile.findOne({ userId: new Types.ObjectId(userId) });
    if (profile) {
      if (confirmedFields.idLast4) {
        profile.idLast4 = confirmedFields.idLast4;
        if (doc.documentType === 'aadhaar') {
          profile.aadhaarVerified = true;
        }
      }

      if (confirmedFields.incomeReportedINR !== undefined) {
        profile.annualIncomeINR = confirmedFields.incomeReportedINR;
      }

      if (confirmedFields.casteCategory) {
        const cat = confirmedFields.casteCategory.toUpperCase();
        if (['GENERAL', 'OBC', 'SC', 'ST', 'EWS'].includes(cat)) {
          profile.casteCategory = cat as any;
        }
      }

      if (confirmedFields.landAcres !== undefined) {
        profile.landOwnershipAcres = confirmedFields.landAcres;
        if (confirmedFields.landAcres > 0) {
          profile.isFarmer = true;
        }
      }

      if (confirmedFields.gender) {
        const g = confirmedFields.gender.toLowerCase();
        if (['male', 'female', 'transgender', 'other'].includes(g)) {
          profile.gender = g as any;
        }
      }

      if (confirmedFields.dob) {
        // Calculate age from DOB DD/MM/YYYY
        const parts = confirmedFields.dob.split(/[/.-]/);
        if (parts.length === 3) {
          const birthYear = parseInt(parts[2], 10);
          const currentYear = new Date().getFullYear();
          if (!isNaN(birthYear) && birthYear > 1900 && birthYear <= currentYear) {
            profile.age = currentYear - birthYear;
          }
        }
      }

      profile.lastUpdatedByOCR = new Date();
      await profile.save();
    }

    return { document: doc, updatedProfile: profile };
  }

  /**
   * Retrieves all vaulted documents for a citizen (without decrypting payload)
   */
  public static async getUserDocuments(userId: string): Promise<IDocumentVaultDocument[]> {
    return DocumentVault.find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .select('-ivHex -authTagHex -storagePath');
  }

  /**
   * Retrieves a single document record
   */
  public static async getDocumentById(
    userId: string,
    documentId: string,
    isAdmin = false
  ): Promise<IDocumentVaultDocument | null> {
    const query: any = { _id: new Types.ObjectId(documentId) };
    if (!isAdmin) {
      query.userId = new Types.ObjectId(userId);
    }
    return DocumentVault.findOne(query);
  }

  /**
   * Decrypts and streams the original document binary for authorized viewing/downloading
   */
  public static async getDecryptedDocument(
    userId: string,
    documentId: string,
    isAdmin = false
  ): Promise<{ decryptedBuffer: Buffer; mimeType: string; originalFileName: string }> {
    const query: any = { _id: new Types.ObjectId(documentId) };
    if (!isAdmin) {
      query.userId = new Types.ObjectId(userId);
    }
    const doc = await DocumentVault.findOne(query);

    if (!doc) {
      throw new Error('Document not found or unauthorized');
    }

    if (!doc.gridfsFileId) {
      throw new Error('Encrypted file payload missing from GridFS vault storage');
    }

    const bucket = getGridFSBucket();
    const encryptedData = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      const downloadStream = bucket.openDownloadStream(doc.gridfsFileId!);
      downloadStream.on('data', (chunk: Buffer) => chunks.push(chunk));
      downloadStream.on('end', () => resolve(Buffer.concat(chunks)));
      downloadStream.on('error', () => reject(new Error('Encrypted file payload missing from GridFS vault storage')));
    });

    const decryptedBuffer = this.decryptBuffer(encryptedData, doc.ivHex, doc.authTagHex);

    return {
      decryptedBuffer,
      mimeType: doc.mimeType,
      originalFileName: doc.originalFileName,
    };
  }

  /**
   * Securely purges a document from disk and database
   */
  public static async deleteDocument(userId: string, documentId: string): Promise<boolean> {
    const doc = await DocumentVault.findOne({
      _id: new Types.ObjectId(documentId),
      userId: new Types.ObjectId(userId),
    });

    if (!doc) {
      return false;
    }

    if (doc.gridfsFileId) {
      try {
        const bucket = getGridFSBucket();
        await bucket.delete(doc.gridfsFileId);
      } catch {
        // Ignore if GridFS file was already purged
      }
    }

    await DocumentVault.deleteOne({ _id: doc._id });
    return true;
  }
}

