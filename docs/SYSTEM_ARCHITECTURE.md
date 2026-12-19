# System Architecture & Technical Specification

## 1. System Overview

The **AI-Powered Government Scheme Eligibility Assistant** is an enterprise-grade full-stack web application architected on the MERN paradigm (MongoDB, Express, React, Node.js) with native TypeScript.

The system combines:
1. An AST-based **Deterministic Eligibility Engine** (3-valued logic).
2. A **Document Intelligence Pipeline** powered by Tesseract.js with image preprocessing.
3. A **Hybrid RAG Service** integrating lexical search with Google Gemini 2.5.
4. A **Citizen Application Tracking & Notification Center** driven by Node-cron.
5. An **Administrative Governance Portal** enforcing rule verification workflows.

---

## 2. Layered Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       PRESENTATION LAYER (React 18 + Vite)                  │
│                                                                             │
│  ┌───────────────────────┐  ┌───────────────────────┐  ┌──────────────────┐ │
│  │   Citizen Portal      │  │ Conversational Intake │  │  Admin Console   │ │
│  │  - Profile Form       │  │  - Trilingual Voice   │  │  - Scheme Editor │ │
│  │  - Scheme Directory   │  │  - Natural Chat       │  │  - Rule Approval │ │
│  │  - Compare Matrix     │  │  - Follow-up Qs       │  │  - Audit Logs    │ │
│  │  - Vault & Tracker    │  │  - Document Assistant │  │  - Verification  │ │
│  └───────────┬───────────┘  └───────────┬───────────┘  └────────┬─────────┘ │
│              │                          │                       │           │
│              └──────────────────────────┼───────────────────────┘           │
│                                         ▼                                   │
│                        i18n Layer (English, Hindi, Telugu)                  │
│                      Tailwind CSS Component Architecture                    │
└─────────────────────────────────────────┬───────────────────────────────────┘
                                          │ HTTPS / REST JSON (JWT Bearer)
┌─────────────────────────────────────────▼───────────────────────────────────┐
│                       APPLICATION API LAYER (Node.js + Express)              │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ Middlewares: Auth (JWT), RBAC, Rate-Limiting, Helmet, Multer, Zod    │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────────────────────┐ │
│  │  Auth Router    │  │ Profile Router  │  │   Scheme & Eligibility Router│ │
│  │  /api/v1/auth   │  │ /api/v1/profile │  │   /api/v1/schemes            │ │
│  │                 │  │                 │  │   /api/v1/eligibility        │ │
│  └─────────────────┘  └─────────────────┘  └──────────────────────────────┘ │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────────────────────┐ │
│  │  Vault Router   │  │   Chat Router   │  │   Application & Alerts Router│ │
│  │  /api/v1/vault  │  │   /api/v1/chat  │  │   /api/v1/applications      │ │
│  │  /api/v1/ocr    │  │   /api/v1/rag   │  │   /api/v1/notifications     │ │
│  └─────────────────┘  └─────────────────┘  └──────────────────────────────┘ │
└─────────────────────────────────────────┬───────────────────────────────────┘
                                          │
┌─────────────────────────────────────────▼───────────────────────────────────┐
│                       CORE SERVICE LAYER (Pure TypeScript Logic)            │
│                                                                             │
│  ┌───────────────────────────┐         ┌─────────────────────────────────┐  │
│  │ Deterministic Eligibility │         │ Hybrid RAG & Knowledge Service  │  │
│  │ Engine                    │         │ - Inverted Lexical Index        │  │
│  │ - 3-Valued Logic Evaluator│         │ - Gemini 2.5 Semantic Embeddings│  │
│  │ - AST Constraint Parser   │         │ - Reciprocal Rank Fusion (RRF)  │  │
│  │ - Missing Field Resolver  │         │ - Grounded Prompt Synthesizer   │  │
│  └───────────────────────────┘         └─────────────────────────────────┘  │
│  ┌───────────────────────────┐         ┌─────────────────────────────────┐  │
│  │ Document Intelligence     │         │ Notification & Scheduler Engine │  │
│  │ - Preprocessor & Contrast │         │ - Node-cron Routine Scanner     │  │
│  │ - Tesseract OCR Wrapper   │         │ - Deadline Alert Trigger        │  │
│  │ - Sanitization & Masking  │         │ - Nodemailer Transport          │  │
│  └───────────────────────────┘         └─────────────────────────────────┘  │
└─────────────────────────────────────────┬───────────────────────────────────┘
                                          │
┌─────────────────────────────────────────▼───────────────────────────────────┐
│                       PERSISTENCE & EXTERNAL INTEGRATIONS                   │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ MongoDB Database (via Mongoose):                                      │  │
│  │ - Users & Auth Credentials     - Citizen Profiles                     │  │
│  │ - Schemes (Central & AP)       - Approved & Draft Eligibility Rules   │  │
│  │ - Encrypted Document Vault     - Application Tracking State Machine   │  │
│  │ - Notifications & Alerts       - Audit Event Trail                    │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│  ┌─────────────────────────────────┐   ┌─────────────────────────────────┐  │
│  │ Google Gemini API               │   │ Official Source Registries      │  │
│  │ - Conversational Extraction     │   │ - MyScheme (Central)            │  │
│  │ - Grounded Explanation RAG      │   │ - AP Government Portal (State)  │  │
│  └─────────────────────────────────┘   └─────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. End-to-End Data Flow

### 3.1 Citizen Eligibility Discovery Flow
1. **Intake:** The citizen inputs profile parameters through the structured web form or conversational intake (in English, Hindi, or Telugu).
2. **Candidate Retrieval:** The backend indexes all active Central and Andhra Pradesh government schemes, pre-filtering by broad criteria (state = 'All' OR 'AP').
3. **Deterministic Evaluation:** The profile is passed into the `DeterministicEligibilityEngine`.
   - Each approved rule tree is evaluated against known citizen fields.
   - Conditions evaluate to `SATISFIED`, `VIOLATED`, or `UNKNOWN`.
   - Overall scheme verdict is computed: `ELIGIBLE`, `POTENTIALLY_ELIGIBLE`, `INELIGIBLE`, or `INSUFFICIENT_INFO`.
4. **Missing Field Resolution:** If schemes are in `POTENTIALLY_ELIGIBLE` due to unknown fields, the engine identifies the highest-impact question to ask next.
5. **Grounded AI Explanation:** Google Gemini synthesizes an empathetic explanation quoting the verbatim conditions satisfied or missing.
6. **Delivery:** The citizen receives a categorized list of schemes with exact benefit details, required documents, and direct official application links.

### 3.2 Secure Document OCR & Vault Flow
1. **Upload:** Citizen uploads a smartphone image of a document (Aadhaar, Income Certificate, etc.).
2. **Preprocessing:** Canvas-based contrast enhancement and thresholding normalize image quality.
3. **OCR Processing:** Tesseract.js extracts textual characters.
4. **Field Extraction & Sanitization:** Regex + pattern extractors isolate key fields; sensitive identifiers are masked (e.g. keeping only the last 4 digits of Aadhaar).
5. **Mandatory Citizen Review Gate:** The extracted data is displayed in an editable review panel. The user confirms or edits the values.
6. **Encrypted Vault Storage:** The file is encrypted using AES-256-GCM on disk/storage, and the verified metadata is linked to the citizen profile.

---

## 4. Key Design Decisions & Guarantees

1. **Non-LLM Eligibility Authority:** Under no circumstances does an LLM decide whether a citizen qualifies for financial benefits. The rule engine is a pure, side-effect-free TypeScript function.
2. **Zero-Trust Privacy:** Citizen documents are stored encrypted, full 12-digit Aadhaar numbers are never persisted, and all vault endpoints enforce user ownership validation.
3. **Trilingual Localization:** The UI, chat responses, and scheme summaries natively support English, Hindi, and Telugu.
4. **Academically Defensible Provenance:** Every single scheme in the database retains its official government provenance URL, issuing department, and last verification timestamp.

