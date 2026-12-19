# Repository Analysis & Reference Benchmark

This document provides a comprehensive technical audit of the five open-source reference repositories studied for the development of the **AI-Powered Government Scheme Eligibility Assistant**.

---

## 1. Executive Summary

| Repository | Primary Author / Org | Core Tech Stack | License | Key Strengths | Critical Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **GovBot** | Rakshan Velupillai | React 18, Express, Firebase, Groq, Tesseract.js, crypto-js | *None specified (All Rights Reserved)* | OCR extraction workflow, Document Vault, AES-256 masking, Timeline tracking | Tight Firebase coupling, unverified client-side eligibility rules, no official license |
| **YojanaMitra** | Themballi Bhuvan, Kashak Singh, et al. | Next.js 16, React 19, TypeScript, Gnani AI | MIT License | Strict deterministic rule engine, 3-valued logic, human-approval workflow for rules, verbatim clause quotes | Monolithic Next.js SSR, commercial Gnani AI dependencies, lacks OCR and encrypted document vault |
| **Gramin Saathi** | Manasa Krishnakumar et al. | React 18, FastAPI, LlamaIndex, Gemini, Pinecone, Sarvam AI | *None specified (Academic EL project)* | Hybrid RAG (BM25 + Dense vector search), groundedness verification, ML re-ranking | Heavy Python/Pinecone external infra, expensive vector DB requirements |
| **JanSahayak AI** | Ritesh Bonthalakoti, Asna Kareem | FastAPI, React Vite, LangGraph, Bhashini, ChromaDB | MIT License | 4-stage Agentic Loop (Observe-Reason-Act-Verify), multilingual vernacular terminology map | WhatsApp-centric, shallow rule checks without nested boolean logic |
| **HaqDaar** | Aditya Mogha | Next.js, React 19, Claude/Gemini, Web Speech API | MIT License | Natural conversational onboarding, silent profile extraction, multi-scheme comparison | Client-heavy state storage, exposed API keys in prototype, simplistic matching |

---

## 2. Detailed Repository Audits

### 2.1 GovBot India (`Rakshan-Velupillai/GovBot`)

#### Overview
GovBot India is a citizen assistance portal designed to identify welfare schemes for Indian citizens, featuring an OCR-powered document vault, an application tracker, and a multi-theme UI.

#### Technology Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, Tesseract.js (`^7.0.0`), crypto-js (`^4.2.0`).
- **Backend:** Node.js, Express, dotenv, cors, Google TTS API, Anthropic SDK.
- **Database & Auth:** Google Firebase Authentication & Cloud Firestore.
- **AI/LLM:** Groq API (LLaMA 3.3 70B).

#### Important Modules
- `govbot-frontend/src/utils/ocr.js`: Configures Tesseract.js with regional language packages (`hin+eng`, `tel+eng`, `tam+eng`).
- `govbot-frontend/src/utils/imageProcessor.js`: Preprocesses images using an HTML5 canvas (grayscale conversion, contrast enhancement, dynamic thresholding).
- `govbot-frontend/src/utils/documentParser.js`: Parses raw OCR text into structured records with regex fallbacks and LLM entity extraction.
- `govbot-frontend/src/DocumentVault.jsx`: Manages user uploads, document verification, and client-side encryption.
- `govbot-frontend/src/StatusTimeline.jsx`: Multi-stage application status visualization.

#### Reusable Architectural Concepts
1. **Document Preprocessing Pipeline:** Converting smartphone photos of ID cards (Aadhaar, Income Certificates, Land Pattas) into high-contrast grayscale before OCR significantly boosts Tesseract accuracy.
2. **PII Sanitization & Masking:** Only storing the last 4 digits of Aadhaar and bank accounts (`aadhaar_last4`, `account_last4`) to avoid storing unmasked citizen identifiers.
3. **Application Tracking State Machine:** Explicit transitions: `Applied` &rarr; `Under Verification` &rarr; `Approved / Rejected` &rarr; `Disbursed`.

#### Architectural Strengths & Weaknesses
- **Strengths:** Intuitive user workflow for document uploads, clean state progression, helpful notification heuristics.
- **Weaknesses:** Direct frontend-to-Firebase calls create security vulnerabilities; eligibility rules are hardcoded heuristics in JavaScript without formal verification; lack of a formal open-source license prevents direct source copying.

---

### 2.2 YojanaMitra (`kashakkhushi/yojana_mitra`)

#### Overview
YojanaMitra is an academically rigorous system that prioritizes explainability and auditability. Its core philosophy is: **"An LLM never decides eligibility."** A deterministic rule engine evaluates typed constraints approved by human administrators.

#### Technology Stack
- **Fullstack:** Next.js 16 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS.
- **Voice & Speech:** Gnani AI Prisma v3.0 (STT) and Timbre v2.5 (TTS).
- **Corpus Data:** 2,066 normalized MyScheme government schemes, 9,825 distinct clauses.
- **Testing:** 208 TypeScript unit and integration tests using standard test runners.

#### Important Modules
- `src/domain/constraint.ts`: Abstract Syntax Tree (AST) definitions for structured rules (`Predicate`, `AllOf`, `AnyOf`, `Exclusion`).
- `src/rules/evaluate.ts`: Pure, deterministic evaluation engine implementing ternary logic (`SATISFIED`, `VIOLATED`, `UNKNOWN`).
- `src/domain/clause.ts`: Guard functions (`isDecisive()`, `canProduceMatch()`) ensuring unapproved rules never yield a definitive approval.
- `src/extraction/lexicon.ts` & `extract.ts`: Vernacular terminology dictionary mapping colloquial terms ("baawan saal", "bpl card", "kisan") into normalized profile properties.
- `src/extraction/followup.ts`: Computes entropy reduction over missing fields to ask the citizen the single most impactful question.

#### Reusable Architectural Concepts
1. **Ternary Boolean Logic for Eligibility:** Standard boolean logic fails in government schemes because citizen profiles are frequently incomplete. YojanaMitra correctly treats unstated facts as `UNKNOWN`, preventing silent disqualification or fraudulent passes.
2. **Explicit Disqualifiers (`Exclusion`):** Negation in government eligibility differs from complement logic. An exclusion rule like "Excluding taxpayers" returns `UNKNOWN` if tax status is unstated, rather than falsely admitting the user.
3. **Verbatim Clause Citations:** Every verdict links directly to the exact legal sentence extracted from official government gazettes or MyScheme PDFs.

#### Architectural Strengths & Weaknesses
- **Strengths:** Rock-solid mathematical foundation, zero LLM hallucination in eligibility verdicts, comprehensive TypeScript typing, transparent audit trail.
- **Weaknesses:** No document vault or OCR scanning; heavily reliant on proprietary Gnani AI keys; lacks persistence for user applications.

---

### 2.3 Gramin Saathi (`manasakrishnakumar/Gramin-Saathi`)

#### Overview
Gramin Saathi is an intelligent conversational platform tailored for rural Indian citizens, employing a Hybrid Retrieval-Augmented Generation (RAG) architecture and custom machine learning classifiers.

#### Technology Stack
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide, Framer Motion.
- **Backend:** FastAPI (Python 3.11), Uvicorn, LlamaIndex.
- **LLM & Embeddings:** Google Gemini (`gemini-2.5-flash`, `text-embedding-004`).
- **Vector Storage:** Pinecone Vector Database, FAISS.
- **Retrieval:** BM25 (`rank-bm25`), Cross-Encoders (`sentence-transformers`), Reciprocal Rank Fusion (RRF).
- **Voice:** Sarvam AI STT/TTS.

#### Important Modules
- `backend/app/services/hybrid_retriever.py`: Combines sparse BM25 keyword matching with dense vector similarity.
- `backend/app/services/rag_service.py`: Orchestrates grounded generation with Gemini, enforcing strict system prompts against fabrication.
- `backend/app/services/multilingual_service.py`: Detects linguistic scripts and coordinates translation/transliteration.
- `backend/app/services/recommendation_service.py`: Implements machine learning re-ranking on top of eligibility gates.

#### Reusable Architectural Concepts
1. **Reciprocal Rank Fusion (RRF):** Fusing BM25 scores (essential for exact scheme acronyms like PM-KISAN, YSR Rythu Bharosa) with dense embeddings (for natural language descriptions of distress) produces significantly better retrieval than vector search alone.
2. **Confidence-Gated Generation:** If retrieved context similarity falls below a minimum threshold, the assistant refuses to speculate and gracefully prompts the user for clarification.

#### Architectural Strengths & Weaknesses
- **Strengths:** Excellent information retrieval quality, handles mixed-language queries, well-grounded Gemini prompt engineering.
- **Weaknesses:** Excessive infrastructure complexity (Pinecone, PyTorch, Scikit-learn, FastAPI running alongside Node); high hosting overhead; no open-source license provided.

---

### 2.4 JanSahayak AI (`riteshbonthalakoti/jansahayak-ai`)

#### Overview
JanSahayak AI focuses on low-friction citizen engagement through an autonomous agentic loop, conversational voice channels, and simplified document checklists.

#### Technology Stack
- **Frontend:** React (Vite) PWA.
- **Backend:** Python 3.11, FastAPI, LangGraph, SQLite.
- **AI Orchestration:** LangGraph state machine, Multi-LLM fallback chain (Groq &rarr; OpenRouter &rarr; Gemini).
- **Voice:** Bhashini API (Ministry of Electronics and Information Technology, India).
- **Integrations:** Meta WhatsApp Cloud API.

#### Important Modules
- `backend/app/agents/janshayak.py`: Implements the 4-stage loop: `OBSERVE` &rarr; `REASON` &rarr; `ACT` &rarr; `VERIFY`.
- `backend/app/agents/eligibility.py`: Profile-to-scheme evaluation engine with keyword-driven occupation mapping.
- `backend/app/models/schemas.py`: Pydantic definitions for user profiles and scheme criteria.

#### Reusable Architectural Concepts
1. **Cyclic Agentic State Machine:** Structuring conversational AI into distinct observation, reasoning, action, and verification phases prevents runaway hallucinations.
2. **Vernacular Occupation Aliasing:** Mapping regional language occupational terms (`kisan`, `majdoor`, `karigar`, `chhatra`) into normalized ontological categories.

#### Architectural Strengths & Weaknesses
- **Strengths:** MIT licensed, clean agent separation, user-centric document checklist generation.
- **Weaknesses:** Eligibility engine relies on flat keyword matching; session storage in local SQLite is unsuited for scale; WhatsApp webhook reliance limits portal capabilities.

---

### 2.5 HaqDaar (`aditya-mogha/HaqDaar`)

#### Overview
HaqDaar provides an accessible conversational intake interface designed to eliminate bureaucratic intimidation. Citizens explain their life circumstances in natural, colloquial language, and the system extracts structured profiles silently.

#### Technology Stack
- **Frontend & Server:** Next.js (App Router), React 19, TypeScript, Tailwind CSS.
- **AI/LLM:** Anthropic Claude 3.5 Sonnet & Google Gemini.
- **Voice:** HTML5 Web Speech API (browser native speech recognition and synthesis).
- **Storage:** LocalStorage & In-Memory state stores.

#### Important Modules
- `src/services/geminiChat.js`: Conversational prompt guiding the LLM to maintain warmth while emitting structured profile JSON.
- `src/components/features/SchemeComparison.tsx`: Interactive multi-scheme comparison matrix.
- `src/lib/schemeSearch.ts`: Rule-based scheme filtering by demographic parameters.

#### Reusable Architectural Concepts
1. **Silent Profile Accumulation:** Citizens do not fill tedious 40-field forms; the AI converses naturally while accumulating facts (`age`, `income`, `caste`, `landSize`, `state`).
2. **Side-by-Side Scheme Comparison:** Rendering comparative matrices (Benefits, Documents, Application Procedures, Eligibility) allows citizens to choose the most beneficial program.
3. **Browser-Native Voice Fallback:** Utilizing the HTML5 Web Speech API allows voice input and output without paying recurring third-party API costs.

#### Architectural Strengths & Weaknesses
- **Strengths:** MIT licensed, warm and empathetic user experience, excellent comparison UI, zero-dependency voice capability.
- **Weaknesses:** Vulnerable to client-side data tampering; lacks authenticated persistence; rule evaluation is overly basic.

---

## 3. Synthesis: Technical Blueprint for Our Project

By synthesizing the best components of each reference repository while adhering to our MERN stack, we establish the following architectural commitments:

1. **Deterministic Rule Engine (from YojanaMitra):**
   - AST-based boolean constraint tree (`Predicate`, `AllOf`, `AnyOf`, `Exclusion`).
   - 3-valued evaluation logic (`SATISFIED`, `VIOLATED`, `UNKNOWN`).
   - Mandatory admin approval gate before rules take legal effect.
2. **OCR & Secure Document Vault (from GovBot):**
   - Canvas-based image contrast preprocessing.
   - Client and server Tesseract.js processing.
   - Zero-Trust document security with AES-256-GCM encryption and masked PII display.
   - Mandatory user confirmation of OCR-extracted data before profile updates.
3. **Hybrid RAG & Grounded Explanations (from Gramin Saathi):**
   - In-memory/Mongo text search + Gemini embedding retrieval.
   - Strict provenance: every claim quotes official MyScheme or AP State government sources.
4. **Agentic Conversational Intake (from JanSahayak & HaqDaar):**
   - Empathetic conversational profile extraction in English, Hindi, and Telugu.
   - Targeted follow-up questions to resolve unknown eligibility conditions.
5. **Scheme Comparison & Tracking (from GovBot & HaqDaar):**
   - Multi-scheme side-by-side comparison engine.
   - Application lifecycle tracking and deadline alert automation.

