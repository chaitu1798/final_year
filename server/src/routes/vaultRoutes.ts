import { Router, Response } from 'express';
import multer from 'multer';
import { authenticate, AuthenticatedRequest } from '../middlewares/auth';
import { VaultService } from '../services/vaultService';
import { DocumentType } from '../types';

export const vaultRoutes = Router();

// Configure Multer with memory storage and safety constraints
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max size
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'application/pdf', 'text/plain'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file format. Supported formats: JPG, PNG, WEBP, PDF, TXT.'));
    }
  },
});

/**
 * POST /api/v1/vault/upload
 * Upload document, extract OCR text, encrypt and store in Zero-Trust vault
 */
vaultRoutes.post(
  '/upload',
  authenticate,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No document file uploaded' });
        return;
      }

      const documentType = (req.body.documentType as DocumentType) || 'other';
      const ocrLanguage = (req.body.ocrLanguage as any) || 'eng';

      const doc = await VaultService.uploadAndProcessDocument(
        req.user!.userId,
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype,
        req.file.size,
        documentType,
        ocrLanguage
      );

      res.status(201).json({
        message: 'Document successfully encrypted and stored in vault. Pending citizen verification.',
        document: {
          id: doc._id,
          documentType: doc.documentType,
          originalFileName: doc.originalFileName,
          fileSizeBytes: doc.fileSizeBytes,
          mimeType: doc.mimeType,
          ocrConfidence: doc.ocrConfidence,
          rawExtractedText: doc.rawExtractedText,
          extractedFields: doc.extractedFields,
          isCitizenConfirmed: doc.isCitizenConfirmed,
          createdAt: doc.createdAt,
        },
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to upload and process document' });
    }
  }
);

/**
 * POST /api/v1/vault/:id/confirm
 * Mandatory Citizen Verification Gate:
 * Citizen approves or corrects OCR fields before syncing to their citizen profile.
 */
vaultRoutes.post('/:id/confirm', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { confirmedFields } = req.body;
    if (!confirmedFields) {
      res.status(400).json({ error: 'Confirmed fields payload is required' });
      return;
    }

    const result = await VaultService.confirmAndApplyDocument(
      req.user!.userId,
      req.params.id,
      confirmedFields
    );

    res.status(200).json({
      message: 'Citizen verification confirmed. Profile fields successfully updated.',
      document: {
        id: result.document._id,
        isCitizenConfirmed: result.document.isCitizenConfirmed,
        confirmedAt: result.document.confirmedAt,
        extractedFields: result.document.extractedFields,
      },
      profile: result.updatedProfile,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Verification confirmation failed' });
  }
});

/**
 * GET /api/v1/vault
 * List all vaulted documents for the authenticated citizen
 */
vaultRoutes.get('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const docs = await VaultService.getUserDocuments(req.user!.userId);
    res.status(200).json({ documents: docs });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve documents' });
  }
});

/**
 * GET /api/v1/vault/:id
 * Retrieve details and extraction for a specific document
 */
vaultRoutes.get('/:id', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const doc = await VaultService.getDocumentById(req.user!.userId, req.params.id, req.user?.role === 'admin');
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    res.status(200).json({
      document: {
        id: doc._id,
        documentType: doc.documentType,
        originalFileName: doc.originalFileName,
        mimeType: doc.mimeType,
        fileSizeBytes: doc.fileSizeBytes,
        ocrConfidence: doc.ocrConfidence,
        rawExtractedText: doc.rawExtractedText,
        extractedFields: doc.extractedFields,
        isCitizenConfirmed: doc.isCitizenConfirmed,
        confirmedAt: doc.confirmedAt,
        userCorrectionApplied: doc.userCorrectionApplied,
        createdAt: doc.createdAt,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve document' });
  }
});

/**
 * GET /api/v1/vault/:id/download
 * Decrypt on-the-fly and stream document binary to authenticated citizen
 */
vaultRoutes.get('/:id/download', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { decryptedBuffer, mimeType, originalFileName } = await VaultService.getDecryptedDocument(
      req.user!.userId,
      req.params.id,
      req.user?.role === 'admin'
    );

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(originalFileName)}"`);
    res.status(200).send(decryptedBuffer);
  } catch (error: any) {
    res.status(404).json({ error: error.message || 'Could not decrypt and download document' });
  }
});

/**
 * DELETE /api/v1/vault/:id
 * Securely deletes document from vault and disk
 */
vaultRoutes.delete('/:id', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const deleted = await VaultService.deleteDocument(req.user!.userId, req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Document not found or delete failed' });
      return;
    }

    res.status(200).json({ message: 'Document permanently deleted from vault' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete document' });
  }
});
