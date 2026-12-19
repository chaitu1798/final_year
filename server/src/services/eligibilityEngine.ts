import { 
  ConstraintExpr, 
  Predicate, 
  AllOf, 
  AnyOf, 
  Exclusion, 
  ClauseEvaluationStatus, 
  SchemeVerdict, 
  ClauseCheckResult, 
  SchemeMatchResult 
} from '../types';
import { IEligibilityRuleDocument } from '../models/EligibilityRule';
import { ISchemeDocument } from '../models/Scheme';

export interface EvaluatedClause {
  ruleId: string;
  clauseId: string;
  clauseText: string;
  status: ClauseEvaluationStatus;
  reason: string;
  missingFields: string[];
  legalSourceReference?: string;
  isDecisive: boolean;
}

export class DeterministicEligibilityEngine {
  /**
   * Main entry point to evaluate a citizen profile against a scheme's rules.
   * Only approved rules are allowed to decide legal eligibility.
   */
  static evaluateScheme(
    scheme: ISchemeDocument,
    rules: IEligibilityRuleDocument[],
    profile: Record<string, any>
  ): SchemeMatchResult {
    // Filter strictly for approved rules
    const approvedRules = rules.filter((r) => r.status === 'approved');

    if (approvedRules.length === 0) {
      return {
        schemeId: scheme.schemeId,
        schemeMongoId: scheme._id.toString(),
        name: scheme.name,
        level: scheme.level,
        state: scheme.state,
        department: scheme.department,
        category: scheme.category || 'Social Welfare',
        status: scheme.status || (scheme.isActive ? 'ACTIVE' : 'HISTORICAL'),
        successorSchemeId: scheme.successorSchemeId,
        ruleEffectivePeriod: scheme.ruleEffectivePeriod,
        effectiveFrom: scheme.effectiveFrom,
        effectiveTo: scheme.effectiveTo,
        sourceDocumentReference: scheme.sourceDocumentReference,
        benefitType: scheme.benefitType,
        financialBenefitDetails: scheme.financialBenefitDetails,
        benefitAmountINR: scheme.benefitAmountINR,
        benefitDiscrepancy: scheme.benefitDiscrepancy,
        interestRateHistory: scheme.interestRateHistory,
        officialPortalUrl: scheme.officialPortalUrl,
        officialApplicationUrl: scheme.officialApplicationUrl || scheme.officialPortalUrl,
        officialSourceUrl: scheme.officialSourceUrl,
        requiredDocuments: scheme.requiredDocuments || [],
        verdict: 'REQUIRES_MANUAL_VERIFICATION',
        totalScore: 50,
        clauseChecks: [],
        missingFields: [],
        conditionsEvaluated: [],
        conditionsSatisfied: [],
        conditionsViolated: [],
        unknownConditions: [],
        conditionsRequiringOfficialVerification: [],
        explanation: 'No approved deterministic eligibility rules are active for this scheme. Manual departmental verification required.',
        ruleVersion: scheme.version || 1,
      };
    }

    const clauseChecks: ClauseCheckResult[] = [];
    const conditionsEvaluated: string[] = [];
    const conditionsSatisfied: string[] = [];
    const conditionsViolated: string[] = [];
    const unknownConditions: string[] = [];
    const conditionsRequiringOfficialVerification: string[] = [];
    const allMissingFields = new Set<string>();

    let hasViolated = false;
    let hasUnknown = false;
    let decisiveCount = 0;
    let satisfiedWeight = 0;
    let totalWeight = 0;

    for (const rule of approvedRules) {
      const evalResult = this.evaluateConstraint(rule.expression, profile);
      const isDecisive = rule.isDecisive !== false;
      const requiresOfficialVerification = rule.requiresOfficialVerification === true;

      if (isDecisive) {
        decisiveCount++;
        totalWeight += rule.ruleWeight || 10;
        if (evalResult.status === 'SATISFIED') {
          satisfiedWeight += rule.ruleWeight || 10;
        }
      }

      evalResult.missingFields.forEach((f) => allMissingFields.add(f));
      conditionsEvaluated.push(`${rule.clauseId}: ${rule.clauseText.en} [${evalResult.status}]`);

      let evidenceStatus: 'VERIFIED' | 'UNVERIFIED' | undefined;
      if (requiresOfficialVerification && evalResult.status === 'SATISFIED') {
        const fields = this.extractFieldsFromExpr(rule.expression);
        const evidenceMap = (profile.verificationEvidence && typeof profile.verificationEvidence === 'object')
          ? profile.verificationEvidence
          : {};
        const isVerified =
          evidenceMap[rule.clauseId] === 'VERIFIED' ||
          (fields.length > 0 && fields.every((f) => evidenceMap[f] === 'VERIFIED'));

        if (isVerified) {
          evidenceStatus = 'VERIFIED';
        } else {
          evidenceStatus = 'UNVERIFIED';
          const agencyNote = rule.verificationAgency
            ? ` (Pending verification by ${rule.verificationAgency})`
            : ' (Pending external departmental verification)';
          conditionsRequiringOfficialVerification.push(`${rule.clauseText.en}${agencyNote}`);
        }
      }

      const clauseCheck: ClauseCheckResult = {
        clauseId: rule.clauseId,
        clauseText: rule.clauseText.en,
        status: evalResult.status,
        reason: evalResult.reason,
        missingFields: evalResult.missingFields,
        legalSourceReference: rule.legalSourceReference,
        ruleEffectivePeriod: rule.ruleEffectivePeriod,
        effectiveFrom: rule.effectiveFrom,
        effectiveTo: rule.effectiveTo,
        isDecisive,
        requiresOfficialVerification,
        verificationAgency: rule.verificationAgency,
        evidenceStatus,
      };

      clauseChecks.push(clauseCheck);

      if (evalResult.status === 'SATISFIED') {
        conditionsSatisfied.push(evalResult.reason);
      } else if (evalResult.status === 'VIOLATED') {
        if (isDecisive) hasViolated = true;
        conditionsViolated.push(evalResult.reason);
      } else {
        if (isDecisive) hasUnknown = true;
        unknownConditions.push(evalResult.reason);
      }
    }

    // Determine final verdict based on 3-valued logic + external verification gate
    let verdict: SchemeVerdict;
    const completeness = profile.profileCompletenessPercentage ?? 50;

    if (hasViolated) {
      verdict = 'NOT_ELIGIBLE';
    } else if (hasUnknown) {
      if (completeness < 20 && conditionsSatisfied.length === 0) {
        verdict = 'INSUFFICIENT_INFO';
      } else {
        verdict = 'POTENTIALLY_ELIGIBLE';
      }
    } else if (decisiveCount > 0 && !hasViolated && !hasUnknown) {
      verdict =
        conditionsRequiringOfficialVerification.length > 0
          ? 'OFFICIAL_VERIFICATION_REQUIRED'
          : 'ELIGIBLE';
    } else {
      verdict = 'REQUIRES_MANUAL_VERIFICATION';
    }

    const missingFieldsList = Array.from(allMissingFields);
    const score = totalWeight > 0 ? Math.round((satisfiedWeight / totalWeight) * 100) : 50;

    const explanation = this.generateExplanation(
      verdict,
      conditionsSatisfied,
      conditionsViolated,
      missingFieldsList,
      scheme.name.en,
      conditionsRequiringOfficialVerification
    );
    const followUpQuestion = this.generateFollowUpQuestion(missingFieldsList);

    return {
      schemeId: scheme.schemeId,
      schemeMongoId: scheme._id.toString(),
      name: scheme.name,
      level: scheme.level,
      state: scheme.state,
      department: scheme.department,
      category: scheme.category || 'Social Welfare',
      status: scheme.status || (scheme.isActive ? 'ACTIVE' : 'HISTORICAL'),
      successorSchemeId: scheme.successorSchemeId,
      ruleEffectivePeriod: scheme.ruleEffectivePeriod,
      effectiveFrom: scheme.effectiveFrom,
      effectiveTo: scheme.effectiveTo,
      sourceDocumentReference: scheme.sourceDocumentReference,
      benefitType: scheme.benefitType,
      financialBenefitDetails: scheme.financialBenefitDetails,
      benefitAmountINR: scheme.benefitAmountINR,
      benefitDiscrepancy: scheme.benefitDiscrepancy,
      interestRateHistory: scheme.interestRateHistory,
      officialPortalUrl: scheme.officialPortalUrl,
      officialApplicationUrl: scheme.officialApplicationUrl || scheme.officialPortalUrl,
      officialSourceUrl: scheme.officialSourceUrl,
      requiredDocuments: scheme.requiredDocuments || [],
      verdict,
      totalScore: score,
      clauseChecks,
      missingFields: missingFieldsList,
      conditionsEvaluated,
      conditionsSatisfied,
      conditionsViolated,
      unknownConditions,
      conditionsRequiringOfficialVerification,
      explanation,
      followUpQuestion,
      ruleVersion: scheme.version || 1,
    };
  }

  /**
   * Recursively evaluates an AST constraint expression under 3-valued logic.
   */
  static evaluateConstraint(
    expr: ConstraintExpr,
    profile: Record<string, any>
  ): { status: ClauseEvaluationStatus; reason: string; missingFields: string[] } {
    switch (expr.kind) {
      case 'predicate':
        return this.evaluatePredicate(expr, profile);

      case 'all': {
        const missing: string[] = [];
        const satisfiedReasons: string[] = [];
        let hasViolatedChild = false;
        let violatedReason = '';
        let hasUnknownChild = false;
        let unknownReason = '';

        for (const child of expr.children) {
          const res = this.evaluateConstraint(child, profile);
          res.missingFields.forEach((f) => missing.push(f));

          if (res.status === 'VIOLATED') {
            hasViolatedChild = true;
            violatedReason = res.reason;
          } else if (res.status === 'UNKNOWN') {
            hasUnknownChild = true;
            unknownReason = res.reason;
          } else {
            satisfiedReasons.push(res.reason);
          }
        }

        // AllOf Conjunction Law:
        // Any child VIOLATED -> VIOLATED
        // Else any child UNKNOWN -> UNKNOWN
        // Else ALL SATISFIED -> SATISFIED
        if (hasViolatedChild) {
          return { status: 'VIOLATED', reason: violatedReason, missingFields: missing };
        }
        if (hasUnknownChild) {
          return { status: 'UNKNOWN', reason: unknownReason || 'Additional profile details required to verify criteria.', missingFields: missing };
        }
        return { 
          status: 'SATISFIED', 
          reason: satisfiedReasons.join(' and ') || 'All criteria satisfied', 
          missingFields: [] 
        };
      }

      case 'any': {
        const missing: string[] = [];
        let hasSatisfiedChild = false;
        let satisfiedReason = '';
        let allViolated = true;
        let violatedReasons: string[] = [];

        for (const child of expr.children) {
          const res = this.evaluateConstraint(child, profile);
          res.missingFields.forEach((f) => missing.push(f));

          if (res.status === 'SATISFIED') {
            hasSatisfiedChild = true;
            satisfiedReason = res.reason;
            break; // One route satisfied is enough!
          }
          if (res.status !== 'VIOLATED') {
            allViolated = false;
          } else {
            violatedReasons.push(res.reason);
          }
        }

        // AnyOf Disjunction Law:
        // Any child SATISFIED -> SATISFIED
        // Else if ALL VIOLATED -> VIOLATED
        // Else -> UNKNOWN
        if (hasSatisfiedChild) {
          return { status: 'SATISFIED', reason: satisfiedReason, missingFields: [] };
        }
        if (allViolated) {
          return { status: 'VIOLATED', reason: `None of the qualifying options matched: ${violatedReasons.join('; ')}`, missingFields: missing };
        }
        return { status: 'UNKNOWN', reason: 'Uncertain: at least one qualifying path has unstated facts.', missingFields: missing };
      }

      case 'exclusion': {
        const res = this.evaluateConstraint(expr.child, profile);
        // Exclusion Law:
        // Child SATISFIED -> VIOLATED (disqualified)
        // Child VIOLATED  -> SATISFIED (exclusion does not apply)
        // Child UNKNOWN   -> UNKNOWN (cannot assume non-exclusion!)
        if (res.status === 'SATISFIED') {
          return { 
            status: 'VIOLATED', 
            reason: `Disqualified under exclusion: ${res.reason}`, 
            missingFields: [] 
          };
        }
        if (res.status === 'VIOLATED') {
          return { 
            status: 'SATISFIED', 
            reason: `Exclusion condition does not apply: not ${res.reason}`, 
            missingFields: [] 
          };
        }
        return { 
          status: 'UNKNOWN', 
          reason: `Verification needed to ensure you are not excluded (${res.reason}).`, 
          missingFields: res.missingFields 
        };
      }

      default:
        return { status: 'UNKNOWN', reason: 'Unrecognized constraint expression', missingFields: [] };
    }
  }

  /**
   * Evaluates a leaf Predicate against a citizen profile.
   */
  static evaluatePredicate(
    pred: Predicate,
    profile: Record<string, any>
  ): { status: ClauseEvaluationStatus; reason: string; missingFields: string[] } {
    let actualValue: any;

    if (pred.subject.kind === 'self') {
      actualValue = profile[pred.field];
    } else {
      // Dependent subject evaluation
      if (pred.field === 'girlChildAge') {
        actualValue = profile.hasGirlChild ? profile.girlChildAge : undefined;
      } else {
        const deps = Array.isArray(profile.dependents) ? profile.dependents : [];
        if (pred.subject.relation) {
          const match = deps.find((d: any) => d.relation === pred.subject.relation);
          actualValue = match ? match[pred.field] : undefined;
        } else {
          // 'any' selector
          actualValue = deps.map((d: any) => d[pred.field]).filter((v: any) => v !== undefined);
        }
      }
    }

    // Check for missing data in profile
    if (actualValue === undefined || actualValue === null || actualValue === '') {
      return {
        status: 'UNKNOWN',
        reason: `Missing profile parameter: '${pred.field}' not provided`,
        missingFields: [pred.field],
      };
    }

    const { op, value: expected } = pred;

    switch (op) {
      case 'eq': {
        const isMatch = this.looseEqual(actualValue, expected);
        return {
          status: isMatch ? 'SATISFIED' : 'VIOLATED',
          reason: isMatch
            ? `${this.formatField(pred.field)} qualifies (${actualValue})`
            : `${this.formatField(pred.field)} is ${actualValue}, but requires ${expected}`,
          missingFields: [],
        };
      }

      case 'neq': {
        const isDifferent = !this.looseEqual(actualValue, expected);
        return {
          status: isDifferent ? 'SATISFIED' : 'VIOLATED',
          reason: isDifferent
            ? `${this.formatField(pred.field)} is not ${expected}`
            : `${this.formatField(pred.field)} matches prohibited value ${expected}`,
          missingFields: [],
        };
      }

      case 'lt':
      case 'lte':
      case 'gt':
      case 'gte': {
        const actualNum = Number(actualValue);
        const expectedNum = Number(expected);

        if (isNaN(actualNum) || isNaN(expectedNum)) {
          return { status: 'UNKNOWN', reason: `Non-numeric comparison on ${pred.field}`, missingFields: [pred.field] };
        }

        const passes = 
          op === 'lt' ? actualNum < expectedNum :
          op === 'lte' ? actualNum <= expectedNum :
          op === 'gt' ? actualNum > expectedNum :
          actualNum >= expectedNum;

        const opSymbols: Record<string, string> = { lt: '<', lte: '≤', gt: '>', gte: '≥' };

        return {
          status: passes ? 'SATISFIED' : 'VIOLATED',
          reason: passes
            ? `${this.formatField(pred.field)} (${actualNum}) satisfies condition (${opSymbols[op]} ${expectedNum})`
            : `${this.formatField(pred.field)} (${actualNum}) does not meet requirement (${opSymbols[op]} ${expectedNum})`,
          missingFields: [],
        };
      }

      case 'in': {
        const allowed = Array.isArray(expected) ? expected.map(String) : [String(expected)];
        const actualStr = String(actualValue).toLowerCase();
        const found = allowed.some((a) => a.toLowerCase() === actualStr);

        return {
          status: found ? 'SATISFIED' : 'VIOLATED',
          reason: found
            ? `${this.formatField(pred.field)} (${actualValue}) is in permitted list [${allowed.join(', ')}]`
            : `${this.formatField(pred.field)} (${actualValue}) is not eligible (requires: ${allowed.join(', ')})`,
          missingFields: [],
        };
      }

      case 'not_in': {
        const prohibited = Array.isArray(expected) ? expected.map(String) : [String(expected)];
        const actualStr = String(actualValue).toLowerCase();
        const found = prohibited.some((p) => p.toLowerCase() === actualStr);

        return {
          status: !found ? 'SATISFIED' : 'VIOLATED',
          reason: !found
            ? `${this.formatField(pred.field)} is not in excluded list`
            : `${this.formatField(pred.field)} (${actualValue}) is excluded under scheme rules`,
          missingFields: [],
        };
      }

      case 'contains_any': {
        const expectedList = Array.isArray(expected) ? expected.map((s) => String(s).toLowerCase()) : [String(expected).toLowerCase()];
        const actualList = Array.isArray(actualValue) ? actualValue.map((s) => String(s).toLowerCase()) : [String(actualValue).toLowerCase()];
        const matched = expectedList.some((e) => actualList.includes(e));

        return {
          status: matched ? 'SATISFIED' : 'VIOLATED',
          reason: matched
            ? `Profile matched category criteria`
            : `Profile does not match any of the target categories`,
          missingFields: [],
        };
      }

      default:
        return { status: 'UNKNOWN', reason: `Unknown operator: ${op}`, missingFields: [] };
    }
  }

  private static looseEqual(a: any, b: any): boolean {
    if (typeof a === 'boolean' || typeof b === 'boolean') {
      return Boolean(a) === Boolean(b);
    }
    if (typeof a === 'number' && typeof b === 'number') {
      return a === b;
    }
    return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  }

  private static formatField(field: string): string {
    const map: Record<string, string> = {
      age: 'Age',
      annualIncomeINR: 'Annual Income',
      state: 'State of Residence',
      district: 'District',
      occupation: 'Occupation',
      isFarmer: 'Farmer Status',
      landOwnershipAcres: 'Landholding',
      casteCategory: 'Caste Category',
      gender: 'Gender',
      isBPLCardHolder: 'BPL Card Status',
      isIncomeTaxPayer: 'Income Tax Status',
      hasGirlChild: 'Girl Child Status',
      girlChildAge: 'Girl Child Age',
    };
    return map[field] || field;
  }

  private static extractFieldsFromExpr(expr: ConstraintExpr): string[] {
    if (!expr) return [];
    switch (expr.kind) {
      case 'predicate':
        return [expr.field];
      case 'all':
      case 'any':
        return expr.children.flatMap((c) => this.extractFieldsFromExpr(c));
      case 'exclusion':
        return this.extractFieldsFromExpr(expr.child);
      default:
        return [];
    }
  }

  private static generateExplanation(
    verdict: SchemeVerdict,
    satisfied: string[],
    violated: string[],
    missing: string[],
    schemeName: string,
    officialVerificationPending: string[] = []
  ): string {
    switch (verdict) {
      case 'ELIGIBLE':
        return `You meet all statutory requirements for ${schemeName}. Satisfied conditions: ${satisfied.join(', ')}.`;
      case 'OFFICIAL_VERIFICATION_REQUIRED':
        return `Your self-reported profile aligns with ${schemeName}, but definitive eligibility cannot be confirmed until external official verification completes: ${officialVerificationPending.join('; ')}.`;
      case 'NOT_ELIGIBLE':
        return `You are currently not eligible for ${schemeName}. Ineligible condition: ${violated.join(', ')}.`;
      case 'POTENTIALLY_ELIGIBLE':
        return `You may qualify for ${schemeName}, but we need additional details (${missing.join(', ')}) to verify your eligibility.`;
      case 'INSUFFICIENT_INFO':
        return `Please complete your profile details to evaluate eligibility for ${schemeName}.`;
      case 'REQUIRES_MANUAL_VERIFICATION':
        return `${schemeName} requires manual verification by the concerned government department or local Tahsildar / Sachivalayam.`;
    }
  }

  private static generateFollowUpQuestion(missingFields: string[]): string | undefined {
    if (missingFields.length === 0) return undefined;

    const questions: Record<string, string> = {
      landOwnershipAcres: 'How many acres of agricultural land do you or your household own?',
      annualIncomeINR: 'What is your approximate annual household income in Rupees?',
      age: 'What is your current age in completed years?',
      isFarmer: 'Is your primary household livelihood farming or agriculture?',
      casteCategory: 'What is your social / caste category (General, OBC/BC, SC, ST, EWS)?',
      hasGirlChild: 'Does your household have a girl child?',
      isBPLCardHolder: 'Does your household possess a BPL / White Ration Card?',
      isIncomeTaxPayer: 'Does anyone in your immediate household file an income tax return?',
    };

    const first = missingFields[0];
    return questions[first] || `Could you provide your ${this.formatField(first)}?`;
  }
}

