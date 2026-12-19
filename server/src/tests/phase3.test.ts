import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { VaultService } from '../services/vaultService';
import { parseDocumentFields } from '../services/ocrService';
import { RagService } from '../services/ragService';
import { User } from '../models/User';
import { CitizenProfile } from '../models/CitizenProfile';
import { Scheme } from '../models/Scheme';
import { EligibilityRule } from '../models/EligibilityRule';

let mongoServer: MongoMemoryServer;

describe('Phase 3: Document Intelligence, Zero-Trust Vault & Hybrid RAG', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  describe('1. Cryptographic Zero-Trust Document Vault (AES-256-GCM)', () => {
    it('encrypts and successfully decrypts a document buffer', () => {
      const originalText = 'CONFIDENTIAL CITIZEN DOCUMENT - INCOME CERTIFICATE 2026';
      const buffer = Buffer.from(originalText, 'utf-8');

      const { encryptedBuffer, ivHex, authTagHex } = VaultService.encryptBuffer(buffer);

      // Verify ciphertext is scrambled
      expect(encryptedBuffer.toString('utf-8')).not.toBe(originalText);
      expect(ivHex).toHaveLength(24); // 12 bytes = 24 hex chars
      expect(authTagHex).toHaveLength(32); // 16 bytes = 32 hex chars

      // Verify decryption recovers exact original buffer
      const decrypted = VaultService.decryptBuffer(encryptedBuffer, ivHex, authTagHex);
      expect(decrypted.toString('utf-8')).toBe(originalText);
    });

    it('fails decryption if auth tag or ciphertext is tampered with', () => {
      const buffer = Buffer.from('TAMPER_PROOF_DOCUMENT', 'utf-8');
      const { encryptedBuffer, ivHex, authTagHex } = VaultService.encryptBuffer(buffer);

      // Tampered ciphertext
      const corruptedCipher = Buffer.from(encryptedBuffer);
      corruptedCipher[0] = corruptedCipher[0] ^ 0xff;

      expect(() => {
        VaultService.decryptBuffer(corruptedCipher, ivHex, authTagHex);
      }).toThrow();

      // Tampered auth tag
      const corruptedAuthTag = '00000000000000000000000000000000';
      expect(() => {
        VaultService.decryptBuffer(encryptedBuffer, ivHex, corruptedAuthTag);
      }).toThrow();
    });
  });

  describe('2. OCR Parsing & Strict PII Masking', () => {
    it('masks 12-digit Aadhaar to last 4 digits only and discards first 8 digits', () => {
      const mockAadhaarOcr = `
        GOVERNMENT OF INDIA
        K. Chaitanya Kumar
        DOB: 15/08/1995
        Male
        9876 5432 1098
      `;

      const result = parseDocumentFields(mockAadhaarOcr, 'aadhaar');

      expect(result.piiMasked).toBe(true);
      expect(result.extractedFields.idLast4).toBe('1098');
      expect(result.extractedFields.dob).toBe('15/08/1995');
      expect(result.extractedFields.gender).toBe('male');
      // Ensure the raw 12-digit number is NOT stored in extracted fields
      expect((result.extractedFields as any).aadhaar).toBeUndefined();
    });

    it('extracts income amount from revenue certificate text', () => {
      const mockIncomeOcr = `
        GOVERNMENT OF ANDHRA PRADESH
        REVENUE DEPARTMENT
        INCOME CERTIFICATE
        This is to certify that annual income of family is Rs. 75,000/-
        Date of Issue: 12/04/2024
      `;

      const result = parseDocumentFields(mockIncomeOcr, 'income_certificate');

      expect(result.extractedFields.incomeReportedINR).toBe(75000);
      expect(result.extractedFields.issuingAuthority).toContain('Revenue');
    });

    it('extracts land acreage from land patta record text', () => {
      const mockLandOcr = `
        MEEBHOOMI AP LAND RECORDS
        Khata No: 442
        Extent: 3.50 Acres
        Survey No: 124/2B
      `;

      const result = parseDocumentFields(mockLandOcr, 'land_record');

      expect(result.extractedFields.landAcres).toBe(3.5);
    });

    it('extracts caste category from community certificate', () => {
      const mockCasteOcr = `
        COMMUNITY AND CASTE CERTIFICATE
        Belongs to Scheduled Caste (SC) category
        State: Andhra Pradesh
      `;

      const result = parseDocumentFields(mockCasteOcr, 'caste_certificate');

      expect(result.extractedFields.casteCategory).toBe('SC');
    });
  });

  describe('3. Citizen Verification Gate & Profile Synchronization', () => {
    it('updates citizen profile upon explicit citizen confirmation', async () => {
      const user = await User.create({
        name: 'Ramu Rythu',
        email: 'ramu.rythu@example.com',
        passwordHash: 'hashed_password_123',
        role: 'citizen',
      });

      const profile = await CitizenProfile.create({
        userId: user._id,
        state: 'Andhra Pradesh',
      });

      // Upload document to vault
      const dummyBuffer = Buffer.from('GOVERNMENT OF AP - INCOME Rs. 60,000', 'utf-8');
      const doc = await VaultService.uploadAndProcessDocument(
        user._id.toString(),
        dummyBuffer,
        'income_cert.pdf',
        'application/pdf',
        dummyBuffer.length,
        'income_certificate'
      );

      expect(doc.isCitizenConfirmed).toBe(false);

      // Citizen reviews and confirms with verified income
      const { document: confirmedDoc, updatedProfile } = await VaultService.confirmAndApplyDocument(
        user._id.toString(),
        doc._id.toString(),
        {
          incomeReportedINR: 60000,
          issuingAuthority: 'Tahsildar Guntur',
        }
      );

      expect(confirmedDoc.isCitizenConfirmed).toBe(true);
      expect(confirmedDoc.userCorrectionApplied).toBe(true);
      expect(updatedProfile.annualIncomeINR).toBe(60000);

      // Verify from database
      const refetchedProfile = await CitizenProfile.findById(profile._id);
      expect(refetchedProfile?.annualIncomeINR).toBe(60000);
    });
  });

  describe('4. Conversational Intake & Hybrid RAG Retrieval', () => {
    it('extracts state, occupation, income, and landholding from conversational text', () => {
      const text = 'I am a farmer living in Andhra Pradesh. I have 2.5 acres of land and my family income is 1.5 lakhs per year.';
      const extracted = RagService.extractProfileFromText(text);

      expect(extracted.state).toBe('Andhra Pradesh');
      expect(extracted.occupation).toBe('farmer');
      expect(extracted.landOwnershipAcres).toBe(2.5);
      expect(extracted.annualIncomeINR).toBe(150000);
    });

    it('extracts demographics from Telugu vernacular text', () => {
      const teluguText = 'నేను ఆంధ్రప్రదేశ్ లో ఒక చిన్న రైతు. నాకు 3 ఎకరాలు పొలం ఉంది.';
      const extracted = RagService.extractProfileFromText(teluguText);

      expect(extracted.state).toBe('Andhra Pradesh');
      expect(extracted.occupation).toBe('farmer');
      expect(extracted.landOwnershipAcres).toBe(3);
    });

    it('ranks schemes using lexical keyword scoring and category synonyms', async () => {
      const agriScheme = await Scheme.create({
        schemeId: 'TEST-KISAN-01',
        name: { en: 'PM Kisan Samman Nidhi', hi: 'पीएम किसान', te: 'పీఎం కిసాన్' },
        shortDescription: { en: 'Income support for small and marginal farmers', hi: 'किसानों के लिए सहायता', te: 'రైతులకు ఆర్థిక సహాయం' },
        level: 'Central',
        state: 'All',
        department: 'Ministry of Agriculture',
        category: 'Agriculture and Farmers',
        targetBeneficiaries: ['Small Farmers', 'Marginal Farmers'],
        benefitType: 'Direct Benefit Transfer',
        financialBenefitDetails: { en: 'Rs. 6000 per year', hi: '6000 प्रति वर्ष', te: 'సంవత్సరానికి రూ. 6000' },
        requiredDocuments: ['Aadhaar', 'Land Records'],
        applicationMode: 'Online',
        applicationProcedure: { en: 'Apply via PM Kisan Portal', hi: 'पीएम किसान पोर्टल', te: 'పీఎం కిసాన్ పోర్టల్' },
        officialPortalUrl: 'https://pmkisan.gov.in',
        officialSourceUrl: 'https://pmkisan.gov.in',
        lastVerifiedDate: new Date(),
        verificationStatus: 'verified',
        version: 1,
        isActive: true,
        tags: ['farmer', 'kisan', 'agriculture', 'income support'],
      });

      const eduScheme = await Scheme.create({
        schemeId: 'TEST-SCHOLAR-01',
        name: { en: 'Post Matric Scholarship', hi: 'छात्रवृत्ति', te: 'స్కాలర్‌షిప్' },
        shortDescription: { en: 'Scholarships for students', hi: 'छात्रों के लिए', te: 'విద్యార్థులకు' },
        level: 'Central',
        state: 'All',
        department: 'Ministry of Education',
        category: 'Education and Scholarships',
        targetBeneficiaries: ['Students'],
        benefitType: 'Scholarship',
        financialBenefitDetails: { en: 'Full tuition fee reimbursement', hi: 'शुल्क प्रतिपूर्ति', te: 'ఫీజు రీయింబర్స్‌మెంట్' },
        requiredDocuments: ['Aadhaar', 'Marksheet'],
        applicationMode: 'Online',
        applicationProcedure: { en: 'Apply online', hi: 'ऑनलाइन आवेदन', te: 'ఆన్‌లైన్ దరఖాస్తు' },
        officialPortalUrl: 'https://scholarships.gov.in',
        officialSourceUrl: 'https://scholarships.gov.in',
        lastVerifiedDate: new Date(),
        verificationStatus: 'verified',
        version: 1,
        isActive: true,
        tags: ['education', 'student', 'scholarship'],
      });

      const results = await RagService.retrieveRelevantSchemes('I am a farmer looking for kisan crop assistance');

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].scheme.schemeId).toBe('TEST-KISAN-01');
    });

    it('generates a grounded response with statutory disclaimer in requested language', async () => {
      const retrieved = await RagService.retrieveRelevantSchemes('farmer schemes in AP');
      const grounded = await RagService.generateGroundedResponse(
        'farmer schemes in AP',
        { state: 'Andhra Pradesh', occupation: 'farmer', landOwnershipAcres: 2 },
        retrieved,
        'te' // Telugu
      );

      expect(grounded.language).toBe('te');
      expect(grounded.disclaimer).toContain('చట్టబద్ధమైన హెచ్చరిక');
      expect(grounded.reply).toBeDefined();
    });
  });
});

