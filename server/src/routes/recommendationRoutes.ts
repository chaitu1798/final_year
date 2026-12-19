import { Router, Response } from 'express';
import { authenticate, optionalAuthenticate, AuthenticatedRequest } from '../middlewares/auth';
import { CitizenProfile } from '../models/CitizenProfile';
import { RecommendationService } from '../services/recommendationService';

const router = Router();

// GET /api/v1/recommendations (For logged-in citizen)
router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const profile = await CitizenProfile.findOne({ userId: req.user!.userId });
    if (!profile) {
      res.status(404).json({ success: false, message: 'Profile not found. Please complete profile.' });
      return;
    }

    const { category, state, limit } = req.query;

    const recommendations = await RecommendationService.getRecommendations(
      profile.toObject(),
      {
        category: category as string,
        state: state as string,
        limit: limit ? parseInt(limit as string, 10) : 20,
      }
    );

    res.status(200).json({
      success: true,
      total: recommendations.length,
      recommendations,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/recommendations/generate (Ad-hoc profile)
router.post('/generate', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const { profile, category, state, limit, includeIneligible } = req.body;
    if (!profile) {
      res.status(400).json({ success: false, message: 'Please provide a profile object.' });
      return;
    }

    const recommendations = await RecommendationService.getRecommendations(
      profile,
      {
        category,
        state,
        includeIneligible,
        limit: limit ? Number(limit) : 20,
      }
    );

    res.status(200).json({
      success: true,
      total: recommendations.length,
      recommendations,
    });
  } catch (err) {
    next(err);
  }
});

export const recommendationRoutes = router;

