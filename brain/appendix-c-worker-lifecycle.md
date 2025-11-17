# Appendix C - Worker Lifecycle

**Job Processing Flow from Queue to Completion**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document explains the complete lifecycle of a worker job, from queue entry to final completion or failure.

---

## 🔄 Worker Lifecycle Overview

```
PENDING → RUNNING → COMPLETED
   │         │
   │         └──→ FAILED
   │
   └──→ CANCELLED (future)
```

---

## Phase 1: Job Creation

### Step 1: API Request

**Trigger:**
```typescript
POST /api/v1/scraper/start
{
  "store": "google_play",
  "jobType": "top_apps",
  "region": "US"
}
```

**State:** Not yet created

---

### Step 2: Database Record Created

**Action:**
```typescript
// Controller creates job record
const job = await db.insert(scraperJobs).values({
  id: generateUUID(),
  store: 'google_play',
  jobType: 'top_apps',
  region: 'US',
  status: 'pending',
  createdAt: new Date(),
});

// Returns: { id: "660e8400-...", status: "pending" }
```

**Database State:**
```sql
INSERT INTO scraper_jobs (
  id, store, job_type, region, status, created_at
) VALUES (
  '660e8400-e29b-41d4-a716-446655440000',
  'google_play',
  'top_apps',
  'US',
  'pending',
  '2025-11-17T10:00:00Z'
);
```

**State:** `pending`

---

### Step 3: Queue Addition

**Action:**
```typescript
// Add job to BullMQ queue
await scraperQueue.add({
  jobId: '660e8400-e29b-41d4-a716-446655440000',
  store: 'google_play',
  jobType: 'top_apps',
  region: 'US',
}, {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2000,
  },
});
```

**Redis State:**
```json
{
  "bull:scraper:660e8400...": {
    "id": "660e8400-...",
    "data": {
      "jobId": "660e8400-...",
      "store": "google_play",
      "jobType": "top_apps",
      "region": "US"
    },
    "opts": {
      "attempts": 3,
      "backoff": {
        "type": "exponential",
        "delay": 2000
      }
    },
    "timestamp": 1734432000000
  }
}
```

**State:** `pending` (in queue, waiting for worker)

---

## Phase 2: Worker Processing

### Step 4: Worker Picks Up Job

**Action:**
```typescript
// Worker listens to queue
scraperWorker.on('active', (job) => {
  logger.info('Job started', { jobId: job.id });
});

// Worker processes job
scraperWorker.process(async (job: Job<ScraperJobData>) => {
  const { jobId, store, jobType, region } = job.data;
  
  // Update database: status = 'running'
  await db.update(scraperJobs)
    .set({
      status: 'running',
      startedAt: new Date(),
    })
    .where(eq(scraperJobs.id, jobId));
});
```

**Database State:**
```sql
UPDATE scraper_jobs
SET status = 'running', started_at = '2025-11-17T10:00:05Z'
WHERE id = '660e8400-...';
```

**State:** `running`

---

### Step 5: Scraper Execution

**Action:**
```typescript
// Create scraper instance
const scraper = createScraper(store, region);
// Returns: GooglePlayScraper instance

// Execute scraping based on job type
let scrapedApps: AppData[] = [];

switch (jobType) {
  case 'top_apps':
    scrapedApps = await scraper.scrapeTopApps(undefined, 50);
    break;
  case 'category':
    scrapedApps = await scraper.scrapeTopApps(category, 100);
    break;
  case 'full_scrape':
    scrapedApps = await scraper.scrapeTopApps(undefined, 100);
    break;
}

// Scraping happens here:
// - HTTP requests to app store
// - HTML parsing (Cheerio)
// - Data extraction
// - Rate limiting (2s delays)
```

**Progress Updates:**
```typescript
// Update progress during scraping
for (let i = 0; i < scrapedApps.length; i++) {
  const progress = Math.round(((i + 1) / scrapedApps.length) * 100);
  await job.updateProgress(progress);
  
  // Database updated with progress
  await db.update(scraperJobs)
    .set({ progress })
    .where(eq(scraperJobs.id, jobId));
}
```

**State:** `running` (progress: 0% → 100%)

---

### Step 6: Database Storage

**Action:**
```typescript
let savedCount = 0;
let errorCount = 0;

for (const appData of scrapedApps) {
  try {
    // Check if app exists
    const existing = await db.select()
      .from(apps)
      .where(eq(apps.storeId, appData.storeId))
      .limit(1);
    
    if (existing.length > 0) {
      // UPDATE existing
      await db.update(apps)
        .set({ ...appData, lastScrapedAt: new Date() })
        .where(eq(apps.id, existing[0].id));
    } else {
      // INSERT new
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
      error: error.message,
    });
  }
}
```

**State:** `running` (apps being saved)

---

## Phase 3: Completion

### Step 7: Job Completion

**Action:**
```typescript
// Update database: status = 'completed'
await db.update(scraperJobs)
  .set({
    status: 'completed',
    progress: 100,
    totalItems: scrapedApps.length,
    processedItems: savedCount,
    errorCount: errorCount,
    completedAt: new Date(),
  })
  .where(eq(scraperJobs.id, jobId));

// Log completion
logger.info('Scraper job completed', {
  jobId,
  store,
  totalItems: scrapedApps.length,
  savedCount,
  errorCount,
});

// Return result
return {
  success: true,
  totalItems: scrapedApps.length,
  savedCount,
  errorCount,
};
```

**Database State:**
```sql
UPDATE scraper_jobs
SET
  status = 'completed',
  progress = 100,
  total_items = 50,
  processed_items = 48,
  error_count = 2,
  completed_at = '2025-11-17T10:05:30Z'
WHERE id = '660e8400-...';
```

**State:** `completed`

---

### Step 8: Worker Event Fired

**Action:**
```typescript
// Worker fires 'completed' event
scraperWorker.on('completed', (job, result) => {
  logger.info('Job completed successfully', {
    jobId: job.id,
    result,
  });
  
  // Optional: Send notification, update cache, etc.
});
```

**State:** `completed` (event fired)

---

## Phase 4: Error Handling

### Step 9: Error Occurs (If Any)

**Action:**
```typescript
try {
  // Scraping logic
} catch (error) {
  // Update database: status = 'failed'
  await db.update(scraperJobs)
    .set({
      status: 'failed',
      errorMessage: error.message,
      failedAt: new Date(),
    })
    .where(eq(scraperJobs.id, jobId));
  
  // Log error
  logger.error('Scraper job failed', {
    jobId,
    error: error.message,
    stack: error.stack,
  });
  
  // Throw error (BullMQ will retry if attempts < 3)
  throw error;
}
```

**Database State:**
```sql
UPDATE scraper_jobs
SET
  status = 'failed',
  error_message = 'Network timeout',
  failed_at = '2025-11-17T10:03:15Z'
WHERE id = '660e8400-...';
```

**State:** `failed`

---

### Step 10: Retry Logic (If Failed)

**Action:**
```typescript
// BullMQ automatically retries failed jobs
// Exponential backoff: 2s, 4s, 8s

// Retry 1 (after 2s)
scraperWorker.process(async (job) => {
  // Try again
});

// Retry 2 (after 4s)
scraperWorker.process(async (job) => {
  // Try again
});

// Retry 3 (after 8s)
scraperWorker.process(async (job) => {
  // Final attempt
  // If still fails, job marked as 'failed'
});
```

**State:** `failed` (after 3 attempts)

---

### Step 11: Worker Event Fired (Failure)

**Action:**
```typescript
// Worker fires 'failed' event
scraperWorker.on('failed', (job, error) => {
  logger.error('Job failed after retries', {
    jobId: job.id,
    error: error.message,
    attempts: job.attemptsMade,
  });
  
  // Optional: Send alert, notify admin, etc.
});
```

**State:** `failed` (event fired)

---

## 🔄 Complete Lifecycle Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ PHASE 1: JOB CREATION                                        │
├─────────────────────────────────────────────────────────────┤
│ 1. API Request (POST /scraper/start)                        │
│ 2. Database Record Created (status: 'pending')              │
│ 3. Queue Addition (BullMQ + Redis)                         │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ PHASE 2: WORKER PROCESSING                                   │
├─────────────────────────────────────────────────────────────┤
│ 4. Worker Picks Up Job (status: 'running')                  │
│ 5. Scraper Execution (HTTP requests, parsing)               │
│ 6. Database Storage (INSERT/UPDATE apps)                    │
└─────────────────────────────────────────────────────────────┘
                          ↓
                    ┌─────┴─────┐
                    │           │
            ┌───────▼───────┐ ┌─▼──────────┐
            │   SUCCESS     │ │   ERROR    │
            └───────┬───────┘ └─┬──────────┘
                    │           │
┌───────────────────▼───────────▼───────────────────────────┐
│ PHASE 3: COMPLETION                                          │
├─────────────────────────────────────────────────────────────┤
│ 7. Job Completed (status: 'completed')                      │
│ 8. Worker Event Fired ('completed')                        │
│                                                              │
│ OR                                                           │
│                                                              │
│ 9. Error Occurs (status: 'failed')                          │
│ 10. Retry Logic (3 attempts with backoff)                 │
│ 11. Worker Event Fired ('failed')                          │
└─────────────────────────────────────────────────────────────┘
```

---

## ⏱️ Timeline

**Phase 1 (Creation):** <1 second  
**Phase 2 (Processing):** 5-10 minutes (50 apps × 2s delay)  
**Phase 3 (Completion):** <1 second

**Total Time:** ~5-10 minutes

---

## 📊 State Transitions

| From | To | Trigger |
|------|-----|---------|
| - | `pending` | Job created |
| `pending` | `running` | Worker picks up |
| `running` | `completed` | Job succeeds |
| `running` | `failed` | Job fails (after retries) |
| `failed` | `running` | Retry (if attempts < 3) |

---

## 🎯 Key Takeaways

1. **Job States:** `pending` → `running` → `completed`/`failed`
2. **Progress Tracking:** Real-time progress updates (0-100%)
3. **Error Handling:** Automatic retries with exponential backoff
4. **Event-Driven:** Worker fires events for monitoring
5. **Database Sync:** Job state always synced with database

---

_Last updated: 2025-11-17_

