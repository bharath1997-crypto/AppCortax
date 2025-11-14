import { Router, Request, Response } from 'express';
import { db, scraperJobs } from '../database';
import { eq, desc } from 'drizzle-orm';
import { asyncHandler, validate, scraperLimiter } from '../middleware';
import { z } from 'zod';
import { logRequest, logScraper } from '../utils/logger';
import { scraperQueue } from '../workers/queue';

const router = Router();

// Apply scraper rate limiter to all routes
router.use(scraperLimiter);

// Start scraping job schema
const startScraperSchema = z.object({
  store: z.enum(['google_play', 'apple_store']),
  jobType: z.enum(['full_scrape', 'top_apps', 'category', 'reviews']),
  region: z.string().length(2).optional(),
  category: z.string().optional(),
});

// POST /api/v1/scraper/start - Start scraping job
router.post(
  '/start',
  validate(startScraperSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    const { store, jobType, region, category } = req.body;

    // Create job record
    const [job] = await db
      .insert(scraperJobs)
      .values({
        store,
        jobType,
        region: region || 'US',
        status: 'pending',
        totalItems: 0,
        processedItems: 0,
        metadata: category ? { category } : undefined,
      })
      .returning();

    // Add to queue
    await scraperQueue.add(
      'scrape',
      {
        jobId: job.id,
        store,
        jobType,
        region: region || 'US',
        category,
      },
      {
        jobId: job.id,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      }
    );

    logScraper(store, 'job_created', { jobId: job.id, jobType });

    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, 201, responseTime, req.ip);

    res.status(201).json({
      success: true,
      message: 'Scraping job created successfully',
      data: job,
      timestamp: new Date().toISOString(),
    });
  })
);

// GET /api/v1/scraper/jobs - List scraping jobs
router.get(
  '/jobs',
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    const { status, store } = req.query;

    let query = db.select().from(scraperJobs).orderBy(desc(scraperJobs.createdAt));

    if (status) {
      query = query.where(eq(scraperJobs.status, status as string));
    }
    if (store) {
      query = query.where(eq(scraperJobs.store, store as string));
    }

    const results = await query.limit(100);

    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, 200, responseTime, req.ip);

    res.json({
      success: true,
      data: {
        jobs: results,
        count: results.length,
      },
      timestamp: new Date().toISOString(),
    });
  })
);

// GET /api/v1/scraper/jobs/:id - Get single job
router.get(
  '/jobs/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const startTime = Date.now();
    const { id } = req.params;

    const [job] = await db.select().from(scraperJobs).where(eq(scraperJobs.id, id)).limit(1);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Job not found',
          code: 'NOT_FOUND',
        },
      });
    }

    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, 200, responseTime, req.ip);

    res.json({
      success: true,
      data: job,
      timestamp: new Date().toISOString(),
    });
  })
);

export default router;


