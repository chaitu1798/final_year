# Feature Comparison & Differentiation Matrix

This document benchmarks our original application against the five reference projects, clearly demarcating existing features, adapted components, independently developed innovations, and core academic differentiators.

---

## 1. Comprehensive Feature Matrix

| Feature Domain | Feature Description | GovBot | YojanaMitra | Gramin Saathi | JanSahayak AI | HaqDaar | **Our Application** |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Authentication & Profile** | Citizen Registration & Login (JWT + bcrypt) | Firebase | NextAuth | Clerk | None (SQLite) | None (Local) | **Native MERN JWT + bcrypt** |
| | Role-Based Access Control (Citizen vs Admin) | No | Reviewer only | No | No | No | **Full RBAC (Citizen & Scheme Admin)** |
| | Multi-Member Household Profile (Dependents) | No | AST only | No | Partial | No | **Full Schema & Evaluation Support** |
| **Scheme Discovery** | Central Government Schemes (MyScheme-aligned) | Heuristic | 2,066 PDFs | Vector Index | JSON seed | 15 schemes | **Verified Central Scheme Corpus** |
| | Andhra Pradesh State Government Schemes | None | None | None | None | Generic State | **Dedicated AP State Scheme Corpus** |
| | Multi-Criteria Filtering (State, Category, Age, etc.) | Basic | Filtered | Search only | Search only | Filtered | **Faceted In-Memory & DB Index Search** |
| **Eligibility Engine** | Deterministic Boolean Rule Engine | No | Yes (AST) | Partial | Flat check | Flat check | **Full AST Engine (3-Valued Logic)** |
| | Non-LLM Decisive Gate (LLM Never Decides) | No | Yes | Partial | No | No | **Strictly Enforced Architectural Guard** |
| | Verbatim Source Clause Traceability | No | Yes | No | No | No | **Clause-level Citation & URL Provenance** |
| | Admin Rule Review & Verification Workflow | No | CLI only | No | No | No | **Admin Portal UI & Status Lifecycle** |
| | Follow-up Question Suggestion for Missing Fields | No | Yes | No | No | Partial | **Entropy-ranked Missing Field Resolution** |
| **Document Intelligence** | OCR Text Extraction from Uploaded Images | Tesseract.js | None | None | None | None | **Optimized Tesseract.js Pipeline** |
| | Image Contrast & Threshold Preprocessing | Canvas | None | None | None | None | **Canvas Grayscale & Adaptive Filter** |
| | Multi-Document Type Detection (Aadhaar, Income, etc.) | Regex/Groq | None | None | None | None | **Regex + AI Field Normalization** |
| | User Review, Correction & Confirmation Gate | Partial | None | None | None | None | **Mandatory Citizen Verification UI** |
| | Zero-Trust Encrypted Document Vault | Client AES | None | None | None | None | **Server AES-256-GCM + PII Masking** |
| **AI & Conversational RAG** | Hybrid RAG (BM25 + Semantic Search) | No | No | Pinecone | ChromaDB | No | **Self-Contained In-Memory/Mongo + Gemini** |
| | Grounded Scheme Explanations (Gemini API) | Groq | Template | Gemini | Groq | Claude | **Google Gemini 2.5 Structured RAG** |
| | Conversational Profile Extraction | No | Telegraphic | Search | Agentic | Yes | **Empathetic Trilingual Intake Agent** |
| **Multilingual & Voice** | Supported Languages | En, Hi, Ta, Te | En, Hi, Te+ | En, Kn, Hi | 12 Langs | En, Hi | **English, Hindi, Telugu (Core)** |
| | Voice Input (STT) & Speech Synthesis (TTS) | Google TTS | Gnani AI | Sarvam AI | Bhashini | Web Speech | **Web Speech API + Server TTS Fallback** |
| **Citizen Utilities** | Side-by-Side Scheme Comparison Matrix | No | No | No | No | Yes | **Detailed Multi-Scheme Comparator** |
| | Saved / Bookmarked Schemes | No | No | No | No | No | **Citizen Bookmarking Service** |
| | Application Lifecycle Tracking (State Machine) | Yes | No | No | No | No | **Audited State Machine Tracker** |
| | Scheduled Deadline Reminders & Alerts | Heuristic | No | No | No | No | **Node-cron + Nodemailer Alert Engine** |
| | Admin Scheme Ingestion & Rule Editor | No | CLI Script | Scraper | No | No | **Integrated Admin Management Suite** |

---

## 2. Categorization of Features

### 2.1 Adapted Architectural Features
1. **From YojanaMitra:**
   - The core philosophical principle: *Language models interpret language; deterministic rule engines decide eligibility.*
   - Typed AST constraint schema (`Predicate`, `AllOf`, `AnyOf`, `Exclusion`) supporting complex real-world conditions.
   - Three-valued evaluation logic (`SATISFIED`, `VIOLATED`, `UNKNOWN`) to prevent unfair disqualification when facts are unstated.
   - Verbatim clause citation with official provenance.
2. **From GovBot:**
   - Image preprocessing workflow utilizing canvas grayscale and contrast enhancement prior to OCR.
   - Document type identification (Aadhaar cards, PAN, Income certificates, Land pattas, Ration cards).
   - Masked PII storage strategy (retaining only the trailing 4 digits of sensitive identifiers).
   - Application tracking state machine with step-by-step progress visualization.
3. **From Gramin Saathi:**
   - Hybrid retrieval fusing sparse lexical matching (BM25) with dense semantic embeddings.
   - High-confidence prompt grounding preventing AI hallucinations.
4. **From JanSahayak AI:**
   - Vernacular vocabulary mapping (e.g., Telugu `raitu`, Hindi `kisan` &rarr; `farmer`).
   - Simplified document checklist generator.
5. **From HaqDaar:**
   - Conversational intake flow accumulating profile attributes without intimidating administrative forms.
   - Side-by-side scheme comparison matrix.

---

### 2.2 Independently Developed Innovations (Our Differentiators)

1. **Dual-Tier Scheme Corpus (Central + Andhra Pradesh State Schemes):**
   - While existing repos focus exclusively on generic national schemes or single northern states, our project provides comprehensive, curated coverage of both Central Government welfare initiatives (PM-KISAN, Ayushman Bharat, PMAY, PM Shram Yogi Maandhan, Sukanya Samriddhi) and flagship Andhra Pradesh State initiatives (YSR Rythu Bharosa, Jagananna Amma Vodi, YSR Cheyutha, YSR Arogyasri, YSR Sunna Vaddi).
2. **Unified Self-Contained MERN Stack:**
   - Avoids the external operational fragility of external vector databases (Pinecone/Chroma) and paid voice vendors (Gnani/Sarvam). We implement a high-performance in-memory inverted index and vector cosine ranker within Node.js, ensuring zero vendor lock-in.
3. **Mandatory Human-in-the-Loop Document Verification:**
   - Unlike naive OCR tools that auto-commit parsed data, our system strictly routes extracted fields to an interactive Citizen Verification & Correction UI before the citizen profile is updated.
4. **End-to-End Governance Lifecycle:**
   - Full role-based admin dashboard enabling administrators to review newly drafted schemes, verify AI-proposed eligibility rules, mark schemes as `Verified`, and audit updates before rules impact citizen eligibility calculations.
5. **Integrated Scheduled Notifications:**
   - An active Node-cron background task scanning citizen application deadlines and sending personalized email reminders via Nodemailer.

