# Appendix D - Scraper Mapping

**How Scraped Data Maps to Database Schema**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document shows how data scraped from app stores maps to the database schema, including field transformations and data type conversions.

---

## 📊 Google Play Store Mapping

### Scraped Fields → Database Columns

| Scraped Field | Database Column | Table | Transformation |
|---------------|----------------|-------|----------------|
| `packageId` | `store_id` | `apps` | Direct mapping |
| `name` | `name` | `apps` | Direct mapping |
| `developer` | `developer` | `apps` | Direct mapping |
| `category` | `category` | `apps` | Direct mapping |
| `rating` (0-5 stars) | `rating` | `apps` | `rating * 100` (0-500) |
| `reviewCount` | `review_count` | `apps` | Direct mapping |
| `downloads` | `downloads` | `apps` | Parse string ("1B+" → "1000000000+") |
| `price` | `price` | `apps` | Direct mapping |
| `hasIAP` | `has_iap` | `apps` | Direct mapping |
| `description` | `description` | `apps` | Direct mapping (truncate if > 5000 chars) |
| `iconUrl` | `icon_url` | `apps` | Direct mapping |
| `screenshots` | `screenshots` | `apps` | JSON array |
| `releaseDate` | `release_date` | `apps` | Parse date string → Date |
| `lastUpdated` | `last_updated` | `apps` | Parse date string → Date |
| `version` | `version` | `apps` | Direct mapping |
| `store` | `store` | `apps` | Always `'google_play'` |
| `region` | - | - | Stored in job metadata |

---

### Example Mapping

**Scraped Data:**
```typescript
{
  packageId: "com.spotify.music",
  name: "Spotify",
  developer: "Spotify AB",
  category: "Music & Audio",
  rating: 4.5,  // stars
  reviewCount: 12500000,
  downloads: "1B+",
  price: 0,
  hasIAP: true,
  description: "Music for everyone...",
  iconUrl: "https://play-lh.googleusercontent.com/...",
  screenshots: [
    "https://play-lh.googleusercontent.com/...",
    "https://play-lh.googleusercontent.com/..."
  ],
  releaseDate: "2011-07-14",
  lastUpdated: "2025-11-15",
  version: "8.9.0"
}
```

**Database Record:**
```sql
INSERT INTO apps (
  id,
  store_id,
  name,
  developer,
  category,
  rating,
  review_count,
  downloads,
  price,
  has_iap,
  description,
  icon_url,
  screenshots,
  release_date,
  last_updated,
  version,
  store,
  created_at,
  last_scraped_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655440000',
  'com.spotify.music',
  'Spotify',
  'Spotify AB',
  'Music & Audio',
  450,  -- 4.5 * 100
  12500000,
  '1B+',
  0,
  true,
  'Music for everyone...',
  'https://play-lh.googleusercontent.com/...',
  '["https://...", "https://..."]'::jsonb,
  '2011-07-14'::date,
  '2025-11-15'::date,
  '8.9.0',
  'google_play',
  '2025-11-17T10:00:00Z'::timestamp,
  '2025-11-17T10:00:00Z'::timestamp
);
```

---

## 🍎 Apple App Store Mapping

### Scraped Fields → Database Columns

| Scraped Field | Database Column | Table | Transformation |
|---------------|----------------|-------|----------------|
| `bundleId` | `store_id` | `apps` | Direct mapping |
| `trackName` | `name` | `apps` | Direct mapping |
| `artistName` | `developer` | `apps` | Direct mapping |
| `primaryGenreName` | `category` | `apps` | Direct mapping |
| `averageUserRating` (0-5) | `rating` | `apps` | `rating * 100` (0-500) |
| `userRatingCount` | `review_count` | `apps` | Direct mapping |
| `price` | `price` | `apps` | Direct mapping (USD) |
| `isGameCenterEnabled` | `has_iap` | `apps` | Direct mapping |
| `description` | `description` | `apps` | Direct mapping |
| `artworkUrl512` | `icon_url` | `apps` | Direct mapping |
| `screenshotUrls` | `screenshots` | `apps` | JSON array |
| `releaseDate` | `release_date` | `apps` | Parse ISO date → Date |
| `currentVersionReleaseDate` | `last_updated` | `apps` | Parse ISO date → Date |
| `version` | `version` | `apps` | Direct mapping |
| `store` | `store` | `apps` | Always `'apple_store'` |

---

### Example Mapping

**Scraped Data (iTunes API):**
```typescript
{
  bundleId: "com.spotify.client",
  trackName: "Spotify",
  artistName: "Spotify AB",
  primaryGenreName: "Music",
  averageUserRating: 4.7,
  userRatingCount: 8500000,
  price: 0,
  isGameCenterEnabled: false,
  description: "Music for everyone...",
  artworkUrl512: "https://is1-ssl.mzstatic.com/...",
  screenshotUrls: [
    "https://is1-ssl.mzstatic.com/...",
    "https://is1-ssl.mzstatic.com/..."
  ],
  releaseDate: "2011-07-14T00:00:00Z",
  currentVersionReleaseDate: "2025-11-10T00:00:00Z",
  version: "8.9.0"
}
```

**Database Record:**
```sql
INSERT INTO apps (
  id,
  store_id,
  name,
  developer,
  category,
  rating,
  review_count,
  price,
  has_iap,
  description,
  icon_url,
  screenshots,
  release_date,
  last_updated,
  version,
  store,
  created_at,
  last_scraped_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655440001',
  'com.spotify.client',
  'Spotify',
  'Spotify AB',
  'Music',
  470,  -- 4.7 * 100
  8500000,
  0,
  false,
  'Music for everyone...',
  'https://is1-ssl.mzstatic.com/...',
  '["https://...", "https://..."]'::jsonb,
  '2011-07-14'::date,
  '2025-11-10'::date,
  '8.9.0',
  'apple_store',
  '2025-11-17T10:00:00Z'::timestamp,
  '2025-11-17T10:00:00Z'::timestamp
);
```

---

## 🔄 Data Transformations

### Rating Conversion

**Google Play:**
```typescript
// Scraped: 4.5 (stars)
// Database: 450 (0-500 scale)
const dbRating = Math.round(scrapedRating * 100);
```

**Apple Store:**
```typescript
// Scraped: 4.7 (stars)
// Database: 470 (0-500 scale)
const dbRating = Math.round(scrapedRating * 100);
```

---

### Downloads Parsing

**Google Play:**
```typescript
// Scraped: "1B+", "50M+", "100K+"
// Database: "1B+", "50M+", "100K+" (stored as string)

function parseDownloads(downloads: string): string {
  // Keep as-is for now
  // Future: Parse to number if needed
  return downloads;
}
```

---

### Date Parsing

**Google Play:**
```typescript
// Scraped: "2011-07-14" (YYYY-MM-DD)
// Database: Date object
const releaseDate = new Date(scrapedReleaseDate);
```

**Apple Store:**
```typescript
// Scraped: "2011-07-14T00:00:00Z" (ISO 8601)
// Database: Date object
const releaseDate = new Date(scrapedReleaseDate);
```

---

### Screenshots Array

**Both Stores:**
```typescript
// Scraped: ["url1", "url2", "url3"]
// Database: JSONB array
const screenshots = JSON.stringify(scrapedScreenshots);
// Stored as: '["url1", "url2", "url3"]'::jsonb
```

---

## 📋 Field Mapping Summary

### Common Fields (Both Stores)

| Field | Google Play | Apple Store | Database Column |
|-------|-------------|-------------|-----------------|
| App ID | `packageId` | `bundleId` | `store_id` |
| Name | `name` | `trackName` | `name` |
| Developer | `developer` | `artistName` | `developer` |
| Category | `category` | `primaryGenreName` | `category` |
| Rating | `rating` (0-5) | `averageUserRating` (0-5) | `rating` (0-500) |
| Reviews | `reviewCount` | `userRatingCount` | `review_count` |
| Price | `price` | `price` | `price` |
| IAP | `hasIAP` | `isGameCenterEnabled` | `has_iap` |
| Description | `description` | `description` | `description` |
| Icon | `iconUrl` | `artworkUrl512` | `icon_url` |
| Screenshots | `screenshots` | `screenshotUrls` | `screenshots` |
| Release Date | `releaseDate` | `releaseDate` | `release_date` |
| Last Updated | `lastUpdated` | `currentVersionReleaseDate` | `last_updated` |
| Version | `version` | `version` | `version` |

---

## 🎯 Key Takeaways

1. **Store-Specific Fields:** Each store has different field names, but they map to the same database columns
2. **Data Transformations:** Ratings converted (0-5 → 0-500), dates parsed, arrays JSON-ified
3. **Consistent Schema:** Both stores store data in the same `apps` table structure
4. **Store Identifier:** `store` column distinguishes between `'google_play'` and `'apple_store'`

---

_Last updated: 2025-11-17_

