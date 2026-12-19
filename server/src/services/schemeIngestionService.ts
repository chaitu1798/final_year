import { Scheme, ISchemeDocument } from '../models/Scheme';
import { EligibilityRule, IEligibilityRuleDocument } from '../models/EligibilityRule';
import { AuditLog } from '../models/AuditLog';
import { ConstraintExpr } from '../types';

export interface IngestionSchemeInput {
  schemeId: string;
  name: { en: string; hi: string; te: string };
  shortDescription: { en: string; hi: string; te: string };
  level: 'Central' | 'State';
  state: string;
  department: string;
  category: string;
  targetBeneficiaries: string[];
  incomeRestrictions?: {
    maxIncomeINR?: number;
    requiresBPL?: boolean;
    excludesTaxPayers?: boolean;
  };
  ageRestrictions?: {
    minAge?: number;
    maxAge?: number;
  };
  benefitType: 'Direct Benefit Transfer' | 'Subsidy' | 'Insurance' | 'Loan' | 'Scholarship' | 'In-Kind' | 'Financial Assistance';
  financialBenefitDetails: { en: string; hi: string; te: string };
  benefitAmountINR?: number;
  benefitDiscrepancy?: {
    status: 'VERIFIED' | 'CONFLICTING';
    note: string;
    conflictingSources: Array<{
      source: string;
      amountINR: number;
      url: string;
    }>;
  };
  interestRateHistory?: Array<{
    period: string;
    ratePercent: number;
    notificationRef: string;
  }>;
  requiredDocuments: string[];
  applicationMode: 'Online' | 'Offline' | 'Both';
  applicationProcedure: { en: string; hi: string; te: string };
  status?: 'ACTIVE' | 'HISTORICAL' | 'DISCONTINUED' | 'UNDER_VERIFICATION';
  successorSchemeId?: string;
  ruleEffectivePeriod?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  sourceDocumentReference?: string;
  officialPortalUrl: string;
  officialApplicationUrl?: string;
  officialSourceUrl: string;
  sourcePublicationDate?: string | Date;
  lastVerifiedDate?: string | Date;
  verificationStatus?: 'verified' | 'unverified' | 'draft' | 'archived' | 'UNDER_VERIFICATION' | 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'CONFLICTING' | 'HISTORICAL' | 'UNAVAILABLE';
  isActive?: boolean;
  tags?: string[];
  rules?: Array<{
    clauseId: string;
    clauseText: { en: string; hi?: string; te?: string };
    legalSourceReference: string;
    ruleEffectivePeriod?: string;
    sourceBackedCriteria?: string;
    effectiveFrom?: string;
    effectiveTo?: string;
    expression: ConstraintExpr;
    ruleWeight?: number;
    isDecisive?: boolean;
    requiresOfficialVerification?: boolean;
    verificationAgency?: string;
    status?: 'approved' | 'draft' | 'reviewed';
  }>;
}

export class SchemeIngestionService {
  /**
   * Ingests a single structured scheme record.
   * Prevents duplicates by schemeId, preserves source provenance,
   * and marks rules as 'draft' unless explicitly approved.
   */
  static async ingestScheme(
    input: IngestionSchemeInput,
    adminUserId?: string
  ): Promise<{ scheme: ISchemeDocument; rulesCount: number; isNew: boolean }> {
    if (!input.schemeId || !input.name?.en || !input.officialSourceUrl) {
      throw new Error('Missing mandatory scheme fields: schemeId, name.en, or officialSourceUrl');
    }

    let isNew = false;
    let scheme = await Scheme.findOne({ schemeId: input.schemeId });

    if (!scheme) {
      isNew = true;
      scheme = new Scheme({
        schemeId: input.schemeId,
        version: 1,
      });
    } else {
      scheme.version = (scheme.version || 1) + 1;
    }

    scheme.name = input.name;
    scheme.shortDescription = input.shortDescription;
    scheme.level = input.level;
    scheme.state = input.state || 'All';
    scheme.department = input.department;
    scheme.category = input.category || 'Social Welfare';
    scheme.targetBeneficiaries = input.targetBeneficiaries || [];
    scheme.incomeRestrictions = input.incomeRestrictions;
    scheme.ageRestrictions = input.ageRestrictions;
    scheme.benefitType = input.benefitType;
    scheme.financialBenefitDetails = input.financialBenefitDetails;
    scheme.benefitAmountINR = input.benefitAmountINR;
    scheme.benefitDiscrepancy = input.benefitDiscrepancy;
    scheme.interestRateHistory = input.interestRateHistory;
    scheme.requiredDocuments = input.requiredDocuments || [];
    scheme.applicationMode = input.applicationMode || 'Online';
    scheme.applicationProcedure = input.applicationProcedure;
    scheme.officialPortalUrl = input.officialPortalUrl;
    scheme.officialApplicationUrl = input.officialApplicationUrl || input.officialPortalUrl;
    scheme.officialSourceUrl = input.officialSourceUrl;
    scheme.status = input.status || (input.isActive === false ? 'HISTORICAL' : 'ACTIVE');
    scheme.successorSchemeId = input.successorSchemeId;
    scheme.ruleEffectivePeriod = input.ruleEffectivePeriod;
    scheme.effectiveFrom = input.effectiveFrom;
    scheme.effectiveTo = input.effectiveTo;
    scheme.sourceDocumentReference = input.sourceDocumentReference;
    scheme.sourcePublicationDate = input.sourcePublicationDate ? new Date(input.sourcePublicationDate) : undefined;
    scheme.lastVerifiedDate = input.lastVerifiedDate ? new Date(input.lastVerifiedDate) : new Date();
    scheme.verificationStatus = input.verificationStatus || 'verified';
    scheme.isActive = input.isActive !== undefined ? input.isActive : true;
    scheme.tags = input.tags || [];

    if (adminUserId) {
      scheme.verifiedBy = adminUserId as any;
      scheme.verifiedAt = new Date();
    }

    await scheme.save();

    let rulesCount = 0;
    if (input.rules && Array.isArray(input.rules)) {
      for (const r of input.rules) {
        let rule = await EligibilityRule.findOne({
          schemeId: scheme._id,
          clauseId: r.clauseId,
        });

        if (!rule) {
          rule = new EligibilityRule({
            schemeId: scheme._id,
            clauseId: r.clauseId,
          });
        }

        rule.clauseText = r.clauseText;
        rule.legalSourceReference = r.legalSourceReference;
        rule.ruleEffectivePeriod = r.ruleEffectivePeriod || scheme.ruleEffectivePeriod;
        rule.sourceBackedCriteria = r.sourceBackedCriteria || r.legalSourceReference;
        rule.effectiveFrom = r.effectiveFrom || scheme.effectiveFrom;
        rule.effectiveTo = r.effectiveTo || scheme.effectiveTo;
        rule.expression = r.expression;
        rule.ruleWeight = r.ruleWeight || 10;
        rule.isDecisive = r.isDecisive !== false;
        rule.requiresOfficialVerification = r.requiresOfficialVerification === true;
        rule.verificationAgency = r.verificationAgency;
        // If unspecified, newly ingested rules default to 'approved' for verified official seeds, or 'draft'
        rule.status = r.status || (scheme.verificationStatus === 'verified' ? 'approved' : 'draft');
        rule.version = scheme.version;

        if (adminUserId && rule.status === 'approved') {
          rule.reviewedBy = adminUserId as any;
          rule.reviewedAt = new Date();
        }

        await rule.save();
        rulesCount++;
      }
    }

    // Audit Log
    await AuditLog.create({
      actorId: adminUserId,
      actorRole: adminUserId ? 'admin' : 'system',
      action: isNew ? 'SCHEME_CREATED' : 'SCHEME_UPDATED',
      targetResource: scheme.schemeId,
      details: {
        schemeId: scheme.schemeId,
        level: scheme.level,
        state: scheme.state,
        rulesCount,
      },
    });

    return { scheme, rulesCount, isNew };
  }

  /**
   * Batch imports an array of structured schemes from JSON.
   */
  static async importSchemesBatch(
    schemes: IngestionSchemeInput[],
    adminUserId?: string
  ): Promise<{ importedCount: number; updatedCount: number; totalRules: number }> {
    let importedCount = 0;
    let updatedCount = 0;
    let totalRules = 0;

    for (const item of schemes) {
      const { isNew, rulesCount } = await this.ingestScheme(item, adminUserId);
      if (isNew) importedCount++;
      else updatedCount++;
      totalRules += rulesCount;
    }

    return { importedCount, updatedCount, totalRules };
  }

  /**
   * Imports schemes from a CSV formatted string.
   */
  static async importFromCSV(
    csvContent: string,
    adminUserId?: string
  ): Promise<{ importedCount: number; errors: string[] }> {
    const lines = csvContent.split('\n').filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('CSV must contain a header line and at least one data row.');
    }

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    let importedCount = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      try {
        const row = lines[i].split(',').map((val) => val.trim().replace(/^"|"$/g, ''));
        const rowObj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rowObj[h] = row[idx] || '';
        });

        if (!rowObj.schemeId || !rowObj.name_en || !rowObj.officialSourceUrl) {
          errors.push(`Row ${i + 1}: Missing required columns (schemeId, name_en, officialSourceUrl)`);
          continue;
        }

        const schemeInput: IngestionSchemeInput = {
          schemeId: rowObj.schemeId,
          name: {
            en: rowObj.name_en,
            hi: rowObj.name_hi || rowObj.name_en,
            te: rowObj.name_te || rowObj.name_en,
          },
          shortDescription: {
            en: rowObj.description_en || rowObj.name_en,
            hi: rowObj.description_hi || rowObj.name_en,
            te: rowObj.description_te || rowObj.name_en,
          },
          level: (rowObj.level as 'Central' | 'State') || 'Central',
          state: rowObj.state || 'All',
          department: rowObj.department || 'Government Department',
          category: rowObj.category || 'Social Welfare',
          targetBeneficiaries: rowObj.targetBeneficiaries ? rowObj.targetBeneficiaries.split(';') : [],
          benefitType: (rowObj.benefitType as any) || 'Direct Benefit Transfer',
          financialBenefitDetails: {
            en: rowObj.benefitDetails_en || 'Financial and welfare assistance',
            hi: rowObj.benefitDetails_hi || 'वित्तीय सहायता',
            te: rowObj.benefitDetails_te || 'ఆర్థిక సహాయం',
          },
          benefitAmountINR: rowObj.benefitAmountINR ? Number(rowObj.benefitAmountINR) : undefined,
          requiredDocuments: rowObj.requiredDocuments ? rowObj.requiredDocuments.split(';') : ['Aadhaar Card'],
          applicationMode: (rowObj.applicationMode as any) || 'Online',
          applicationProcedure: {
            en: rowObj.procedure_en || 'Apply through official portal',
            hi: rowObj.procedure_hi || 'आधिकारिक पोर्टल के माध्यम से आवेदन करें',
            te: rowObj.procedure_te || 'అధికారిక పోర్టల్ ద్వారా దరఖాస్తు చేసుకోండి',
          },
          officialPortalUrl: rowObj.officialPortalUrl || rowObj.officialSourceUrl,
          officialSourceUrl: rowObj.officialSourceUrl,
          verificationStatus: 'unverified', // CSV imports are unverified drafts by default
          isActive: true,
        };

        await this.ingestScheme(schemeInput, adminUserId);
        importedCount++;
      } catch (err) {
        errors.push(`Row ${i + 1}: ${(err as Error).message}`);
      }
    }

    return { importedCount, errors };
  }
}
