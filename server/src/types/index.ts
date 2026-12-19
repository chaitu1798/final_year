export type UserRole = 'citizen' | 'admin';
export type SupportedLanguage = 'en' | 'hi' | 'te';

export interface UserTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

export type NumericOp = 'lt' | 'lte' | 'gt' | 'gte' | 'eq' | 'neq';
export type SetOp = 'in' | 'not_in' | 'contains_any';
export type RuleOp = NumericOp | SetOp;

export interface PredicateSubject {
  kind: 'self' | 'dependent';
  selector?: 'any' | 'all' | 'by_relation';
  relation?: string;
}

export interface Predicate {
  kind: 'predicate';
  subject: PredicateSubject;
  field: string;
  op: RuleOp;
  value: number | string | boolean | string[];
}

export interface AllOf {
  kind: 'all';
  children: ConstraintExpr[];
}

export interface AnyOf {
  kind: 'any';
  children: ConstraintExpr[];
}

export interface Exclusion {
  kind: 'exclusion';
  child: ConstraintExpr;
}

export type ConstraintExpr = Predicate | AllOf | AnyOf | Exclusion;

export type SchemeStatus = 'ACTIVE' | 'HISTORICAL' | 'DISCONTINUED' | 'UNDER_VERIFICATION';
export type PolicyVerificationStatus =
  | 'VERIFIED'
  | 'PARTIALLY_VERIFIED'
  | 'UNDER_VERIFICATION'
  | 'CONFLICTING'
  | 'HISTORICAL'
  | 'UNAVAILABLE';
export type RuleStatus = 'draft' | 'reviewed' | 'approved' | 'rejected' | 'deprecated';
export type ClauseEvaluationStatus = 'SATISFIED' | 'VIOLATED' | 'UNKNOWN';
export type SchemeVerdict = 
  | 'ELIGIBLE' 
  | 'POTENTIALLY_ELIGIBLE' 
  | 'NOT_ELIGIBLE' 
  | 'INSUFFICIENT_INFO' 
  | 'REQUIRES_MANUAL_VERIFICATION'
  | 'OFFICIAL_VERIFICATION_REQUIRED';

export interface BenefitDiscrepancyInfo {
  status: 'VERIFIED' | 'CONFLICTING';
  note: string;
  conflictingSources: Array<{
    source: string;
    amountINR: number;
    url: string;
  }>;
}

export interface InterestRateQuarter {
  period: string;
  ratePercent: number;
  notificationRef: string;
}

export interface ClauseCheckResult {
  clauseId: string;
  clauseText: string;
  status: ClauseEvaluationStatus;
  reason: string;
  missingFields: string[];
  legalSourceReference?: string;
  ruleEffectivePeriod?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  isDecisive: boolean;
  requiresOfficialVerification?: boolean;
  verificationAgency?: string;
  evidenceStatus?: 'VERIFIED' | 'UNVERIFIED';
}

export interface SchemeMatchResult {
  schemeId: string;
  schemeMongoId: string;
  name: { en: string; hi: string; te: string };
  level: 'Central' | 'State';
  state: string;
  department: string;
  category: string;
  status: SchemeStatus;
  successorSchemeId?: string;
  ruleEffectivePeriod?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  sourceDocumentReference?: string;
  benefitType: string;
  financialBenefitDetails: { en: string; hi: string; te: string };
  benefitAmountINR?: number;
  benefitDiscrepancy?: BenefitDiscrepancyInfo;
  interestRateHistory?: InterestRateQuarter[];
  officialPortalUrl: string;
  officialApplicationUrl?: string;
  officialSourceUrl: string;
  requiredDocuments: string[];
  verdict: SchemeVerdict;
  totalScore: number;
  clauseChecks: ClauseCheckResult[];
  missingFields: string[];
  conditionsEvaluated: string[];
  conditionsSatisfied: string[];
  conditionsViolated: string[];
  unknownConditions: string[];
  conditionsRequiringOfficialVerification: string[];
  explanation: string;
  followUpQuestion?: string;
  ruleVersion: number;
}

export interface RecommendationResult {
  scheme: SchemeMatchResult;
  relevanceScore: number;
  relevanceReasons: string[];
  priorityRank: number;
}

export type ApplicationStatus = 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'disbursed';

export type DocumentType = 
  | 'aadhaar'
  | 'pan'
  | 'income_certificate'
  | 'caste_certificate'
  | 'ration_card'
  | 'land_record'
  | 'bank_passbook'
  | 'birth_certificate'
  | 'other';
