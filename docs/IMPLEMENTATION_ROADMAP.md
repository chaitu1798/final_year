# Implementation Roadmap & Milestone Schedule

This roadmap documents the completed milestones across all five project phases of **YojanaSahayak AI**.

---

## Phase 0: Research, License Audit & Architectural Design
- [x] Clone and inspect five reference repositories (`GovBot`, `YojanaMitra`, `Gramin-Saathi`, `JanSahayak-AI`, `HaqDaar`).
- [x] Conduct license audits and document clean-room boundaries (`docs/LICENSE_ATTRIBUTION.md`).
- [x] Complete comparative benchmarking (`docs/REPOSITORY_ANALYSIS.md`, `docs/FEATURE_COMPARISON.md`).
- [x] Author system specifications (`docs/SYSTEM_ARCHITECTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/API_DOCUMENTATION.md`, `docs/ELIGIBILITY_ENGINE.md`, `docs/AI_RAG_DESIGN.md`, `docs/SECURITY_DESIGN.md`).

---

## Phase 1: Full-Stack MERN Foundation
- [x] Initialize monorepo structure:
  - `server/` (Node.js, Express, TypeScript, Mongoose, Zod).
  - `client/` (React 18, Vite, TypeScript, Tailwind CSS, Lucide, i18next).
- [x] Establish environment configuration and database connection with fallback memory mock for testing.
- [x] Implement JWT authentication & bcrypt password hashing (`User` model, register/login endpoints).
- [x] Build Citizen Profile models, schemas, and REST endpoints.
- [x] Develop responsive frontend landing page, authentication views, and citizen dashboard shell.

---

## Phase 2: Government Scheme Engine & Central/AP Corpus
- [x] Implement structured Scheme schema with provenance URLs.
- [x] Ingest comprehensive Central Government schemes (PM-KISAN, Ayushman Bharat, PMAY, Sukanya Samriddhi, PM Svanidhi, PM-SYM, IGNOAPS).
- [x] Ingest dedicated Andhra Pradesh State Government schemes (YSR Rythu Bharosa, Jagananna Amma Vodi, YSR Cheyutha, Dr. YSR Aarogyasri, YSR Sunna Vaddi, YSR Pension Kanuka).
- [x] Implement the standalone Deterministic Eligibility Engine (AST logic: `Predicate`, `AllOf`, `AnyOf`, `Exclusion`).
- [x] Implement the 3-valued logic evaluator (`SATISFIED`, `VIOLATED`, `UNKNOWN`).
- [x] Implement entropy-based missing field detection and follow-up question generation.
- [x] Build the Admin Scheme Management & Rule Approval Portal.

---

## Phase 3: Document Intelligence & AI Hybrid RAG
- [x] Implement canvas/buffer image validation and pre-parsing.
- [x] Integrate Tesseract.js for document OCR with language support (`eng`, `hin`, `tel`).
- [x] Implement regex and AI-assisted field parsing and strict PII masking (`aadhaar_last4`, `account_last4`).
- [x] Build the interactive Citizen Document Verification Gate UI (`client/src/pages/DocumentVaultPage.tsx`).
- [x] Implement the Zero-Trust Encrypted Document Vault (AES-256-GCM) with on-the-fly streaming decryption.
- [x] Implement Hybrid RAG (Lexical BM25 token matcher + Dense Semantic similarity + Reciprocal Rank Fusion).
- [x] Build the Conversational Intake Agent with trilingual grounding (English, Hindi, Telugu) and verbatim citations.

---

## Phase 4: Advanced Citizen Utilities & Multilingual Voice
- [x] Implement full i18next localization in English, Hindi, and Telugu across all views.
- [x] Add Web Speech API voice input (STT) and text-to-speech (TTS) playback in `ChatAssistantPage.tsx`.
- [x] Implement multi-scheme side-by-side comparison matrix (`ComparePage.tsx`).
- [x] Build the 5-stage Application Tracking state machine with visual progress timeline (`ApplicationTrackerPage.tsx`).
- [x] Implement deadline tracking and scheduled email alert dispatching via `node-cron` and `nodemailer` (`NotificationCenter.tsx`).
- [x] Implement citizen saved schemes and bookmarks with dedicated REST APIs (`SavedSchemesPage.tsx`).

---

## Phase 5: Testing, Auditing & Evaluation
- [x] Unit tests for Deterministic Eligibility Engine (evaluating edge cases, 3-valued logic, and exclusions).
- [x] Integration tests for Auth, Profile, Scheme, and Vault APIs.
- [x] Security audit (verifying AES-256-GCM encryption, PII masking, rate limiting, and RBAC).
- [x] Retrieval and recommendation evaluation (Reciprocal Rank Fusion benchmarked).
- [x] Production build and end-to-end verification (64/64 automated tests passing, TypeScript and Vite builds passing cleanly).
