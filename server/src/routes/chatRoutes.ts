import { Router, Request, Response } from 'express';
import { RagService } from '../services/ragService';
import { CitizenProfile } from '../models/CitizenProfile';
import { ChatSession } from '../models/ChatSession';
import { authenticate, AuthenticatedRequest } from '../middlewares/auth';
import { SupportedLanguage } from '../types';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';

export const chatRoutes = Router();

/**
 * Optional Auth helper to extract citizen userId & profile if logged in
 */
async function getOptionalAuthContext(req: Request): Promise<{ userId: string | null; profile: any | null }> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { userId: null, profile: null };
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded: any = jwt.verify(token, config.jwtSecret);
    if (decoded?.userId) {
      const profile = await CitizenProfile.findOne({ userId: decoded.userId }).lean();
      return { userId: decoded.userId, profile };
    }
  } catch {
    // Ignore invalid tokens for conversational guest queries
  }
  return { userId: null, profile: null };
}

/**
 * GET /api/v1/chat/history
 * Returns authenticated user's persisted MongoDB chat session
 */
chatRoutes.get('/history', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const session = await ChatSession.findOne({ userId: req.user!.userId }).lean();
    res.status(200).json({
      success: true,
      messages: session?.messages || [],
      extractedProfile: session?.extractedProfile || {},
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load chat history' });
  }
});

/**
 * DELETE /api/v1/chat/history
 * Clears authenticated user's MongoDB chat session
 */
chatRoutes.delete('/history', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    await ChatSession.deleteOne({ userId: req.user!.userId });
    res.status(200).json({ success: true, message: 'Chat history cleared' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to clear chat history' });
  }
});

/**
 * POST /api/v1/chat/message
 * Trilingual conversational hybrid RAG endpoint
 */
chatRoutes.post('/message', async (req: Request, res: Response): Promise<void> => {
  try {
    const { message, language = 'en', currentProfile = {} } = req.body;

    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Message text is required' });
      return;
    }

    const lang: SupportedLanguage = ['en', 'hi', 'te'].includes(language) ? language : 'en';

    // 1. Extract newly mentioned profile fields from the user message
    const extractedFields = RagService.extractProfileFromText(message);

    // 2. Combine with logged-in user profile or client session profile
    const { userId, profile: dbProfile } = await getOptionalAuthContext(req);
    const combinedProfile = {
      ...(dbProfile || {}),
      ...currentProfile,
      ...extractedFields,
    };

    // 3. Hybrid RAG retrieval (BM25 + Semantic + RRF)
    const relevantSchemes = await RagService.retrieveRelevantSchemes(message, 5);

    // 4. Generate grounded, empathetic, trilingual response
    const groundedResult = await RagService.generateGroundedResponse(
      message,
      extractedFields,
      relevantSchemes,
      lang,
      combinedProfile
    );

    // 5. Persist conversation turn to MongoDB ChatSession for authenticated users
    if (userId) {
      const now = new Date();
      await ChatSession.findOneAndUpdate(
        { userId },
        {
          $push: {
            messages: {
              $each: [
                { id: `${now.getTime()}-u`, role: 'user', content: message, timestamp: now },
                {
                  id: `${now.getTime()}-a`,
                  role: 'assistant',
                  content: groundedResult.reply,
                  schemes: groundedResult.relevantSchemes,
                  suggestedFollowUp: groundedResult.suggestedFollowUp,
                  timestamp: new Date(now.getTime() + 1),
                },
              ],
            },
          },
          $set: {
            extractedProfile: {
              ...(currentProfile || {}),
              ...(extractedFields || {}),
            },
          },
        },
        { upsert: true, new: true }
      );
    }

    res.status(200).json({
      success: true,
      data: groundedResult,
    });
  } catch (error: any) {
    res.status(500).json({
      error: error.message || 'Error processing conversational query',
    });
  }
});

/**
 * POST /api/v1/chat/extract-profile
 * Standalone endpoint to extract demographic fields from conversation text
 */
chatRoutes.post('/extract-profile', (req: Request, res: Response): void => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Text is required' });
      return;
    }

    const extracted = RagService.extractProfileFromText(text);
    res.status(200).json({ extractedProfile: extracted });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Profile extraction failed' });
  }
});

