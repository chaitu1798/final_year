# Known Limitations & Operating Boundaries

This document details the boundary conditions, operational assumptions, and architectural trade-offs of the **YojanaSahayak AI** platform.

---

## 1. Document Intelligence & OCR Boundaries

1. **Printed vs. Handwritten Documents:**
   - Tesseract.js performs with high accuracy (85–98%) on structured, machine-printed certificates (Computer-generated e-Pattas, UIDAI e-Aadhaar cards, Meebhoomi online prints, computerized income/caste receipts).
   - Accuracy degrades on degraded, low-contrast, or hand-scribed revenue records.
   - *Mitigation:* The **Mandatory Citizen Verification Gate** exists specifically to intercept OCR misrecognitions, requiring the citizen to review, correct, and confirm all fields before database synchronization.

2. **Multilingual Script Overlap:**
   - Dual-script documents (e.g. English + Telugu, or English + Devanagari) require setting the OCR language appropriately (`eng+tel` or `eng+hin`). Mixed orientation or tilted photos can reduce confidence scores.

---

## 2. Cryptographic & Security Scope

1. **Application-Layer Immutability:**
   - Audit logs (`AuditLog`) are protected from modification and deletion via Mongoose ODM lifecycle hooks (`pre('updateOne')`, `pre('deleteOne')`).
   - This provides application-level write-once protection against rogue admin API requests. However, it does not substitute for hardware-enforced Write-Once-Read-Many (WORM) storage or cryptographic transparency logs (e.g. Certificate Transparency / Merkle trees).

2. **Memory Scrubbing in V8 Runtimes:**
   - Sensitive numbers (such as unmasked Aadhaar digits) are discarded at the variable level upon parsing and collected via standard Node.js V8 garbage collection sweeps.
   - The platform does not use C++ native bindings for physical RAM zeroing (`memset_s`), which is beyond standard Node.js execution boundaries.

3. **In-Memory Rate Limiting:**
   - The default rate limiter (`server/src/middlewares/rateLimiter.ts`) uses an in-memory sliding window map.
   - While zero-dependency and suitable for single-node deployments, horizontally scaled multi-instance clusters would require a distributed cache (such as Redis) to synchronize window counters.

---

## 3. Conversational AI & Network Resilience

1. **Gemini API Connectivity:**
   - When a valid `GEMINI_API_KEY` is provided and outbound internet is accessible, the conversational assistant leverages Gemini 1.5 Flash for natural language generation.
   - When the API key is missing or network connectivity is offline, the system automatically falls back to the deterministic trilingual grounded response builder without crashing or halting service.

2. **Statutory Non-Discretion:**
   - The LLM is strictly prohibited from granting eligibility or fabricating criteria.
   - In instances where a citizen provides ambiguous input, the assistant reflects the deterministic engine's `POTENTIALLY_ELIGIBLE` or `UNKNOWN` state and suggests explicit follow-up profile fields.

---

## 4. Voice Assistance (Web Speech API)

1. **Browser Compatibility:**
   - Speech-to-Text (STT) relies on the browser's native `webkitSpeechRecognition` / `SpeechRecognition` API.
   - Full support is verified on Google Chrome, Microsoft Edge, and modern Android WebViews. Firefox requires manual flag enabling (`media.webspeech.recognition.enable`).
   - Text-to-Speech (TTS) utilizes `window.speechSynthesis`, which is universally supported across modern desktop and mobile browsers.

2. **Vernacular Accent Recognition:**
   - Recognition accuracy for Telugu (`te-IN`) and Hindi (`hi-IN`) depends on the client device's installed speech recognition language packs.

---

## 5. Email Notifications (Nodemailer)

1. **Default Transport:**
   - In development and offline testing environments without SMTP environment variables, the notification service utilizes an internal fallback test transporter (Ethereal test configuration).
   - Production deployments require configuring `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS` in `server/.env`.

