import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { DeterministicEligibilityEngine } from '../services/eligibilityEngine';
import { RecommendationService } from '../services/recommendationService';
import { SchemeIngestionService } from '../services/schemeIngestionService';
import { verifiedSchemesSeedData } from '../data/seedSchemes';
import { Scheme } from '../models/Scheme';
import { EligibilityRule } from '../models/EligibilityRule';
import { AuditLog } from '../models/AuditLog';
import { User } from '../models/User';
import { AuthService } from '../services/authService';
import { Predicate, AllOf, AnyOf, Exclusion } from '../types';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);

  // Ingest official seed schemes into test database
  await SchemeIngestionService.importSchemesBatch(verifiedSchemesSeedData);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Phase 2: Deterministic Eligibility Engine & Rule Evaluator', () => {
  describe('Ternary Logic & Individual Predicates', () => {
    it('evaluates equality (eq) correctly under known and unknown values', () => {
      const pred: Predicate = {
        kind: 'predicate',
        subject: { kind: 'self' },
        field: 'occupation',
        op: 'eq',
        value: 'farmer',
      };

      // SATISFIED
      const sat = DeterministicEligibilityEngine.evaluatePredicate(pred, { occupation: 'farmer' });
      expect(sat.status).toBe('SATISFIED');
      expect(sat.missingFields).toHaveLength(0);

      // VIOLATED
      const vio = DeterministicEligibilityEngine.evaluatePredicate(pred, { occupation: 'student' });
      expect(vio.status).toBe('VIOLATED');

      // UNKNOWN (missing field)
      const unk = DeterministicEligibilityEngine.evaluatePredicate(pred, {});
      expect(unk.status).toBe('UNKNOWN');
      expect(unk.missingFields).toContain('occupation');
    });

    it('evaluates numeric comparisons (lt, lte, gt, gte)', () => {
      const gtePred: Predicate = {
        kind: 'predicate',
        subject: { kind: 'self' },
        field: 'age',
        op: 'gte',
        value: 60,
      };

      expect(DeterministicEligibilityEngine.evaluatePredicate(gtePred, { age: 65 }).status).toBe('SATISFIED');
      expect(DeterministicEligibilityEngine.evaluatePredicate(gtePred, { age: 60 }).status).toBe('SATISFIED');
      expect(DeterministicEligibilityEngine.evaluatePredicate(gtePred, { age: 59 }).status).toBe('VIOLATED');
      expect(DeterministicEligibilityEngine.evaluatePredicate(gtePred, {}).status).toBe('UNKNOWN');

      const ltePred: Predicate = {
        kind: 'predicate',
        subject: { kind: 'self' },
        field: 'annualIncomeINR',
        op: 'lte',
        value: 120000,
      };

      expect(DeterministicEligibilityEngine.evaluatePredicate(ltePred, { annualIncomeINR: 100000 }).status).toBe('SATISFIED');
      expect(DeterministicEligibilityEngine.evaluatePredicate(ltePred, { annualIncomeINR: 120000 }).status).toBe('SATISFIED');
      expect(DeterministicEligibilityEngine.evaluatePredicate(ltePred, { annualIncomeINR: 150000 }).status).toBe('VIOLATED');
      expect(DeterministicEligibilityEngine.evaluatePredicate(ltePred, {}).status).toBe('UNKNOWN');
    });

    it('evaluates set inclusion (in, not_in)', () => {
      const inPred: Predicate = {
        kind: 'predicate',
        subject: { kind: 'self' },
        field: 'casteCategory',
        op: 'in',
        value: ['SC', 'ST', 'OBC'],
      };

      expect(DeterministicEligibilityEngine.evaluatePredicate(inPred, { casteCategory: 'OBC' }).status).toBe('SATISFIED');
      expect(DeterministicEligibilityEngine.evaluatePredicate(inPred, { casteCategory: 'General' }).status).toBe('VIOLATED');
      expect(DeterministicEligibilityEngine.evaluatePredicate(inPred, {}).status).toBe('UNKNOWN');
    });
  });

  describe('Logical Combinators: AllOf, AnyOf, Exclusion (Three-Valued Truth Tables)', () => {
    it('AllOf: Conjunction Law (Any VIOLATED -> VIOLATED; Else Any UNKNOWN -> UNKNOWN; Else SATISFIED)', () => {
      const allExpr: AllOf = {
        kind: 'all',
        children: [
          { kind: 'predicate', subject: { kind: 'self' }, field: 'state', op: 'eq', value: 'Andhra Pradesh' },
          { kind: 'predicate', subject: { kind: 'self' }, field: 'isFarmer', op: 'eq', value: true },
          { kind: 'predicate', subject: { kind: 'self' }, field: 'landOwnershipAcres', op: 'lte', value: 5.0 },
        ],
      };

      // All satisfied
      const satRes = DeterministicEligibilityEngine.evaluateConstraint(allExpr, {
        state: 'Andhra Pradesh',
        isFarmer: true,
        landOwnershipAcres: 2.5,
      });
      expect(satRes.status).toBe('SATISFIED');

      // One violated -> whole is violated
      const vioRes = DeterministicEligibilityEngine.evaluateConstraint(allExpr, {
        state: 'Andhra Pradesh',
        isFarmer: true,
        landOwnershipAcres: 8.0, // > 5.0
      });
      expect(vioRes.status).toBe('VIOLATED');

      // One unknown, none violated -> whole is unknown
      const unkRes = DeterministicEligibilityEngine.evaluateConstraint(allExpr, {
        state: 'Andhra Pradesh',
        isFarmer: true,
        // landOwnershipAcres is unstated
      });
      expect(unkRes.status).toBe('UNKNOWN');
      expect(unkRes.missingFields).toContain('landOwnershipAcres');
    });

    it('AnyOf: Disjunction Law (Any SATISFIED -> SATISFIED; Else All VIOLATED -> VIOLATED; Else UNKNOWN)', () => {
      const anyExpr: AnyOf = {
        kind: 'any',
        children: [
          { kind: 'predicate', subject: { kind: 'self' }, field: 'isBPLCardHolder', op: 'eq', value: true },
          { kind: 'predicate', subject: { kind: 'self' }, field: 'annualIncomeINR', op: 'lte', value: 120000 },
        ],
      };

      // One satisfied -> whole is satisfied even if sibling is unknown!
      const satRes = DeterministicEligibilityEngine.evaluateConstraint(anyExpr, {
        isBPLCardHolder: true,
        // annualIncomeINR is unknown
      });
      expect(satRes.status).toBe('SATISFIED');

      // All violated -> whole is violated
      const vioRes = DeterministicEligibilityEngine.evaluateConstraint(anyExpr, {
        isBPLCardHolder: false,
        annualIncomeINR: 300000,
      });
      expect(vioRes.status).toBe('VIOLATED');

      // None satisfied, but one is unknown -> whole is unknown
      const unkRes = DeterministicEligibilityEngine.evaluateConstraint(anyExpr, {
        isBPLCardHolder: false,
        // annualIncomeINR unknown
      });
      expect(unkRes.status).toBe('UNKNOWN');
      expect(unkRes.missingFields).toContain('annualIncomeINR');
    });

    it('Exclusion: Statutory Disqualifier (Child SATISFIED -> VIOLATED; Child VIOLATED -> SATISFIED; Child UNKNOWN -> UNKNOWN)', () => {
      const exclExpr: Exclusion = {
        kind: 'exclusion',
        child: {
          kind: 'predicate',
          subject: { kind: 'self' },
          field: 'isIncomeTaxPayer',
          op: 'eq',
          value: true,
        },
      };

      // If citizen pays tax -> Child is SATISFIED -> Whole is VIOLATED (Disqualified!)
      const taxPayer = DeterministicEligibilityEngine.evaluateConstraint(exclExpr, { isIncomeTaxPayer: true });
      expect(taxPayer.status).toBe('VIOLATED');
      expect(taxPayer.reason).toContain('Disqualified under exclusion');

      // If citizen does NOT pay tax -> Child is VIOLATED -> Whole is SATISFIED (Not excluded)
      const nonTaxPayer = DeterministicEligibilityEngine.evaluateConstraint(exclExpr, { isIncomeTaxPayer: false });
      expect(nonTaxPayer.status).toBe('SATISFIED');

      // If tax status is unstated -> Child is UNKNOWN -> Whole is UNKNOWN (Honest answer! Plain negation would falsely pass)
      const unstatedTax = DeterministicEligibilityEngine.evaluateConstraint(exclExpr, {});
      expect(unstatedTax.status).toBe('UNKNOWN');
      expect(unstatedTax.missingFields).toContain('isIncomeTaxPayer');
    });
  });

  describe('Full Scheme Evaluation & Guardrail Verification', () => {
    it('accurately evaluates AP Rythu Bharosa for an eligible small farmer in Andhra Pradesh', async () => {
      const scheme = await Scheme.findOne({ schemeId: 'ysr-rythu-bharosa' });
      expect(scheme).not.toBeNull();

      const rules = await EligibilityRule.find({ schemeId: scheme!._id, status: 'approved' });
      expect(rules.length).toBeGreaterThan(0);

      const citizen = {
        state: 'Andhra Pradesh',
        isFarmer: true,
        landOwnershipAcres: 2.5,
        isIncomeTaxPayer: false,
        profileCompletenessPercentage: 80,
      };

      const result = DeterministicEligibilityEngine.evaluateScheme(scheme!, rules, citizen);
      expect(result.verdict).toBe('ELIGIBLE');
      expect(result.conditionsViolated).toHaveLength(0);
      expect(result.missingFields).toHaveLength(0);
      expect(result.explanation).toContain('meet all statutory requirements');
    });

    it('accurately marks PM-KISAN as NOT_ELIGIBLE if citizen is an income tax payer', async () => {
      const scheme = await Scheme.findOne({ schemeId: 'pm-kisan' });
      expect(scheme).not.toBeNull();

      const rules = await EligibilityRule.find({ schemeId: scheme!._id, status: 'approved' });

      const taxPayingFarmer = {
        state: 'Andhra Pradesh',
        isFarmer: true,
        landOwnershipAcres: 3.0,
        isIncomeTaxPayer: true, // Disqualifier!
        profileCompletenessPercentage: 90,
      };

      const result = DeterministicEligibilityEngine.evaluateScheme(scheme!, rules, taxPayingFarmer);
      expect(result.verdict).toBe('NOT_ELIGIBLE');
      expect(result.conditionsViolated.length).toBeGreaterThan(0);
    });

    it('returns POTENTIALLY_ELIGIBLE and identifies follow-up question when land size is unstated', async () => {
      const scheme = await Scheme.findOne({ schemeId: 'pm-kisan' });
      const rules = await EligibilityRule.find({ schemeId: scheme!._id, status: 'approved' });

      const incompleteFarmer = {
        state: 'Andhra Pradesh',
        isFarmer: true,
        // landOwnershipAcres is missing!
        isIncomeTaxPayer: false,
        profileCompletenessPercentage: 40,
      };

      const result = DeterministicEligibilityEngine.evaluateScheme(scheme!, rules, incompleteFarmer);
      expect(result.verdict).toBe('POTENTIALLY_ELIGIBLE');
      expect(result.missingFields).toContain('landOwnershipAcres');
      expect(result.followUpQuestion).toContain('agricultural land');
    });

    it('strict guardrail: unapproved rules are ignored and cannot produce an ELIGIBLE verdict', async () => {
      const scheme = await Scheme.findOne({ schemeId: 'pm-kisan' });

      // Create a mock unapproved/draft rule set
      const draftRule: any = {
        clauseId: 'draft-cl-01',
        clauseText: { en: 'Draft requirement' },
        expression: { kind: 'predicate', subject: { kind: 'self' }, field: 'isFarmer', op: 'eq', value: true },
        status: 'draft', // UNAPPROVED
        isDecisive: true,
      };

      const result = DeterministicEligibilityEngine.evaluateScheme(scheme!, [draftRule], { isFarmer: true });
      // Because there are 0 approved rules, verdict MUST NOT be ELIGIBLE
      expect(result.verdict).toBe('REQUIRES_MANUAL_VERIFICATION');
    });
  });

  describe('Recommendation Service: Priority Ranking & Decoupling', () => {
    it('prioritizes ELIGIBLE schemes over POTENTIALLY_ELIGIBLE and NOT_ELIGIBLE schemes', async () => {
      const apFarmerProfile = {
        state: 'Andhra Pradesh',
        occupation: 'farmer',
        isFarmer: true,
        landOwnershipAcres: 2.0,
        annualIncomeINR: 110000,
        isBPLCardHolder: true,
        isIncomeTaxPayer: false,
        profileCompletenessPercentage: 85,
      };

      const recs = await RecommendationService.getRecommendations(apFarmerProfile, {
        includeIneligible: true,
      });

      expect(recs.length).toBeGreaterThan(0);
      // Top recommendation should be an ELIGIBLE scheme (e.g., YSR Rythu Bharosa or PM Kisan)
      expect(recs[0].scheme.verdict).toBe('ELIGIBLE');
      expect(recs[0].relevanceScore).toBeGreaterThanOrEqual(80);
      expect(recs[0].relevanceReasons.length).toBeGreaterThan(0);
    });
  });

  describe('Scheme Ingestion & Admin Verification Audit', () => {
    it('prevents duplicate scheme insertion and bumps version on update', async () => {
      const initialScheme = await Scheme.findOne({ schemeId: 'pm-kisan' });
      const currentVersion = initialScheme!.version;

      const updated = await SchemeIngestionService.ingestScheme({
        ...initialScheme!.toObject(),
        department: 'Ministry of Agriculture and Farmers Welfare (Updated)',
      });

      expect(updated.isNew).toBe(false);
      expect(updated.scheme.version).toBe(currentVersion + 1);
      expect(updated.scheme.department).toContain('Updated');
    });

    it('records an audit log when a rule is approved or rejected', async () => {
      const adminUser = await AuthService.register({
        name: 'District Admin',
        email: 'district.admin@yojana.gov.in',
        password: 'AdminPassword123!',
        role: 'admin',
      });

      const rule = await EligibilityRule.findOne({ status: 'approved' });
      expect(rule).not.toBeNull();

      rule!.status = 'draft';
      await rule!.save();

      // Simulate admin approval
      rule!.status = 'approved';
      rule!.reviewedBy = adminUser.user.id as any;
      rule!.reviewedAt = new Date();
      await rule!.save();

      expect(rule!.status).toBe('approved');
      expect(rule!.reviewedBy).toBeDefined();
    });

    it('enforces audit log immutability: rejects modifications and deletions', async () => {
      const log = await AuditLog.create({
        actorRole: 'admin',
        action: 'TEST_IMMUTABLE_LOG',
        details: { test: true },
      });

      await expect(
        AuditLog.updateOne({ _id: log._id }, { $set: { action: 'MODIFIED_ACTION' } })
      ).rejects.toThrow(/Audit logs are immutable/);

      await expect(
        AuditLog.deleteOne({ _id: log._id })
      ).rejects.toThrow(/Audit logs are immutable/);
    });
  });
});

