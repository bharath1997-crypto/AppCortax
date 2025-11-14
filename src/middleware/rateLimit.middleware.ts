import rateLimit from 'express-rate-limit';
import { RateLimitError } from './error.middleware';
import { config } from '../config';

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    success: false,
    error: {
      message: 'Too many requests, please try again later',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path.includes('/health'),
  handler: (req, res) => {
    throw new RateLimitError('Too many requests, please try again later');
  },
});

// Stricter rate limit for scraper endpoints
export const scraperLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 requests per minute
  message: {
    success: false,
    error: {
      message: 'Too many scraper requests, please try again later',
      code: 'SCRAPER_RATE_LIMIT',
    },
  },
});

// Rate limiter for search endpoints
export const searchLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 searches per minute
});


