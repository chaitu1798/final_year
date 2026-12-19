import { Request, Response, NextFunction } from 'express';

interface RateLimitRecord {
  timestamps: number[];
}

/**
 * In-memory sliding-window rate limiter middleware.
 * Zero-dependency implementation adhering to lockfile immutability constraints.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message?: string;
}) {
  const ipStore = new Map<string, RateLimitRecord>();

  // Periodically clean stale records every 5 minutes
  setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of ipStore.entries()) {
      record.timestamps = record.timestamps.filter((ts) => now - ts < options.windowMs);
      if (record.timestamps.length === 0) {
        ipStore.delete(ip);
      }
    }
  }, 5 * 60 * 1000).unref(); // .unref() ensures it does not hold test runners open

  return (req: Request, res: Response, next: NextFunction): void => {
    // In test environment, allow bypassing unless specifically testing rate limiter
    if (process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit']) {
      return next();
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    const record = ipStore.get(ip) || { timestamps: [] };
    // Filter timestamps within window
    record.timestamps = record.timestamps.filter((ts) => now - ts < options.windowMs);

    if (record.timestamps.length >= options.maxRequests) {
      const resetTimeSeconds = Math.ceil((record.timestamps[0] + options.windowMs - now) / 1000);
      res.setHeader('Retry-After', resetTimeSeconds);
      res.status(429).json({
        success: false,
        message: options.message || 'Too many requests, please try again later.',
        retryAfterSeconds: resetTimeSeconds,
      });
      return;
    }

    record.timestamps.push(now);
    ipStore.set(ip, record);

    res.setHeader('RateLimit-Limit', options.maxRequests);
    res.setHeader('RateLimit-Remaining', Math.max(0, options.maxRequests - record.timestamps.length));

    next();
  };
}

export const standardLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 300,
  message: 'API rate limit exceeded. Please wait 15 minutes before making more requests.',
});

export const strictLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60,
  message: 'Heavy processing rate limit exceeded. Maximum 60 requests per minute.',
});

