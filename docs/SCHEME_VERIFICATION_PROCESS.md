# Scheme Verification & Governance Process

## 1. Purpose & Standards

In public civic technology, an inaccurate rule can lead to unlawful rejection of vulnerable citizens or false promises of government money.

This protocol dictates how government scheme information and deterministic eligibility rules are ingested, validated, verified, approved, and versioned.

---

## 2. Ingestion & Approval Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Ingestion : Scraped / JSON / CSV Ingestion
    Ingestion --> Draft : Staged in Database (Unverified)
    
    state Admin_Review {
        Draft --> Source_Inspection : Check Official Gazette / Portal
        Source_Inspection --> AST_Verification : Validate Boolean Logic & Operators
        AST_Verification --> Approved : Authorized Sign-off
        AST_Verification --> Rejected : Syntax / Logic Error
    }

    Approved --> Active_Engine : Evaluates Citizen Eligibility
    Approved --> Deprecated : Government Policy Amended
    Rejected --> [*]
    Deprecated --> [*]
```

### 2.1 The Non-LLM Decisive Gate
- Rules generated or extracted by AI models are initialized with `status: 'draft'`.
- The `DeterministicEligibilityEngine` executes an uncompromised filter:
  ```typescript
  const approvedRules = rules.filter((r) => r.status === 'approved');
  if (approvedRules.length === 0) {
    return { verdict: 'REQUIRES_MANUAL_VERIFICATION' };
  }
  ```
- No scheme can ever return a verdict of `ELIGIBLE` based on unapproved or draft rules.

---

## 3. Step-by-Step Administrator Verification Checklist

When reviewing a new scheme or proposed rule, the administrator must verify:

1. **Official Provenance Verification:**
   - Confirm that the `officialSourceUrl` resolves to an authenticated `.gov.in` domain.
   - Inspect the verbatim legal notification text (G.O. Ms., Gazette, or scheme guidelines).
2. **Boolean AST Accuracy:**
   - Verify that fields match the `CitizenProfile` ontology (`age`, `state`, `annualIncomeINR`, `isFarmer`, `landOwnershipAcres`, `casteCategory`, `isIncomeTaxPayer`).
   - Verify that operators are correct (e.g. `landOwnershipAcres <= 5.0` for small farmers).
   - Ensure disqualifiers are modeled as `Exclusion` nodes rather than naive negation.
3. **Multilingual Completeness:**
   - Verify that the scheme name and short descriptions are available in English, Hindi, and Telugu.
4. **Approval Authorization:**
   - Once confirmed, the administrator executes `POST /api/v1/admin/rules/:id/approve`.
   - The system stamps the rule with `reviewedBy: adminUserId`, `reviewedAt: new Date()`, and creates an immutable entry in the `AuditLog` collection.
5. **Scheme Versioning:**
   - Any modification to scheme benefits or rules bumps the scheme `version` number (`version = version + 1`).

