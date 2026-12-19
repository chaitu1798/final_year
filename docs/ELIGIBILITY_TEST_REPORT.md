# Deterministic Eligibility Test Report

**Execution Date:** November 2026  
**Test Runner:** Vitest v2.1.9 (Node.js v24.14.1)  
**Test Suites:** 4 Passed (100%)  
**Tests Total:** 31 Passed (100%)

---

## 1. Executive Test Summary

| Test File | Domain Covered | Tests | Result | Duration |
| :--- | :--- | :---: | :---: | :---: |
| [`phase1.test.ts`](file:///e:/final%20year%20project/server/src/tests/phase1.test.ts) | Authentication, Bcrypt, JWT, Profile Completeness | 5 | **PASS** | 5.09s |
| [`api.test.ts`](file:///e:/final%20year%20project/server/src/tests/api.test.ts) | Phase 1 REST APIs (`/health`, `/auth`, `/profile`) | 5 | **PASS** | 4.81s |
| [`phase2.test.ts`](file:///e:/final%20year project/server/src/tests/phase2.test.ts) | AST Predicates, Ternary Truth Tables, Exclusions, Engine Guardrails, Ingestion | 13 | **PASS** | 4.71s |
| [`phase2_api.test.ts`](file:///e:/final%20year%20project/server/src/tests/phase2_api.test.ts) | Schemes Catalog, Eligibility Evaluation, Comparison, Recommendations, Admin RBAC | 8 | **PASS** | 5.62s |
| **TOTAL** | | **31** | **ALL PASS** | **11.31s** |

---

## 2. Test Case Breakdown

### 2.1 Ternary Boolean Logic Verification
- **Test 1: Leaf Predicate Equality (`eq`)**
  - Confirmed: `occupation: 'farmer'` matches `expected: 'farmer'` &rarr; `SATISFIED`.
  - Confirmed: `occupation: 'student'` differs from `expected: 'farmer'` &rarr; `VIOLATED`.
  - Confirmed: Unstated `occupation` in profile &rarr; `UNKNOWN` with `missingFields: ['occupation']`.
- **Test 2: Numeric Range Comparisons (`lt`, `lte`, `gt`, `gte`)**
  - Evaluated age thresholds (e.g. `age >= 60` for Senior Citizens) and income ceilings (`annualIncomeINR <= 120000`).
  - Confirmed: Edge boundary values (`age: 60` on `gte: 60`) evaluate to `SATISFIED`.
- **Test 3: Set Inclusion (`in`, `not_in`)**
  - Tested caste category eligibility for SC, ST, OBC/BC.

### 2.2 Logical Combinators & Three-Valued Truth Tables
- **Test 4: Conjunction Law (`AllOf`)**
  - Any child `VIOLATED` &rarr; Whole is `VIOLATED`.
  - Any child `UNKNOWN` and none violated &rarr; Whole is `UNKNOWN`.
  - All children `SATISFIED` &rarr; Whole is `SATISFIED`.
- **Test 5: Disjunction Law (`AnyOf`)**
  - Any child `SATISFIED` &rarr; Whole is `SATISFIED` even if sibling is unknown (validates multiple qualifying pathways).
  - All children `VIOLATED` &rarr; Whole is `VIOLATED`.
- **Test 6: Statutory Exclusion Law (`Exclusion`)**
  - If citizen pays income tax &rarr; Disqualified (`VIOLATED`).
  - If citizen does not pay tax &rarr; Exclusion does not catch them (`SATISFIED`).
  - If tax status is unstated &rarr; Returns `UNKNOWN` (prevents naive negation from falsely passing non-reporters).

### 2.3 Real-World Scheme Verification
- **Test 7: AP Rythu Bharosa Eligible Small Farmer**
  - Evaluated resident of Andhra Pradesh owning 2.5 acres of agricultural land, non-taxpayer.
  - Verified Verdict: **`ELIGIBLE`** with 100% satisfied conditions and verbatim citation.
- **Test 8: PM-KISAN Taxpayer Disqualification**
  - Farmer owning 3 acres but marked as `isIncomeTaxPayer: true`.
  - Verified Verdict: **`NOT_ELIGIBLE`** under Category B(v) statutory exclusion.
- **Test 9: Incomplete Profile Handling**
  - Farmer with unstated landholding.
  - Verified Verdict: **`POTENTIALLY_ELIGIBLE`**; engine detected `missingFields: ['landOwnershipAcres']` and generated the exact follow-up question.
- **Test 10: Strict Guardrail for Unapproved Rules**
  - Evaluated scheme with only `draft` rules.
  - Verified Verdict: **`REQUIRES_MANUAL_VERIFICATION`** (guarantees unapproved rules cannot produce an `ELIGIBLE` status).

### 2.4 Recommendation Engine & Decoupling
- **Test 11: Priority Decoupling**
  - Verified that recommendation ranking puts `ELIGIBLE` schemes first, but score is decoupled from arbitrary percentages.

### 2.5 Admin Governance & RBAC APIs
- **Test 12: Scheme Versioning & Duplicate Prevention**
  - Verified that updating an existing `schemeId` bumps the version counter (`v1` &rarr; `v2`).
- **Test 13: RBAC Protection**
  - Verified that non-admin citizen tokens receive `403 Forbidden` when attempting admin scheme creation.

