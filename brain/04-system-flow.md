# 04 - System Flow

**Data Flow, Component Communication & Lifecycle**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document explains how data flows through the AppCortex system, how components communicate, and the complete lifecycle of requests, jobs, and data.

---

## 📊 High-Level System Flow

```
┌─────────────┐
│   CLIENT    │
│  (Browser/  │
│   Mobile)   │
└──────┬──────┘
       │ HTTP Request
       ↓
┌─────────────────────────────────────────────────────────┐
│                    EXPRESS SERVER                       │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Middleware Stack:                                │  │
│  │ • Helmet (Security Headers)                      │  │
│  │ • CORS (Cross-Origin)                           │  │
│  │ • Compression (gzip)                             │  │
│  │ • Body Parser (JSON/URL-encoded)                │  │
│  │ • Request Logger                                │  │
│  │ • Rate Limiter                                  │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Route Handlers:                                  │  │
│  │ • /api/v1/apps                                  │  │
│  │ • /api/v1/scraper/*                             │  │
│  │ • /api/v1/market/*                              │  │
│  │ • /api/health/*                                 │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
       │
       ├─────────────────┬─────────────────┐
       ↓                 ↓                 ↓
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  PostgreSQL  │  │    Redis     │  │   Workers    │
│  Database    │  │   (BullMQ)    │  │  (Scrapers)  │
└──────────────┘  └──────────────┘  └──────────────┘
```

---

## 🔄 Request Flow (API Endpoint)

### Example: GET /api/v1/apps

```
1. CLIENT REQUEST
   └─ GET http://localhost:5000/api/v1/apps?store=google_play&limit=20
   
2. EXPRESS SERVER (src/index.ts)
   └─ Receives request
   └─ Applies middleware stack (in order):
      ├─ Helmet: Adds security headers
      ├─ CORS: Checks origin (allows if whitelisted)
      ├─ Compression: Prepares to compress response
      ├─ Body Parser: Parses query string
      ├─ Request Logger: Records start time
      └─ Rate Limiter: Checks if limit exceeded
         └─ If exceeded: Return 429 Too Many Requests
         └─ If OK: Continue
   
3. ROUTE HANDLER (src/routes/apps.routes.ts)
   └─ Matches route: GET /apps
   └─ Calls controller: getApps()
   
4. CONTROLLER (src/controllers/apps.controller.ts)
   └─ Validates query params (Zod schema)
   └─ Calls service: appsService.findAll()
   
5. SERVICE (src/services/apps.service.ts)
   └─ Builds database query:
      ├─ Base: SELECT * FROM apps
      ├─ Filter: WHERE store = 'google_play'
      ├─ Pagination: LIMIT 20 OFFSET 0
      └─ Sort: ORDER BY rating DESC
   └─ Executes query via Drizzle ORM
   
6. DATABASE (PostgreSQL)
   └─ Executes SQL query
   └─ Returns rows (20 apps)
   
7. SERVICE (Back)
   └─ Transforms data (if needed)
   └─ Returns array of app objects
   
8. CONTROLLER (Back)
   └─ Formats response:
      {
        success: true,
        data: {
          apps: [...],
          pagination: { page: 1, limit: 20, total: 150 }
        }
      }
   
9. MIDDLEWARE (Response)
   └─ Compression: gzip response body
   └─ Logger: Logs response (status, time)
   
10. CLIENT RECEIVES
    └─ JSON response with 20 apps
```

**Total Time:** ~50-200ms (depending on query complexity)

---

## 🕷️ Scraping Flow (Background Job)

### Example: Scrape Top 50 Apps from Google Play

```
1. CLIENT REQUEST
   └─ POST /api/v1/scraper/start
   └─ Body: { store: "google_play", jobType: "top_apps", region: "US" }
   
2. API HANDLER (src/routes/scraper.routes.ts)
   └─ Validates request body (Zod)
   └─ Creates job record in database:
      INSERT INTO scraper_jobs (
        id, store, job_type, region, status, created_at
      ) VALUES (...)
      └─ Status: 'pending'
   └─ Adds job to BullMQ queue:
      scraperQueue.add({
        jobId: 'uuid',
        store: 'google_play',
        jobType: 'top_apps',
        region: 'US'
      })
   
3. API RESPONSE (Immediate)
   └─ Returns: { success: true, data: { id: 'uuid', status: 'pending' } }
   └─ Client can now poll /api/v1/scraper/jobs/:id
   
4. BULLMQ QUEUE (Redis)
   └─ Stores job data in Redis
   └─ Waits for available worker
   └─ Assigns to worker when ready
   
5. WORKER PROCESS (src/workers/scraper.worker.ts)
   └─ Picks up job from queue
   └─ Updates database:
      UPDATE scraper_jobs SET status = 'running', started_at = NOW()
   └─ Creates scraper instance:
      const scraper = createScraper('google_play', 'US')
      └─ Returns: GooglePlayScraper instance
   └─ Starts scraping
   
6. SCRAPER EXECUTION (src/scrapers/google-play.scraper.ts)
   └─ Calls: scraper.scrapeTopApps(undefined, 50)
   └─ Step 1: Fetch top apps list
      └─ HTTP GET: https://play.google.com/store/apps/collection/...
      └─ Parse HTML with Cheerio
      └─ Extract app IDs (50 apps)
   └─ Step 2: For each app (50 iterations):
      ├─ Wait 2 seconds (rate limiting)
      ├─ Fetch app details page
      ├─ Parse metadata:
      │  ├─ Name, package ID
      │  ├─ Developer, category
      │  ├─ Rating, review count
      │  ├─ Downloads, price
      │  ├─ Description, screenshots
      │  └─ Release date, version
      ├─ Validate data (Zod schema)
      └─ Store in array
   └─ Returns: Array of 50 app objects
   
7. DATABASE STORAGE (Worker)
   └─ For each scraped app:
      ├─ Check if exists:
      │  SELECT * FROM apps WHERE store_id = 'com.spotify.music'
      ├─ If exists:
      │  UPDATE apps SET
      │    name = 'Spotify',
      │    rating = 450,
      │    last_scraped_at = NOW()
      │  WHERE id = 'uuid'
      ├─ If new:
      │  INSERT INTO apps (
      │    id, store_id, name, rating, ...
      │  ) VALUES (...)
      ├─ Update lastScrapedAt timestamp
      └─ Update job progress:
         job.updateProgress(Math.round((savedCount / 50) * 100))
   
8. JOB COMPLETION
   └─ Updates database:
      UPDATE scraper_jobs SET
        status = 'completed',
        progress = 100,
        total_items = 50,
        processed_items = 48,
        error_count = 2,
        completed_at = NOW()
   └─ Logs success:
      logger.info('Scraper job completed', { jobId, savedCount: 48 })
   
9. CLIENT POLLING
   └─ GET /api/v1/scraper/jobs/:id
   └─ Returns: {
        status: 'completed',
        progress: 100,
        totalItems: 50,
        processedItems: 48,
        errorCount: 2
      }
```

**Total Time:** ~5-10 minutes (50 apps × 2s delay + processing)

---

## 📈 Data Lifecycle (End-to-End)

### Phase 1: Collection (Scraping)

```
TRIGGER
├─ Manual: User clicks "Scrape Now" button
├─ Scheduled: Cron job (future implementation)
└─ API: External system triggers scrape

JOB CREATION
├─ API creates scraper_jobs record
├─ Status: 'pending'
└─ Metadata: store, region, category, job_type

QUEUE
├─ Job added to BullMQ (scraperQueue)
├─ Redis stores job data
└─ Worker picks up when available

SCRAPING
├─ Worker creates scraper instance
├─ HTTP requests to app store
├─ HTML parsing (Cheerio) or API calls
├─ Rate limiting (2s between requests)
└─ Retry on failures (3 attempts with exponential backoff)

RAW DATA EXTRACTION
├─ App name, package/bundle ID
├─ Developer, category
├─ Rating, review count, downloads
├─ Description, screenshots, icon
├─ Price, IAP flag, version
└─ Release date, update date
```

### Phase 2: Storage (Database)

```
VALIDATION
├─ Zod schema validation
├─ Type checking
└─ Data sanitization

UPSERT LOGIC
├─ Check if app exists (SELECT WHERE store_id = ?)
├─ If exists: UPDATE with new data
├─ If new: INSERT new record
└─ Update lastScrapedAt timestamp

RELATED DATA
├─ Create app_rankings record (if ranking changed)
├─ Create app_reviews records (if reviews scraped)
└─ Update app_analytics (if analytics calculated)
```

### Phase 3: Processing (Analytics)

```
CALCULATIONS (Future)
├─ Opportunity score
├─ Market saturation
├─ Growth rate
├─ Trend analysis
└─ Competitive positioning

AI ANALYSIS (Future)
├─ OpenAI integration
├─ Sentiment analysis
├─ Feature extraction
├─ Market insights
└─ Recommendations
```

### Phase 4: Serving (API)

```
QUERY
├─ Client requests: GET /api/v1/apps
├─ Filters: store, category, region
├─ Pagination: page, limit
└─ Sorting: rating, downloads, name

DATABASE QUERY
├─ Build SQL query (Drizzle ORM)
├─ Apply filters
├─ Apply pagination
└─ Execute query

RESPONSE
├─ Format data
├─ Add pagination metadata
└─ Return JSON
```

### Phase 5: Display (Frontend - Future)

```
RENDERING
├─ Frontend receives JSON
├─ Renders app cards
├─ Shows charts/graphs
└─ Displays insights

USER INTERACTION
├─ User clicks app
├─ View details page
├─ See historical data
└─ Explore related apps
```

---

## 🔗 Component Communication

### Express Server ↔ Database

```
Express Server
    │
    ├─ Drizzle ORM (src/database/index.ts)
    │  └─ Connection pool (20 connections)
    │
    └─ PostgreSQL
       └─ Executes SQL queries
       └─ Returns results
```

**Communication:** Synchronous (await/async)

---

### Express Server ↔ Redis (BullMQ)

```
Express Server
    │
    ├─ BullMQ Queue (src/queues/scraper.queue.ts)
    │  └─ Adds jobs to queue
    │
    └─ Redis
       └─ Stores job data
       └─ Manages job state
```

**Communication:** Asynchronous (fire-and-forget)

---

### Workers ↔ Database

```
Worker Process
    │
    ├─ Drizzle ORM (shared connection)
    │  └─ Updates scraper_jobs table
    │  └─ Inserts/updates apps table
    │
    └─ PostgreSQL
       └─ Executes queries
       └─ Returns results
```

**Communication:** Synchronous (await/async)

---

### Workers ↔ Scrapers

```
Worker Process
    │
    ├─ Factory Pattern (createScraper)
    │  └─ Returns: GooglePlayScraper | AppleStoreScraper
    │
    └─ Scraper Instance
       └─ Methods: scrapeApp(), scrapeTopApps()
       └─ HTTP requests to app stores
       └─ Returns: AppData[]
```

**Communication:** Synchronous (await/async)

---

### Workers ↔ Redis (BullMQ)

```
Worker Process
    │
    ├─ BullMQ Worker (src/workers/scraper.worker.ts)
    │  └─ Listens to queue
    │  └─ Processes jobs
    │  └─ Updates progress
    │
    └─ Redis
       └─ Stores job state
       └─ Tracks progress
```

**Communication:** Event-driven (worker.on('completed'))

---

## 🔄 Lifecycle Diagrams

### Request Lifecycle

```
┌──────────┐
│  START   │
└────┬─────┘
     │
     ↓
┌─────────────────┐
│ Middleware      │
│ Processing      │
└────┬────────────┘
     │
     ↓
┌─────────────────┐      ┌──────────────┐
│ Route Handler   │─────→│  Controller  │
└─────────────────┘      └──────┬───────┘
                                 │
                                 ↓
                          ┌──────────────┐
                          │   Service    │
                          └──────┬───────┘
                                 │
                                 ↓
                          ┌──────────────┐
                          │   Database   │
                          └──────┬───────┘
                                 │
                                 ↓
                          ┌──────────────┐
                          │   Response   │
                          └──────┬───────┘
                                 │
                                 ↓
                          ┌──────────────┐
                          │     END      │
                          └──────────────┘
```

### Job Lifecycle

```
┌──────────┐
│ PENDING  │ ← Created by API
└────┬─────┘
     │
     ↓
┌──────────┐
│ RUNNING  │ ← Picked up by worker
└────┬─────┘
     │
     ├─────────────────┐
     │                 │
     ↓                 ↓
┌──────────┐    ┌──────────┐
│COMPLETED │    │  FAILED  │
└──────────┘    └──────────┘
```

### App Data Lifecycle

```
┌──────────┐
│ SCRAPED  │ ← From app store
└────┬─────┘
     │
     ↓
┌──────────┐
│VALIDATED │ ← Zod schema
└────┬─────┘
     │
     ↓
┌──────────┐
│ STORED   │ ← Database (apps table)
└────┬─────┘
     │
     ↓
┌──────────┐
│ UPDATED  │ ← Periodic re-scrapes
└────┬─────┘
     │
     ↓
┌──────────┐
│ SERVED   │ ← API endpoint
└────┬─────┘
     │
     ↓
┌──────────┐
│DISPLAYED │ ← Frontend (future)
└──────────┘
```

---

## 🔀 Error Flow

### API Error Handling

```
Request
  │
  ↓
Controller
  │
  ├─ Validation Error → 400 Bad Request
  ├─ Not Found Error → 404 Not Found
  ├─ Database Error → 500 Internal Server Error
  └─ Unknown Error → 500 Internal Server Error
  │
  ↓
Error Handler Middleware
  │
  ├─ Logs error (Winston)
  ├─ Formats error response
  └─ Returns JSON:
     {
       success: false,
       error: {
         message: "...",
         code: "ERROR_CODE"
       }
     }
```

### Scraper Error Handling

```
Scraper Execution
  │
  ├─ Network Error
  │  └─ Retry (3 attempts, exponential backoff)
  │  └─ If all fail → Log error, continue next app
  │
  ├─ Parse Error
  │  └─ Log error, skip app
  │
  ├─ Validation Error
  │  └─ Log error, skip app
  │
  └─ Unknown Error
     └─ Log error, skip app
```

---

## 📊 State Transitions

### Scraper Job States

```
pending → running → completed
   │         │
   │         └──→ failed
   │
   └──→ cancelled (future)
```

### App States

```
new → active → updated
 │      │
 │      └──→ archived (future)
 │
 └──→ deleted (future)
```

---

## 🎯 Key Takeaways

1. **Request Flow:** Client → Express → Controller → Service → Database → Response
2. **Scraping Flow:** API → Queue → Worker → Scraper → Database
3. **Data Flow:** Scrape → Validate → Store → Process → Serve → Display
4. **Error Flow:** Error → Log → Format → Return
5. **State Flow:** pending → running → completed/failed

**All flows are asynchronous where possible to maximize performance and scalability.**

---

_Last updated: 2025-11-17_

