import { Worker, Job } from 'bullmq';
import { db, scraperJobs, apps } from '../database';
import { eq } from 'drizzle-orm';
import { createScraper, StoreType } from '../scrapers';
import { logger, logScraper } from '../utils/logger';
import { config } from '../config';

interface ScraperJobData {
  jobId: string;
  store: StoreType;
  jobType: 'full_scrape' | 'top_apps' | 'category' | 'reviews';
  region: string;
  category?: string;
}

// Redis connection
const connection = {
  host: config.redis.url.includes('://') ? new URL(config.redis.url).hostname : 'localhost',
  port: config.redis.url.includes('://') ? parseInt(new URL(config.redis.url).port || '6379', 10) : 6379,
};

// Scraper worker
export const scraperWorker = new Worker<ScraperJobData>(
  'scraper',
  async (job: Job<ScraperJobData>) => {
    const { jobId, store, jobType, region, category } = job.data;

    logger.info('Processing scraper job', { jobId, store, jobType, region });

    try {
      // Update job status to running
      await db
        .update(scraperJobs)
        .set({
          status: 'running',
          startedAt: new Date(),
        })
        .where(eq(scraperJobs.id, jobId));

      // Create scraper instance
      const scraper = createScraper(store, region);

      let scrapedApps: any[] = [];

      // Execute scraping based on job type
      switch (jobType) {
        case 'top_apps':
          scrapedApps = await scraper.scrapeTopApps(category, 50);
          break;
        case 'category':
          if (!category) throw new Error('Category is required for category scrape');
          scrapedApps = await scraper.scrapeTopApps(category, 100);
          break;
        case 'full_scrape':
          // This would scrape all categories - implement based on requirements
          scrapedApps = await scraper.scrapeTopApps(undefined, 100);
          break;
        default:
          throw new Error(`Unknown job type: ${jobType}`);
      }

      // Save apps to database
      let savedCount = 0;
      let errorCount = 0;

      for (const appData of scrapedApps) {
        try {
          // Check if app exists
          const [existingApp] = await db
            .select()
            .from(apps)
            .where(eq(apps.storeId, appData.storeId))
            .limit(1);

          if (existingApp) {
            // Update existing app
            await db
              .update(apps)
              .set({
                ...appData,
                lastScrapedAt: new Date(),
              })
              .where(eq(apps.id, existingApp.id));
          } else {
            // Insert new app
            await db.insert(apps).values({
              ...appData,
              createdAt: new Date(),
              lastScrapedAt: new Date(),
            });
          }

          savedCount++;

          // Update progress
          await job.updateProgress(Math.round((savedCount / scrapedApps.length) * 100));
        } catch (error) {
          errorCount++;
          logger.error('Failed to save app', {
            appId: appData.storeId,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }

      // Update job as completed
      await db
        .update(scraperJobs)
        .set({
          status: 'completed',
          progress: 100,
          totalItems: scrapedApps.length,
          processedItems: savedCount,
          errorCount,
          completedAt: new Date(),
        })
        .where(eq(scraperJobs.id, jobId));

      logScraper(store, 'job_completed', {
        jobId,
        totalItems: scrapedApps.length,
        savedCount,
        errorCount,
      });

      return {
        success: true,
        totalItems: scrapedApps.length,
        savedCount,
        errorCount,
      };
    } catch (error) {
      // Update job as failed
      await db
        .update(scraperJobs)
        .set({
          status: 'failed',
          completedAt: new Date(),
          metadata: {
            error: error instanceof Error ? error.message : String(error),
          },
        })
        .where(eq(scraperJobs.id, jobId));

      logger.error('Scraper job failed', {
        jobId,
        error: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  },
  {
    connection,
    concurrency: config.worker.concurrency,
  }
);

// Worker event handlers
scraperWorker.on('completed', (job) => {
  logger.info('Scraper worker completed job', { jobId: job.id });
});

scraperWorker.on('failed', (job, err) => {
  logger.error('Scraper worker failed job', {
    jobId: job?.id,
    error: err.message,
  });
});

scraperWorker.on('error', (err) => {
  logger.error('Scraper worker error', { error: err.message });
});

