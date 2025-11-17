# 06 - Database Layer (Deep Dive)

**Complete Database Schema Explanation**

_Last updated: 2025-11-17_

---

## 🗄️ Database Overview

**Database:** PostgreSQL 16  
**ORM:** Drizzle ORM 0.29  
**Driver:** postgres 3.4  
**Total Tables:** 6  
**Total Enums:** 4  
**Total Indexes:** 26  
**Schema File:** `src/database/schema.ts`

---

## 📊 Schema Philosophy

### Design Principles

**1. Normalization with Pragmatism**
- Normalized to 3NF where it makes sense
- Denormalized for performance (e.g., review_count in apps table)
- JSONB for flexible, non-queryable metadata

**2. Historical Tracking**
- Every table has `createdAt` timestamp
- `lastScrapedAt` tracks data freshness
- Separate tables for time-series data (rankings)

**3. Multi-Store Support**
- `store` enum in every relevant table
- `storeId` + `store` + `region` uniqueness
- Store-agnostic schema design

**4. Performance First**
- Strategic indexes on all query patterns
- Composite indexes for common filters
- Unique constraints prevent duplicates

**5. Type Safety**
- Enums for constrained values
- NOT NULL where appropriate
- Foreign keys enforce referential integrity

---

## 🎯 Enums (4 Total)

### 1. `storeEnum`

```typescript
export const storeEnum = pgEnum('store', [
  'google_play',
  'apple_store',
  'huawei_store',
  'samsung_store'
]);
```

**Purpose:** Identify which app store the data comes from

**Values:**
- `google_play` - Google Play Store (Android)
- `apple_store` - Apple App Store (iOS)
- `huawei_store` - Huawei AppGallery (future)
- `samsung_store` - Samsung Galaxy Store (future)

**Why enum:**
- ✅ Type safety (can't insert invalid store)
- ✅ Database-level constraint
- ✅ Better performance than VARCHAR
- ✅ Self-documenting

**Used in:** apps, app_rankings, app_reviews, app_analytics, scraper_jobs, market_stats

---

### 2. `rankTypeEnum`

```typescript
export const rankTypeEnum = pgEnum('rank_type', [
  'free',
  'paid',
  'grossing',
  'new',
  'trending'
]);
```

**Purpose:** Categorize different types of app rankings

**Values:**
- `free` - Top free apps ranking
- `paid` - Top paid apps ranking
- `grossing` - Top grossing apps (by revenue)
- `new` - New releases / new & noteworthy
- `trending` - Trending apps (rising in popularity)

**Why these types:**
- Different stores have different ranking lists
- Users care about different metrics
- Historical tracking of each type separately

**Used in:** app_rankings

---

### 3. `jobStatusEnum`

```typescript
export const jobStatusEnum = pgEnum('job_status', [
  'pending',
  'running',
  'completed',
  'failed',
  'cancelled'
]);
```

**Purpose:** Track scraping job lifecycle

**Values:**
- `pending` - Job created, waiting for worker
- `running` - Worker actively processing
- `completed` - Job finished successfully
- `failed` - Job failed (after retries)
- `cancelled` - Job manually cancelled

**State transitions:**
```
pending → running → completed
pending → running → failed
pending → cancelled
running → cancelled
```

**Used in:** scraper_jobs

---

### 4. `jobTypeEnum`

```typescript
export const jobTypeEnum = pgEnum('job_type', [
  'full_scrape',
  'top_apps',
  'category',
  'reviews',
  'rankings_update'
]);
```

**Purpose:** Define what kind of scraping job to run

**Values:**
- `full_scrape` - Scrape all apps (expensive, rare)
- `top_apps` - Scrape top N apps across categories
- `category` - Scrape specific category
- `reviews` - Scrape reviews for specific apps
- `rankings_update` - Update ranking data only

**Why different types:**
- Different scope, different duration
- Different priority levels
- Different scheduling needs

**Used in:** scraper_jobs

---

## 📋 Tables (6 Total)

---

## 1. `apps` Table (Core Entity)

**Purpose:** Store core metadata for every app across all stores

**Columns:** 27  
**Indexes:** 7  
**Relationships:** Parent to rankings, reviews, analytics

### Column Breakdown

#### Identity Columns
```typescript
id: uuid('id').defaultRandom().primaryKey()
```
- **Type:** UUID (Universally Unique Identifier)
- **Purpose:** Primary key, internal reference
- **Why UUID:** Distributed system-friendly, no collisions
- **Example:** `550e8400-e29b-41d4-a716-446655440000`

```typescript
storeId: varchar('store_id', { length: 255 }).notNull()
```
- **Type:** VARCHAR(255)
- **Purpose:** App's ID in the store (package name or bundle ID)
- **Required:** Yes
- **Examples:**
  - Google Play: `com.spotify.music`
  - Apple Store: `324684580`

```typescript
store: storeEnum('store').notNull()
```
- **Type:** ENUM (store)
- **Purpose:** Which store this app is from
- **Required:** Yes
- **Values:** `google_play`, `apple_store`, etc.

#### App Identity
```typescript
name: varchar('name', { length: 255 }).notNull()
```
- **Type:** VARCHAR(255)
- **Purpose:** App display name
- **Required:** Yes
- **Example:** "Spotify: Music and Podcasts"

```typescript
packageName: varchar('package_name', { length: 255 })
```
- **Type:** VARCHAR(255), nullable
- **Purpose:** Android package name
- **Example:** `com.spotify.music`
- **Only for:** Google Play, Samsung, Huawei

```typescript
bundleId: varchar('bundle_id', { length: 255 })
```
- **Type:** VARCHAR(255), nullable
- **Purpose:** iOS bundle identifier
- **Example:** `com.spotify.client`
- **Only for:** Apple App Store

#### Categorization
```typescript
category: varchar('category', { length: 100 })
```
- **Type:** VARCHAR(100), nullable
- **Purpose:** App category/genre
- **Examples:** "Music & Audio", "Games", "Productivity"
- **Why nullable:** Some apps don't have clear category

```typescript
developer: varchar('developer', { length: 255 })
developerId: varchar('developer_id', { length: 255 })
```
- **Type:** VARCHAR(255), nullable
- **Purpose:** Developer/publisher information
- **Examples:**
  - developer: "Spotify AB"
  - developerId: "6964792260" (Apple) or "Spotify+AB" (Google)

#### Content
```typescript
description: text('description')
shortDescription: text('short_description')
```
- **Type:** TEXT, nullable
- **Purpose:** App descriptions (full and short)
- **Why TEXT:** Can be very long (thousands of characters)
- **Usage:** Search, AI analysis, user display

#### Media
```typescript
icon: text('icon')
```
- **Type:** TEXT, nullable
- **Purpose:** URL to app icon image
- **Example:** `https://play-lh.googleusercontent.com/...`

```typescript
screenshots: jsonb('screenshots')
```
- **Type:** JSONB, nullable
- **Purpose:** Array of screenshot URLs
- **Example:** `["https://...", "https://...", ...]`
- **Why JSONB:** Flexible array, can query if needed

#### Metrics
```typescript
rating: integer('rating')
```
- **Type:** INTEGER, nullable
- **Purpose:** App rating (0-500 scale)
- **Why 0-500:** Avoid floating point issues
- **Conversion:** 4.5 stars = 450
- **Range:** 0 (0 stars) to 500 (5 stars)

```typescript
reviewCount: integer('review_count').default(0)
```
- **Type:** INTEGER, default 0
- **Purpose:** Total number of reviews
- **Why denormalized:** Frequently queried, expensive to count

```typescript
downloadCount: integer('download_count')
```
- **Type:** INTEGER, nullable
- **Purpose:** Total downloads/installs
- **Note:** Not all stores provide this
- **Example:** 1000000000 (1 billion)

#### Pricing
```typescript
price: integer('price').default(0)
currency: varchar('currency', { length: 10 }).default('USD')
inAppPurchases: boolean('in_app_purchases').default(false)
```
- **price:** In cents (999 = $9.99)
- **currency:** ISO 4217 code (USD, EUR, INR)
- **inAppPurchases:** Has IAP or not

**Why cents:** Avoid floating point precision issues

#### Technical Details
```typescript
version: varchar('version', { length: 50 })
size: integer('size')
```
- **version:** App version string ("1.2.3", "2024.11.1")
- **size:** App size in bytes

#### Temporal Data
```typescript
releasedAt: timestamp('released_at', { withTimezone: true })
updatedAt: timestamp('updated_at', { withTimezone: true })
```
- **releasedAt:** Initial release date
- **updatedAt:** Last update date
- **withTimezone:** Store timezone info (important for global app)

#### Regional Data
```typescript
region: varchar('region', { length: 5 }).notNull()
```
- **Type:** VARCHAR(5), required
- **Purpose:** Country/region code
- **Format:** ISO 3166-1 alpha-2 (US, IN, GB, etc.)
- **Why required:** Same app can have different data per region

#### Metadata & Tracking
```typescript
metadata: jsonb('metadata')
```
- **Type:** JSONB, nullable
- **Purpose:** Store-specific or extra data
- **Example:** `{ "contentRating": "Everyone", "editorChoice": true }`

```typescript
createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
lastScrapedAt: timestamp('last_scraped_at', { withTimezone: true }).defaultNow()
```
- **createdAt:** When record was first created in our DB
- **lastScrapedAt:** When we last updated this app's data
- **Usage:** Data freshness tracking, staleness detection

### Indexes

```typescript
storeIdIdx: index('idx_apps_store_id').on(table.storeId)
```
**Purpose:** Fast lookup by store ID  
**Query:** `WHERE storeId = 'com.spotify.music'`

```typescript
storeIdx: index('idx_apps_store').on(table.store)
```
**Purpose:** Filter by store  
**Query:** `WHERE store = 'google_play'`

```typescript
categoryIdx: index('idx_apps_category').on(table.category)
```
**Purpose:** Filter by category  
**Query:** `WHERE category = 'Music & Audio'`

```typescript
developerIdx: index('idx_apps_developer').on(table.developer)
```
**Purpose:** Find all apps by developer  
**Query:** `WHERE developer = 'Spotify AB'`

```typescript
regionIdx: index('idx_apps_region').on(table.region)
```
**Purpose:** Filter by region  
**Query:** `WHERE region = 'US'`

```typescript
storeRegionIdx: index('idx_apps_store_region').on(table.store, table.region)
```
**Purpose:** Composite index for common filter combination  
**Query:** `WHERE store = 'google_play' AND region = 'US'`

```typescript
uniqueAppPerStoreRegion: uniqueIndex('unique_app_per_store_region')
  .on(table.storeId, table.store, table.region)
```
**Purpose:** Prevent duplicate apps  
**Constraint:** One app per (storeId + store + region) combination  
**Why:** Same app can exist in multiple regions with different data

### Design Decisions

**Why separate packageName and bundleId?**
- Different stores use different identifiers
- Keeps data clean and queryable
- Easier validation

**Why integer for rating instead of decimal?**
- Avoids floating point precision issues
- Faster comparisons and sorting
- Easy to convert (divide by 100)

**Why JSONB for screenshots?**
- Number of screenshots varies
- Don't need to query individual screenshots
- Flexible for future additions

**Why denormalize reviewCount?**
- Frequently displayed
- Expensive to COUNT(*) on reviews table
- Updated when reviews are scraped

---

## 2. `app_rankings` Table (Time-Series Data)

**Purpose:** Track app rankings over time for trend analysis

**Columns:** 9  
**Indexes:** 5  
**Parent:** apps (foreign key)

### Column Breakdown

```typescript
id: uuid('id').defaultRandom().primaryKey()
appId: uuid('app_id').notNull().references(() => apps.id, { onDelete: 'cascade' })
```
- **id:** Primary key
- **appId:** Foreign key to apps table
- **onDelete: cascade:** Delete rankings when app is deleted

```typescript
store: storeEnum('store').notNull()
category: varchar('category', { length: 100 })
region: varchar('region', { length: 5 }).notNull()
```
- **store:** Which store (redundant but useful for queries)
- **category:** Which category ranking (nullable = overall ranking)
- **region:** Which region's ranking

```typescript
rankType: rankTypeEnum('rank_type').notNull()
rank: integer('rank').notNull()
```
- **rankType:** free/paid/grossing/new/trending
- **rank:** Position in ranking (1 = #1, 2 = #2, etc.)

```typescript
date: timestamp('date', { withTimezone: true }).defaultNow()
createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
```
- **date:** When this ranking was observed
- **createdAt:** When we recorded it

### Indexes

```typescript
uniqueRankingPerDay: uniqueIndex('unique_ranking_per_day')
  .on(table.appId, table.rankType, table.category, table.date)
```
**Purpose:** One ranking per app per type per category per day  
**Prevents:** Duplicate ranking entries

### Use Cases

**Trend Analysis:**
```sql
SELECT date, rank 
FROM app_rankings 
WHERE appId = '...' AND rankType = 'free'
ORDER BY date DESC
LIMIT 30;
-- Shows ranking trend over last 30 days
```

**Ranking Changes:**
```sql
SELECT 
  today.rank - yesterday.rank AS rank_change
FROM app_rankings today
JOIN app_rankings yesterday 
  ON today.appId = yesterday.appId
WHERE today.date = CURRENT_DATE
  AND yesterday.date = CURRENT_DATE - 1;
-- Shows daily ranking changes
```

---

## 3. `app_reviews` Table (User Feedback)

**Purpose:** Store user reviews for sentiment analysis and insights

**Columns:** 14  
**Indexes:** 4  
**Parent:** apps (foreign key)

### Column Breakdown

```typescript
reviewId: varchar('review_id', { length: 255 })
author: varchar('author', { length: 255 })
```
- **reviewId:** Review ID from the store
- **author:** Username of reviewer

```typescript
rating: integer('rating').notNull()
title: varchar('title', { length: 500 })
content: text('content')
```
- **rating:** Star rating (1-5)
- **title:** Review title/headline
- **content:** Full review text

```typescript
date: timestamp('date', { withTimezone: true })
helpful: integer('helpful').default(0)
```
- **date:** When review was posted
- **helpful:** Number of "helpful" votes

```typescript
region: varchar('region', { length: 5 })
version: varchar('version', { length: 50 })
```
- **region:** Reviewer's region
- **version:** App version reviewed

### Indexes

```typescript
uniqueReviewPerStore: uniqueIndex('unique_review_per_store')
  .on(table.store, table.reviewId)
```
**Purpose:** Prevent duplicate reviews  
**Constraint:** One review per (store + reviewId)

### Use Cases

**Sentiment Analysis:**
```sql
SELECT 
  rating,
  COUNT(*) as count,
  AVG(rating) as avg_rating
FROM app_reviews
WHERE appId = '...'
  AND date > NOW() - INTERVAL '30 days'
GROUP BY rating;
-- Recent rating distribution
```

**Common Complaints:**
```sql
SELECT content
FROM app_reviews
WHERE appId = '...'
  AND rating <= 2
ORDER BY helpful DESC
LIMIT 100;
-- Most helpful negative reviews for AI analysis
```

---

## 4. `app_analytics` Table (AI Insights)

**Purpose:** Store AI-generated insights and opportunity scores

**Columns:** 12  
**Indexes:** 3  
**Relationship:** One-to-one with apps

### Column Breakdown

```typescript
opportunityScore: integer('opportunity_score')
growthRate: integer('growth_rate')
competitionLevel: varchar('competition_level', { length: 50 })
```
- **opportunityScore:** 0-100 score (higher = better opportunity)
- **growthRate:** Percentage growth rate
- **competitionLevel:** "low", "medium", "high"

```typescript
trendAnalysis: jsonb('trend_analysis')
sentimentScore: integer('sentiment_score')
features: jsonb('features')
suggestions: jsonb('suggestions')
```
- **trendAnalysis:** Trend data (JSON)
- **sentimentScore:** -100 to +100 (negative to positive)
- **features:** Detected features array
- **suggestions:** AI recommendations

```typescript
aiSummary: text('ai_summary')
```
- **aiSummary:** AI-generated text summary

### Indexes

```typescript
appIdUniqueIdx: uniqueIndex('idx_analytics_app_id').on(table.appId)
```
**Purpose:** One-to-one relationship with apps  
**Constraint:** One analytics record per app

### Use Cases

**Find Opportunities:**
```sql
SELECT a.name, aa.opportunityScore
FROM apps a
JOIN app_analytics aa ON a.id = aa.appId
WHERE aa.opportunityScore > 70
ORDER BY aa.opportunityScore DESC;
-- High opportunity apps
```

---

## 5. `scraper_jobs` Table (Job Tracking)

**Purpose:** Track scraping job execution and status

**Columns:** 13  
**Indexes:** 3  
**No foreign keys** (independent tracking)

### Column Breakdown

```typescript
store: storeEnum('store').notNull()
jobType: jobTypeEnum('job_type').notNull()
region: varchar('region', { length: 5 })
```
- **store:** Target store
- **jobType:** Type of scraping job
- **region:** Target region

```typescript
status: jobStatusEnum('status').notNull().default('pending')
progress: integer('progress').default(0)
totalItems: integer('total_items')
processedItems: integer('processed_items').default(0)
errorCount: integer('error_count').default(0)
```
- **status:** Job lifecycle status
- **progress:** 0-100 percentage
- **totalItems:** How many items to process
- **processedItems:** How many completed
- **errorCount:** How many failed

```typescript
startedAt: timestamp('started_at', { withTimezone: true })
completedAt: timestamp('completed_at', { withTimezone: true })
createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
```
- **startedAt:** When worker picked up job
- **completedAt:** When job finished
- **createdAt:** When job was created

```typescript
metadata: jsonb('metadata')
```
- **metadata:** Job-specific data (category, filters, etc.)

### Use Cases

**Monitor Active Jobs:**
```sql
SELECT * FROM scraper_jobs
WHERE status = 'running'
ORDER BY startedAt;
-- Currently running jobs
```

**Job Success Rate:**
```sql
SELECT 
  status,
  COUNT(*) as count,
  AVG(processedItems) as avg_processed
FROM scraper_jobs
WHERE createdAt > NOW() - INTERVAL '7 days'
GROUP BY status;
-- Job statistics
```

---

## 6. `market_stats` Table (Aggregated Metrics)

**Purpose:** Store pre-calculated market statistics

**Columns:** 12  
**Indexes:** 4  
**No foreign keys** (aggregated data)

### Column Breakdown

```typescript
date: timestamp('date', { withTimezone: true }).notNull()
store: storeEnum('store').notNull()
region: varchar('region', { length: 5 }).notNull()
category: varchar('category', { length: 100 })
```
- **date:** Statistics date
- **store:** Which store
- **region:** Which region
- **category:** Specific category (nullable = all categories)

```typescript
totalApps: integer('total_apps').default(0)
newApps: integer('new_apps').default(0)
updatedApps: integer('updated_apps').default(0)
```
- **totalApps:** Total app count
- **newApps:** New apps added
- **updatedApps:** Apps updated

```typescript
avgRating: integer('avg_rating')
totalDownloads: integer('total_downloads')
```
- **avgRating:** Average rating (0-500 scale)
- **totalDownloads:** Sum of all downloads

```typescript
statistics: jsonb('statistics')
```
- **statistics:** Additional metrics (JSON)

### Indexes

```typescript
uniqueStatsPerDay: uniqueIndex('unique_stats_per_day')
  .on(table.date, table.store, table.region, table.category)
```
**Purpose:** One stats record per day per combination  
**Prevents:** Duplicate statistics

### Use Cases

**Category Growth:**
```sql
SELECT 
  category,
  newApps,
  (newApps::float / totalApps) * 100 as growth_rate
FROM market_stats
WHERE date = CURRENT_DATE
  AND store = 'google_play'
  AND region = 'US'
ORDER BY growth_rate DESC;
-- Fastest growing categories
```

---

## 🔗 Relationships

```
apps (1) ←→ (N) app_rankings
apps (1) ←→ (N) app_reviews
apps (1) ←→ (1) app_analytics

scraper_jobs (independent)
market_stats (independent)
```

**Cascade Deletes:**
- Delete app → deletes all rankings, reviews, analytics
- Maintains referential integrity

---

## 📈 Query Performance

**Estimated Query Times (1M apps):**
- Get app by ID: ~1ms (primary key)
- List apps by store: ~50ms (indexed)
- Search apps by name: ~200ms (full-text search)
- Get app with analytics: ~2ms (join + indexes)
- Count apps by category: ~100ms (indexed)

---

**Next:** Read [07-api-endpoints.md](07-api-endpoints.md) for API documentation.

