# Open-Source License Audit & Attribution Matrix

## 1. Governance Principles

As an academically defensible and production-grade final-year engineering project, this application enforces strict open-source software compliance.

Before adopting architectural patterns or algorithms from any reference project, the license of that project has been examined to ensure full legal and academic compatibility.

---

## 2. Reference Repository License Audit

| Repository | Source URL | Declared License | Status for Reuse | Policy Enforced |
| :--- | :--- | :--- | :--- | :--- |
| **YojanaMitra** | `github.com/kashakkhushi/yojana_mitra` | **MIT License** | **Permitted** (Commercial & Academic) | Preserved copyright notice; adapted AST rule engine architecture into TypeScript/MERN. |
| **HaqDaar** | `github.com/aditya-mogha/HaqDaar` | **MIT License** | **Permitted** (Commercial & Academic) | Preserved copyright notice; adapted comparison and silent profile extraction concepts. |
| **JanSahayak AI** | `github.com/riteshbonthalakoti/jansahayak-ai` | **MIT License** | **Permitted** (Commercial & Academic) | Preserved copyright notice; adapted vernacular keyword mapping into MERN service. |
| **GovBot** | `github.com/Rakshan-Velupillai/GovBot` | **None Found** (Default Copyright) | **Clean-Room Independent Implementation** | **NO CODE COPIED.** Independently engineered MERN document vault, Tesseract wrapper, and tracking state machine based purely on functional requirements. |
| **Gramin Saathi** | `github.com/manasakrishnakumar/Gramin-Saathi` | **None Found** (Academic EL Project) | **Clean-Room Independent Implementation** | **NO CODE COPIED.** Independently engineered hybrid BM25/Vector RAG pipeline using Node.js, MongoDB, and Gemini SDK. |

---

## 3. Preserved Attribution Notices

### 3.1 YojanaMitra Attribution
```
MIT License
Copyright (c) 2026 Themballi Bhuvan, Kashak Singh, Navaneeth Gopal Akuluru and Jaideep Kundu

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

### 3.2 HaqDaar Attribution
```
MIT License
Copyright (c) 2025 Aditya Mogha

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

### 3.3 JanSahayak AI Attribution
```
MIT License
Copyright (c) 2026 Ritesh Bonthalakoti and Asna Abdul Kareem

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

---

## 4. Third-Party Runtime Dependencies & License Inventory

Our original MERN implementation utilizes industry-standard, permissively licensed open-source packages:

| Package | Purpose | Declared License |
| :--- | :--- | :--- |
| `express` | Web API framework | MIT |
| `react` / `react-dom` | Reactive user interface | MIT |
| `vite` | Frontend build tooling | MIT |
| `mongoose` | MongoDB Object Data Modeling (ODM) | MIT |
| `zod` | TypeScript-first schema validation | MIT |
| `tesseract.js` | WebAssembly client/server OCR | Apache 2.0 |
| `jsonwebtoken` | Stateless authentication tokens | MIT |
| `bcryptjs` | Password hashing function | MIT |
| `@google/genai` | Google Gemini API SDK | Apache 2.0 |
| `nodemailer` | Email deadline notification engine | MIT |
| `node-cron` | Background job scheduler | ISC |
| `multer` | Multipart file upload handling | MIT |
| `lucide-react` | Accessible SVG icon suite | ISC |
| `tailwindcss` | Utility-first CSS framework | MIT |
| `i18next` | Internationalization framework | MIT |

All selected dependencies carry MIT, Apache 2.0, or ISC licenses, which permit academic and commercial utilization without copyleft constraints.

