# 09 - Queue & Workers System

**Background Job Processing Architecture**

_Last updated: 2025-11-17_

---

## 🎯 Overview

**Purpose:** Execute long-running scraping jobs asynchronously without blocking API requests

**Technology:** BullMQ (Redis-backed job queue)

**Workers:**
- ✅ Scraper Worker (operational)
- 🎯 Analytics Worker (planned)

---

## 🏗️ Architecture

### Why BullMQ?

**Alternatives Considered:**
- **Agenda** (MongoDB-based) - Slower, less features
- **Bee-Queue** (Redis-based) - Simpler but limited
- **Kue** (Redis-based) - Unmaintained
- **RabbitMQ** - Overkill for our needs

**Why BullMQ Won:**
- ✅ Built on Redis (fast, reliable)
- ✅ Excellent TypeScript support
- ✅ Advanced features (retries, delays, priorities)
- ✅ Job progress tracking
- ✅ Automatic retries with exponential backoff
- ✅ Job events (completed, failed, progress)
- ✅ Dashboard available (Bull Board)
- ✅ Active maintenance
- ✅ Great documentation

---

## 📊 Queue Architecture

### Queue Setup

**File:** `src/workers/queue.ts`

```typescript
import { Queue, QueueEvents } from 'bullmq';

// Redis connection
const connection = {
  host: 'localhost',  // or from config
  port: 6379
};

// Scraper Queue
export const scraperQueue = new Queue('scraper', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000  // 2s, 4s, 8s
    },
    removeOnComplete: {
      count: 100  // Keep last 100 completed
    },
    removeOnFail: {
      count: 50   // Keep last 50 failed
    }
  }
});

// Analytics Queue (Future)
export const analyticsQueue = new Queue('analytics', {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 3000
    }
  }
});
```

### Queue Events

```typescript
import { QueueEvents } from 'bullmq';

const scraperQueueEvents = new QueueEvents('scraper', { connection });

// Job completed
scraperQueueEvents.on('completed', ({ jobId }) => {
  logger.info('Job completed', { jobId });
});

// Job failed
scraperQueueEvents.on('failed', ({ jobId, failedReason }) => {
  logger.error('Job failed', { jobId, reason: failedReason });
});

// Job progress
scraperQueueEvents.on('progress', ({ jobId, data }) => {
  logger.info('Job progress', { jobId, progress: data });
});
```

---

## 👷 Worker Architecture

### Worker Setup

**File:** `src/workers/scraper.worker.ts`

```typescript
import { Worker, Job } from 'bullmq';

interface ScraperJobData {
  jobId: string;
  store: StoreType;
  jobType: 'full_scrape' | 'top_apps' | 'category' | 'reviews';
  region: string;
  category?: string;
}

export const scraperWorker = new Worker<ScraperJobData>(
  'scraper',
  async (job: Job<ScraperJobData>) => {
    // Job processing logic
    const { jobId, store, jobType, region, category } = job.data;
    
    // Update database: status = 'running'
    await db.update(scraperJobs)
      .set({ status: 'running', startedAt: new Date() })
      .where(eq(scraperJobs.id, jobId));
    
    // Create scraper
    const scraper = createScraper(store, region);
    
    // Execute scraping
    let apps: AppData[] = [];
    switch (jobType) {
      case 'top_apps':
        apps = await scraper.scrapeTopApps(category, 50);
        break;
      case 'category':
        apps = await scraper.scrapeTopApps(category, 100);
        break;
      case 'full_scrape':
        apps = await scraper.scrapeTopApps(undefined, 100);
        break;
    }
    
    // Save to database
    let savedCount = 0;
    for (const appData of apps) {
      // Upsert logic
      const existing = await db.select()
        .from(apps)
        .where(eq(apps.storeId, appData.storeId))
        .limit(1);
      
      if (existing.length > 0) {
        await db.update(apps)
          .set({ ...appData, lastScrapedAt: new Date() })
          .where(eq(apps.id, existing[0].id));
      } else {
        await db.insert(apps).values(appData);
      }
      
      savedCount++;
      await job.updateProgress((savedCount / apps.length) * 100);
    }
    
    // Update database: status = 'completed'
    await db.update(scraperJobs)
      .set({
        status: 'completed',
        progress: 100,
        totalItems: apps.length,
        processedItems: savedCount,
        completedAt: new Date()
      })
      .where(eq(scraperJobs.id, jobId));
    
    return { success: true, savedCount };
  },
  {
    connection,
    concurrency: 5  // Process 5 jobs in parallel
  }
);
```

### Worker Events

```typescript
// Job completed successfully
scraperWorker.on('completed', (job) => {
  logger.info('Worker completed job', { jobId: job.id });
});

// Job failed
scraperWorker.on('failed', (job, err) => {
  logger.error('Worker failed job', { 
    jobId: job?.id, 
    error: err.message 
  });
});

// Worker error
scraperWorker.on('error', (err) => {
  logger.error('Worker error', { error: err.message });
});
```

---

## 🔄 Job Lifecycle

### Complete Flow

```
1. JOB CREATION (API)
   ├─ POST /api/v1/scraper/start
   ├─ Create scraper_jobs record (status: pending)
   └─ Add job to BullMQ queue
   
2. JOB QUEUED (Redis)
   ├─ Job stored in Redis
   ├─ Waiting for available worker
   └─ Job ID returned to client
   
3. JOB PICKED UP (Worker)
   ├─ Worker pulls job from queue
   ├─ Update status: running
   ├─ Set startedAt timestamp
   └─ Begin processing
   
4. JOB PROCESSING
   ├─ Create scraper instance
   ├─ Execute scraping logic
   ├─ Update progress (0-100%)
   ├─ Save data to database
   └─ Handle errors
   
5. JOB COMPLETION
   ├─ Update status: completed/failed
   ├─ Set completedAt timestamp
   ├─ Record totalItems, processedItems, errorCount
   └─ Emit completion event
   
6. JOB CLEANUP (BullMQ)
   ├─ If completed: Keep last 100
   ├─ If failed: Keep last 50
   └─ Remove older jobs
```

### State Transitions

```
pending → running → completed ✓
pending → running → failed ✗
pending → cancelled ⊗
running → cancelled ⊗
```

---

## 📈 Job Progress Tracking

### Progress Updates

```typescript
// In worker processing
for (let i = 0; i < apps.length; i++) {
  await processApp(apps[i]);
  
  // Update progress
  const progress = Math.round(((i + 1) / apps.length) * 100);
  await job.updateProgress(progress);
  
  // Also update database
  await db.update(scraperJobs)
    .set({ progress })
    .where(eq(scraperJobs.id, jobId));
}
```

### Client Polling

```typescript
// Client polls for progress
const checkProgress = async (jobId: string) => {
  const response = await fetch(`/api/v1/scraper/jobs/${jobId}`);
  const data = await response.json();
  
  console.log(`Progress: ${data.data.progress}%`);
  
  if (data.data.status === 'completed') {
    console.log('Job finished!');
  } else if (data.data.status === 'failed') {
    console.error('Job failed!');
  } else {
    // Poll again in 5 seconds
    setTimeout(() => checkProgress(jobId), 5000);
  }
};
```

---

## 🔁 Retry Logic

### Automatic Retries

```typescript
// Queue configuration
defaultJobOptions: {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2000
  }
}
```

**Retry Schedule:**
- Attempt 1: Immediate
- Attempt 2: Wait 2 seconds
- Attempt 3: Wait 4 seconds
- After 3 failures: Job marked as failed

### Manual Retry

```typescript
// Retry a failed job
const job = await scraperQueue.getJob(jobId);
if (job && job.failedReason) {
  await job.retry();
}
```

---

## ⚙️ Concurrency

### Worker Concurrency

```typescript
const scraperWorker = new Worker('scraper', processor, {
  connection,
  concurrency: 5  // Process 5 jobs simultaneously
});
```

**Concurrency Strategies:**

**Low Concurrency (1-2):**
- Pros: Less resource usage, easier debugging
- Cons: Slower processing
- Use for: Development, limited resources

**Medium Concurrency (3-5):**
- Pros: Good balance
- Cons: Moderate resource usage
- Use for: Production (current)

**High Concurrency (10+):**
- Pros: Fast processing
- Cons: High resource usage, rate limiting issues
- Use for: Powerful servers, batch processing

**Configurable:**
```env
WORKER_CONCURRENCY=5
```

---

## 🛡️ Error Handling

### Job Errors

```typescript
try {
  // Scraping logic
  const apps = await scraper.scrapeTopApps();
} catch (error) {
  // Update job status
  await db.update(scraperJobs)
    .set({
      status: 'failed',
      completedAt: new Date(),
      metadata: {
        error: error.message,
        stack: error.stack
      }
    })
    .where(eq(scraperJobs.id, jobId));
  
  // Log error
  logger.error('Scraping failed', {
    jobId,
    store,
    error: error.message
  });
  
  // Re-throw for BullMQ retry
  throw error;
}
```

### Worker Errors

```typescript
scraperWorker.on('error', (err) => {
  logger.error('Worker error', { error: err.message });
  
  // Alert if critical
  if (err.message.includes('Redis connection')) {
    // Send alert to monitoring system
  }
});
```

---

## 📊 Job Types

### 1. `top_apps`

**Purpose:** Scrape top N apps across all categories

**Parameters:**
```typescript
{
  store: 'google_play',
  jobType: 'top_apps',
  region: 'US'
}
```

**Process:**
- Fetch top apps list
- Scrape each app (50 apps)
- Duration: ~2-5 minutes

### 2. `category`

**Purpose:** Scrape all apps in specific category

**Parameters:**
```typescript
{
  store: 'google_play',
  jobType: 'category',
  region: 'US',
  category: 'Music & Audio'
}
```

**Process:**
- Fetch category top apps
- Scrape each app (100 apps)
- Duration: ~5-10 minutes

### 3. `full_scrape`

**Purpose:** Scrape all apps (expensive!)

**Parameters:**
```typescript
{
  store: 'google_play',
  jobType: 'full_scrape',
  region: 'US'
}
```

**Process:**
- Fetch all categories
- Scrape top apps in each
- Duration: Hours (many apps)

### 4. `reviews` (Planned)

**Purpose:** Scrape reviews for specific apps

**Parameters:**
```typescript
{
  store: 'google_play',
  jobType: 'reviews',
  appIds: ['com.spotify.music', '...']
}
```

---

## 🔍 Monitoring

### Job Statistics

```typescript
// Get queue stats
const counts = await scraperQueue.getJobCounts();
console.log({
  waiting: counts.waiting,
  active: counts.active,
  completed: counts.completed,
  failed: counts.failed
});
```

### Worker Health

```typescript
// Check if worker is running
const isRunning = scraperWorker.isRunning();

// Get worker stats
const stats = {
  concurrency: 5,
  processing: scraperWorker.processing,
  name: scraperWorker.name
};
```

---

## 🚀 Performance Optimization

### 1. Batch Processing

```typescript
// Process apps in batches
const batchSize = 10;
for (let i = 0; i < apps.length; i += batchSize) {
  const batch = apps.slice(i, i + batchSize);
  await Promise.all(batch.map(app => saveApp(app)));
}
```

### 2. Connection Pooling

```typescript
// Reuse database connections
const db = drizzle(postgres(connectionString, {
  max: 20  // Connection pool size
}));
```

### 3. Rate Limit Optimization

```typescript
// Adaptive rate limiting
let delay = 2000;  // Start with 2s

if (rateLimitError) {
  delay *= 2;  // Increase to 4s
} else if (successCount > 10) {
  delay = Math.max(1000, delay * 0.9);  // Decrease to 1.8s
}
```

---

## 🔮 Future Enhancements

### 1. Priority Queues

```typescript
// High priority jobs
await scraperQueue.add('urgent-scrape', jobData, {
  priority: 1  // Higher priority
});

// Low priority jobs
await scraperQueue.add('batch-scrape', jobData, {
  priority: 10  // Lower priority
});
```

### 2. Scheduled Jobs

```typescript
// Run every day at 2 AM
await scraperQueue.add('daily-scrape', jobData, {
  repeat: {
    cron: '0 2 * * *'
  }
});
```

### 3. Job Dependencies

```typescript
// Job B depends on Job A
const jobA = await scraperQueue.add('scrape-apps', dataA);
const jobB = await scraperQueue.add('analyze-apps', dataB, {
  parent: {
    id: jobA.id,
    queue: 'scraper'
  }
});
```

### 4. Bull Board Dashboard

```typescript
// Visual dashboard for monitoring
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';

const serverAdapter = new ExpressAdapter();
createBullBoard({
  queues: [
    new BullMQAdapter(scraperQueue),
    new BullMQAdapter(analyticsQueue)
  ],
  serverAdapter
});

app.use('/admin/queues', serverAdapter.getRouter());
// Visit: http://localhost:5000/admin/queues
```

---

## 📊 Performance Metrics

**Current Performance:**

| Metric | Value |
|--------|-------|
| Jobs per hour | ~100 |
| Avg job duration | 2-5 minutes |
| Success rate | ~95% |
| Retry rate | ~5% |
| Concurrency | 5 workers |
| Queue latency | <1 second |

**Target Performance (Future):**

| Metric | Target |
|--------|--------|
| Jobs per hour | ~1,000 |
| Avg job duration | 1-2 minutes |
| Success rate | ~98% |
| Retry rate | ~2% |
| Concurrency | 20 workers |
| Queue latency | <500ms |

---

**Next:** Read [12-security-model.md](12-security-model.md) for security architecture.

