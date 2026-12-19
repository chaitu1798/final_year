import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import { standardLimiter, strictLimiter } from './middlewares/rateLimiter';
import { authRoutes } from './routes/authRoutes';
import { profileRoutes } from './routes/profileRoutes';
import { schemeRoutes } from './routes/schemeRoutes';
import { eligibilityRoutes } from './routes/eligibilityRoutes';
import { recommendationRoutes } from './routes/recommendationRoutes';
import { adminRoutes } from './routes/adminRoutes';
import { vaultRoutes } from './routes/vaultRoutes';
import { chatRoutes } from './routes/chatRoutes';
import { applicationRoutes } from './routes/applicationRoutes';
import { notificationRoutes } from './routes/notificationRoutes';
import { savedSchemeRoutes } from './routes/savedSchemeRoutes';

export const app = express();

// Security and utility middlewares
app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
);
app.use(standardLimiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health Check
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'AI-Powered Government Scheme Eligibility Assistant API',
    version: '1.0.0',
    phase: 'Verified Production Build: Phases 0 through 5 Complete',
  });
});

// Primary API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/profile', profileRoutes);
app.use('/api/v1/schemes', schemeRoutes);
app.use('/api/v1/eligibility', eligibilityRoutes);
app.use('/api/v1/recommendations', recommendationRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/vault', strictLimiter, vaultRoutes);
app.use('/api/v1/chat', strictLimiter, chatRoutes);
app.use('/api/v1/applications', applicationRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/saved-schemes', savedSchemeRoutes);

// Global Error Handler
app.use(errorHandler);
