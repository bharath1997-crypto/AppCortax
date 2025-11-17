# 08 - Scraper System Architecture

**Complete Scraping Engine Documentation**

_Last updated: 2025-11-17_

---

## 🕷️ Scraper Overview

**Purpose:** Collect app metadata from multiple app stores automatically

**Stores Supported:**
- ✅ Google Play Store (Android)
- ✅ Apple App Store (iOS)
- 🎯 Huawei AppGallery (planned)
- 🎯 Samsung Galaxy Store (planned)
- 🎯 Xiaomi Mi Store (planned)

**Architecture Pattern:** Strategy Pattern with Factory

---

## 🏗️ Scraper Architecture

### Class Hierarchy

```
BaseScraper (Abstract)
├── GooglePlayScraper (Concrete)
├── AppleStoreScraper (Concrete)
├── HuaweiScraper (Future)
└── SamsungScraper (Future)
```

### Factory Pattern

```typescript
// src/scrapers/index.ts
export function createScraper(
  store: StoreType,
  region: string = 'US'
): BaseScraper {
  const scrapers = {
    google_play: GooglePlayScraper,
    apple_store: AppleStoreScraper,
  };
  
  const ScraperClass = scrapers[store];
  return new ScraperClass(region);
}

// Usage
const scraper = createScraper('google_play', 'US');
const apps = await scraper.scrapeTopApps('Music', 50);
```

**Benefits:**
- Easy to add new scrapers
- Consistent interface
- Type-safe store selection
- Region-specific scraping

---

## 🎯 BaseScraper (Abstract Class)

**File:** `src/scrapers/base.scraper.ts`

### Abstract Methods (Must Implement)

```typescript
abstract scrapeApp(id: string): Promise<AppData>;
abstract scrapeTopApps(category?: string, limit?: number): Promise<AppData[]>;
abstract searchApps(query: string, limit?: number): Promise<AppData[]>;
abstract getStoreName(): string;
```

### Utility Methods (Provided)

#### 1. Rate Limiting
```typescript
protected async waitRateLimit(): Promise<void> {
  await new Promise(resolve => 
    setTimeout(resolve, this.rateLimitDelayMs)
  );
}
```

**Purpose:** Prevent overwhelming app stores  
**Default delay:** 2000ms (2 seconds)  
**Configurable:** `SCRAPER_RATE_LIMIT_DELAY_MS` env var

**Usage:**
```typescript
for (const appId of appIds) {
  await this.waitRateLimit();  // Wait 2s
  const app = await this.scrapeApp(appId);
}
```

#### 2. Retry Logic
```typescript
protected async retry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000;  // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
}
```

**Backoff Strategy:**
- Attempt 1: Immediate
- Attempt 2: Wait 2 seconds
- Attempt 3: Wait 4 seconds
- Attempt 4: Wait 8 seconds

**Usage:**
```typescript
const html = await this.retry(async () => {
  const response = await axios.get(url);
  return response.data;
});
```

#### 3. Data Validation
```typescript
protected validateAppData(data: Partial<AppData>): boolean {
  // Required fields
  if (!data.storeId || !data.name || !data.store) {
    return false;
  }
  
  // Rating range
  if (data.rating !== undefined && 
      (data.rating < 0 || data.rating > 500)) {
    return false;
  }
  
  return true;
}
```

#### 4. Data Normalization
```typescript
protected normalizeRating(rating: number | string | undefined): number | undefined {
  if (rating === undefined) return undefined;
  const num = typeof rating === 'string' ? parseFloat(rating) : rating;
  if (isNaN(num)) return undefined;
  return Math.round(num * 100);  // 4.5 → 450
}

protected normalizePrice(price: number | string | undefined): number {
  if (price === undefined || price === null) return 0;
  const num = typeof price === 'string' 
    ? parseFloat(price.replace(/[^0-9.]/g, '')) 
    : price;
  if (isNaN(num)) return 0;
  return Math.round(num * 100);  // $9.99 → 999
}
```

**Why normalize:**
- Avoid floating point precision issues
- Consistent data types
- Database-friendly integers

---

## 🤖 GooglePlayScraper

**File:** `src/scrapers/google-play.scraper.ts`

### Target URLs

```typescript
BASE_URL = 'https://play.google.com/store/apps'

// App details
`${BASE_URL}/details?id=${packageName}&hl=en&gl=${region}`

// Top apps
`${BASE_URL}/collection/cluster_topselling_free?hl=en&gl=${region}`

// Search
`${BASE_URL}/search?q=${query}&c=apps&hl=en&gl=${region}`
```

### Technology Stack

**HTTP Client:** Axios  
**HTML Parser:** Cheerio (jQuery-like API)  
**No API Key Required:** Web scraping

### Method: `scrapeApp(packageName)`

**Purpose:** Fetch detailed metadata for a single app

**Process:**
1. Build URL with package name and region
2. Fetch HTML with retry logic
3. Parse HTML with Cheerio
4. Extract data using CSS selectors
5. Normalize and validate data
6. Return AppData object

**Example:**
```typescript
const scraper = new GooglePlayScraper('US');
const app = await scraper.scrapeApp('com.spotify.music');

// Returns:
{
  storeId: 'com.spotify.music',
  store: 'google_play',
  name: 'Spotify: Music and Podcasts',
  packageName: 'com.spotify.music',
  category: 'Music & Audio',
  developer: 'Spotify AB',
  developerId: 'Spotify+AB',
  description: 'Spotify is a digital music service...',
  icon: 'https://play-lh.googleusercontent.com/...',
  screenshots: ['https://...', 'https://...'],
  rating: 450,  // 4.5 stars
  reviewCount: 15000000,
  downloadCount: 1000000000,
  price: 0,
  inAppPurchases: true,
  version: '8.9.0.123',
  region: 'US'
}
```

**CSS Selectors Used:**
```typescript
const $ = cheerio.load(html);

const name = $('h1[itemprop="name"]').text();
const rating = $('div[itemprop="ratingValue"]').text();
const reviewCount = $('span[aria-label*="ratings"]').text();
const developer = $('a[href*="/developer"]').text();
const category = $('a[itemprop="genre"]').text();
const description = $('div[itemprop="description"]').text();
const icon = $('img[itemprop="image"]').attr('src');
```

**Error Handling:**
- 404 Not Found → App doesn't exist
- Rate limited → Retry with backoff
- Parse error → Log and skip field

**Performance:** ~2-3 seconds per app (including rate limit delay)

### Method: `scrapeTopApps(category, limit)`

**Purpose:** Fetch top N apps in a category

**Process:**
1. Fetch top apps list page
2. Extract app IDs from HTML
3. For each app ID:
   - Wait for rate limit
   - Call `scrapeApp(appId)`
   - Store in results array
4. Return array of AppData

**Example:**
```typescript
const apps = await scraper.scrapeTopApps('Music & Audio', 50);
// Returns array of 50 apps
```

**Performance:** ~2 minutes for 50 apps (50 × 2s delay + processing)

### Method: `searchApps(query, limit)`

**Purpose:** Search for apps by keyword

**Process:**
1. Build search URL with query
2. Fetch search results page
3. Parse app list from HTML
4. Extract basic info (name, ID, rating)
5. Optionally fetch full details for each

**Example:**
```typescript
const apps = await scraper.searchApps('meditation', 20);
```

---

## 🍎 AppleStoreScraper

**File:** `src/scrapers/apple-store.scraper.ts`

### Target APIs

```typescript
// iTunes Search API (Official, Public)
SEARCH_API = 'https://itunes.apple.com/search'
LOOKUP_API = 'https://itunes.apple.com/lookup'

// RSS Feed
RSS_FEED = 'https://itunes.apple.com/rss/topfreeapplications/limit={limit}/json'
```

### Technology Stack

**HTTP Client:** Axios  
**Response Format:** JSON (no HTML parsing needed!)  
**No API Key Required:** Public iTunes API

### Method: `scrapeApp(appId)`

**Purpose:** Fetch detailed metadata for a single app

**Process:**
1. Build lookup URL with app ID
2. Fetch JSON response
3. Parse JSON (no HTML parsing!)
4. Map iTunes fields to our schema
5. Return AppData object

**Example:**
```typescript
const scraper = new AppleStoreScraper('US');
const app = await scraper.scrapeApp('324684580');  // Spotify app ID

// iTunes API Response:
{
  "results": [{
    "trackId": 324684580,
    "trackName": "Spotify: Music and Podcasts",
    "bundleId": "com.spotify.client",
    "artistName": "Spotify AB",
    "primaryGenreName": "Music",
    "description": "Spotify is a digital music service...",
    "artworkUrl512": "https://...",
    "screenshotUrls": ["https://...", "https://..."],
    "averageUserRating": 4.5,
    "userRatingCount": 5000000,
    "price": 0.0,
    "version": "8.9.0",
    "fileSizeBytes": 50000000,
    "releaseDate": "2011-07-14T07:00:00Z",
    "currentVersionReleaseDate": "2025-11-10T00:00:00Z"
  }]
}

// Mapped to AppData:
{
  storeId: '324684580',
  store: 'apple_store',
  name: 'Spotify: Music and Podcasts',
  bundleId: 'com.spotify.client',
  category: 'Music',
  developer: 'Spotify AB',
  description: '...',
  icon: 'https://...',
  screenshots: ['https://...'],
  rating: 450,  // 4.5 × 100
  reviewCount: 5000000,
  price: 0,
  version: '8.9.0',
  size: 50000000,
  releasedAt: '2011-07-14T07:00:00Z',
  updatedAt: '2025-11-10T00:00:00Z',
  region: 'US'
}
```

**Field Mapping:**
```typescript
trackId → storeId
trackName → name
bundleId → bundleId
artistName → developer
primaryGenreName → category
averageUserRating → rating (× 100)
userRatingCount → reviewCount
artworkUrl512 → icon
screenshotUrls → screenshots
price → price (× 100)
fileSizeBytes → size
releaseDate → releasedAt
currentVersionReleaseDate → updatedAt
```

**Benefits of iTunes API:**
- ✅ Official API (no scraping gray area)
- ✅ JSON response (easy parsing)
- ✅ Reliable structure
- ✅ No rate limiting issues
- ✅ Fast responses

**Performance:** ~1 second per app (no rate limit delay needed)

### Method: `scrapeTopApps(category, limit)`

**Purpose:** Fetch top N apps

**Process:**
1. Fetch RSS feed for top apps
2. Parse JSON response
3. Extract app IDs
4. For each app ID:
   - Call `scrapeApp(appId)` for full details
5. Return array of AppData

**RSS Feed Example:**
```json
{
  "feed": {
    "entry": [
      {
        "id": {
          "attributes": {
            "im:id": "324684580"
          }
        },
        "im:name": {
          "label": "Spotify"
        }
      }
    ]
  }
}
```

### Method: `searchApps(query, limit)`

**Purpose:** Search for apps by keyword

**iTunes Search API:**
```
https://itunes.apple.com/search?term={query}&country={region}&entity=software&limit={limit}
```

**Example:**
```typescript
const apps = await scraper.searchApps('meditation', 20);
```

**Response:** Full app details in JSON (no need for second request!)

---

## ⚙️ Scraper Configuration

### Environment Variables

```env
# Rate limiting
SCRAPER_RATE_LIMIT_DELAY_MS=2000  # 2 seconds between requests

# Retry logic
SCRAPER_MAX_RETRIES=3  # Max retry attempts

# Timeout
SCRAPER_TIMEOUT_MS=30000  # 30 seconds
```

### Per-Scraper Settings

```typescript
class GooglePlayScraper extends BaseScraper {
  constructor(region: string = 'US') {
    super(region);
    this.rateLimitDelayMs = 2000;  // 2s delay
    this.timeout = 30000;  // 30s timeout
  }
}

class AppleStoreScraper extends BaseScraper {
  constructor(region: string = 'US') {
    super(region);
    this.rateLimitDelayMs = 1000;  // 1s delay (API is faster)
    this.timeout = 15000;  // 15s timeout
  }
}
```

---

## 🔄 Scraping Workflow

### Complete Flow

```
1. USER REQUEST
   POST /api/v1/scraper/start
   Body: { store: "google_play", jobType: "top_apps", region: "US" }
   
2. API CREATES JOB
   INSERT INTO scraper_jobs
   Status: pending
   
3. JOB ADDED TO QUEUE
   BullMQ.add('scraper', jobData)
   
4. WORKER PICKS UP JOB
   Worker.process(job)
   Update status: running
   
5. CREATE SCRAPER
   const scraper = createScraper('google_play', 'US')
   
6. EXECUTE SCRAPING
   const apps = await scraper.scrapeTopApps(undefined, 50)
   
   For each app:
   ├─ Wait 2 seconds (rate limit)
   ├─ Fetch app page
   ├─ Parse HTML
   ├─ Extract data
   ├─ Validate data
   └─ Add to results
   
7. STORE IN DATABASE
   For each app:
   ├─ Check if exists (SELECT WHERE storeId = ?)
   ├─ If exists: UPDATE
   ├─ If new: INSERT
   └─ Update lastScrapedAt
   
8. UPDATE JOB STATUS
   UPDATE scraper_jobs
   SET status = 'completed', progress = 100
   
9. CLIENT POLLS STATUS
   GET /api/v1/scraper/jobs/:id
   Response: { status: "completed", progress: 100 }
```

---

## 🛡️ Error Handling

### Error Types

**1. Network Errors**
```typescript
try {
  const response = await axios.get(url);
} catch (error) {
  if (error.code === 'ECONNREFUSED') {
    // Connection refused
  } else if (error.code === 'ETIMEDOUT') {
    // Timeout
  }
}
```

**2. HTTP Errors**
```typescript
if (response.status === 404) {
  // App not found
} else if (response.status === 429) {
  // Rate limited
} else if (response.status >= 500) {
  // Server error
}
```

**3. Parse Errors**
```typescript
try {
  const $ = cheerio.load(html);
  const name = $('h1').text();
} catch (error) {
  // HTML structure changed
  logger.error('Parse error', { error, html });
}
```

**4. Validation Errors**
```typescript
if (!this.validateAppData(appData)) {
  logger.warn('Invalid app data', { appData });
  continue;  // Skip this app
}
```

### Retry Strategy

```typescript
// Automatic retry for transient errors
const app = await this.retry(async () => {
  return await this.scrapeApp(appId);
}, 3);  // 3 attempts

// Exponential backoff:
// Attempt 1: Immediate
// Attempt 2: Wait 2s
// Attempt 3: Wait 4s
```

---

## 📊 Performance Metrics

### Google Play Scraper

**Single App:**
- Fetch: ~500ms
- Parse: ~100ms
- Rate limit delay: 2000ms
- **Total: ~2.6s per app**

**Top 50 Apps:**
- 50 apps × 2.6s = ~130 seconds (~2 minutes)
- Plus initial list fetch: ~5 seconds
- **Total: ~2.5 minutes**

### Apple Store Scraper

**Single App:**
- API call: ~300ms
- Parse JSON: ~50ms
- Rate limit delay: 1000ms
- **Total: ~1.4s per app**

**Top 50 Apps:**
- 50 apps × 1.4s = ~70 seconds
- Plus RSS feed fetch: ~2 seconds
- **Total: ~1.2 minutes**

**Apple is faster because:**
- Official JSON API (no HTML parsing)
- Shorter rate limit delay
- More reliable responses

---

## 🔮 Future Enhancements

### 1. Parallel Scraping
```typescript
// Current: Sequential
for (const appId of appIds) {
  await this.waitRateLimit();
  const app = await this.scrapeApp(appId);
}

// Future: Parallel with concurrency limit
const apps = await Promise.all(
  chunk(appIds, 5).map(async (chunk) => {
    return await Promise.all(
      chunk.map(id => this.scrapeApp(id))
    );
  })
);
```

### 2. Proxy Rotation
```typescript
const proxies = ['proxy1.com', 'proxy2.com', 'proxy3.com'];
const proxy = proxies[Math.floor(Math.random() * proxies.length)];

const response = await axios.get(url, {
  proxy: {
    host: proxy,
    port: 8080
  }
});
```

### 3. Caching
```typescript
// Cache app data for 1 hour
const cached = await redis.get(`app:${appId}`);
if (cached) return JSON.parse(cached);

const app = await this.scrapeApp(appId);
await redis.setex(`app:${appId}`, 3600, JSON.stringify(app));
```

### 4. Incremental Updates
```typescript
// Only scrape apps that haven't been updated in 24 hours
const staleApps = await db
  .select()
  .from(apps)
  .where(sql`lastScrapedAt < NOW() - INTERVAL '24 hours'`);
```

---

**Next:** Read [09-queue-workers.md](09-queue-workers.md) for worker system details.

