import { Router, Response } from 'express';
import { authenticate, AuthenticatedRequest } from '../middlewares/auth';
import { NotificationService } from '../services/notificationService';

export const notificationRoutes = Router();

/**
 * GET /api/v1/notifications
 * Get user notifications and unread counter
 */
notificationRoutes.get('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const data = await NotificationService.getUserNotifications(req.user!.userId);
    res.status(200).json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch notifications' });
  }
});

/**
 * PATCH /api/v1/notifications/:id/read
 * Mark single notification as read
 */
notificationRoutes.patch('/:id/read', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const success = await NotificationService.markAsRead(req.user!.userId, req.params.id);
    if (!success) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }
    res.status(200).json({ message: 'Notification marked as read' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update notification' });
  }
});

/**
 * PATCH /api/v1/notifications/read-all
 * Mark all user notifications as read
 */
notificationRoutes.patch('/read-all', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const count = await NotificationService.markAllAsRead(req.user!.userId);
    res.status(200).json({ message: 'All notifications marked as read', count });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to mark all as read' });
  }
});

/**
 * POST /api/v1/notifications/trigger-deadline-check (Admin / Testing trigger)
 */
notificationRoutes.post('/trigger-deadline-check', authenticate, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const count = await NotificationService.checkUpcomingDeadlines();
    res.status(200).json({ message: 'Deadline check completed', alertsGenerated: count });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Deadline check failed' });
  }
});
