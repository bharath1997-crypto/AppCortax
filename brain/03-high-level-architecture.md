# 03 - High-Level Architecture

**System Architecture & Design Overview**

_Last updated: 2025-11-17_

---

## 🏗️ Architecture Overview

AppCortex backend follows a **layered, service-oriented architecture** designed for scalability, maintainability, and clear separation of concerns.

```
┌─────────────────────────────────────────────────────────────┐
│                      EXTERNAL CLIENTS                        │
│  (Web Browser, Mobile App, API Consumers, Developers)       │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/HTTPS
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    LOAD BALANCER (Future)                    │
│              (NGINX, AWS ALB, or CloudFlare)                 │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                     EXPRESS API SERVER                       │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           MIDDLEWARE STACK (Ordered)                  │   │
│  │  1. Helmet (Security Headers)                        │   │
│  │  2. CORS (Cross-Origin)                              │   │
│  │  3. Compression (gzip/deflate)                       │   │
│  │  4. Body Parsers (JSON, URL-encoded)                 │   │
│  │  5. Request Logger (Winston)                         │   │
│  │  6. Rate Limiter (express-rate-limit)                │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                   ROUTE HANDLERS                      │   │
│  │  • /health (Health checks)                           │   │
│  │  • /api/v1/apps (App catalog)                        │   │
│  │  • /api/v1/market (Market stats)                     │   │
│  │  • /api/v1/scraper (Job management)                  │   │
│  │  • /api/v1/auth (Future: Authentication)             │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              BUSINESS LOGIC LAYER                     │   │
│  │  • Validation (Zod schemas)                          │   │
│  │  • Data transformation                               │   │
│  │  • Error handling                                    │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│  PostgreSQL  │ │    Redis     │ │   BullMQ     │
│   Database   │ │  Cache/Queue │ │   Queues     │
│              │ │              │ │              │
│ • apps       │ │ • Sessions   │ │ • scraper    │
│ • rankings   │ │ • Cache      │ │ • analytics  │
│ • reviews    │ │ • Queue data │ │              │
│ • analytics  │ │              │ │              │
│ • jobs       │ │              │ │              │
│ • stats      │ │              │ │              │
└──────────────┘ └──────────────┘ └──────┬───────┘
                                          │
                                          │ Job Processing
                                          ▼
                                  ┌──────────────────┐
                                  │  WORKER PROCESS  │
                                  │                  │
                                  │ • Scraper Worker │
                                  │ • Analytics (fut)│
                                  │                  │
                                  │ Concurrency: 5   │
                                  └────────┬─────────┘
                                           │
                                           │ HTTP Requests
                                           ▼
                                  ┌──────────────────┐
                                  │ EXTERNAL SOURCES │
                                  │                  │
                                  │ • Google Play    │
                                  │ • Apple Store    │
                                  │ • OpenAI API     │
                                  │ • Other Stores   │
                                  └──────────────────┘
```

---

## 🎯 Architectural Principles

### 1. **Separation of Concerns**
Each layer has a single, well-defined responsibility:
- **API Layer:** HTTP handling, routing, validation
- **Business Logic:** Data transformation, rules, calculations
- **Data Layer:** Database queries, ORM operations
- **Worker Layer:** Background jobs, long-running tasks
- **External Layer:** Third-party API calls, scraping

### 2. **Stateless API Design**
- API servers don't store session state
- All state in database or Redis
- Enables horizontal scaling
- Any API instance can handle any request

### 3. **Asynchronous Processing**
- Long-running tasks (scraping) run in background
- API responds immediately with job ID
- Client polls for job status
- Prevents request timeouts

### 4. **Type Safety Throughout**
- TypeScript in all code
- Zod for runtime validation
- Drizzle for type-safe queries
- Catch errors at compile time

### 5. **Fail-Safe Design**
- Graceful degradation
- Retry logic with exponential backoff
- Circuit breakers (future)
- Health checks at every layer

### 6. **Observability First**
- Structured logging everywhere
- Request/response logging
- Error tracking with context
- Performance metrics (future)

---

## 🔄 Request Flow (API Request)

### Example: `GET /api/v1/apps?store=google_play&limit=20`

```
1. CLIENT REQUEST
   ↓
2. DOCKER NETWORK (appcortex_network)
   ↓
3. EXPRESS SERVER (port 5000)
   ↓
4. MIDDLEWARE CHAIN
   ├─ Helmet: Add security headers
   ├─ CORS: Check origin, add CORS headers
   ├─ Compression: Prepare for gzip
   ├─ Body Parser: Parse request body (N/A for GET)
   ├─ Logger: Log request start
   └─ Rate Limiter: Check rate limit (100 req/15min)
   ↓
5. ROUTER
   ├─ Match route: /api/v1/apps
   └─ Load handler: apps.routes.ts
   ↓
6. ROUTE HANDLER
   ├─ Validate query params (Zod schema)
   ├─ Extract: store, limit, page, sort, order
   └─ Call business logic
   ↓
7. DATABASE QUERY (Drizzle ORM)
   ├─ Build query: SELECT * FROM apps WHERE store = 'google_play'
   ├─ Add pagination: LIMIT 20 OFFSET 0
   ├─ Add sorting: ORDER BY created_at DESC
   └─ Execute via postgres driver
   ↓
8. POSTGRESQL
   ├─ Parse SQL
   ├─ Use index: idx_apps_store
   ├─ Fetch rows
   └─ Return results
   ↓
9. RESPONSE FORMATTING
   ├─ Wrap in standard format: { success, data, timestamp }
   ├─ Add pagination metadata
   └─ Convert to JSON
   ↓
10. MIDDLEWARE (Response)
    ├─ Compression: gzip response
    ├─ Logger: Log response (status, time)
    └─ Send to client
    ↓
11. CLIENT RECEIVES RESPONSE
```

**Total time:** ~50-200ms (depending on query complexity)

---

## 🕷️ Scraping Flow (Background Job)

### Example: Scrape top 50 apps from Google Play

```
1. CLIENT REQUEST
   POST /api/v1/scraper/start
   Body: { store: "google_play", jobType: "top_apps", region: "US" }
   ↓
2. API HANDLER (scraper.routes.ts)
   ├─ Validate request body (Zod)
   ├─ Create job record in database (scraper_jobs table)
   │  Status: pending
   └─ Add job to BullMQ queue (scraperQueue)
   ↓
3. API RESPONSE (Immediate)
   ← Return job ID and status: "pending"
   (Client can now poll /api/v1/scraper/jobs/:id)
   ↓
4. BULLMQ QUEUE (Redis)
   ├─ Store job data
   ├─ Wait for available worker
   └─ Assign to worker when ready
   ↓
5. WORKER PROCESS (scraper.worker.ts)
   ├─ Pick up job from queue
   ├─ Update database: status = "running"
   ├─ Create scraper instance (GooglePlayScraper)
   └─ Start scraping
   ↓
6. SCRAPER EXECUTION
   ├─ Fetch top apps list from Google Play
   │  URL: https://play.google.com/store/apps/collection/...
   ├─ Parse HTML with Cheerio
   ├─ Extract app IDs (50 apps)
   └─ For each app:
       ├─ Wait 2 seconds (rate limiting)
       ├─ Fetch app details page
       ├─ Parse metadata (name, rating, reviews, etc.)
       ├─ Validate data
       └─ Store in array
   ↓
7. DATABASE STORAGE
   For each scraped app:
   ├─ Check if exists (SELECT WHERE storeId = ?)
   ├─ If exists: UPDATE with new data
   ├─ If new: INSERT new record
   ├─ Update lastScrapedAt timestamp
   └─ Update job progress (percentage)
   ↓
8. JOB COMPLETION
   ├─ Update database: status = "completed"
   ├─ Set progress = 100
   ├─ Record totalItems, processedItems, errorCount
   ├─ Set completedAt timestamp
   └─ Log success
   ↓
9. CLIENT POLLING
   GET /api/v1/scraper/jobs/:id
   ← Returns: { status: "completed", progress: 100, ... }
```

**Total time:** ~5-10 minutes (50 apps × 2s delay + processing)

---

## 📊 Data Flow (End-to-End)

### The Complete Journey of App Data

```
┌─────────────────────────────────────────────────────────────┐
│ PHASE 1: COLLECTION (Scraping)                              │
└─────────────────────────────────────────────────────────────┘

1. TRIGGER
   • Manual: User clicks "Scrape Now"
   • Scheduled: Cron job (future)
   • API: External system triggers scrape

2. JOB CREATION
   • API creates scraper_jobs record
   • Status: pending
   • Metadata: store, region, category

3. QUEUE
   • Job added to BullMQ (scraperQueue)
   • Redis stores job data
   • Worker picks up when available

4. SCRAPING
   • Worker creates scraper instance
   • HTTP requests to app store
   • HTML parsing (Cheerio) or API calls
   • Rate limiting (2s between requests)
   • Retry on failures (3 attempts)

5. RAW DATA EXTRACTION
   • App name, package/bundle ID
   • Developer, category
   • Rating, review count, downloads
   • Description, screenshots, icon
   • Price, IAP flag, version
   • Release date, update date

┌─────────────────────────────────────────────────────────────┐
│ PHASE 2: STORAGE (Database)                                 │
└─────────────────────────────────────────────────────────────┘

6. DATA VALIDATION
   • Check required fields (storeId, name, store)
   • Validate rating range (0-500)
   • Normalize prices (cents)
   • Validate URLs

7. UPSERT LOGIC
   • Check if app exists (by storeId + store + region)
   • If exists: UPDATE existing record
   • If new: INSERT new record
   • Update lastScrapedAt timestamp

8. DATABASE WRITE
   • INSERT/UPDATE into apps table
   • Indexes automatically updated
   • Foreign key constraints checked
   • Transaction committed

9. JOB STATUS UPDATE
   • Update scraper_jobs record
   • Increment processedItems
   • Update progress percentage
   • Log any errors

┌─────────────────────────────────────────────────────────────┐
│ PHASE 3: PROCESSING (Analytics) - Future                    │
└─────────────────────────────────────────────────────────────┘

10. ANALYTICS TRIGGER (Planned)
    • New app detected → trigger analytics
    • Significant changes → re-analyze
    • Scheduled: Daily analytics refresh

11. AI PROCESSING (Planned)
    • Send app data to OpenAI
    • Generate market insights
    • Calculate opportunity score
    • Analyze competitor landscape
    • Extract feature list

12. SENTIMENT ANALYSIS (Planned)
    • Fetch recent reviews
    • Analyze sentiment (positive/negative/neutral)
    • Extract common themes
    • Identify pain points

13. ANALYTICS STORAGE (Planned)
    • INSERT/UPDATE app_analytics table
    • Store: opportunityScore, sentimentScore
    • Store: AI summary, suggestions
    • Store: trendAnalysis, features

┌─────────────────────────────────────────────────────────────┐
│ PHASE 4: SERVING (API)                                      │
└─────────────────────────────────────────────────────────────┘

14. CLIENT REQUEST
    • GET /api/v1/apps/:id
    • GET /api/v1/apps?category=games
    • GET /api/v1/apps/search?q=meditation

15. QUERY EXECUTION
    • Drizzle builds SQL query
    • Apply filters (store, category, region)
    • Apply pagination (LIMIT, OFFSET)
    • Apply sorting (ORDER BY)
    • Join analytics table (if needed)

16. RESPONSE FORMATTING
    • Wrap in standard format
    • Add pagination metadata
    • Add timestamp
    • Convert to JSON

17. CLIENT RECEIVES
    • Display in UI
    • Use for analysis
    • Store in cache (future)

┌─────────────────────────────────────────────────────────────┐
│ PHASE 5: MONITORING (Observability)                         │
└─────────────────────────────────────────────────────────────┘

18. LOGGING
    • Every request logged (Winston)
    • Every scrape logged
    • Every error logged with context
    • Logs stored in files + console

19. METRICS (Future)
    • Request count, response times
    • Scraping success rate
    • Database query performance
    • Worker job throughput

20. ALERTS (Future)
    • Scraping failures
    • API errors spike
    • Database connection issues
    • Worker queue backlog
```

---

## 🧩 Component Interaction

### How Components Talk to Each Other

```
API SERVER ←→ PostgreSQL
• Connection pool (20 connections)
• Drizzle ORM for queries
• Migrations via Drizzle Kit

API SERVER ←→ Redis
• BullMQ for job queues
• Future: Session storage
• Future: API response caching

API SERVER → BullMQ Queue
• Add jobs (POST /scraper/start)
• Query job status (GET /scraper/jobs/:id)

WORKER ←→ BullMQ Queue
• Pick up jobs (pull model)
• Update job progress
• Report completion/failure

WORKER ←→ PostgreSQL
• Read scraper_jobs table
• Write to apps table
• Update job status

WORKER → External APIs
• HTTP requests to app stores
• Rate limiting (2s delay)
• Retry logic (3 attempts)

CLIENT ←→ API SERVER
• HTTP/HTTPS requests
• JSON request/response
• REST API conventions
```

---

## 🔐 Security Layers

### Defense in Depth

```
1. NETWORK LAYER
   • Docker network isolation
   • Firewall rules (future)
   • VPC (cloud deployment)

2. APPLICATION LAYER
   • Helmet.js security headers
   • CORS restrictions
   • Rate limiting
   • Input validation (Zod)

3. DATA LAYER
   • SQL injection protection (Drizzle parameterized queries)
   • Database user permissions
   • Encrypted connections (SSL/TLS)

4. AUTHENTICATION (Future)
   • JWT tokens
   • bcrypt password hashing
   • API key management

5. MONITORING
   • Request logging
   • Error tracking
   • Anomaly detection (future)
```

---

## 📈 Scalability Design

### Current Architecture (Single Server)

```
┌─────────────────────────────────────────┐
│         Single Docker Host              │
│  ┌──────────────────────────────────┐   │
│  │  API Container (1 instance)      │   │
│  └──────────────────────────────────┘   │
│  ┌──────────────────────────────────┐   │
│  │  Worker Container (1 instance)   │   │
│  └──────────────────────────────────┘   │
│  ┌──────────────────────────────────┐   │
│  │  PostgreSQL Container            │   │
│  └──────────────────────────────────┘   │
│  ┌──────────────────────────────────┐   │
│  │  Redis Container                 │   │
│  └──────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

**Capacity:** ~1,000 requests/minute, ~100 scraping jobs/hour

### Future Architecture (Scaled)

```
┌─────────────────────────────────────────────────────────────┐
│                      LOAD BALANCER                          │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌────────┐   ┌────────┐   ┌────────┐
   │ API 1  │   │ API 2  │   │ API 3  │  (Horizontal scaling)
   └────────┘   └────────┘   └────────┘
        │            │            │
        └────────────┼────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌─────────┐  ┌─────────┐  ┌──────────┐
   │ Primary │  │ Replica │  │ Replica  │  (Read replicas)
   │   DB    │  │   DB    │  │   DB     │
   └─────────┘  └─────────┘  └──────────┘
        │
        ▼
   ┌─────────┐
   │  Redis  │  (Cluster mode)
   │ Cluster │
   └─────────┘
        │
        ▼
   ┌─────────────────────────────────┐
   │  Worker Pool (Auto-scaling)     │
   │  ┌────┐ ┌────┐ ┌────┐ ┌────┐   │
   │  │ W1 │ │ W2 │ │ W3 │ │ W4 │   │  (Scale based on queue length)
   │  └────┘ └────┘ └────┘ └────┘   │
   └─────────────────────────────────┘
```

**Capacity:** ~100,000 requests/minute, ~10,000 scraping jobs/hour

---

## 🎯 Design Patterns Used

1. **Repository Pattern** - Data access abstraction (Drizzle ORM)
2. **Factory Pattern** - Scraper creation (`createScraper()`)
3. **Strategy Pattern** - Different scrapers for different stores
4. **Middleware Pattern** - Express middleware chain
5. **Observer Pattern** - BullMQ job events
6. **Singleton Pattern** - Database connection, logger
7. **Dependency Injection** - Config passed to components

---

**Next:** Read [04-system-flow.md](04-system-flow.md) for detailed data flow diagrams.

