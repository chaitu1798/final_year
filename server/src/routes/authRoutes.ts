import { Router, Response } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/authService';
import { validateBody } from '../middlewares/validation';
import { authenticate, AuthenticatedRequest } from '../middlewares/auth';
import { strictLimiter } from '../middlewares/rateLimiter';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  preferredLanguage: z.enum(['en', 'hi', 'te']).optional(),
  phoneNumber: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/register', strictLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const result = await AuthService.register(req.body);
    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', strictLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const result = await AuthService.login(req.body);
    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const user = await AuthService.getCurrentUser(req.user!.userId);
    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
});

export const authRoutes = router;

