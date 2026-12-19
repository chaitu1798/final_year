import { Router, Response } from 'express';
import { authenticate, requireRole, AuthenticatedRequest } from '../middlewares/auth';
import { Scheme } from '../models/Scheme';
import { EligibilityRule } from '../models/EligibilityRule';
import { AuditLog } from '../models/AuditLog';
import { SchemeIngestionService } from '../services/schemeIngestionService';

const router = Router();

// Protect all admin routes with JWT + Admin Role Check
router.use(authenticate);
router.use(requireRole('admin'));

// POST /api/v1/admin/schemes (Create scheme)
router.post('/schemes', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const result = await SchemeIngestionService.ingestScheme(req.body, req.user!.userId);
    res.status(201).json({
      success: true,
      message: 'Scheme created successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/admin/schemes/:id (Update scheme)
router.put('/schemes/:id', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const { id } = req.params;
    let scheme = await Scheme.findOne({ schemeId: id });
    if (!scheme && id.match(/^[0-9a-fA-F]{24}$/)) {
      scheme = await Scheme.findById(id);
    }

    if (!scheme) {
      res.status(404).json({ success: false, message: 'Scheme not found.' });
      return;
    }

    // Whitelist updatable fields to prevent mass-assignment of internal metadata
    const allowedFields = [
      'name', 'shortDescription', 'level', 'state', 'department', 'category',
      'targetBeneficiaries', 'incomeRestrictions', 'ageRestrictions', 'benefitType',
      'financialBenefitDetails', 'benefitAmountINR', 'benefitDiscrepancy', 'interestRateHistory',
      'requiredDocuments', 'applicationMode', 'applicationProcedure', 'status',
      'successorSchemeId', 'ruleEffectivePeriod', 'effectiveFrom', 'effectiveTo',
      'sourceDocumentReference', 'officialPortalUrl', 'officialApplicationUrl',
      'officialSourceUrl', 'isActive', 'tags',
    ];
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        (scheme as any)[key] = req.body[key];
      }
    }
    scheme.version = (scheme.version || 1) + 1;
    scheme.lastVerifiedDate = new Date();
    await scheme.save();

    await AuditLog.create({
      actorId: req.user!.userId,
      actorRole: 'admin',
      action: 'SCHEME_MODIFIED',
      targetResource: scheme.schemeId,
      details: { version: scheme.version, updates: req.body },
    });

    res.status(200).json({
      success: true,
      message: 'Scheme updated successfully',
      scheme,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/schemes/:id/verify (Verify scheme source)
router.post('/schemes/:id/verify', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const { id } = req.params;
    let scheme = await Scheme.findOne({ schemeId: id });
    if (!scheme && id.match(/^[0-9a-fA-F]{24}$/)) {
      scheme = await Scheme.findById(id);
    }

    if (!scheme) {
      res.status(404).json({ success: false, message: 'Scheme not found.' });
      return;
    }

    scheme.verificationStatus = 'verified';
    scheme.verifiedBy = req.user!.userId as any;
    scheme.verifiedAt = new Date();
    scheme.lastVerifiedDate = new Date();
    await scheme.save();

    await AuditLog.create({
      actorId: req.user!.userId,
      actorRole: 'admin',
      action: 'SCHEME_VERIFIED',
      targetResource: scheme.schemeId,
      details: { sourceUrl: scheme.officialSourceUrl },
    });

    res.status(200).json({
      success: true,
      message: 'Scheme verified against official government source.',
      scheme,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/rules/:id/approve (Approve rule)
router.post('/rules/:id/approve', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const { id } = req.params;
    const rule = await EligibilityRule.findById(id);
    if (!rule) {
      res.status(404).json({ success: false, message: 'Eligibility rule not found.' });
      return;
    }

    rule.status = 'approved';
    rule.reviewedBy = req.user!.userId as any;
    rule.reviewedAt = new Date();
    await rule.save();

    await AuditLog.create({
      actorId: req.user!.userId,
      actorRole: 'admin',
      action: 'RULE_APPROVED',
      targetResource: rule.clauseId,
      details: {
        schemeId: rule.schemeId,
        clauseId: rule.clauseId,
        legalSourceReference: rule.legalSourceReference,
      },
    });

    res.status(200).json({
      success: true,
      message: `Eligibility rule ${rule.clauseId} approved by administrator.`,
      rule,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/rules/:id/reject (Reject rule)
router.post('/rules/:id/reject', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const { id } = req.params;
    const rule = await EligibilityRule.findById(id);
    if (!rule) {
      res.status(404).json({ success: false, message: 'Eligibility rule not found.' });
      return;
    }

    rule.status = 'rejected';
    rule.reviewedBy = req.user!.userId as any;
    rule.reviewedAt = new Date();
    await rule.save();

    await AuditLog.create({
      actorId: req.user!.userId,
      actorRole: 'admin',
      action: 'RULE_REJECTED',
      targetResource: rule.clauseId,
      details: { schemeId: rule.schemeId, reason: req.body?.reason },
    });

    res.status(200).json({
      success: true,
      message: `Eligibility rule ${rule.clauseId} rejected.`,
      rule,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/ingest (Import JSON or CSV)
router.post('/ingest', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const { format = 'json', data, csvContent } = req.body;

    if (format === 'csv') {
      if (!csvContent) {
        res.status(400).json({ success: false, message: 'Missing csvContent string in request.' });
        return;
      }
      const result = await SchemeIngestionService.importFromCSV(csvContent, req.user!.userId);
      res.status(200).json({
        success: true,
        message: `Imported ${result.importedCount} schemes from CSV.`,
        ...result,
      });
      return;
    }

    // JSON batch
    if (!Array.isArray(data)) {
      res.status(400).json({ success: false, message: 'Missing or invalid data array for JSON import.' });
      return;
    }

    const result = await SchemeIngestionService.importSchemesBatch(data, req.user!.userId);
    res.status(200).json({
      success: true,
      message: `Imported ${result.importedCount} new schemes, updated ${result.updatedCount} schemes, processed ${result.totalRules} rules.`,
      ...result,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/audit-logs
router.get('/audit-logs', async (_req: AuthenticatedRequest, res: Response, next) => {
  try {
    const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(50);
    res.status(200).json({
      success: true,
      total: logs.length,
      logs,
    });
  } catch (err) {
    next(err);
  }
});

export const adminRoutes = router;

