# REST API Specification

This document details the complete RESTful HTTP API contracts for the **AI-Powered Government Scheme Eligibility Assistant**.

All API routes are prefixed with `/api/v1`. Authenticated routes require an `Authorization: Bearer <JWT>` header or a secure HttpOnly session cookie.

---

## 1. Authentication & User Management (`/api/v1/auth`)

### 1.1 Citizen Registration
- **Endpoint:** `POST /api/v1/auth/register`
- **Access:** Public
- **Request Body:**
```json
{
  "name": "Kalyan Ram",
  "email": "kalyan@example.com",
  "password": "Password123!",
  "preferredLanguage": "te",
  "phoneNumber": "9876543210"
}
```
- **Response (201 Created):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "6740b...",
      "name": "Kalyan Ram",
      "email": "kalyan@example.com",
      "role": "citizen",
      "preferredLanguage": "te"
    }
  }
}
```

### 1.2 User Login
- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Request Body:**
```json
{
  "email": "kalyan@example.com",
  "password": "Password123!"
}
```
- **Response (200 OK):** Returns JWT token and user profile object.

### 1.3 Current User Session
- **Endpoint:** `GET /api/v1/auth/me`
- **Access:** Authenticated (Citizen/Admin)

---

## 2. Citizen Profile Management (`/api/v1/profile`)

### 2.1 Get Profile
- **Endpoint:** `GET /api/v1/profile`
- **Access:** Authenticated (Citizen)
- **Response (200 OK):** Returns structured demographic, financial, and agricultural profile fields.

### 2.2 Update Profile
- **Endpoint:** `PUT /api/v1/profile`
- **Access:** Authenticated (Citizen)
- **Request Body:**
```json
{
  "age": 42,
  "gender": "male",
  "state": "Andhra Pradesh",
  "district": "Guntur",
  "occupation": "farmer",
  "annualIncomeINR": 140000,
  "isBPLCardHolder": true,
  "isFarmer": true,
  "landOwnershipAcres": 2.5,
  "isIncomeTaxPayer": false
}
```

---

## 3. Scheme Discovery & Catalog (`/api/v1/schemes`)

### 3.1 List & Search Schemes
- **Endpoint:** `GET /api/v1/schemes`
- **Access:** Public
- **Query Parameters:**
  - `state` (optional): "Andhra Pradesh" | "All"
  - `level` (optional): "Central" | "State"
  - `category` (optional): "Agriculture" | "Healthcare" | "Housing" | "Education"
  - `search` (optional): Text query (e.g. "Rythu Bharosa", "PM Kisan")
  - `page` (optional): Default 1
  - `limit` (optional): Default 20
- **Response (200 OK):**
```json
{
  "success": true,
  "total": 35,
  "page": 1,
  "schemes": [
    {
      "id": "6740c...",
      "schemeId": "ysr-rythu-bharosa",
      "name": {
        "en": "YSR Rythu Bharosa",
        "te": "వైఎస్ఆర్ రైతు భరోసా",
        "hi": "वाईएसआर रायथू भरोसा"
      },
      "level": "State",
      "state": "Andhra Pradesh",
      "benefitAmountINR": 13500,
      "benefitType": "Direct Benefit Transfer",
      "officialPortalUrl": "https://ysrrythubharosa.ap.gov.in"
    }
  ]
}
```

### 3.2 Get Scheme Details by ID / Slug
- **Endpoint:** `GET /api/v1/schemes/:idOrSlug`
- **Access:** Public

---

## 4. Deterministic Eligibility Engine (`/api/v1/eligibility`)

### 4.1 Check Eligibility for Current Profile
- **Endpoint:** `POST /api/v1/eligibility/check`
- **Access:** Authenticated (Citizen)
- **Request Body:** Optional override profile or empty to use saved profile.
- **Response (200 OK):**
```json
{
  "success": true,
  "summary": {
    "totalEligible": 4,
    "totalPotentiallyEligible": 2,
    "totalIneligible": 6,
    "totalInspected": 12
  },
  "results": {
    "eligible": [
      {
        "schemeId": "ysr-rythu-bharosa",
        "name": "YSR Rythu Bharosa",
        "verdict": "ELIGIBLE",
        "totalScore": 95,
        "matchedClauses": [
          {
            "clauseId": "cl-ap-01",
            "clauseText": "Must be a farmer residing in Andhra Pradesh owning agricultural land up to 5 acres.",
            "status": "SATISFIED",
            "reason": "You are a resident of Andhra Pradesh owning 2.5 acres of land."
          }
        ],
        "missingFields": [],
        "officialSourceUrl": "https://ysrrythubharosa.ap.gov.in"
      }
    ],
    "potentiallyEligible": [
      {
        "schemeId": "pm-awas-yojana",
        "name": "Pradhan Mantri Awas Yojana (PMAY)",
        "verdict": "POTENTIALLY_ELIGIBLE",
        "missingFields": ["puccaHouseOwnership"],
        "followUpQuestion": "Do you or your household currently own a permanent (pucca) house in India?"
      }
    ],
    "ineligible": [ ... ]
  }
}
```

---

## 5. Document Intelligence & Encrypted Vault (`/api/v1/vault`)

### 5.1 Upload & OCR Process Document
- **Endpoint:** `POST /api/v1/vault/upload-ocr`
- **Access:** Authenticated (Citizen)
- **Content-Type:** `multipart/form-data`
- **Form Fields:** `document` (File: PNG, JPG, PDF), `documentType` ("aadhaar", "income_certificate", "ration_card", "land_record")
- **Processing:** Image preprocessed &rarr; Tesseract.js OCR &rarr; regex & AI field parsing &rarr; file encrypted with AES-256-GCM.
- **Response (200 OK):**
```json
{
  "success": true,
  "documentId": "6740d...",
  "ocrConfidence": 88.5,
  "detectedType": "aadhaar",
  "extractedFields": {
    "fullName": "Chaitanya Kumar",
    "dob": "1994-06-12",
    "gender": "male",
    "idLast4": "4892"
  },
  "requiresUserConfirmation": true
}
```

### 5.2 Confirm / Correct Extracted Document Data
- **Endpoint:** `POST /api/v1/vault/confirm-ocr/:documentId`
- **Access:** Authenticated (Citizen)
- **Request Body:**
```json
{
  "confirmedFields": {
    "fullName": "Chaitanya Kumar",
    "dob": "1994-06-12",
    "gender": "male",
    "idLast4": "4892",
    "annualIncomeINR": 150000
  },
  "updateCitizenProfile": true
}
```
- **Response (200 OK):** Updates vault record status to confirmed and applies verified fields to citizen profile.

### 5.3 List Vault Documents
- **Endpoint:** `GET /api/v1/vault`
- **Access:** Authenticated (Citizen)

---

## 6. Conversational AI Assistant & Hybrid RAG (`/api/v1/chat`)

### 6.1 Conversational Intake & Scheme Query
- **Endpoint:** `POST /api/v1/chat/message`
- **Access:** Public or Authenticated
- **Request Body:**
```json
{
  "message": "Nenu Andhra Pradesh lo chinna raithuni, naku 3 acres polam undi. Naku emaina government schemes unnaya?",
  "language": "te",
  "conversationHistory": []
}
```
- **Response (200 OK):**
```json
{
  "success": true,
  "reply": "నమస్కారం! మీరు ఆంధ్రప్రదేశ్ లో 3 ఎకరాల భూమి ఉన్న చిన్న రైతు కాబట్టి, మీరు ఈ క్రింది పథకాలకు అర్హులు కావచ్చు:\n1. వైఎస్ఆర్ రైతు భరోసా (రూ. 13,500 పెట్టుబడి సాయం)\n2. పీఎం కిసాన్ సమ్మాన్ నిధి (రూ. 6,000 వార్షిక సాయం)...",
  "extractedProfile": {
    "state": "Andhra Pradesh",
    "occupation": "farmer",
    "landOwnershipAcres": 3
  },
  "matchedSchemes": ["ysr-rythu-bharosa", "pm-kisan"],
  "followUp": "మీ వార్షిక కుటుంబ ఆదాయం సుమారుగా ఎంత ఉండవచ్చు?"
}
```

---

## 7. Scheme Comparison & Saved Schemes (`/api/v1/schemes/actions`)

### 7.1 Compare Schemes
- **Endpoint:** `POST /api/v1/schemes/compare`
- **Access:** Public
- **Request Body:**
```json
{
  "schemeIds": ["pm-kisan", "ysr-rythu-bharosa"]
}
```
- **Response (200 OK):** Detailed comparison matrix aligning Benefits, Eligibility Criteria, Required Documents, and Application Portals.

### 7.2 Bookmark / Save Scheme
- **Endpoint:** `POST /api/v1/schemes/save/:schemeId`
- **Access:** Authenticated (Citizen)

---

## 8. Application Lifecycle Tracking (`/api/v1/applications`)

### 8.1 Track an Application
- **Endpoint:** `POST /api/v1/applications`
- **Access:** Authenticated (Citizen)
- **Request Body:**
```json
{
  "schemeId": "ysr-rythu-bharosa",
  "applicationReferenceNumber": "RB-2026-AP-9812",
  "appliedThrough": "Grama Sachivalayam",
  "deadlineDate": "2026-12-15"
}
```

### 8.2 Get Application Status Timeline
- **Endpoint:** `GET /api/v1/applications/:id`
- **Access:** Authenticated (Citizen)

---

## 9. Admin Scheme & Rule Verification Governance (`/api/v1/admin`)

### 9.1 Create or Update Scheme
- **Endpoint:** `POST /api/v1/admin/schemes`
- **Access:** Admin only (`role === 'admin'`)

### 9.2 Propose & Approve Eligibility Rule
- **Endpoint:** `POST /api/v1/admin/rules/approve/:ruleId`
- **Access:** Admin only

### 9.3 System Audit Logs
- **Endpoint:** `GET /api/v1/admin/audit-logs`
- **Access:** Admin only

