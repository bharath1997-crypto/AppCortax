import { Router, Request, Response } from 'express';
import { db } from '../database';
import { sql } from 'drizzle-orm';
import { asyncHandler } from '../middleware';
import { pluginManager } from '../plugins';
import { config } from '../config';
// Code health check - import dynamically to avoid loading issues
// import { CodeHealthChecker } from '../../scripts/health-check';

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
      plugins: {} as Record<string, { healthy: boolean; message?: string }>,
    };

    // Check database
    try {
      await db.execute(sql`SELECT 1`);
      checks.database = 'healthy';
    } catch (error) {
      checks.database = 'unhealthy';
    }

    // Check Redis (if implemented)
    // TODO: Add Redis health check when Redis client is set up
    checks.redis = 'unknown';

    // Check plugins health
    try {
      checks.plugins = await pluginManager.checkAllPluginsHealth();
    } catch (error) {
      // Plugin check failure shouldn't fail the entire health check
      checks.plugins = {};
    }

    const allHealthy = checks.database === 'healthy';

    res.status(allHealthy ? 200 : 503).json({
      success: allHealthy,
      checks,
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      environment: config.nodeEnv,
    });
  })
);

// Code health check endpoint
router.get(
  '/code',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      // Dynamic import to avoid loading issues
      const { CodeHealthChecker } = await import('../../scripts/health-check');
      const checker = new CodeHealthChecker();
      const summary = await checker.checkAllFiles();
      
      res.json({
        success: summary.errors === 0,
        summary: {
          total: summary.total,
          healthy: summary.healthy,
          warnings: summary.warnings,
          errors: summary.errors,
        },
        results: summary.results,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Health check failed',
          code: 'HEALTH_CHECK_ERROR',
        },
        timestamp: new Date().toISOString(),
      });
    }
  })
);

export default router;


