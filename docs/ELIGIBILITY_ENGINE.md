# Deterministic Eligibility Engine Specification

## 1. Foundational Axiom

> **"Language models interpret language; deterministic rule engines decide eligibility."**

Under no circumstances is an LLM allowed to compute or adjudicate citizen eligibility for government welfare benefits. An LLM may summarize text, extract candidate fields, or synthesize natural language explanations, but the verdict itself is a mathematically verifiable, pure function of approved boolean constraints and citizen profile parameters.

---

## 2. Three-Valued Logic (Kleene / Łukasiewicz Logic)

Standard two-valued boolean logic (`TRUE`, `FALSE`) is fundamentally flawed when dealing with real-world citizens because profiles are frequently partial.
If a scheme requires *"Applicant must not be an income-tax payer"*, and the citizen has not stated their tax status:
- Evaluating as `FALSE` incorrectly admits people who might be disqualified.
- Evaluating as `TRUE` unfairly disqualifies poor citizens who forgot to tick a box.

Our engine models condition evaluation under **Three-Valued Logic**:
$$\mathbb{V} \in \{ \text{SATISFIED}, \text{VIOLATED}, \text{UNKNOWN} \}$$

### 2.1 Truth Tables for Logical Combinators

#### 1. Conjunction (`AllOf`)
All sub-conditions must be satisfied for the whole to be satisfied.
- If **any** child is `VIOLATED` &rarr; Whole is **`VIOLATED`** (hard failure).
- Else if **any** child is `UNKNOWN` &rarr; Whole is **`UNKNOWN`** (insufficient facts).
- Only if **all** children are `SATISFIED` &rarr; Whole is **`SATISFIED`**.

| $A$ | $B$ | $A \land B$ (`AllOf`) |
| :---: | :---: | :---: |
| SATISFIED | SATISFIED | **SATISFIED** |
| SATISFIED | UNKNOWN | **UNKNOWN** |
| SATISFIED | VIOLATED | **VIOLATED** |
| UNKNOWN | UNKNOWN | **UNKNOWN** |
| UNKNOWN | VIOLATED | **VIOLATED** |
| VIOLATED | VIOLATED | **VIOLATED** |

#### 2. Disjunction (`AnyOf`)
At least one qualifying path must hold.
- If **any** child is `SATISFIED` &rarr; Whole is **`SATISFIED`** (citizen qualifies regardless of siblings).
- Else if **all** children are `VIOLATED` &rarr; Whole is **`VIOLATED`**.
- Otherwise &rarr; Whole is **`UNKNOWN`**.

| $A$ | $B$ | $A \lor B$ (`AnyOf`) |
| :---: | :---: | :---: |
| SATISFIED | SATISFIED | **SATISFIED** |
| SATISFIED | UNKNOWN | **SATISFIED** |
| SATISFIED | VIOLATED | **SATISFIED** |
| UNKNOWN | UNKNOWN | **UNKNOWN** |
| UNKNOWN | VIOLATED | **UNKNOWN** |
| VIOLATED | VIOLATED | **VIOLATED** |

#### 3. Explicit Exclusion (`Exclusion`)
Exclusions represent statutory disqualifiers (e.g., *"Excluding institutional landowners and constitutional post holders"*).
- If inner condition is `SATISFIED` &rarr; Whole is **`VIOLATED`** (disqualified).
- If inner condition is `VIOLATED` &rarr; Whole is **`SATISFIED`** (exclusion does not apply).
- If inner condition is `UNKNOWN` &rarr; Whole is **`UNKNOWN`** (cannot confirm non-exclusion).

---

## 3. Abstract Syntax Tree (AST) Definition

```typescript
export type NumericOp = 'lt' | 'lte' | 'gt' | 'gte' | 'eq' | 'neq';
export type SetOp = 'in' | 'not_in' | 'contains_any';
export type RuleOp = NumericOp | SetOp;

export interface Predicate {
  kind: 'predicate';
  subject: {
    kind: 'self' | 'dependent';
    relation?: string;
  };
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
```

---

## 4. Overall Scheme Verdict Determination

For any given government scheme $S$ with approved clauses $\{C_1, C_2, \dots, C_n\}$:

1. **`NOT_ELIGIBLE`:** If **any** mandatory approved clause evaluates to `VIOLATED`.
2. **`ELIGIBLE`:** If **every** mandatory approved clause evaluates to `SATISFIED`, and the scheme has at least one decisive rule.
3. **`POTENTIALLY_ELIGIBLE`:** If no clause is `VIOLATED`, but one or more clauses evaluate to `UNKNOWN` due to unstated citizen attributes.
4. **`INSUFFICIENT_INFO`:** If all or almost all key criteria are unknown.
5. **`REQUIRES_MANUAL_VERIFICATION`:** If the scheme contains discretionary clauses that cannot be reduced to deterministic rules (e.g., *"Subject to verification by the local Tahsildar"*).

---

## 5. Information Entropy & Follow-Up Question Selection

When multiple schemes fall into the `POTENTIALLY_ELIGIBLE` state, the engine does not ask the user 15 questions at once.
Instead, it calculates **Information Gain** across the candidate scheme set:

$$\text{Impact}(F) = \sum_{S \in \text{Candidates}} \mathbb{I}(F \in \text{MissingFields}(S))$$

The field $F^*$ that maximizes this count is selected as the subject of the next follow-up question.
For example, if answering `"Do you own agricultural land?"` resolves uncertainty for 5 agricultural schemes at once, that question is presented immediately.
At most 2 to 3 questions are presented sequentially.

---

## 6. Administrative Approval Workflow

```mermaid
stateDiagram-v2
    [*] --> Draft : Scraped / AI-Proposed
    Draft --> Reviewed : Admin Inspects AST & Verbatim Text
    Reviewed --> Approved : Authorized Sign-off
    Reviewed --> Rejected : Inaccurate Rule Syntax
    Approved --> Deprecated : Scheme Policy Updated
    Rejected --> [*]
    Deprecated --> [*]
```

- Only rules in the **`Approved`** state are ever executed in citizen eligibility runs.
- `Draft` or `Reviewed` rules are strictly quarantined in administrative staging.

