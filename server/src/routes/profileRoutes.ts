import { Router, Response } from 'express';
import { z } from 'zod';
import { ProfileService } from '../services/profileService';
import { validateBody } from '../middlewares/validation';
import { authenticate, AuthenticatedRequest } from '../middlewares/auth';

const router = Router();

const profileUpdateSchema = z.object({
  age: z.number().min(0).max(120).optional(),
  gender: z.enum(['male', 'female', 'transgender', 'other']).optional(),
  casteCategory: z.enum(['General', 'OBC', 'SC', 'ST', 'EWS']).optional(),
  maritalStatus: z.enum(['single', 'married', 'widowed', 'divorced']).optional(),
  isPhysicallyDisabled: z.boolean().optional(),
  disabilityPercentage: z.number().min(0).max(100).optional(),
  state: z.string().optional(),
  district: z.string().optional(),
  residenceArea: z.enum(['rural', 'urban']).optional(),
  occupation: z.string().optional(),
  annualIncomeINR: z.number().min(0).optional(),
  isBPLCardHolder: z.boolean().optional(),
  rationCardType: z.enum(['AAY', 'BPL', 'APL', 'None']).optional(),
  isIncomeTaxPayer: z.boolean().optional(),
  isFarmer: z.boolean().optional(),
  landOwnershipAcres: z.number().min(0).optional(),
  isTenantFarmer: z.boolean().optional(),
  educationLevel: z.enum(['illiterate', 'primary', 'secondary', 'higher_secondary', 'graduate', 'post_graduate']).optional(),
  isCurrentlyEnrolledStudent: z.boolean().optional(),
  familySize: z.number().min(1).optional(),
  hasGirlChild: z.boolean().optional(),
  girlChildAge: z.number().optional(),
  dependents: z.array(
    z.object({
      relation: z.enum(['child', 'spouse', 'parent']),
      age: z.number().min(0),
      gender: z.enum(['male', 'female']),
      educationStage: z.string().optional(),
    })
  ).optional(),
});

router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const profile = await ProfileService.getProfileByUserId(req.user!.userId);
    res.status(200).json({
      success: true,
      data: { profile },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/', authenticate, validateBody(profileUpdateSchema), async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const updated = await ProfileService.updateProfile(req.user!.userId, req.body);
    res.status(200).json({
      success: true,
      message: 'Citizen profile updated successfully',
      data: { profile: updated },
    });
  } catch (err) {
    next(err);
  }
});

export const profileRoutes = router;

