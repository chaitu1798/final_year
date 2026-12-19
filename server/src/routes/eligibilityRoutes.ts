import { Router, Response } from 'express';
import { authenticate, optionalAuthenticate, AuthenticatedRequest } from '../middlewares/auth';
import { CitizenProfile } from '../models/CitizenProfile';
import { Scheme } from '../models/Scheme';
import { EligibilityRule } from '../models/EligibilityRule';
import { EvaluationHistory } from '../models/EvaluationHistory';
import { DeterministicEligibilityEngine } from '../services/eligibilityEngine';
import { SchemeMatchResult } from '../types';

const router = Router();

// GET /api/v1/eligibility (Run evaluation on logged-in user's profile)
router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const profile = await CitizenProfile.findOne({ userId: req.user!.userId });
    if (!profile) {
      res.status(404).json({ success: false, message: 'Citizen profile not found. Please complete profile setup.' });
      return;
    }

    const profileObj = profile.toObject();
    const results = await evaluateProfileAgainstCatalog(profileObj, req.user?.userId);

    res.status(200).json({
      success: true,
      profile: profileObj,
      ...results,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/eligibility/evaluate (Ad-hoc evaluation with custom profile payload)
router.post('/evaluate', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const customProfile = req.body || {};
    const results = await evaluateProfileAgainstCatalog(customProfile, req.user?.userId);

    res.status(200).json({
      success: true,
      profile: customProfile,
      ...results,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/eligibility/history (Past evaluations)
router.get('/history', authenticate, async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const history = await EvaluationHistory.find({ userId: req.user!.userId })
      .sort({ evaluatedAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      history,
    });
  } catch (err) {
    next(err);
  }
});

async function evaluateProfileAgainstCatalog(
  profile: Record<string, any>,
  userId?: string
) {
  const userState = profile.state || 'Andhra Pradesh';
  const query: any = { isActive: true };
  if (userState && userState !== 'All') {
    query.state = { $in: ['All', userState] };
  }

  const schemes = await Scheme.find(query);
  const schemeIds = schemes.map((s) => s._id);

  // Strictly approved rules only
  const rules = await EligibilityRule.find({
    schemeId: { $in: schemeIds },
    status: 'approved',
  });

  const rulesMap = new Map<string, any[]>();
  for (const r of rules) {
    const id = r.schemeId.toString();
    if (!rulesMap.has(id)) rulesMap.set(id, []);
    rulesMap.get(id)!.push(r);
  }

  const matches: SchemeMatchResult[] = [];
  const categorized = {
    eligible: [] as SchemeMatchResult[],
    potentiallyEligible: [] as SchemeMatchResult[],
    notEligible: [] as SchemeMatchResult[],
    requiresManualVerification: [] as SchemeMatchResult[],
    officialVerificationRequired: [] as SchemeMatchResult[],
    insufficientInfo: [] as SchemeMatchResult[],
  };

  for (const scheme of schemes) {
    const schemeRules = rulesMap.get(scheme._id.toString()) || [];
    const match = DeterministicEligibilityEngine.evaluateScheme(scheme, schemeRules, profile);
    matches.push(match);

    switch (match.verdict) {
      case 'ELIGIBLE':
        categorized.eligible.push(match);
        break;
      case 'OFFICIAL_VERIFICATION_REQUIRED':
        categorized.officialVerificationRequired.push(match);
        break;
      case 'POTENTIALLY_ELIGIBLE':
        categorized.potentiallyEligible.push(match);
        break;
      case 'NOT_ELIGIBLE':
        categorized.notEligible.push(match);
        break;
      case 'REQUIRES_MANUAL_VERIFICATION':
        categorized.requiresManualVerification.push(match);
        break;
      case 'INSUFFICIENT_INFO':
        categorized.insufficientInfo.push(match);
        break;
    }
  }

  // Sort eligible and potentially eligible by score
  categorized.eligible.sort((a, b) => b.totalScore - a.totalScore);
  categorized.officialVerificationRequired.sort((a, b) => b.totalScore - a.totalScore);
  categorized.potentiallyEligible.sort((a, b) => b.totalScore - a.totalScore);

  // Save to EvaluationHistory
  try {
    await EvaluationHistory.create({
      userId: userId || undefined,
      profileSnapshot: profile,
      resultsCount: {
        eligible: categorized.eligible.length,
        potentiallyEligible: categorized.potentiallyEligible.length,
        notEligible: categorized.notEligible.length,
        totalEvaluated: matches.length,
      },
      evaluatedSchemes: matches.map((m) => ({
        schemeId: m.schemeId,
        schemeName: m.name.en,
        verdict: m.verdict,
        reasons: m.conditionsSatisfied.concat(m.conditionsViolated),
        missingFields: m.missingFields,
      })),
    });
  } catch (histErr) {
    console.warn('[EvaluationHistory] Failed to record history', histErr);
  }

  return {
    summary: {
      totalEvaluated: matches.length,
      totalEligible: categorized.eligible.length,
      totalOfficialVerificationRequired: categorized.officialVerificationRequired.length,
      totalPotentiallyEligible: categorized.potentiallyEligible.length,
      totalNotEligible: categorized.notEligible.length,
      totalManualVerification: categorized.requiresManualVerification.length,
      totalInsufficientInfo: categorized.insufficientInfo.length,
    },
    results: categorized,
  };
}

export const eligibilityRoutes = router;

