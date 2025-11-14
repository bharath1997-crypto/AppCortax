import { Queue, Worker, QueueEvents } from 'bullmq';
import { config } from '../config';
import { logger, logWorker } from '../utils/logger';

// Redis connection for BullMQ
const connection = {
  host: config.redis.url.includes('://') ? new URL(config.redis.url).hostname : 'localhost',
  port: config.redis.url.includes('://') ? parseInt(new URL(config.redis.url).port || '6379', 10) : 6379,
};

// Scraper Queue
export const scraperQueue = new Queue('scraper', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      count: 100, // Keep last 100 completed jobs
    },
    removeOnFail: {
      count: 50, // Keep last 50 failed jobs
    },
  },
});

// Analytics Queue
export const analyticsQueue = new Queue('analytics', {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 3000,
    },
  },
});

// Queue Events for monitoring
const scraperQueueEvents = new QueueEvents('scraper', { connection });
const analyticsQueueEvents = new QueueEvents('analytics', { connection });

// Event handlers for scraper queue
scraperQueueEvents.on('completed', ({ jobId }) => {
  logWorker(jobId, 'completed');
});

scraperQueueEvents.on('failed', ({ jobId, failedReason }) => {
  logger.error('Scraper job failed', { jobId, reason: failedReason });
});

scraperQueueEvents.on('progress', ({ jobId, data }) => {
  logWorker(jobId, 'progress', { progress: data });
});

// Event handlers for analytics queue
analyticsQueueEvents.on('completed', ({ jobId }) => {
  logWorker(jobId, 'analytics_completed');
});

analyticsQueueEvents.on('failed', ({ jobId, failedReason }) => {
  logger.error('Analytics job failed', { jobId, reason: failedReason });
});

// Graceful shutdown
export async function closeQueues() {
  await scraperQueue.close();
  await analyticsQueue.close();
  await scraperQueueEvents.close();
  await analyticsQueueEvents.close();
  logger.info('All queues closed');
}

