# 07 - API Endpoints (Detailed Explanation)

**Complete REST API Documentation**

_Last updated: 2025-11-17_

---

## 🌐 API Overview

**Base URL:** `http://localhost:5000/api`  
**Version:** v1  
**Protocol:** HTTP/HTTPS  
**Format:** JSON  
**Authentication:** None (planned for future)  
**Rate Limiting:** Yes (100 req/15min general, stricter for specific endpoints)

---

## 🏗️ API Architecture Philosophy

### RESTful Design Principles

**1. Resource-Based URLs**
```
✅ Good: /api/v1/apps/:id
❌ Bad:  /api/v1/getApp?id=123
```

**2. HTTP Methods Semantics**
- `GET` - Retrieve resources (safe, idempotent)
- `POST` - Create resources or trigger actions
- `PUT` - Update entire resource (future)
- `PATCH` - Partial update (future)
- `DELETE` - Remove resource (future)

**3. Consistent Response Format**
Every response follows the same structure:
```json
{
  "success": true | false,
  "data": { ... } | null,
  "error": { ... } | null,
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

**4. HTTP Status Codes**
- `200 OK` - Successful GET/PUT/PATCH
- `201 Created` - Successful POST
- `400 Bad Request` - Validation error
- `404 Not Found` - Resource not found
- `429 Too Many Requests` - Rate limit exceeded
- `500 Internal Server Error` - Server error

**5. Versioning Strategy**
- URL-based versioning: `/api/v1/`, `/api/v2/`
- Major version in URL
- Minor/patch changes backward compatible
- Deprecation notices in headers (future)

---

## 📋 Standard Response Formats

### Success Response

```json
{
  "success": true,
  "data": {
    "apps": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "pages": 8
    }
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "store",
        "message": "Invalid enum value"
      }
    ]
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

### Error Codes

| Code | HTTP Status | Meaning |
|------|-------------|---------|
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `NOT_FOUND` | 404 | Resource not found |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server error |
| `UNAUTHORIZED` | 401 | Authentication required (future) |
| `FORBIDDEN` | 403 | Insufficient permissions (future) |

---

## 🏥 Health Check Endpoints

### `GET /health/ping`

**Purpose:** Quick liveness check

**Response:**
```json
{
  "success": true,
  "message": "pong",
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

**Use Case:** Load balancer health checks, uptime monitoring

**Response Time:** <5ms

---

### `GET /health/detailed`

**Purpose:** Comprehensive health check with dependencies

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "uptime": 86400,
    "timestamp": "2025-11-17T10:00:00.000Z",
    "services": {
      "database": {
        "status": "connected",
        "responseTime": 2
      },
      "redis": {
        "status": "connected",
        "responseTime": 1
      }
    },
    "memory": {
      "used": 150000000,
      "total": 500000000,
      "percentage": 30
    }
  }
}
```

**Use Case:** Readiness probes, detailed monitoring

**Response Time:** <50ms

---

## 📱 Apps Endpoints

### `GET /api/v1/apps`

**Purpose:** List apps with pagination and filtering

**Query Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `store` | enum | No | - | Filter by store (`google_play`, `apple_store`) |
| `category` | string | No | - | Filter by category |
| `region` | string(2) | No | - | Filter by region (ISO 3166-1 alpha-2) |
| `page` | integer | No | 1 | Page number (1-indexed) |
| `limit` | integer | No | 20 | Items per page (max: 100) |
| `sort` | enum | No | `created_at` | Sort field (`created_at`, `name`, `rating`, `review_count`) |
| `order` | enum | No | `desc` | Sort order (`asc`, `desc`) |

**Example Request:**
```bash
GET /api/v1/apps?store=google_play&category=Music&limit=10&sort=rating&order=desc
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "apps": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "storeId": "com.spotify.music",
        "store": "google_play",
        "name": "Spotify: Music and Podcasts",
        "category": "Music & Audio",
        "developer": "Spotify AB",
        "rating": 450,
        "reviewCount": 15000000,
        "downloadCount": 1000000000,
        "price": 0,
        "icon": "https://...",
        "region": "US",
        "createdAt": "2025-01-15T10:00:00.000Z",
        "lastScrapedAt": "2025-11-17T09:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 150,
      "pages": 15
    }
  },
  "filters": {
    "store": "google_play",
    "category": "Music"
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

**Validation Rules:**
- `store`: Must be valid enum value
- `region`: Must be 2-character code
- `page`: Must be positive integer
- `limit`: Must be 1-100
- `sort`: Must be valid field name
- `order`: Must be `asc` or `desc`

**Performance:**
- Without filters: ~100ms (indexed)
- With filters: ~50ms (composite indexes)
- Pagination: O(1) with OFFSET/LIMIT

---

### `GET /api/v1/apps/:id`

**Purpose:** Get single app by ID with analytics

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | UUID | Yes | App unique identifier |

**Example Request:**
```bash
GET /api/v1/apps/550e8400-e29b-41d4-a716-446655440000
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "storeId": "com.spotify.music",
    "store": "google_play",
    "name": "Spotify: Music and Podcasts",
    "packageName": "com.spotify.music",
    "category": "Music & Audio",
    "developer": "Spotify AB",
    "developerId": "Spotify+AB",
    "description": "Spotify is a digital music service...",
    "shortDescription": "Listen to music and podcasts",
    "icon": "https://...",
    "screenshots": ["https://...", "https://..."],
    "rating": 450,
    "reviewCount": 15000000,
    "downloadCount": 1000000000,
    "price": 0,
    "currency": "USD",
    "inAppPurchases": true,
    "version": "8.9.0.123",
    "size": 50000000,
    "releasedAt": "2011-10-07T00:00:00.000Z",
    "updatedAt": "2025-11-10T00:00:00.000Z",
    "region": "US",
    "metadata": {
      "contentRating": "Everyone",
      "editorChoice": true
    },
    "createdAt": "2025-01-15T10:00:00.000Z",
    "lastScrapedAt": "2025-11-17T09:00:00.000Z",
    "analytics": {
      "opportunityScore": 45,
      "growthRate": 5,
      "competitionLevel": "high",
      "sentimentScore": 75,
      "aiSummary": "Spotify is the market leader...",
      "calculatedAt": "2025-11-17T08:00:00.000Z"
    }
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

**Error Cases:**
- Invalid UUID format → 404 Not Found
- App doesn't exist → 404 Not Found

**Performance:** ~2ms (primary key lookup + left join)

---

### `GET /api/v1/apps/search`

**Purpose:** Full-text search on app names

**Query Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `q` | string | Yes | - | Search query |
| `store` | enum | No | - | Filter by store |
| `category` | string | No | - | Filter by category |
| `limit` | integer | No | 20 | Max results (max: 100) |

**Example Request:**
```bash
GET /api/v1/apps/search?q=meditation&store=google_play&limit=10
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "query": "meditation",
    "results": [
      {
        "id": "...",
        "name": "Calm - Meditation and Sleep",
        "store": "google_play",
        "category": "Health & Fitness",
        "rating": 460,
        "reviewCount": 500000
      }
    ],
    "count": 10
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

**Search Implementation:**
- PostgreSQL full-text search
- `to_tsvector('english', name)` for indexing
- `plainto_tsquery('english', query)` for searching
- Supports: stemming, stop words, ranking

**Performance:** ~200ms (full-text search)

**Validation:**
- `q` is required
- `q` must be non-empty string
- `limit` must be 1-100

---

## 📊 Market Endpoints

### `GET /api/v1/market/stats`

**Purpose:** Get market statistics

**Query Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `store` | enum | No | - | Filter by store |
| `region` | string(2) | No | - | Filter by region |
| `date` | date | No | today | Statistics date (YYYY-MM-DD) |

**Example Request:**
```bash
GET /api/v1/market/stats?store=google_play&region=US
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "date": "2025-11-17",
    "store": "google_play",
    "region": "US",
    "totalApps": 2500000,
    "newApps": 1500,
    "updatedApps": 5000,
    "avgRating": 420,
    "totalDownloads": 500000000000,
    "categories": {
      "Games": 500000,
      "Education": 200000,
      "Business": 150000
    }
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

---

### `GET /api/v1/market/categories`

**Purpose:** Get category breakdown statistics

**Query Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `store` | enum | No | - | Filter by store |
| `region` | string(2) | No | - | Filter by region |

**Example Response:**
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "name": "Games",
        "totalApps": 500000,
        "newApps": 500,
        "avgRating": 410,
        "growthRate": 5.2
      },
      {
        "name": "Education",
        "totalApps": 200000,
        "newApps": 300,
        "avgRating": 440,
        "growthRate": 8.5
      }
    ]
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

---

## 🕷️ Scraper Endpoints

### `POST /api/v1/scraper/start`

**Purpose:** Start a new scraping job

**Rate Limit:** 10 requests per minute

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `store` | enum | Yes | Target store (`google_play`, `apple_store`) |
| `jobType` | enum | Yes | Job type (`full_scrape`, `top_apps`, `category`, `reviews`) |
| `region` | string(2) | No | Target region (default: `US`) |
| `category` | string | No | Category name (required for `category` jobType) |

**Example Request:**
```bash
POST /api/v1/scraper/start
Content-Type: application/json

{
  "store": "google_play",
  "jobType": "top_apps",
  "region": "US"
}
```

**Example Response:**
```json
{
  "success": true,
  "message": "Scraping job created successfully",
  "data": {
    "id": "660e8400-e29b-41d4-a716-446655440000",
    "store": "google_play",
    "jobType": "top_apps",
    "region": "US",
    "status": "pending",
    "progress": 0,
    "createdAt": "2025-11-17T10:00:00.000Z"
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

**Validation Rules:**
- `store`: Must be `google_play` or `apple_store`
- `jobType`: Must be valid job type
- `region`: Must be 2-character code
- `category`: Required if `jobType` is `category`

**Job Lifecycle:**
1. Job created with status `pending`
2. Added to BullMQ queue
3. Worker picks up → status `running`
4. Scraping completes → status `completed` or `failed`

**Response Time:** <100ms (just creates job record)

---

### `GET /api/v1/scraper/jobs`

**Purpose:** List scraping jobs

**Query Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `status` | enum | No | - | Filter by status (`pending`, `running`, `completed`, `failed`) |
| `store` | enum | No | - | Filter by store |

**Example Request:**
```bash
GET /api/v1/scraper/jobs?status=running
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "jobs": [
      {
        "id": "660e8400-e29b-41d4-a716-446655440000",
        "store": "google_play",
        "jobType": "top_apps",
        "region": "US",
        "status": "running",
        "progress": 45,
        "totalItems": 50,
        "processedItems": 22,
        "errorCount": 1,
        "startedAt": "2025-11-17T10:00:00.000Z",
        "createdAt": "2025-11-17T09:55:00.000Z"
      }
    ],
    "count": 1
  },
  "timestamp": "2025-11-17T10:05:00.000Z"
}
```

**Limit:** Returns last 100 jobs

---

### `GET /api/v1/scraper/jobs/:id`

**Purpose:** Get single job status

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | UUID | Yes | Job unique identifier |

**Example Request:**
```bash
GET /api/v1/scraper/jobs/660e8400-e29b-41d4-a716-446655440000
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "id": "660e8400-e29b-41d4-a716-446655440000",
    "store": "google_play",
    "jobType": "top_apps",
    "region": "US",
    "status": "completed",
    "progress": 100,
    "totalItems": 50,
    "processedItems": 50,
    "errorCount": 0,
    "startedAt": "2025-11-17T10:00:00.000Z",
    "completedAt": "2025-11-17T10:08:00.000Z",
    "createdAt": "2025-11-17T09:55:00.000Z",
    "metadata": {
      "category": "Music & Audio"
    }
  },
  "timestamp": "2025-11-17T10:10:00.000Z"
}
```

**Use Case:** Poll this endpoint to track job progress

**Polling Strategy:**
```javascript
// Poll every 5 seconds until completed
const checkJobStatus = async (jobId) => {
  const response = await fetch(`/api/v1/scraper/jobs/${jobId}`);
  const data = await response.json();
  
  if (data.data.status === 'completed') {
    console.log('Job finished!');
  } else if (data.data.status === 'failed') {
    console.error('Job failed!');
  } else {
    console.log(`Progress: ${data.data.progress}%`);
    setTimeout(() => checkJobStatus(jobId), 5000);
  }
};
```

---

## 🔒 Rate Limiting

### Rate Limit Tiers

**1. General API (`apiLimiter`)**
- Window: 15 minutes
- Max requests: 100
- Applies to: All `/api/*` routes except health
- Headers:
  - `X-RateLimit-Limit: 100`
  - `X-RateLimit-Remaining: 95`
  - `X-RateLimit-Reset: 1700222400`

**2. Scraper Endpoints (`scraperLimiter`)**
- Window: 1 minute
- Max requests: 10
- Applies to: `/api/v1/scraper/*`
- Reason: Expensive operations

**3. Search Endpoints (`searchLimiter`)**
- Window: 1 minute
- Max requests: 30
- Applies to: `/api/v1/apps/search`
- Reason: Resource-intensive queries

### Rate Limit Response

```json
{
  "success": false,
  "error": {
    "message": "Too many requests, please try again later",
    "code": "RATE_LIMIT_EXCEEDED"
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

**HTTP Status:** 429 Too Many Requests

---

## 🎯 Pagination Strategy

### Offset-Based Pagination

**Current Implementation:**
```
page=1, limit=20 → OFFSET 0, LIMIT 20
page=2, limit=20 → OFFSET 20, LIMIT 20
page=3, limit=20 → OFFSET 40, LIMIT 20
```

**Pros:**
- Simple to implement
- Easy to jump to any page
- Familiar to users

**Cons:**
- Performance degrades with large offsets
- Inconsistent results if data changes

**Future: Cursor-Based Pagination**
```
/api/v1/apps?cursor=eyJpZCI6IjEyMyJ9&limit=20
```

---

## 📝 Request/Response Examples

### Create Scraping Job (Full Example)

**Request:**
```http
POST /api/v1/scraper/start HTTP/1.1
Host: localhost:5000
Content-Type: application/json
User-Agent: MyApp/1.0

{
  "store": "google_play",
  "jobType": "category",
  "region": "US",
  "category": "Music & Audio"
}
```

**Response:**
```http
HTTP/1.1 201 Created
Content-Type: application/json
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 9
X-RateLimit-Reset: 1700222460

{
  "success": true,
  "message": "Scraping job created successfully",
  "data": {
    "id": "660e8400-e29b-41d4-a716-446655440000",
    "store": "google_play",
    "jobType": "category",
    "region": "US",
    "status": "pending",
    "progress": 0,
    "metadata": {
      "category": "Music & Audio"
    },
    "createdAt": "2025-11-17T10:00:00.000Z"
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

---

## 🚀 Future Endpoints (Planned)

### Authentication
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh JWT token
- `POST /api/v1/auth/logout` - Logout

### User Management
- `GET /api/v1/users/me` - Get current user
- `PUT /api/v1/users/me` - Update profile
- `GET /api/v1/users/me/favorites` - Get favorite apps

### Analytics
- `GET /api/v1/analytics/trends` - Market trends
- `GET /api/v1/analytics/opportunities` - Top opportunities
- `GET /api/v1/analytics/competitors/:appId` - Competitor analysis

### Reviews
- `GET /api/v1/apps/:id/reviews` - Get app reviews
- `GET /api/v1/apps/:id/reviews/sentiment` - Sentiment analysis

### Rankings
- `GET /api/v1/apps/:id/rankings` - Historical rankings
- `GET /api/v1/rankings/top` - Current top charts

---

**Next:** Read [08-scraper-system.md](08-scraper-system.md) for scraper architecture details.

