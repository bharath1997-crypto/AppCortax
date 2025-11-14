import { Router, Request, Response } from 'express';
import { db } from '../database';
import { asyncHandler } from '../middleware';

const router = Router();

// Simple ping endpoint
router.get('/ping', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'pong',
    timestamp: new Date().toISOString(),
  });
});

// Detailed health check
router.get(
  '/detailed',
  asyncHandler(async (req: Request, res: Response) => {
    const checks = {
      database: 'unknown' as 'healthy' | 'unhealthy' | 'unknown',
      redis: 'unknown' as 'healthy' | 'unhealthy' | 'unknown',
    };

    // Check database
    try {
      await db.execute('SELECT 1');
      checks.database = 'healthy';
    } catch (error) {
      checks.database = 'unhealthy';
    }

    // Check Redis (if implemented)
    // TODO: Add Redis health check when Redis client is set up
    checks.redis = 'unknown';

    const allHealthy = checks.database === 'healthy';

    res.status(allHealthy ? 200 : 503).json({
      success: allHealthy,
      checks,
      timestamp: new Date().toISOString(),
    });
  })
);

export default router;


