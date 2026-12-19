import { Router, Response } from 'express';
import { Types } from 'mongoose';
import { authenticate, AuthenticatedRequest } from '../middlewares/auth';
import { SavedScheme } from '../models/SavedScheme';
import { Scheme } from '../models/Scheme';

export const savedSchemeRoutes = Router();

/**
 * POST /api/v1/saved-schemes/:schemeId
 * Save/bookmark a scheme
 */
savedSchemeRoutes.post('/:schemeId', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { schemeId } = req.params;
    const scheme = await Scheme.findById(schemeId);
    if (!scheme) {
      res.status(404).json({ error: 'Scheme not found' });
      return;
    }

    const saved = await SavedScheme.findOneAndUpdate(
      { userId: new Types.ObjectId(req.user!.userId), schemeId: scheme._id },
      { $setOnInsert: { savedAt: new Date() } },
      { upsert: true, new: true }
    );

    res.status(200).json({ message: 'Scheme saved successfully', savedScheme: saved });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to save scheme' });
  }
});

/**
 * GET /api/v1/saved-schemes
 * Get all bookmarked schemes with scheme data
 */
savedSchemeRoutes.get('/', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const saved = await SavedScheme.find({ userId: new Types.ObjectId(req.user!.userId) })
      .populate('schemeId')
      .sort({ savedAt: -1 });

    res.status(200).json({
      savedSchemes: saved.filter((s) => s.schemeId !== null),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch saved schemes' });
  }
});

/**
 * GET /api/v1/saved-schemes/ids
 * Fast retrieval of bookmarked scheme IDs for UI heart icons
 */
savedSchemeRoutes.get('/ids', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const saved = await SavedScheme.find({ userId: new Types.ObjectId(req.user!.userId) }).select('schemeId');
    const ids = saved.map((s) => s.schemeId.toString());
    res.status(200).json({ savedSchemeIds: ids });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch saved IDs' });
  }
});

/**
 * DELETE /api/v1/saved-schemes/:schemeId
 * Remove a scheme from bookmarks
 */
savedSchemeRoutes.delete('/:schemeId', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { schemeId } = req.params;
    await SavedScheme.deleteOne({
      userId: new Types.ObjectId(req.user!.userId),
      schemeId: new Types.ObjectId(schemeId),
    });

    res.status(200).json({ message: 'Scheme removed from saved list' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to remove saved scheme' });
  }
});
