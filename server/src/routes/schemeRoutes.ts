import { Router, Request, Response } from 'express';
import { Scheme } from '../models/Scheme';
import { EligibilityRule } from '../models/EligibilityRule';

const router = Router();

// GET /api/v1/schemes/categories
router.get('/categories', async (_req: Request, res: Response, next) => {
  try {
    const categories = await Scheme.distinct('category', { isActive: true });
    res.status(200).json({
      success: true,
      categories: categories.sort(),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/schemes/state/:state
router.get('/state/:state', async (req: Request, res: Response, next) => {
  try {
    const { state } = req.params;
    const schemes = await Scheme.find({
      isActive: true,
      state: { $in: ['All', state] },
    }).sort({ level: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      total: schemes.length,
      schemes,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/schemes/compare
router.post('/compare', async (req: Request, res: Response, next) => {
  try {
    const { schemeIds } = req.body;
    if (!Array.isArray(schemeIds) || schemeIds.length === 0) {
      res.status(400).json({ success: false, message: 'Please provide an array of schemeIds to compare.' });
      return;
    }

    const schemes = await Scheme.find({
      $or: [
        { schemeId: { $in: schemeIds } },
        { _id: { $in: schemeIds.filter((id: string) => id.match(/^[0-9a-fA-F]{24}$/)) } },
      ],
      isActive: true,
    });

    const schemeMongoIds = schemes.map((s) => s._id);
    const rules = await EligibilityRule.find({
      schemeId: { $in: schemeMongoIds },
      status: 'approved',
    });

    const schemesWithRules = schemes.map((s) => {
      const schemeRules = rules.filter((r) => r.schemeId.toString() === s._id.toString());
      return {
        ...s.toObject(),
        approvedRules: schemeRules,
      };
    });

    res.status(200).json({
      success: true,
      comparison: schemesWithRules,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/schemes (List with filtering, search, pagination)
router.get('/', async (req: Request, res: Response, next) => {
  try {
    const { state, category, level, search, status, page = '1', limit = '50' } = req.query;
    const filter: any = { isActive: true };

    if (status && status !== 'All') {
      filter.status = status;
    }

    if (state && state !== 'All') {
      filter.state = { $in: ['All', state] };
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (level && level !== 'All') {
      filter.level = level;
    }

    if (search && typeof search === 'string' && search.trim().length > 0) {
      const s = search.trim().slice(0, 100);
      const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { schemeId: regex },
        { 'name.en': regex },
        { 'name.hi': regex },
        { 'name.te': regex },
        { 'shortDescription.en': regex },
        { department: regex },
        { tags: { $in: [regex] } },
      ];
    }

    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const [total, schemes] = await Promise.all([
      Scheme.countDocuments(filter),
      Scheme.find(filter).sort({ state: 1, level: 1, createdAt: -1 }).skip(skip).limit(limitNum),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      schemes,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/schemes/:idOrSlug
router.get('/:idOrSlug', async (req: Request, res: Response, next) => {
  try {
    const { idOrSlug } = req.params;
    let scheme = await Scheme.findOne({ schemeId: idOrSlug });
    if (!scheme && idOrSlug.match(/^[0-9a-fA-F]{24}$/)) {
      scheme = await Scheme.findById(idOrSlug);
    }

    if (!scheme) {
      res.status(404).json({ success: false, message: 'Scheme not found.' });
      return;
    }

    const rules = await EligibilityRule.find({ schemeId: scheme._id });

    res.status(200).json({
      success: true,
      scheme,
      rules,
    });
  } catch (err) {
    next(err);
  }
});

export const schemeRoutes = router;

