import { Types } from 'mongoose';
import { ApplicationRecord, IApplicationRecordDocument } from '../models/ApplicationRecord';
import { Scheme } from '../models/Scheme';
import { NotificationRecord } from '../models/NotificationRecord';
import { ApplicationStatus } from '../types';

export class ApplicationService {
  /**
   * Tracks a new scheme application
   */
  public static async createApplication(
    userId: string,
    schemeId: string,
    applicationReferenceNumber: string,
    status: ApplicationStatus = 'submitted',
    appliedThrough = 'Online Official Portal',
    deadlineDate?: Date,
    notes?: string
  ): Promise<IApplicationRecordDocument> {
    const scheme = await Scheme.findById(schemeId);
    if (!scheme) {
      throw new Error('Scheme not found');
    }

    const application = new ApplicationRecord({
      userId: new Types.ObjectId(userId),
      schemeId: scheme._id,
      applicationReferenceNumber,
      submissionDate: new Date(),
      status,
      statusHistory: [
        {
          status,
          timestamp: new Date(),
          note: notes || 'Application registered in tracking system',
        },
      ],
      deadlineDate,
      appliedThrough,
      notes,
    });

    await application.save();

    // Create confirmation in-app notification
    const notification = new NotificationRecord({
      userId: new Types.ObjectId(userId),
      title: `Application Tracked: ${scheme.name.en}`,
      message: `Your application (Ref: ${applicationReferenceNumber}) for ${scheme.name.en} is now being tracked. Status: ${status.toUpperCase()}.`,
      type: 'application_status_update',
      relatedSchemeId: scheme._id,
      relatedApplicationId: application._id,
      deliveryChannel: 'in_app',
    });
    await notification.save();

    return application;
  }

  /**
   * Retrieves all tracked applications for a citizen
   */
  public static async getUserApplications(userId: string): Promise<any[]> {
    return ApplicationRecord.find({ userId: new Types.ObjectId(userId) })
      .populate('schemeId', 'schemeId name slug category level officialPortalUrl')
      .sort({ submissionDate: -1 });
  }

  /**
   * Retrieves a single application with timeline
   */
  public static async getApplicationById(
    userId: string,
    applicationId: string
  ): Promise<any> {
    return ApplicationRecord.findOne({
      _id: new Types.ObjectId(applicationId),
      userId: new Types.ObjectId(userId),
    }).populate('schemeId');
  }

  /**
   * Transitions application lifecycle status with audit history
   */
  public static async updateApplicationStatus(
    userId: string,
    applicationId: string,
    newStatus: ApplicationStatus,
    note?: string
  ): Promise<IApplicationRecordDocument> {
    const app = await ApplicationRecord.findOne({
      _id: new Types.ObjectId(applicationId),
      userId: new Types.ObjectId(userId),
    }).populate('schemeId');

    if (!app) {
      throw new Error('Application record not found');
    }

    app.status = newStatus;
    app.statusHistory.push({
      status: newStatus,
      timestamp: new Date(),
      note: note || `Status updated to ${newStatus}`,
    });

    await app.save();

    // Notify citizen about status update
    const schemeName = (app.schemeId as any)?.name?.en || 'Government Scheme';
    const notification = new NotificationRecord({
      userId: new Types.ObjectId(userId),
      title: `Application Status Changed: ${newStatus.toUpperCase()}`,
      message: `Your application (Ref: ${app.applicationReferenceNumber}) for ${schemeName} has been updated to "${newStatus.replace('_', ' ').toUpperCase()}".`,
      type: 'application_status_update',
      relatedSchemeId: (app.schemeId as any)?._id,
      relatedApplicationId: app._id,
      deliveryChannel: 'in_app',
    });
    await notification.save();

    return app;
  }

  /**
   * Removes an application record
   */
  public static async deleteApplication(userId: string, applicationId: string): Promise<boolean> {
    const res = await ApplicationRecord.deleteOne({
      _id: new Types.ObjectId(applicationId),
      userId: new Types.ObjectId(userId),
    });
    return (res.deletedCount || 0) > 0;
  }
}

