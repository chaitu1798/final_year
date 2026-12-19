import { Router, Response } from 'express';
import { authenticate, AuthenticatedRequest } from '../middlewares/auth';
import { ApplicationService } from '../services/applicationService';
import { ApplicationStatus } from '../types';

export const applicationRoutes = Router();

/**
 * POST /api/v1/applications
 * Register a new scheme application for tracking
 */
applicationRoutes.post('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { schemeId, applicationReferenceNumber, status, appliedThrough, deadlineDate, notes } = req.body;

    if (!schemeId || !applicationReferenceNumber) {
      res.status(400).json({ error: 'Scheme ID and Application Reference Number are required' });
      return;
    }

    const application = await ApplicationService.createApplication(
      req.user!.userId,
      schemeId,
      applicationReferenceNumber,
      status || 'submitted',
      appliedThrough,
      deadlineDate ? new Date(deadlineDate) : undefined,
      notes
    );

    res.status(201).json({
      message: 'Application successfully registered for tracking',
      application,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to create application' });
  }
});

/**
 * GET /api/v1/applications
 * List all tracked applications for the authenticated citizen
 */
applicationRoutes.get('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const apps = await ApplicationService.getUserApplications(req.user!.userId);
    res.status(200).json({ applications: apps });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve applications' });
  }
});

/**
 * GET /api/v1/applications/:id
 * Retrieve details and milestone timeline for an application
 */
applicationRoutes.get('/:id', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const app = await ApplicationService.getApplicationById(req.user!.userId, req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }
    res.status(200).json({ application: app });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve application' });
  }
});

/**
 * PATCH /api/v1/applications/:id/status
 * Transition application to a new status stage
 */
applicationRoutes.patch('/:id/status', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { status, note } = req.body;
    const validStatuses: ApplicationStatus[] = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed'];

    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
      return;
    }

    const updated = await ApplicationService.updateApplicationStatus(
      req.user!.userId,
      req.params.id,
      status,
      note
    );

    res.status(200).json({
      message: 'Application status successfully updated',
      application: updated,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to update application status' });
  }
});

/**
 * DELETE /api/v1/applications/:id
 * Remove application from tracker
 */
applicationRoutes.delete('/:id', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const success = await ApplicationService.deleteApplication(req.user!.userId, req.params.id);
    if (!success) {
      res.status(404).json({ error: 'Application not found or delete failed' });
      return;
    }
    res.status(200).json({ message: 'Application successfully deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete application' });
  }
});
