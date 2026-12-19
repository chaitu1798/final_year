import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { DeterministicEligibilityEngine } from '../services/eligibilityEngine';
import { SchemeIngestionService } from '../services/schemeIngestionService';
import { verifiedSchemesSeedData } from '../data/seedSchemes';
import { Scheme } from '../models/Scheme';
import { EligibilityRule } from '../models/EligibilityRule';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  await SchemeIngestionService.importSchemesBatch(verifiedSchemesSeedData);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Policy Integrity & Eligibility Result Guarantees', () => {
  it('flags NTR Bharosa fully disabled tier as CONFLICTING with both G.O.Ms.No. 43 (₹15,000) and Portal (₹10,000) sources', async () => {
    const scheme = await Scheme.findOne({ schemeId: 'ntr-bharosa-pension' });
    expect(scheme).toBeTruthy();
    expect(scheme!.benefitDiscrepancy).toBeTruthy();
    expect(scheme!.benefitDiscrepancy!.status).toBe('CONFLICTING');
    const amounts = scheme!.benefitDiscrepancy!.conflictingSources.map((s) => s.amountINR);
    expect(amounts).toContain(15000);
    expect(amounts).toContain(10000);
  });

  it('returns OFFICIAL_VERIFICATION_REQUIRED instead of ELIGIBLE when mandatory external verification is pending', async () => {
    const scheme = await Scheme.findOne({ schemeId: 'annadata-sukhibhava' });
    const rules = await EligibilityRule.find({ schemeId: scheme!._id, status: 'approved' });

    const selfReportedProfile = {
      state: 'Andhra Pradesh',
      isFarmer: true,
      landOwnershipAcres: 2.5,
      isIncomeTaxPayer: false,
      profileCompletenessPercentage: 90,
    };

    const result = DeterministicEligibilityEngine.evaluateScheme(scheme!, rules, selfReportedProfile);
    expect(result.verdict).toBe('OFFICIAL_VERIFICATION_REQUIRED');
    expect(result.conditionsRequiringOfficialVerification.length).toBeGreaterThan(0);
    expect(result.conditionsEvaluated.length).toBe(rules.length);
  });

  it('returns ELIGIBLE only when external verification evidence is explicitly VERIFIED', async () => {
    const scheme = await Scheme.findOne({ schemeId: 'annadata-sukhibhava' });
    const rules = await EligibilityRule.find({ schemeId: scheme!._id, status: 'approved' });

    const verifiedProfile = {
      state: 'Andhra Pradesh',
      isFarmer: true,
      landOwnershipAcres: 2.5,
      isIncomeTaxPayer: false,
      profileCompletenessPercentage: 90,
      verificationEvidence: {
        'as-cl-03': 'VERIFIED',
      },
    };

    const result = DeterministicEligibilityEngine.evaluateScheme(scheme!, rules, verifiedProfile);
    expect(result.verdict).toBe('ELIGIBLE');
    expect(result.conditionsRequiringOfficialVerification).toHaveLength(0);
  });

  it('does not apply an unsupported ₹2.5 lakh universal income ceiling to Ayushman Bharat PM-JAY', async () => {
    const scheme = await Scheme.findOne({ schemeId: 'pm-jay' });
    const rules = await EligibilityRule.find({ schemeId: scheme!._id, status: 'approved' });

    expect(scheme!.incomeRestrictions?.maxIncomeINR).toBeUndefined();

    const result = DeterministicEligibilityEngine.evaluateScheme(scheme!, rules, {
      isBPLCardHolder: true,
      annualIncomeINR: 350000,
      profileCompletenessPercentage: 80,
    });
    expect(result.verdict).not.toBe('NOT_ELIGIBLE');
    expect(result.verdict).toBe('OFFICIAL_VERIFICATION_REQUIRED');
  });

  it('stores quarter-specific time-bound interest rates for Sukanya Samriddhi Yojana', async () => {
    const scheme = await Scheme.findOne({ schemeId: 'sukanya-samriddhi' });
    expect(scheme).toBeTruthy();
    expect(Array.isArray(scheme!.interestRateHistory)).toBe(true);
    expect(scheme!.interestRateHistory!.length).toBeGreaterThanOrEqual(2);
    expect(scheme!.interestRateHistory![0].ratePercent).toBe(8.2);
    expect(scheme!.interestRateHistory![0].period).toContain('FY');
  });

  it('rejects scheme ingestion when primary officialSourceUrl is missing', async () => {
    await expect(
      SchemeIngestionService.ingestScheme({
        schemeId: 'missing-url-test',
        name: { en: 'Test Scheme', hi: 'Test', te: 'Test' },
        shortDescription: { en: 'Desc', hi: 'Desc', te: 'Desc' },
        level: 'Central',
        state: 'All',
        department: 'Test Dept',
        category: 'Education',
        targetBeneficiaries: ['Students'],
        benefitType: 'Scholarship',
        financialBenefitDetails: { en: '₹1000', hi: '₹1000', te: '₹1000' },
        requiredDocuments: ['Aadhaar'],
        applicationMode: 'Online',
        applicationProcedure: { en: 'Online', hi: 'Online', te: 'Online' },
        officialPortalUrl: 'https://example.gov.in',
        officialSourceUrl: '',
      })
    ).rejects.toThrow();
  });

  it('keeps unverified/demo scheme rules in draft status and excludes them from eligibility decisions', async () => {
    const ingested = await SchemeIngestionService.ingestScheme({
      schemeId: 'demo-unverified-scheme',
      name: { en: 'DEMO Unverified Scheme', hi: 'DEMO', te: 'DEMO' },
      shortDescription: { en: 'Synthetic demo scheme', hi: 'DEMO', te: 'DEMO' },
      level: 'State',
      state: 'Andhra Pradesh',
      department: 'Demo Dept',
      category: 'Social Welfare',
      targetBeneficiaries: ['Demo'],
      benefitType: 'Subsidy',
      financialBenefitDetails: { en: 'Demo', hi: 'Demo', te: 'Demo' },
      requiredDocuments: ['Aadhaar'],
      applicationMode: 'Online',
      applicationProcedure: { en: 'Demo', hi: 'Demo', te: 'Demo' },
      officialPortalUrl: 'https://www.ap.gov.in/',
      officialSourceUrl: 'https://www.ap.gov.in/',
      verificationStatus: 'unverified',
      status: 'UNDER_VERIFICATION',
      rules: [
        {
          clauseId: 'demo-cl-01',
          clauseText: { en: 'Resident of AP' },
          legalSourceReference: 'DEMO',
          expression: { kind: 'predicate', subject: { kind: 'self' }, field: 'state', op: 'eq', value: 'Andhra Pradesh' },
        },
      ],
    });

    const rules = await EligibilityRule.find({ schemeId: ingested.scheme._id });
    expect(rules[0].status).toBe('draft');

    const evalRes = DeterministicEligibilityEngine.evaluateScheme(ingested.scheme, rules, {
      state: 'Andhra Pradesh',
    });
    expect(evalRes.verdict).toBe('REQUIRES_MANUAL_VERIFICATION');
    expect(evalRes.clauseChecks).toHaveLength(0);
  });

  it('preserves historical scheme isolation with successorSchemeId links', async () => {
    const historical = await Scheme.find({ status: 'HISTORICAL' });
    expect(historical.length).toBeGreaterThanOrEqual(3);
    for (const h of historical) {
      expect(h.successorSchemeId).toBeTruthy();
    }
  });
});
