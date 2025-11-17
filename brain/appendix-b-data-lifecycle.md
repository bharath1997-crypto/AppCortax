# Appendix B - Data Lifecycle

**Complete Journey of App Data from Scrape to Display**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document traces the complete lifecycle of app data, from initial scraping to final display in the frontend.

---

## 📊 Data Lifecycle Overview

```
SCRAPE → VALIDATE → STORE → PROCESS → SERVE → DISPLAY
```

---

## Phase 1: Collection (Scraping)

### Step 1: Job Creation

**Trigger:**
- Manual: User clicks "Scrape Now"
- Scheduled: Cron job (future)
- API: External system triggers

**Action:**
```typescript
// API creates job record
POST /api/v1/scraper/start
{
  "store": "google_play",
  "jobType": "top_apps",
  "region": "US"
}

// Database: INSERT INTO scraper_jobs
{
  id: "660e8400-e29b-41d4-a716-446655440000",
  store: "google_play",
  job_type: "top_apps",
  region: "US",
  status: "pending",
  created_at: "2025-11-17T10:00:00Z"
}
```

**State:** `pending`

---

### Step 2: Queue Assignment

**Action:**
```typescript
// Job added to BullMQ queue
scraperQueue.add({
  jobId: "660e8400-e29b-41d4-a716-446655440000",
  store: "google_play",
  jobType: "top_apps",
  region: "US"
});

// Redis stores job data
Redis: {
  "bull:scraper:660e8400...": {
    data: {...},
    opts: {...},
    timestamp: 1734432000000
  }
}
```

**State:** `pending` (in queue)

---

### Step 3: Worker Pickup

**Action:**
```typescript
// Worker picks up job
scraperWorker.process(async (job) => {
  const { jobId, store, jobType, region } = job.data;
  
  // Update database: status = 'running'
  await db.update(scraperJobs)
    .set({ status: 'running', started_at: new Date() })
    .where(eq(scraperJobs.id, jobId));
});
```

**State:** `running`

---

### Step 4: Scraping Execution

**Action:**
```typescript
// Create scraper instance
const scraper = createScraper('google_play', 'US');

// Scrape top apps
const apps = await scraper.scrapeTopApps(undefined, 50);

// For each app:
for (const appId of appIds) {
  await waitRateLimit(2000);  // 2 second delay
  const html = await axios.get(`https://play.google.com/store/apps/details?id=${appId}`);
  const appData = parseHTML(html);
  scrapedApps.push(appData);
}
```

**Raw Data Extracted:**
```typescript
{
  storeId: "com.spotify.music",
  name: "Spotify",
  developer: "Spotify AB",
  category: "Music & Audio",
  rating: 450,  // 4.5 stars (out of 500)
  reviewCount: 12500000,
  downloads: "1B+",
  price: 0,
  hasIAP: true,
  description: "Music for everyone...",
  iconUrl: "https://...",
  screenshots: ["https://...", ...],
  releaseDate: "2011-07-14",
  lastUpdated: "2025-11-15",
  version: "8.9.0"
}
```

**State:** `running` (scraping in progress)

---

## Phase 2: Validation

### Step 5: Data Validation

**Action:**
```typescript
// Zod schema validation
const appSchema = z.object({
  storeId: z.string().min(1),
  name: z.string().min(1).max(255),
  rating: z.number().int().min(0).max(500).optional(),
  // ... more fields
});

// Validate each scraped app
for (const appData of scrapedApps) {
  try {
    const validated = appSchema.parse(appData);
    validApps.push(validated);
  } catch (error) {
    invalidApps.push({ app: appData, error });
  }
}
```

**Validation Checks:**
- Required fields present
- Data types correct
- Value ranges valid (e.g., rating 0-500)
- String lengths within limits

**State:** Validated or rejected

---

## Phase 3: Storage

### Step 6: Database Upsert

**Action:**
```typescript
// For each validated app
for (const appData of validApps) {
  // Check if exists
  const existing = await db.select()
    .from(apps)
    .where(eq(apps.storeId, appData.storeId))
    .limit(1);
  
  if (existing.length > 0) {
    // UPDATE existing app
    await db.update(apps)
      .set({
        ...appData,
        lastScrapedAt: new Date(),
      })
      .where(eq(apps.id, existing[0].id));
  } else {
    // INSERT new app
    await db.insert(apps).values({
      ...appData,
      createdAt: new Date(),
      lastScrapedAt: new Date(),
    });
  }
  
  // Update progress
  savedCount++;
  await job.updateProgress(Math.round((savedCount / validApps.length) * 100));
}
```

**Database State:**
```sql
-- apps table
INSERT INTO apps (
  id, store_id, name, developer, category, rating, ...
) VALUES (
  '550e8400-e29b-41d4-a716-446655440000',
  'com.spotify.music',
  'Spotify',
  'Spotify AB',
  'Music & Audio',
  450,
  ...
);
```

**State:** Stored in database

---

### Step 7: Related Data Creation

**Action:**
```typescript
// Create ranking record (if ranking changed)
if (appData.ranking !== existingApp.ranking) {
  await db.insert(appRankings).values({
    appId: app.id,
    store: 'google_play',
    category: app.category,
    rank: appData.ranking,
    rankType: 'category',
    region: 'US',
    recordedAt: new Date(),
  });
}

// Create reviews (if reviews scraped)
if (appData.reviews) {
  for (const review of appData.reviews) {
    await db.insert(appReviews).values({
      appId: app.id,
      rating: review.rating,
      comment: review.comment,
      author: review.author,
      createdAt: review.date,
    });
  }
}
```

**State:** Complete data stored

---

## Phase 4: Processing (Future)

### Step 8: Analytics Calculation

**Action:**
```typescript
// Calculate opportunity score
const opportunityScore = calculateOpportunityScore(app);

// Calculate market saturation
const marketSaturation = calculateMarketSaturation(app.category);

// Calculate growth rate
const growthRate = calculateGrowthRate(app);

// Store analytics
await db.insert(appAnalytics).values({
  appId: app.id,
  opportunityScore,
  marketSaturation,
  growthRate,
  calculatedAt: new Date(),
});
```

**State:** Analytics calculated

---

### Step 9: AI Analysis (Future)

**Action:**
```typescript
// OpenAI integration
const insights = await openai.chat.completions.create({
  model: "gpt-4",
  messages: [{
    role: "system",
    content: "Analyze this app and provide insights..."
  }, {
    role: "user",
    content: JSON.stringify(app)
  }]
});

// Store AI insights
await db.update(apps)
  .set({ aiInsights: insights.choices[0].message.content })
  .where(eq(apps.id, app.id));
```

**State:** AI insights generated

---

## Phase 5: Serving (API)

### Step 10: API Request

**Action:**
```typescript
// Client requests apps
GET /api/v1/apps?store=google_play&limit=20

// Controller validates query
validateQuery(listAppsSchema);

// Service queries database
const apps = await db.select()
  .from(apps)
  .where(eq(apps.store, 'google_play'))
  .limit(20);
```

**State:** Data retrieved

---

### Step 11: Response Formatting

**Action:**
```typescript
// Format response
const response = {
  success: true,
  data: {
    apps: apps.map(app => ({
      id: app.id,
      name: app.name,
      rating: app.rating / 100,  // Convert to stars
      reviewCount: app.reviewCount,
      // ... more fields
    })),
    pagination: {
      page: 1,
      limit: 20,
      total: 150,
    },
  },
};

// Return JSON
res.json(response);
```

**State:** Data formatted and sent

---

## Phase 6: Display (Frontend - Future)

### Step 12: Frontend Rendering

**Action:**
```typescript
// Frontend receives JSON
const response = await fetch('/api/v1/apps');

// Render app cards
apps.forEach(app => {
  renderAppCard({
    name: app.name,
    icon: app.iconUrl,
    rating: app.rating,
    reviews: app.reviewCount,
  });
});
```

**State:** Displayed to user

---

## 🔄 Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ PHASE 1: COLLECTION                                         │
├─────────────────────────────────────────────────────────────┤
│ 1. Job Created (pending)                                    │
│ 2. Added to Queue (Redis)                                    │
│ 3. Worker Picks Up (running)                                │
│ 4. Scraper Executes (HTTP requests, HTML parsing)           │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ PHASE 2: VALIDATION                                         │
├─────────────────────────────────────────────────────────────┤
│ 5. Zod Schema Validation                                    │
│    ├─ Valid → Continue                                      │
│    └─ Invalid → Log & Skip                                 │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ PHASE 3: STORAGE                                            │
├─────────────────────────────────────────────────────────────┤
│ 6. Database Upsert (INSERT or UPDATE)                      │
│ 7. Related Data Created (rankings, reviews)                 │
│ 8. Job Completed (status = 'completed')                     │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ PHASE 4: PROCESSING (Future)                               │
├─────────────────────────────────────────────────────────────┤
│ 9. Analytics Calculated                                     │
│ 10. AI Insights Generated                                    │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ PHASE 5: SERVING                                            │
├─────────────────────────────────────────────────────────────┤
│ 11. API Request Received                                    │
│ 12. Database Query Executed                                │
│ 13. Response Formatted & Sent                                │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ PHASE 6: DISPLAY (Future)                                   │
├─────────────────────────────────────────────────────────────┤
│ 14. Frontend Receives JSON                                  │
│ 15. Data Rendered in UI                                     │
└─────────────────────────────────────────────────────────────┘
```

---

## ⏱️ Timeline

**Phase 1 (Collection):** 5-10 minutes (50 apps × 2s delay)  
**Phase 2 (Validation):** <1 second  
**Phase 3 (Storage):** 10-30 seconds (database writes)  
**Phase 4 (Processing):** Future (analytics, AI)  
**Phase 5 (Serving):** 50-200ms (API response)  
**Phase 6 (Display):** <100ms (frontend rendering)

**Total Time (Scrape to Display):** ~6-11 minutes

---

## 🎯 Key Takeaways

1. **Data flows through 6 phases:** Collection → Validation → Storage → Processing → Serving → Display
2. **Each phase transforms data:** Raw HTML → Validated objects → Database records → Processed insights → API responses → UI elements
3. **State tracking:** Jobs track progress through `pending` → `running` → `completed`
4. **Error handling:** Invalid data is logged and skipped, doesn't stop the process
5. **Future phases:** Analytics and AI processing will add more value to stored data

---

_Last updated: 2025-11-17_

