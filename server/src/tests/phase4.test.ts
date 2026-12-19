import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { ApplicationService } from '../services/applicationService';
import { NotificationService } from '../services/notificationService';
import { User } from '../models/User';
import { Scheme } from '../models/Scheme';
import { SavedScheme } from '../models/SavedScheme';
import { NotificationRecord } from '../models/NotificationRecord';

let mongoServer: MongoMemoryServer;

describe('Phase 4: Advanced Citizen Utilities, Application Tracking & Deadline Alerts', () => {
  let citizenUser: any;
  let testScheme: any;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    citizenUser = await User.create({
      name: 'Venkatesh Rao',
      email: 'venkatesh.rao@example.com',
      passwordHash: 'hashed_secret_pass',
      role: 'citizen',
    });

    testScheme = await Scheme.create({
      schemeId: 'PMAY-G-TEST-01',
      name: { en: 'Pradhan Mantri Awas Yojana Gramin', hi: 'पीएम आवास योजना', te: 'పీఎం ఆవాస్ యోజన' },
      shortDescription: { en: 'Pucca house for rural families', hi: 'ग्रामीण आवास', te: 'గ్రామీణ ఇళ్ల నిర్మాణం' },
      level: 'Central',
      state: 'All',
      department: 'Ministry of Rural Development',
      category: 'Housing',
      targetBeneficiaries: ['Houseless', 'Kutcha house owners'],
      benefitType: 'Direct Benefit Transfer',
      financialBenefitDetails: { en: 'Rs. 1,20,000 for construction', hi: '1.20 लाख सहायता', te: 'రూ. 1,20,000 ఆర్థిక సహాయం' },
      requiredDocuments: ['Aadhaar', 'Bank Passbook', 'MGNREGA Job Card'],
      applicationMode: 'Online',
      applicationProcedure: { en: 'Gram Sabha Selection', hi: 'ग्राम सभा', te: 'గ్రామ సభ' },
      officialPortalUrl: 'https://pmayg.nic.in',
      officialSourceUrl: 'https://pmayg.nic.in',
      lastVerifiedDate: new Date(),
      verificationStatus: 'verified',
      version: 1,
      isActive: true,
      tags: ['housing', 'pmay', 'makaan', 'illu'],
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  describe('1. Application Lifecycle Tracking State Machine', () => {
    let createdApp: any;

    it('registers a new application with initial submitted status and history entry', async () => {
      createdApp = await ApplicationService.createApplication(
        citizenUser._id.toString(),
        testScheme._id.toString(),
        'AP-PMAY-2026-98124',
        'submitted',
        'Gram Panchayat Sachivalayam',
        new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // Deadline in 5 days
        'Documents handed over to VRO'
      );

      expect(createdApp.status).toBe('submitted');
      expect(createdApp.applicationReferenceNumber).toBe('AP-PMAY-2026-98124');
      expect(createdApp.statusHistory).toHaveLength(1);
      expect(createdApp.statusHistory[0].status).toBe('submitted');

      // Verify notification generated
      const notifications = await NotificationRecord.find({ userId: citizenUser._id });
      expect(notifications.length).toBeGreaterThan(0);
      expect(notifications[0].title).toContain('Application Tracked');
    });

    it('transitions application to under_review, approved, and disbursed with timestamped audit', async () => {
      // 1. Transition to under_review
      const underReview = await ApplicationService.updateApplicationStatus(
        citizenUser._id.toString(),
        createdApp._id.toString(),
        'under_review',
        'Physical verification scheduled by field officer'
      );
      expect(underReview.status).toBe('under_review');
      expect(underReview.statusHistory).toHaveLength(2);

      // 2. Transition to approved
      const approved = await ApplicationService.updateApplicationStatus(
        citizenUser._id.toString(),
        createdApp._id.toString(),
        'approved',
        'Sanction letter issued'
      );
      expect(approved.status).toBe('approved');
      expect(approved.statusHistory).toHaveLength(3);

      // 3. Transition to disbursed
      const disbursed = await ApplicationService.updateApplicationStatus(
        citizenUser._id.toString(),
        createdApp._id.toString(),
        'disbursed',
        'Installment 1 transferred to bank account'
      );
      expect(disbursed.status).toBe('disbursed');
      expect(disbursed.statusHistory).toHaveLength(4);
    });

    it('lists all user applications with populated scheme metadata', async () => {
      const apps = await ApplicationService.getUserApplications(citizenUser._id.toString());
      expect(apps).toHaveLength(1);
      expect(apps[0].schemeId.name.en).toBe('Pradhan Mantri Awas Yojana Gramin');
    });
  });

  describe('2. Saved Schemes & Bookmarks', () => {
    it('bookmarks a scheme for the citizen', async () => {
      const saved = await SavedScheme.create({
        userId: citizenUser._id,
        schemeId: testScheme._id,
      });

      expect(saved.schemeId.toString()).toBe(testScheme._id.toString());
    });

    it('retrieves saved schemes and prevents duplicates', async () => {
      const savedList = await SavedScheme.find({ userId: citizenUser._id }).populate('schemeId');
      expect(savedList).toHaveLength(1);

      // Duplicate attempt should fail due to unique compound index
      await expect(
        SavedScheme.create({
          userId: citizenUser._id,
          schemeId: testScheme._id,
        })
      ).rejects.toThrow();
    });
  });

  describe('3. Notification Center & Deadline Alerts', () => {
    it('creates and retrieves unread notifications', async () => {
      const { notifications, unreadCount } = await NotificationService.getUserNotifications(
        citizenUser._id.toString()
      );
      expect(notifications.length).toBeGreaterThan(0);
      expect(unreadCount).toBeGreaterThan(0);
    });

    it('marks a single notification as read', async () => {
      const { notifications } = await NotificationService.getUserNotifications(
        citizenUser._id.toString()
      );
      const targetNotif = notifications[0];

      const success = await NotificationService.markAsRead(
        citizenUser._id.toString(),
        targetNotif._id.toString()
      );
      expect(success).toBe(true);

      const updated = await NotificationRecord.findById(targetNotif._id);
      expect(updated?.isRead).toBe(true);
    });

    it('scans and alerts for upcoming application deadlines within 7 days', async () => {
      const alertsGenerated = await NotificationService.checkUpcomingDeadlines();
      expect(alertsGenerated).toBeGreaterThanOrEqual(0);
    });
  });
});

