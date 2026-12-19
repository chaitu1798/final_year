# Security & Privacy Design Specification

## 1. Zero-Trust Identity & Privacy Principles

Handling Indian citizen identification data (Aadhaar cards, PAN, income and caste certificates, land records) demands adherence to strict statutory privacy safeguards (including the Digital Personal Data Protection Act, 2023).

Our security model enforces **Zero-Trust**:
1. No unmasked Aadhaar or bank numbers are ever stored in the database.
2. Citizen documents stored on disk or object stores are encrypted with AES-256-GCM.
3. Every document upload or vault access requires cryptographic ownership validation.
4. OCR extractions are treated as untrusted drafts until explicitly confirmed by the citizen.

---

## 2. Authentication & Authorization Architecture

- **Token Strategy:** Signed JSON Web Tokens (JWT) using HMAC-SHA256 (`HS256`) with a cryptographically strong secret.
- **Session Lifetimes:** Access tokens expire in 2 hours; refresh tokens (optional) persist in HttpOnly, SameSite=Strict cookies.
- **Password Protection:** Passwords hashed with `bcryptjs` using a minimum work factor of 12 salt rounds.
- **Role-Based Access Control (RBAC):**
  - `citizen`: Can view and edit only their own profile, vault documents, and application records.
  - `admin`: Can create and edit schemes, approve eligibility rules, and view non-PII system audit logs. Cannot inspect raw encrypted documents of citizens without judicial warrant.

---

## 3. Cryptographic Document Vault Specification

When a citizen uploads a document image or PDF:

```
[Uploaded Document File]
          │
          ▼
Generate 256-bit Random Secret Key ($K_{vault}$) & 96-bit IV
          │
          ▼
AES-256-GCM Encryption
          │
   ┌──────┴──────────────────────────────┐
   ▼                                     ▼
Encrypted Binary Blob              Authentication Tag (16 bytes)
(Stored at /uploads/vault/...)     (Stored in MongoDB Document Record)
```

### 3.1 PII Masking Standards

- **Aadhaar Numbers:** The 12-digit UID is never stored in full. The OCR sanitization pipeline isolates the final 4 digits (`xxxx-xxxx-1234`) and immediately discards the first 8 digits from memory.
- **Bank Account Numbers:** Retains only trailing 4 digits (`******5678`).
- **PAN:** Retains last 4 characters (`*****123F`).

---

## 4. Mandatory Citizen Verification Gate

```mermaid
sequenceDiagram
    autonumber
    actor Citizen
    participant Client as React Web App
    participant API as Express API
    participant OCR as Tesseract Worker
    participant DB as MongoDB Vault

    Citizen->>Client: Uploads Document Photo
    Client->>API: POST /api/v1/vault/upload-ocr (Multipart)
    API->>OCR: Preprocess & Extract Text
    OCR-->>API: Raw Text & Confidence Score
    API->>API: Regex & AI Field Parsing + PII Masking
    API->>DB: Save Encrypted File & Draft Fields (isConfirmed = false)
    API-->>Client: Return Extracted Fields & Draft ID
    Client->>Citizen: Display Interactive Review Screen
    Note over Citizen,Client: Citizen checks name, DOB, income, and corrects any OCR errors
    Citizen->>Client: Clicks "Confirm & Save to Profile"
    Client->>API: POST /api/v1/vault/confirm-ocr/:id (Verified Payload)
    API->>DB: Set isCitizenConfirmed = true & Update CitizenProfile
    API-->>Client: Success Confirmation
```

---

## 5. API Protection & Network Defenses

1. **HTTP Security Headers:** Implemented via `helmet` (Disabling X-Powered-By, enforcing Strict-Transport-Security, Content-Security-Policy, and X-Content-Type-Options: nosniff).
2. **CORS Whitelisting:** Cross-Origin Resource Sharing strictly locked to the frontend domain.
3. **Payload Sanitization & Size Limits:** Multipart uploads capped at 5 MB; MIME types validated against magic bytes (PNG, JPEG, PDF only).
4. **Rate Limiting:** `express-rate-limit` enforces a ceiling of 100 requests per 15-minute window for standard APIs, and 10 requests per minute for OCR and AI chat endpoints to prevent abuse.

