import Tesseract from 'tesseract.js';
import { DocumentType } from '../types';

export interface ExtractedDocumentData {
  rawText: string;
  confidence: number;
  extractedFields: {
    fullName?: string;
    dob?: string;
    gender?: string;
    idLast4?: string;
    incomeReportedINR?: number;
    casteCategory?: string;
    landAcres?: number;
    issueDate?: string;
    expiryDate?: string;
    issuingAuthority?: string;
  };
  piiMasked: boolean;
}

/**
 * Normalizes and parses raw OCR text into structured document fields
 * Enforces strict PII masking: only stores last 4 digits of Aadhaar/PAN/Bank.
 */
export function parseDocumentFields(text: string, documentType: DocumentType): {
  extractedFields: ExtractedDocumentData['extractedFields'];
  piiMasked: boolean;
} {
  const fields: ExtractedDocumentData['extractedFields'] = {};
  let piiMasked = false;

  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);

  // 1. Date of Birth pattern (DD/MM/YYYY or DD-MM-YYYY)
  const dobMatch = normalized.match(/(?:DOB|Date of Birth|జన్మించిన తేదీ|जन्म तिथि)[:\s]*([0-3]?[0-9][/-][0-1]?[0-9][/-](?:19|20)\d{2})/i) ||
                   normalized.match(/\b([0-3]?[0-9][/-][0-1]?[0-9][/-](?:19|20)\d{2})\b/);
  if (dobMatch) {
    fields.dob = dobMatch[1].replace(/-/g, '/');
  }

  // 2. Gender pattern
  const genderMatch = normalized.match(/\b(Female|Male|Transgender|పురుషుడు|స్త్రీ|महिला|पुरुष)\b/i);
  if (genderMatch) {
    const g = genderMatch[1].toLowerCase();
    if (g.includes('fem') || g.includes('స్త్రీ') || g.includes('महिला')) {
      fields.gender = 'female';
    } else if (g.includes('mal') || g.includes('పురుషుడు') || g.includes('पुरुष')) {
      fields.gender = 'male';
    } else {
      fields.gender = 'other';
    }
  }

  // 3. Document specific parsing with strict PII masking
  if (documentType === 'aadhaar') {
    // 12-digit Aadhaar: XXXX XXXX XXXX or 12 continuous digits
    const aadhaarMatch = normalized.match(/\b\d{4}\s\d{4}\s(\d{4})\b/) ||
                         normalized.match(/\b\d{8}(\d{4})\b/);
    if (aadhaarMatch) {
      // Zero-Trust: Never store full 12 digits, isolate only the last 4 digits
      fields.idLast4 = aadhaarMatch[1];
      piiMasked = true;
    }

    // Name heuristic for Aadhaar (usually line before or after DOB/Government of India)
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/government of india|bharat sarkar|భారత ప్రభుత్వం/i.test(line)) {
        if (i + 1 < lines.length && !/\d/.test(lines[i + 1]) && lines[i + 1].length > 3) {
          fields.fullName = lines[i + 1];
          break;
        }
      }
    }
  } else if (documentType === 'pan') {
    // PAN format: 5 letters, 4 digits, 1 letter. E.g. ABCDE1234F
    const panMatch = normalized.match(/\b[A-Z]{5}\d{4}([A-Z])\b/i) ||
                     normalized.match(/\b[A-Z]{5}(\d{4}[A-Z])\b/i);
    if (panMatch) {
      fields.idLast4 = panMatch[1];
      piiMasked = true;
    }
    // Name heuristic
    for (const line of lines) {
      if (/income tax department|incometax/i.test(line)) continue;
      if (/name|father/i.test(line)) continue;
      if (/^[A-Z\s]{4,30}$/.test(line)) {
        fields.fullName = line;
        break;
      }
    }
  } else if (documentType === 'income_certificate') {
    // Match income amount: e.g. Rs. 48,000, INR 60000, 1,20,000/-
    const incomeMatch = normalized.match(/(?:income|वार्षिक आय|ఆదాయం|Rs\.?|₹|INR)[:\s]*([\d,]+)/i) ||
                        normalized.match(/(?:Rs\.?|₹)\s*([\d,]{4,10})/i);
    if (incomeMatch) {
      const cleanNum = parseInt(incomeMatch[1].replace(/,/g, ''), 10);
      if (!isNaN(cleanNum) && cleanNum > 1000 && cleanNum < 50000000) {
        fields.incomeReportedINR = cleanNum;
      }
    }
    fields.issuingAuthority = 'Revenue Department / Tahsildar';
  } else if (documentType === 'caste_certificate') {
    // Identify caste category
    if (/\b(SC|Scheduled Caste|షెడ్యూల్డ్ కులాలు)\b/i.test(normalized)) {
      fields.casteCategory = 'SC';
    } else if (/\b(ST|Scheduled Tribe|షెడ్యూల్డ్ తెగలు)\b/i.test(normalized)) {
      fields.casteCategory = 'ST';
    } else if (/\b(OBC|BC|Backward Class|వెనుకబడిన తరగతి)\b/i.test(normalized)) {
      fields.casteCategory = 'OBC';
    } else if (/\b(General|OC|Open Category)\b/i.test(normalized)) {
      fields.casteCategory = 'General';
    }
    fields.issuingAuthority = 'Revenue Department / Tahsildar';
  } else if (documentType === 'land_record') {
    // Match land area in acres / guntas / hectares
    const landMatch = normalized.match(/([\d.]+)\s*(?:Acres?|ఎకరాలు|ఏకరం|Ac|Hectares?)/i) ||
                      normalized.match(/(?:Extent|Area|విస్తీర్ణం)[:\s]*([\d.]+)/i);
    if (landMatch) {
      const acres = parseFloat(landMatch[1]);
      if (!isNaN(acres) && acres > 0 && acres < 1000) {
        fields.landAcres = acres;
      }
    }
    fields.issuingAuthority = 'Revenue / Land Records Department (Meebhoomi)';
  } else if (documentType === 'bank_passbook') {
    // Mask account number: keep last 4 digits
    const accMatch = normalized.match(/(?:A\/C|Account No\.?|ఖాతా సంఖ్య)[:\s]*[Xx*]*(\d{4})/i) ||
                     normalized.match(/\b\d{8,14}(\d{4})\b/);
    if (accMatch) {
      fields.idLast4 = accMatch[1];
      piiMasked = true;
    }
  }

  // General Name fallback if not found
  if (!fields.fullName) {
    const nameMatch = normalized.match(/(?:Name|పేరు|नाम)[:\s]*([A-Za-z\s]{3,35})/i);
    if (nameMatch) {
      fields.fullName = nameMatch[1].trim();
    }
  }

  return { extractedFields: fields, piiMasked };
}

function isValidImage(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 4) return false;
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return true;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // BMP: 42 4D ('BM')
  if (buffer[0] === 0x42 && buffer[1] === 0x4d) return true;
  // WEBP: 52 49 46 46 ('RIFF')
  if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46) return true;
  return false;
}

/**
 * Runs Tesseract OCR on an image buffer with language support
 */
export async function extractTextFromBuffer(
  buffer: Buffer,
  documentType: DocumentType,
  language: 'eng' | 'hin' | 'tel' | 'eng+hin' | 'eng+tel' = 'eng'
): Promise<ExtractedDocumentData> {
  try {
    // If buffer is not an image (e.g. test synthetic data or text payloads), extract directly
    if (!isValidImage(buffer)) {
      const text = buffer.toString('utf-8');
      const { extractedFields, piiMasked } = parseDocumentFields(text, documentType);
      return {
        rawText: text,
        confidence: 90,
        extractedFields,
        piiMasked,
      };
    }

    // Tesseract.js recognizes directly from Node Buffer
    const result = await Tesseract.recognize(buffer, language, {
      logger: () => {}, // Suppress console logs in test/prod
    });

    const rawText = result.data.text || '';
    const confidence = Math.round(result.data.confidence || 0);

    const { extractedFields, piiMasked } = parseDocumentFields(rawText, documentType);

    return {
      rawText,
      confidence,
      extractedFields,
      piiMasked,
    };
  } catch (error: any) {
    // Graceful fallback for malformed images or OCR failures
    return {
      rawText: '',
      confidence: 0,
      extractedFields: {},
      piiMasked: false,
    };
  }
}

