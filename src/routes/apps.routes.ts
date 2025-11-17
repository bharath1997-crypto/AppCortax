import { Router, Request, Response } from 'express';
import { db, apps, appAnalytics } from '../database';
import { eq, and, desc, asc, count, sql, type AnyColumn } from 'drizzle-orm';
import { asyncHandler, NotFoundError, validateQuery, validateParams } from '../middleware';
import { z } from 'zod';
import { logRequest } from '../utils/logger';

const router = Router();

// Query validation schema
const listAppsQuerySchema = z.object({
  store: z.enum(['google_play', 'apple_store']).optional(),
  category: z.string().optional(),
  region: z.string().length(2).optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  sort: z.enum(['created_at', 'name', 'rating', 'review_count']).optional(),
  order: z.enum(['asc', 'desc']).optional(),
});

// UUID validation
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

// GET /api/v1/apps - List apps
router.get(
  '/',
  validateQuery(listAppsQuerySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    const {
      store,
      category,
      region,
      page = '1',
      limit = '20',
      sort = 'created_at',
      order = 'desc',
    } = req.query;

    // Build query
    let query = db.select().from(apps);

    // Apply filters
    const conditions = [];
    if (store) {
      conditions.push(eq(apps.store, store as string));
    }
    if (category) {
      conditions.push(eq(apps.category, category as string));
    }
    if (region) {
      conditions.push(eq(apps.region, region as string));
    }

    // Count total
    const countQuery = await db
      .select({ count: count() })
      .from(apps)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    const total = Number(countQuery[0]?.count || 0);

    // Apply pagination
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const offset = (pageNum - 1) * limitNum;

    // Apply sorting (map query keys to actual column refs)
    const sortMap: Record<string, AnyColumn> = {
      created_at: apps.createdAt,
      name: apps.name,
      rating: apps.rating,
      review_count: apps.reviewCount,
    };
    const sortKey = typeof sort === 'string' ? sort : 'created_at';
    const sortColumn = sortMap[sortKey] || apps.createdAt;
    const orderByClause = order === 'asc' ? asc(sortColumn) : desc(sortColumn);
    query = query.where(conditions.length > 0 ? and(...conditions) : undefined);
    query = query.orderBy(orderByClause).limit(limitNum).offset(offset);

    // Execute
    const results = await query;

    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, 200, responseTime, req.ip);

    res.json({
      success: true,
      data: {
        apps: results,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
      filters: { store, category, region },
      timestamp: new Date().toISOString(),
    });
  })
);

// GET /api/v1/apps/:id - Get single app
router.get(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    const { id } = req.params;

    // Validate UUID
    if (!isValidUUID(id)) {
      throw new NotFoundError('App', id);
    }

    // Query with analytics
    const result = await db
      .select({
        app: apps,
        analytics: appAnalytics,
      })
      .from(apps)
      .leftJoin(appAnalytics, eq(apps.id, appAnalytics.appId))
      .where(eq(apps.id, id))
      .limit(1);

    if (!result.length || !result[0].app) {
      throw new NotFoundError('App', id);
    }

    const { app, analytics } = result[0];

    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, 200, responseTime, req.ip);

    res.json({
      success: true,
      data: {
        ...app,
        analytics: analytics || null,
      },
      timestamp: new Date().toISOString(),
    });
  })
);

// GET /api/v1/apps/search - Search apps
router.get(
  '/search',
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    const { q, store, category, limit = '20' } = req.query;

    if (!q || typeof q !== 'string') {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Search query is required',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    // Build search query
    let query = db.select().from(apps);

    const conditions = [
      sql`to_tsvector('english', ${apps.name}) @@ plainto_tsquery('english', ${q})`,
    ];

    if (store) {
      conditions.push(eq(apps.store, store as string));
    }
    if (category) {
      conditions.push(eq(apps.category, category as string));
    }

    query = query.where(and(...conditions)).limit(parseInt(limit as string, 10));

    const results = await query;

    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, 200, responseTime, req.ip);

    res.json({
      success: true,
      data: {
        query: q,
        results,
        count: results.length,
      },
      timestamp: new Date().toISOString(),
    });
  })
);

export default router;


