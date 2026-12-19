import { Types } from 'mongoose';
import nodemailer from 'nodemailer';
import cron from 'node-cron';
import { NotificationRecord, INotificationRecordDocument } from '../models/NotificationRecord';
import { ApplicationRecord } from '../models/ApplicationRecord';
import { User } from '../models/User';
import { config } from '../config/env';

export class NotificationService {
  private static transporter: nodemailer.Transporter | null = null;
  private static cronJob: cron.ScheduledTask | null = null;

  /**
   * Initializes email transporter
   */
  public static initMailer(): void {
    if (config.smtp.user && config.smtp.pass) {
      this.transporter = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.port === 465,
        auth: {
          user: config.smtp.user,
          pass: config.smtp.pass,
        },
      });
    } else {
      // Mock transporter for development/offline testing
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        auth: {
          user: 'mock_test_user@ethereal.email',
          pass: 'mock_password',
        },
      });
    }
  }

  /**
   * Sends an email notification to citizen
   */
  public static async sendEmail(to: string, subject: string, bodyText: string): Promise<boolean> {
    try {
      if (!this.transporter) {
        this.initMailer();
      }
      // Send without throwing in test/offline modes
      await this.transporter?.sendMail({
        from: '"YojanaSahayak Portal" <noreply@yojanasahayak.gov.in>',
        to,
        subject,
        text: bodyText,
      });
      return true;
    } catch {
      // Graceful fallback for offline environment
      return false;
    }
  }

  /**
   * Creates an in-app and optional email notification
   */
  public static async createNotification(data: {
    userId: string;
    title: string;
    message: string;
    type?: 'deadline_alert' | 'scheme_matched' | 'document_expiry' | 'application_status_update' | 'system';
    relatedSchemeId?: string;
    relatedApplicationId?: string;
    deliveryChannel?: 'in_app' | 'email' | 'both';
  }): Promise<INotificationRecordDocument> {
    const notification = new NotificationRecord({
      userId: new Types.ObjectId(data.userId),
      title: data.title,
      message: data.message,
      type: data.type || 'system',
      relatedSchemeId: data.relatedSchemeId ? new Types.ObjectId(data.relatedSchemeId) : undefined,
      relatedApplicationId: data.relatedApplicationId ? new Types.ObjectId(data.relatedApplicationId) : undefined,
      deliveryChannel: data.deliveryChannel || 'in_app',
      isRead: false,
    });

    if (data.deliveryChannel === 'email' || data.deliveryChannel === 'both') {
      const user = await User.findById(data.userId);
      if (user?.email) {
        const sent = await this.sendEmail(user.email, data.title, data.message);
        notification.emailDeliveryStatus = sent ? 'sent' : 'failed';
        if (sent) notification.sentAt = new Date();
      }
    }

    await notification.save();
    return notification;
  }

  /**
   * Scans applications with approaching deadlines and sends alert notifications
   */
  public static async checkUpcomingDeadlines(): Promise<number> {
    const now = new Date();
    const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const approachingApps = await ApplicationRecord.find({
      deadlineDate: { $gte: now, $lte: sevenDaysFromNow },
      status: { $in: ['draft', 'submitted', 'under_review'] },
    }).populate('schemeId');

    let alertsGenerated = 0;

    for (const app of approachingApps) {
      const daysLeft = Math.ceil((app.deadlineDate!.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      // Check if an alert was already issued today
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const existingAlert = await NotificationRecord.findOne({
        relatedApplicationId: app._id,
        type: 'deadline_alert',
        createdAt: { $gte: todayStart },
      });

      if (!existingAlert) {
        const schemeName = (app.schemeId as any)?.name?.en || 'Government Scheme';
        await this.createNotification({
          userId: app.userId.toString(),
          title: `Application Deadline Alert: ${daysLeft} days remaining`,
          message: `Your application for ${schemeName} (Ref: ${app.applicationReferenceNumber}) has an upcoming deadline on ${app.deadlineDate!.toLocaleDateString()}. Please ensure all required documents are submitted.`,
          type: 'deadline_alert',
          relatedSchemeId: (app.schemeId as any)?._id?.toString(),
          relatedApplicationId: app._id.toString(),
          deliveryChannel: 'both',
        });
        alertsGenerated++;
      }
    }

    return alertsGenerated;
  }

  /**
   * Initializes background cron scheduler to scan deadlines daily
   */
  public static startDeadlineScheduler(): void {
    if (this.cronJob) return;

    // Run every day at 08:00 AM
    this.cronJob = cron.schedule('0 8 * * *', async () => {
      try {
        await this.checkUpcomingDeadlines();
      } catch (err) {
        console.error('Error running daily deadline check:', err);
      }
    });
  }

  /**
   * Lists citizen notifications
   */
  public static async getUserNotifications(userId: string): Promise<{
    notifications: INotificationRecordDocument[];
    unreadCount: number;
  }> {
    const notifications = await NotificationRecord.find({
      userId: new Types.ObjectId(userId),
    })
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await NotificationRecord.countDocuments({
      userId: new Types.ObjectId(userId),
      isRead: false,
    });

    return { notifications, unreadCount };
  }

  /**
   * Marks single notification as read
   */
  public static async markAsRead(userId: string, notificationId: string): Promise<boolean> {
    const res = await NotificationRecord.updateOne(
      { _id: new Types.ObjectId(notificationId), userId: new Types.ObjectId(userId) },
      { $set: { isRead: true } }
    );
    return res.modifiedCount > 0;
  }

  /**
   * Marks all citizen notifications as read
   */
  public static async markAllAsRead(userId: string): Promise<number> {
    const res = await NotificationRecord.updateMany(
      { userId: new Types.ObjectId(userId), isRead: false },
      { $set: { isRead: true } }
    );
    return res.modifiedCount;
  }
}

