import { Router, Request, Response } from 'express';
import { db, marketStats, apps } from '../database';
import { eq, desc, and, count, sql } from 'drizzle-orm';
import { asyncHandler, validateQuery } from '../middleware';
import { z } from 'zod';
import { logRequest } from '../utils/logger';

const router = Router();

// GET /api/v1/market/stats - Get market statistics
router.get(
  '/stats',
  validateQuery(
    z.object({
      store: z.enum(['google_play', 'apple_store']).optional(),
      region: z.string().length(2).optional(),
      category: z.string().optional(),
      date: z.string().optional(),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    const { store, region, category, date } = req.query;

    let query = db.select().from(marketStats);

    const conditions = [];
    if (store) {
      conditions.push(eq(marketStats.store, store as string));
    }
    if (region) {
      conditions.push(eq(marketStats.region, region as string));
    }
    if (category) {
      conditions.push(eq(marketStats.category, category as string));
    }
    if (date) {
      conditions.push(sql`DATE(${marketStats.date}) = ${date}`);
    }

    query = query
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(marketStats.date))
      .limit(100);

    const results = await query;

    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, 200, responseTime, req.ip);

    res.json({
      success: true,
      data: {
        stats: results,
        count: results.length,
      },
      timestamp: new Date().toISOString(),
    });
  })
);

// GET /api/v1/market/categories - Get category statistics
router.get(
  '/categories',
  validateQuery(
    z.object({
      store: z.enum(['google_play', 'apple_store']).optional(),
      region: z.string().length(2).optional(),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    const { store, region } = req.query;

    let query = db
      .select({
        category: apps.category,
        totalApps: count(),
        avgRating: sql<number>`AVG(${apps.rating})`,
        totalReviews: sql<number>`SUM(${apps.reviewCount})`,
      })
      .from(apps)
      .groupBy(apps.category);

    const conditions = [];
    if (store) {
      conditions.push(eq(apps.store, store as string));
    }
    if (region) {
      conditions.push(eq(apps.region, region as string));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query;

    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, 200, responseTime, req.ip);

    res.json({
      success: true,
      data: {
        categories: results,
        count: results.length,
      },
      timestamp: new Date().toISOString(),
    });
  })
);

export default router;


