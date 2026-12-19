# YojanaSahayak AI — Final Live Demonstration Script

**Document Purpose:** Complete, timed, click-by-click live demonstration script for B.Tech Capstone Project Viva / University Evaluation Panel.  
**Target Duration:** 10 Minutes + 5 Minutes Q&A  
**Environment:**  
- **Frontend URL:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api/v1`
- **Data Policy:** 100% Synthetic Citizen Test Data (Zero PII, no real Aadhaar/PAN)
- **Academic Provenance Standard:** Full transparency on AP scheme transitions (Annadata Sukhibhava, Thalliki Vandanam, NTR Bharosa Pension) vs historical predecessors (Rythu Bharosa, Amma Vodi, Pension Kanuka).

---

## ⏱️ Demonstration Timeline Overview

| Time Interval | Milestone / Demonstration Phase | Key Architectural & Governance Talking Point |
|---|---|---|
| **00:00 - 01:15** | System Introduction & Citizen Registration | Secure JWT Authentication, bcrypt hashing, Language Preference |
| **01:15 - 02:30** | Citizen Profile Completion & Completeness Gauge | 22 Structured Welfare Attributes, Dynamic Completeness Metric |
| **02:30 - 04:00** | Scheme Catalog, Status Filters & Provenance | 16 Seeded Schemes (11 ACTIVE, 3 HISTORICAL, 2 UNDER_VERIFICATION), Successor links |
| **04:00 - 05:45** | Deterministic Eligibility Engine & Kleene 3-Valued Logic | Mathematical Proof: AST Evaluation on Current Rules vs Historical; 3 Kleene States |
| **05:45 - 06:45** | Scheme Comparison Matrix | Multi-criteria comparison (Current Annadata Sukhibhava vs Central PM-KISAN vs Historical Rythu Bharosa) |
| **06:45 - 08:00** | Trilingual Conversational RAG Assistant (EN, HI, TE) | Reciprocal Rank Fusion (BM25 + Semantic), Indic Unicode Regex, Statutory Disclaimers |
| **08:00 - 09:15** | Zero-Trust Document Vault, OCR & Citizen Verification Gate | Client-Side Ingestion, AES-256-GCM Encryption, Mandatory Citizen Confirmation Gate |
| **09:15 - 09:45** | Application Tracker & Real-Time Notification Center | 5-stage state machine with transition timestamps, deadline alerts |
| **09:45 - 10:00** | Administrator Portal & Immutable Audit Trail | Role-Based Access Control (`admin`), Mongoose pre-hook immutable ledger |

---

## 👤 Synthetic Demonstration Personas

1. **Persona A (Primary Farmer):**
   - **Name:** `Ramu Rythu`
   - **Email:** `ramu.farmer.demo@gmail.com`
   - **Password:** `FarmerDemo123!`
   - **Preferred Language:** Telugu (`te`) / English (`en`)
   - **State:** `Andhra Pradesh` | **District:** `Guntur` | **Area:** `Rural`
   - **Occupation:** `farmer` | **Is Farmer:** `true` | **Land:** `2.5 Acres`
   - **Annual Income:** `₹85,000` | **BPL Holder:** `true` | **Tax Payer:** `false`

2. **Persona B (Negative Test / Exclusion):**
   - **Name:** `Suresh Kumar` (High-Income Taxpayer Farmer)
   - **Annual Income:** `₹15,00,000` | **Tax Payer:** `true` (Triggers Statutory Disqualification)

---

## 🎬 Minute-by-Minute Demonstration Walkthrough

### Phase 1: Registration & Authentication (00:00 - 01:15)

#### Actions:
1. Open Chrome and navigate to `http://localhost:5173`.
2. The landing page displays the trilingual hero banner: **"AI-Powered Government Scheme Eligibility Assistant"**.
3. Click **"Register"** in the top navigation bar.
4. Fill in the synthetic registration fields:
   - **Full Name:** `Ramu Rythu`
   - **Email:** `ramu.farmer.demo@gmail.com`
   - **Password:** `FarmerDemo123!`
   - **Preferred Language:** Select `తెలుగు (Telugu)` or `English`.
5. Click **"Create Account"**.

#### Expected Visual Output:
- Success toast notification: *"Account registered successfully. Redirecting to Profile..."*
- Browser stores signed JWT token in secure storage; UI transitions seamlessly to the Profile Onboarding view (`/profile`).

#### Technical Talking Point for Viva Panel:
> *"Notice that during user onboarding, passwords are encrypted on the backend using salted password hashing. Our JWT architecture issues stateless, cryptographically signed tokens bearing user claims with a 24-hour expiration window. The system immediately tracks user language preferences to configure Indic localization throughout the entire session."*

---

### Phase 2: Citizen Profile Setup & Completeness Metric (01:15 - 02:30)

#### Actions:
1. On the **Citizen Profile** page (`/profile`), observe the profile completeness gauge currently at `15%`.
2. Populate the demographic and socio-economic fields:
   - **Age:** `42` | **Gender:** `Male` | **Caste Category:** `OBC` | **Marital Status:** `Married`
   - **State:** `Andhra Pradesh` | **District:** `Guntur` | **Residence Area:** `Rural`
   - **Occupation:** `farmer` | **Is Farmer:** Checked (`true`)
   - **Landholding Extent:** `2.5` Acres
   - **Annual Household Income:** `₹85,000`
   - **BPL Card Holder:** Checked (`true`) | **Ration Card Type:** `BPL`
   - **Income Tax Payer:** Unchecked (`false`)
3. Click **"Save & Update Profile"**.

#### Expected Visual Output:
- Profile completeness gauge animates smoothly to **91%**.
- Demographic summary chips appear with badges: `[Andhra Pradesh]`, `[Rural]`, `[Farmer - 2.5 Acres]`, `[BPL Card Holder]`.

#### Technical Talking Point for Viva Panel:
> *"The citizen profile represents a 22-dimensional attribute vector covering demographic, geographic, caste, and financial parameters. Crucially, we enforce strict schema validation via Zod on the server. Profile completeness percentage is dynamically computed based on attribute weights, which feeds directly into our 3-valued eligibility engine."*

---

### Phase 3: Scheme Catalog, Status Filters & Academic Provenance (02:30 - 04:00)

#### Actions:
1. Click **"Explore Schemes"** (`/schemes`) in the navigation bar.
2. Observe the catalog of **16 verified government schemes** (7 Central Government, 9 Government of Andhra Pradesh).
3. Demonstrate the **Status Classification Filter Tabs**:
   - `All (16)`
   - `ACTIVE (11)` — Displays current active programmes (e.g. Annadata Sukhibhava, Thalliki Vandanam, NTR Bharosa, PM-KISAN, PMAY-G, Aarogyasri).
   - `HISTORICAL (3)` — Clearly labeled with amber warning badges: *"Historical Programme — Replaced by Successor"*, application links disabled.
   - `UNDER_VERIFICATION (2)` — Labeled with blue badges: *"Under Verification — Awaiting Current Policy Evidence"*, never presented as active law.
4. Filter by State `Andhra Pradesh` and Category `Agriculture and Farmers`.
5. Observe the distinct cards:
   - **Annadata Sukhibhava - PM KISAN (Andhra Pradesh):** Status `ACTIVE`, Benefit ₹20,000/yr, Rule Effective Period `2024-Present`.
   - **YSR Rythu Bharosa - PM KISAN (Historical Scheme):** Status `HISTORICAL`, Banner: *"Replaced by Annadata Sukhibhava — Applications Closed"*, link provided to open the successor scheme.
6. Click on **Annadata Sukhibhava** to inspect its detail view (`/schemes/annadata-sukhibhava`).

#### Expected Visual Output:
- Scheme detail card displaying official provenance metadata:
  - **Department:** Department of Agriculture and Cooperation, Government of Andhra Pradesh
  - **Rule Effective Period:** 2024-Present
  - **Official Application URL:** `https://annadathasukhibhava.ap.gov.in/`
  - **Approved Rules Count:** 4 approved deterministic rules with legal citations.

#### Technical Talking Point for Viva Panel:
> *"A crucial academic enhancement in our system is statutory provenance tracking. Following the 2024 administrative changes in Andhra Pradesh, schemes like YSR Rythu Bharosa transitioned to Annadata Sukhibhava with updated benefit amounts (₹20,000 vs ₹13,500) and distinct operational guidelines. Our system does not conflate old and new schemes: historical programmes are clearly isolated, applications are closed, and successors are evaluated strictly against their own approved rules."*

---

### Phase 4: Deterministic Eligibility Engine & 3-Valued Kleene Logic (04:00 - 05:45)

#### Actions:
1. On the **Annadata Sukhibhava** detail view, click **"Evaluate My Eligibility"** (or open `/eligibility`).
2. **Scenario 1 (Full Eligibility):**
   - The engine evaluates Ramu's profile (`state: 'Andhra Pradesh', isFarmer: true, land: 2.5, isTaxPayer: false`).
   - The result appears: **ELIGIBLE** (Green Banner).
   - Display satisfied conditions: 4/4 conditions met with checkmarks.
3. **Scenario 2 (Missing Information - The Kleene Logic Test):**
   - Test evaluation with missing `landOwnershipAcres` and `isTenantFarmer`.
   - The result updates immediately to: **POTENTIALLY_ELIGIBLE** (Amber Banner).
   - Missing fields highlighted: `landOwnershipAcres`, `isTenantFarmer`.
   - Engine displays an automated follow-up prompt: *"How many acres of agricultural land do you or your household own?"*
4. **Scenario 3 (Explicit Disqualification - The Exclusion Test):**
   - Toggle **"Income Tax Payer"** to `true`.
   - Submit evaluation.
   - The result updates immediately to: **NOT_ELIGIBLE** (Red Banner).
   - Disqualification clause highlighted: *"Applicant household pays income tax (Statutory Exclusion Criteria, Annexure-A)."*

#### Expected Visual Output:
- Clear mathematical distinction between `ELIGIBLE`, `POTENTIALLY_ELIGIBLE`, and `NOT_ELIGIBLE`.
- Direct clause-by-clause audit table showing which condition passed, which failed, and which was unknown.

#### Technical Talking Point for Viva Panel:
> *"Here lies the core algorithmic novelty of our project: we implemented a deterministic Abstract Syntax Tree evaluator governed by Kleene 3-Valued Logic ($\{True, False, Unknown\}$). In standard 2-valued boolean logic, a missing field causes an application crash or an erroneous rejection. In Kleene logic: $True \land Unknown = Unknown$. This allows our engine to distinguish between someone who is genuinely disqualified versus someone who simply needs to supply their land or income certificate!"*

---

### Phase 5: Multi-Scheme Comparison (05:45 - 06:45)

#### Actions:
1. Navigate to **"Compare Schemes"** (`/compare`).
2. Select three schemes representing current state, central flagship, and historical predecessor:
   1. `Annadata Sukhibhava - PM KISAN (Andhra Pradesh)` (Current Active State)
   2. `PM Kisan Samman Nidhi` (Central Flagship)
   3. `YSR Rythu Bharosa - PM KISAN (Historical Scheme)` (Predecessor)
3. Click **"Generate Comparison Matrix"**.

#### Expected Visual Output:
- A responsive 3-column comparison table rendering:
  - **Status Badges:** `ACTIVE` (Green) for Annadata Sukhibhava & PM-KISAN; `HISTORICAL` (Amber) for Rythu Bharosa.
  - **Direct Benefit:** ₹20,000/yr vs ₹6,000/yr vs Historical ₹13,500/yr.
  - **Rule Effective Period:** 2024-Present vs 2019-Present vs 2019-2024.
  - **Successor Link:** Rythu Bharosa column points directly to Annadata Sukhibhava.
  - **Citizen Match Verdict:** Ramu is `ELIGIBLE` for both active farmer schemes.

#### Technical Talking Point for Viva Panel:
> *"The comparison matrix allows citizens to compare ongoing benefits against historical baselines and understand state vs central top-up structures. For example, Annadata Sukhibhava provides ₹20,000 per year, combining ₹6,000 from the central PM-KISAN with ₹14,000 from Andhra Pradesh state funds, whereas the historical predecessor provided ₹13,500."*

---

### Phase 6: Trilingual Conversational RAG Assistant (06:45 - 08:00)

#### Actions:
1. Open the **"AI Assistant"** tab (`/chat`).
2. **Query 1 (English):**
   - Type: `"I am a small farmer in Guntur with 2.5 acres. Which schemes provide direct financial assistance?"`
   - Send message.
   - Observe response citing Annadata Sukhibhava and PM-KISAN with official portal links and benefit breakdowns.
3. **Query 2 (Telugu Vernacular Script):**
   - Type: `"నాకు 2 ఎకరాల పొలం ఉంది. ఆంధ్రప్రదేశ్‌లో రైతులకు వర్తించే ప్రస్తుత పథకం ఏమిటి?"`
   - Send message.
   - Observe response in natural Telugu highlighting అన్నదాత సుఖీభవ (Annadata Sukhibhava) and providing localized statutory disclaimers.
4. **Query 3 (Hindi Vernacular Script):**
   - Type: `"किसानों के लिए कौन सी कल्याणकारी योजनाएं हैं?"`
   - Send message.
   - Observe response in fluent Hindi.

#### Expected Visual Output:
- Responses render Markdown with bold titles, bullet points, official portal links, and the mandatory statutory disclaimer:
  > *"Statutory Notice: YojanaSahayak AI provides information based solely on approved government rules. Official eligibility is decided by the competent department."*

#### Technical Talking Point for Viva Panel:
> *"Our conversational assistant uses a Hybrid RAG pipeline combining BM25 keyword matching with dense semantic embeddings via Reciprocal Rank Fusion (RRF). Crucially, the LLM is completely isolated from making legal eligibility decisions. It is strictly constrained by prompt injection guards to summarize retrieved government facts. Notice that our tokenizer handles Indic unicode characters in Telugu and Devanagari without ASCII boundary corruption."*

---

### Phase 7: Zero-Trust Document Vault & Citizen Verification Gate (08:00 - 09:15)

#### Actions:
1. Navigate to **"Document Vault"** (`/vault`).
2. Click **"Upload New Document"**.
3. Choose document type: `Income / Caste Certificate`.
4. Upload the sample synthetic certificate file (`ap_revenue_certificate.txt` or image).
5. Click **"Upload & Run OCR"**.
6. The system extracts OCR data and displays the **Citizen Verification Gate Modal**:
   - Extracted Name: `Ramu Rythu`
   - Extracted Income: `₹85,000`
   - Extracted Caste: `OBC`
   - Extracted Extent: `2.50 Acres`
7. Demonstrate that fields are editable; click **"Confirm & Sync to Profile"**.
8. Click **"Download Decrypted Copy"** to verify streaming decryption.

#### Expected Visual Output:
- Document status transitions from `Draft (Pending Verification)` to `Verified & Confirmed`.
- File in storage is encrypted using **AES-256-GCM** with a distinct 96-bit initialization vector (IV) and 128-bit authentication tag.
- Profile income automatically synchronizes with the confirmed document value.

#### Technical Talking Point for Viva Panel:
> *"We adhere to a Zero-Trust security model. When a citizen uploads a document, it is encrypted on the fly with AES-256-GCM before touching disk. But more importantly, we implement a mandatory Citizen Verification Gate: raw OCR output is never blindly written into the profile. The citizen must inspect, confirm, or correct the extracted values, preventing algorithmic errors from corrupting their welfare profile."*

---

### Phase 8: Application Tracker & Notification Center (09:15 - 09:45)

#### Actions:
1. Navigate to **"Track Applications"** (`/applications`).
2. Click **"Track New Application"**:
   - Scheme: `Annadata Sukhibhava - PM KISAN (Andhra Pradesh)`
   - Reference Number: `AP-AS-2026-98124`
   - Channel: `Guntur Village Secretariats`
   - Status: `Submitted`
3. Click **"Save Application"**.
4. Update the application status: change from `Submitted` to `Under Review` with note: *"Field verification scheduled by Village Agriculture Assistant (VAA)"*.
5. Click the **Notification Bell** icon in the top header (`/notifications`).

#### Expected Visual Output:
- Real-time notification badge increments to `2`.
- Dropdown displays:
  - *"Application Status Changed: UNDER_REVIEW for Annadata Sukhibhava"*
  - *"Deadline Reminder: Document verification window closing in 5 days."*

#### Technical Talking Point for Viva Panel:
> *"The application tracker functions as a 5-stage finite state machine (`Draft` $\rightarrow$ `Submitted` $\rightarrow$ `Under Review` $\rightarrow$ `Approved` / `Rejected`). Every status change generates an immutable milestone log with timestamps, preventing bureaucratic ambiguity and keeping rural citizens updated on their welfare claims."*

---

### Phase 9: Administrator Review & Immutable Audit Trail (09:45 - 10:00)

#### Actions:
1. Log out from the citizen account.
2. Log in using the administrator credentials (`admin@yojana.gov.in` / `AdminPass123!`).
3. Navigate to **"Admin Portal"** (`/admin`).
4. View the **Scheme Ingestion & Rule Review** dashboard.
5. Demonstrate approving or drafting an eligibility rule.
6. Open the **Security Audit Logs** (`/admin/audit-logs`).
7. Demonstrate the append-only audit trail logging login events, document access, and profile updates.

#### Expected Visual Output:
- Admin dashboard displaying scheme metrics (16 Total Schemes, 38 Approved Rules, 0 Unapproved Active Rules).
- Audit trail displaying timestamped events with actor ID, IP address, and cryptographic SHA-256 signatures.

#### Technical Talking Point for Viva Panel:
> *"Notice the Role-Based Access Control (RBAC). When Ramu attempted to access `/admin/audit-logs`, the backend returned HTTP 403 Forbidden. The audit ledger is safeguarded by Mongoose ODM immutability hooks that intercept and block all `update`, `delete`, and `findOneAndUpdate` operations. Every action is non-repudiable."*

---

## 🏆 Demonstration Closing Statement

> *"In conclusion, YojanaSahayak AI bridges the critical gap between complex government welfare bureaucracy and rural Indian citizens. By combining deterministic Kleene logic for 100% explainable eligibility decisions, trilingual conversational RAG with reciprocal rank fusion, and a Zero-Trust encrypted document vault with citizen verification, we deliver a reliable, privacy-preserving, and inclusive civic tech platform. Thank you, and we welcome your questions."*
