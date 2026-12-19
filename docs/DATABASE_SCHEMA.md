# Database Schema & Data Models

This document defines the complete MongoDB schema specifications using Mongoose Object Data Modeling (ODM) with Zod validation contracts.

---

## 1. Schema Entity-Relationship Overview

```mermaid
erDiagram
    User ||--o{ CitizenProfile : owns
    User ||--o{ DocumentRecord : uploads
    User ||--o{ ApplicationRecord : tracks
    User ||--o{ NotificationRecord : receives
    Scheme ||--o{ EligibilityRule : governs
    Scheme ||--o{ ApplicationRecord : references
    User ||--o{ AuditLog : triggers
```

---

## 2. Core Collections & Field Definitions

### 2.1 `User` Collection
Stores authentication, role-based authorization, and identity metadata.

```typescript
interface IUser {
  _id: ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: 'citizen' | 'admin';
  phoneNumber?: string;
  preferredLanguage: 'en' | 'hi' | 'te';
  isEmailVerified: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
```

- **Indexes:**
  - `{ email: 1 }` (Unique)
  - `{ phoneNumber: 1 }` (Sparse)
  - `{ role: 1 }`

---

### 2.2 `CitizenProfile` Collection
Stores the demographic and socioeconomic parameters required by the deterministic eligibility engine.

```typescript
interface ICitizenProfile {
  _id: ObjectId;
  userId: ObjectId; // Ref: User
  
  // Demographics
  age?: number;
  gender?: 'male' | 'female' | 'transgender' | 'other';
  casteCategory?: 'General' | 'OBC' | 'SC' | 'ST' | 'EWS';
  maritalStatus?: 'single' | 'married' | 'widowed' | 'divorced';
  isPhysicallyDisabled?: boolean;
  disabilityPercentage?: number;
  
  // Location
  state: string; // e.g., "Andhra Pradesh", "All"
  district?: string;
  residenceArea?: 'rural' | 'urban';
  
  // Economic Profile
  occupation?: string; // "farmer", "student", "daily_wage", "artisan", "self_employed", "unemployed"
  annualIncomeINR?: number;
  isBPLCardHolder?: boolean;
  rationCardType?: 'AAY' | 'BPL' | 'APL' | 'None';
  isIncomeTaxPayer?: boolean;
  
  // Agricultural Profile (Crucial for AP & Central Farmer Schemes)
  isFarmer?: boolean;
  landOwnershipAcres?: number;
  isTenantFarmer?: boolean;
  
  // Education Profile
  educationLevel?: 'illiterate' | 'primary' | 'secondary' | 'higher_secondary' | 'graduate' | 'post_graduate';
  isCurrentlyEnrolledStudent?: boolean;
  
  // Family & Dependents
  familySize?: number;
  hasGirlChild?: boolean;
  girlChildAge?: number;
  dependents: Array<{
    relation: 'child' | 'spouse' | 'parent';
    age: number;
    gender: 'male' | 'female';
    educationStage?: string;
  }>;
  
  // Verification flags
  profileCompletenessPercentage: number;
  lastUpdatedByOCR?: Date;
  updatedAt: Date;
}
```

---

### 2.3 `Scheme` Collection
Stores structured government schemes with strict provenance and official citations.

```typescript
interface IScheme {
  _id: ObjectId;
  schemeId: string; // Unique slug (e.g. "pm-kisan", "ysr-rythu-bharosa")
  name: {
    en: string;
    hi: string;
    te: string;
  };
  shortDescription: {
    en: string;
    hi: string;
    te: string;
  };
  level: 'Central' | 'State';
  state: string; // "All" or "Andhra Pradesh"
  department: string;
  targetBeneficiaries: string[]; // e.g. ["Small Farmers", "Marginal Farmers"]
  
  // Benefits
  benefitType: 'Direct Benefit Transfer' | 'Subsidy' | 'Insurance' | 'Loan' | 'Scholarship' | 'In-Kind';
  financialBenefitDetails: {
    en: string;
    hi: string;
    te: string;
  };
  benefitAmountINR?: number;
  
  // Requirements & Verification
  requiredDocuments: string[]; // ["Aadhaar Card", "Bank Passbook", "Land Records (RoR-1B/Patta)"]
  applicationMode: 'Online' | 'Offline' | 'Both';
  applicationProcedure: {
    en: string;
    hi: string;
    te: string;
  };
  officialPortalUrl: string;
  officialSourceUrl: string; // Provenance verification link
  
  // Governance
  verificationStatus: 'verified' | 'unverified' | 'draft' | 'archived';
  verifiedBy?: ObjectId; // Ref: User (Admin)
  verifiedAt?: Date;
  lastUpdatedDate: Date;
  deadlineDate?: Date; // For schemes with application windows
  isActive: boolean;
  tags: string[];
}
```

- **Indexes:**
  - `{ schemeId: 1 }` (Unique)
  - `{ state: 1, level: 1, isActive: 1 }`
  - `{ "name.en": "text", "shortDescription.en": "text", tags: "text" }`

---

### 2.4 `EligibilityRule` Collection
Stores the typed Abstract Syntax Tree (AST) representing deterministic eligibility criteria.

```typescript
type PredicateOp = 'lt' | 'lte' | 'gt' | 'gte' | 'eq' | 'neq' | 'in' | 'not_in' | 'contains_any';

interface IPredicate {
  kind: 'predicate';
  subject: {
    kind: 'self' | 'dependent';
    selector?: 'any' | 'all' | 'by_relation';
    relation?: string;
  };
  field: string; // Profile field name (e.g. "age", "annualIncomeINR", "occupation")
  op: PredicateOp;
  value: number | string | boolean | string[];
}

interface IAllOf {
  kind: 'all';
  children: ConstraintExpr[];
}

interface IAnyOf {
  kind: 'any';
  children: ConstraintExpr[];
}

interface IExclusion {
  kind: 'exclusion';
  child: ConstraintExpr;
}

type ConstraintExpr = IPredicate | IAllOf | IAnyOf | IExclusion;

interface IEligibilityRule {
  _id: ObjectId;
  schemeId: ObjectId; // Ref: Scheme
  clauseText: {
    en: string;
    hi?: string;
    te?: string;
  };
  legalSourceReference: string; // Verbatim quote from official notification
  expression: ConstraintExpr; // Typed AST
  ruleWeight: number; // For priority scoring
  status: 'approved' | 'draft' | 'rejected' | 'deprecated';
  reviewedBy?: ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
}
```

---

### 2.5 `DocumentVault` Collection
Stores encrypted citizen documents and verified OCR extracts with masked PII.

```typescript
interface IDocumentRecord {
  _id: ObjectId;
  userId: ObjectId; // Ref: User
  documentType: 'aadhaar' | 'pan' | 'income_certificate' | 'caste_certificate' | 'ration_card' | 'land_record' | 'bank_passbook' | 'other';
  originalFileName: string;
  storagePath: string; // Encrypted file location on server
  mimeType: string;
  fileSizeBytes: number;
  
  // OCR metadata
  ocrConfidence: number; // 0-100
  rawExtractedText?: string;
  
  // Sanitized Fields (No plaintext sensitive numbers!)
  extractedFields: {
    fullName?: string;
    dob?: string;
    gender?: string;
    idLast4?: string; // e.g. "5432" for Aadhaar
    incomeReportedINR?: number;
    casteCategory?: string;
    landAcres?: number;
    issueDate?: string;
    expiryDate?: string;
    issuingAuthority?: string;
  };
  
  // Mandatory Citizen Verification Gate
  isCitizenConfirmed: boolean;
  confirmedAt?: Date;
  userCorrectionApplied: boolean;
  
  encryptionAlgorithm: 'AES-256-GCM';
  ivHex: string;
  authTagHex: string;
  createdAt: Date;
}
```

---

### 2.6 `ApplicationRecord` Collection
Tracks citizen welfare applications through a 5-stage lifecycle state machine.

```typescript
interface IApplicationRecord {
  _id: ObjectId;
  userId: ObjectId;
  schemeId: ObjectId;
  applicationReferenceNumber: string;
  submissionDate: Date;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'disbursed';
  statusHistory: Array<{
    status: string;
    timestamp: Date;
    note?: string;
  }>;
  deadlineDate?: Date;
  appliedThrough: 'Online Portal' | 'MeeSeva / CSC' | 'Grama Sachivalayam' | 'Offline Department';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

---

### 2.7 `NotificationRecord` Collection
Manages in-app alerts and scheduled email reminders for upcoming deadlines.

```typescript
interface INotificationRecord {
  _id: ObjectId;
  userId: ObjectId;
  title: string;
  message: string;
  type: 'deadline_alert' | 'scheme_matched' | 'document_expiry' | 'application_status_update' | 'system';
  relatedSchemeId?: ObjectId;
  relatedApplicationId?: ObjectId;
  isRead: boolean;
  scheduledFor?: Date;
  sentAt?: Date;
  deliveryChannel: 'in_app' | 'email' | 'both';
  emailDeliveryStatus?: 'pending' | 'sent' | 'failed';
  createdAt: Date;
}
```

---

### 2.8 `AuditLog` Collection
Maintains an immutable record of all security-sensitive and administrative actions.

```typescript
interface IAuditLog {
  _id: ObjectId;
  actorId: ObjectId; // Ref: User
  actorRole: 'citizen' | 'admin' | 'system';
  action: 'USER_LOGIN' | 'DOCUMENT_UPLOAD' | 'OCR_CONFIRMED' | 'SCHEME_MODIFIED' | 'RULE_APPROVED' | 'ELIGIBILITY_CHECK';
  targetResource?: string;
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, any>;
  timestamp: Date;
}
```

