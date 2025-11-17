# Appendix E - Practical Examples

**Code Examples, curl Commands, and Use Cases**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This appendix provides **practical, copy-paste examples** for:
- API usage (curl commands)
- Code snippets
- Common workflows
- Integration examples
- Troubleshooting commands

---

## 📡 API Examples (curl)

### Health Checks

**Quick health check:**
```bash
curl http://localhost:5000/api/health/ping
```

**Response:**
```json
{
  "success": true,
  "message": "pong",
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

**Detailed health check:**
```bash
curl http://localhost:5000/api/health/detailed
```

---

### List Apps

**Get first 20 apps:**
```bash
curl http://localhost:5000/api/v1/apps
```

**Filter by store:**
```bash
curl "http://localhost:5000/api/v1/apps?store=google_play"
```

**Filter by category:**
```bash
curl "http://localhost:5000/api/v1/apps?category=Music%20%26%20Audio"
```

**Pagination:**
```bash
curl "http://localhost:5000/api/v1/apps?page=2&limit=50"
```

**Sort by rating (descending):**
```bash
curl "http://localhost:5000/api/v1/apps?sort=rating&order=desc"
```

**Complex query:**
```bash
curl "http://localhost:5000/api/v1/apps?store=google_play&category=Games&region=US&sort=rating&order=desc&limit=10"
```

---

### Get Single App

**By ID:**
```bash
curl http://localhost:5000/api/v1/apps/550e8400-e29b-41d4-a716-446655440000
```

**With pretty print:**
```bash
curl http://localhost:5000/api/v1/apps/550e8400-e29b-41d4-a716-446655440000 | jq
```

---

### Search Apps

**Simple search:**
```bash
curl "http://localhost:5000/api/v1/apps/search?q=spotify"
```

**Search with filters:**
```bash
curl "http://localhost:5000/api/v1/apps/search?q=meditation&store=google_play&limit=10"
```

---

### Start Scraping Job

**Scrape top apps:**
```bash
curl -X POST http://localhost:5000/api/v1/scraper/start \
  -H "Content-Type: application/json" \
  -d '{
    "store": "google_play",
    "jobType": "top_apps",
    "region": "US"
  }'
```

**Scrape specific category:**
```bash
curl -X POST http://localhost:5000/api/v1/scraper/start \
  -H "Content-Type: application/json" \
  -d '{
    "store": "apple_store",
    "jobType": "category",
    "region": "US",
    "category": "Music"
  }'
```

**Response:**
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
  }
}
```

---

### Check Job Status

**Get job by ID:**
```bash
JOB_ID="660e8400-e29b-41d4-a716-446655440000"
curl http://localhost:5000/api/v1/scraper/jobs/$JOB_ID
```

**List all jobs:**
```bash
curl http://localhost:5000/api/v1/scraper/jobs
```

**Filter by status:**
```bash
curl "http://localhost:5000/api/v1/scraper/jobs?status=running"
```

---

### Market Statistics

**Get overall stats:**
```bash
curl http://localhost:5000/api/v1/market/stats
```

**Filter by store and region:**
```bash
curl "http://localhost:5000/api/v1/market/stats?store=google_play&region=US"
```

**Get category breakdown:**
```bash
curl http://localhost:5000/api/v1/market/categories
```

---

## 💻 Code Examples

### Using the API from JavaScript

**Fetch apps:**
```javascript
// Using fetch
const response = await fetch('http://localhost:5000/api/v1/apps?store=google_play&limit=10');
const data = await response.json();

if (data.success) {
  console.log(`Found ${data.data.apps.length} apps`);
  data.data.apps.forEach(app => {
    console.log(`- ${app.name} (${app.rating / 100} stars)`);
  });
}
```

**Start scraping job:**
```javascript
const startScraping = async () => {
  const response = await fetch('http://localhost:5000/api/v1/scraper/start', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      store: 'google_play',
      jobType: 'top_apps',
      region: 'US'
    })
  });
  
  const data = await response.json();
  return data.data.id;  // Job ID
};

// Poll for completion
const pollJobStatus = async (jobId) => {
  const response = await fetch(`http://localhost:5000/api/v1/scraper/jobs/${jobId}`);
  const data = await response.json();
  
  console.log(`Progress: ${data.data.progress}%`);
  
  if (data.data.status === 'completed') {
    console.log('Job completed!');
    return true;
  } else if (data.data.status === 'failed') {
    console.error('Job failed!');
    return false;
  }
  
  // Poll again in 5 seconds
  await new Promise(resolve => setTimeout(resolve, 5000));
  return await pollJobStatus(jobId);
};

// Usage
const jobId = await startScraping();
await pollJobStatus(jobId);
```

---

### Using the API from Python

**Install requests:**
```bash
pip install requests
```

**Fetch apps:**
```python
import requests

# Get apps
response = requests.get('http://localhost:5000/api/v1/apps', params={
    'store': 'google_play',
    'category': 'Music & Audio',
    'limit': 10
})

data = response.json()

if data['success']:
    for app in data['data']['apps']:
        print(f"{app['name']} - {app['rating'] / 100} stars")
```

**Start scraping:**
```python
import requests
import time

# Start job
response = requests.post('http://localhost:5000/api/v1/scraper/start', json={
    'store': 'google_play',
    'jobType': 'top_apps',
    'region': 'US'
})

job_id = response.json()['data']['id']
print(f"Job started: {job_id}")

# Poll for completion
while True:
    response = requests.get(f'http://localhost:5000/api/v1/scraper/jobs/{job_id}')
    job = response.json()['data']
    
    print(f"Progress: {job['progress']}%")
    
    if job['status'] == 'completed':
        print("Job completed!")
        break
    elif job['status'] == 'failed':
        print("Job failed!")
        break
    
    time.sleep(5)
```

---

## 🐳 Docker Examples

### Start all services:
```bash
docker-compose up -d
```

### View logs:
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f worker
docker-compose logs -f postgres
docker-compose logs -f redis
```

### Execute commands in containers:
```bash
# Run migrations
docker compose exec api npm run db:migrate

# Open database shell
docker compose exec postgres psql -U postgres -d appcortex

# List all tables
docker compose exec postgres psql -U postgres -d appcortex -c '\dt'

# Check Redis
docker compose exec redis redis-cli ping

# Get Redis info
docker compose exec redis redis-cli info
```

### Restart services:
```bash
# Restart all
docker-compose restart

# Restart specific service
docker-compose restart api
docker-compose restart worker
```

### Stop and remove:
```bash
# Stop all
docker-compose down

# Stop and remove volumes (WARNING: deletes data)
docker-compose down -v
```

### Rebuild:
```bash
# Rebuild all
docker-compose up -d --build

# Rebuild specific service
docker-compose up -d --build api
```

---

## 🗄️ Database Examples

### Connect to database:
```bash
# Via Docker
docker compose exec postgres psql -U postgres -d appcortex

# Directly (if PostgreSQL installed locally)
psql -U postgres -d appcortex
```

### Common queries:
```sql
-- Count apps by store
SELECT store, COUNT(*) 
FROM apps 
GROUP BY store;

-- Top rated apps
SELECT name, rating, review_count 
FROM apps 
WHERE rating IS NOT NULL 
ORDER BY rating DESC 
LIMIT 10;

-- Apps by category
SELECT category, COUNT(*) as count 
FROM apps 
GROUP BY category 
ORDER BY count DESC;

-- Recent scraping jobs
SELECT id, store, job_type, status, progress 
FROM scraper_jobs 
ORDER BY created_at DESC 
LIMIT 10;

-- Failed jobs
SELECT id, store, job_type, metadata 
FROM scraper_jobs 
WHERE status = 'failed' 
ORDER BY created_at DESC;

-- Apps without analytics
SELECT a.id, a.name 
FROM apps a 
LEFT JOIN app_analytics aa ON a.id = aa.app_id 
WHERE aa.id IS NULL;
```

### Database maintenance:
```sql
-- Vacuum (reclaim space)
VACUUM ANALYZE;

-- Check table sizes
SELECT 
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Check index usage
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan,
  idx_tup_read,
  idx_tup_fetch
FROM pg_stat_user_indexes 
ORDER BY idx_scan DESC;
```

---

## 🔧 Troubleshooting Examples

### Check if services are running:
```bash
docker-compose ps
```

### Check container health:
```bash
docker ps
# Look for (healthy) or (unhealthy) in STATUS column
```

### View recent errors:
```bash
# API errors
docker-compose logs --tail=50 api | grep ERROR

# Worker errors
docker-compose logs --tail=50 worker | grep ERROR
```

### Test database connection:
```bash
docker compose exec api node -e "
const postgres = require('postgres');
const sql = postgres('postgresql://postgres:postgres@postgres:5432/appcortex');
sql\`SELECT NOW()\`.then(console.log).catch(console.error);
"
```

### Test Redis connection:
```bash
docker compose exec redis redis-cli ping
# Should return: PONG
```

### Check disk space:
```bash
docker system df
```

### Clean up Docker:
```bash
# Remove unused containers
docker container prune

# Remove unused images
docker image prune

# Remove unused volumes
docker volume prune

# Remove everything unused
docker system prune -a
```

---

## 🔄 Common Workflows

### Workflow 1: Deploy New Code

```bash
# 1. Pull latest code
git pull origin main

# 2. Stop services
docker-compose down

# 3. Rebuild
docker-compose up -d --build

# 4. Run migrations
docker compose exec api npm run db:migrate

# 5. Check health
curl http://localhost:5000/api/health/ping

# 6. View logs
docker-compose logs -f api
```

---

### Workflow 2: Scrape Apps from Both Stores

```bash
# Start Google Play scraping
curl -X POST http://localhost:5000/api/v1/scraper/start \
  -H "Content-Type: application/json" \
  -d '{"store":"google_play","jobType":"top_apps","region":"US"}' \
  | jq -r '.data.id' > google_job_id.txt

# Start Apple Store scraping
curl -X POST http://localhost:5000/api/v1/scraper/start \
  -H "Content-Type: application/json" \
  -d '{"store":"apple_store","jobType":"top_apps","region":"US"}' \
  | jq -r '.data.id' > apple_job_id.txt

# Check Google Play job
GOOGLE_JOB=$(cat google_job_id.txt)
curl "http://localhost:5000/api/v1/scraper/jobs/$GOOGLE_JOB" | jq '.data.progress'

# Check Apple Store job
APPLE_JOB=$(cat apple_job_id.txt)
curl "http://localhost:5000/api/v1/scraper/jobs/$APPLE_JOB" | jq '.data.progress'

# Wait for completion (manual check or script)
```

---

### Workflow 3: Backup and Restore Database

**Backup:**
```bash
# Create backup
docker compose exec postgres pg_dump -U postgres appcortex > backup-$(date +%Y%m%d).sql

# Compress backup
gzip backup-$(date +%Y%m%d).sql

# Upload to cloud (example: AWS S3)
aws s3 cp backup-*.sql.gz s3://appcortex-backups/
```

**Restore:**
```bash
# Download backup
aws s3 cp s3://appcortex-backups/backup-20251117.sql.gz .

# Decompress
gunzip backup-20251117.sql.gz

# Restore
docker compose exec -T postgres psql -U postgres appcortex < backup-20251117.sql
```

---

### Workflow 4: Monitor Scraping Performance

```bash
# Check active jobs
curl http://localhost:5000/api/v1/scraper/jobs?status=running | jq '.data.jobs | length'

# Check completed jobs today
docker compose exec postgres psql -U postgres -d appcortex -c "
SELECT COUNT(*) FROM scraper_jobs 
WHERE status = 'completed' 
AND created_at > CURRENT_DATE;
"

# Check success rate
docker compose exec postgres psql -U postgres -d appcortex -c "
SELECT 
  status,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
FROM scraper_jobs 
WHERE created_at > CURRENT_DATE - INTERVAL '7 days'
GROUP BY status;
"

# Check average job duration
docker compose exec postgres psql -U postgres -d appcortex -c "
SELECT 
  AVG(EXTRACT(EPOCH FROM (completed_at - started_at))) as avg_duration_seconds
FROM scraper_jobs 
WHERE status = 'completed' 
AND completed_at IS NOT NULL;
"
```

---

## 📊 Performance Testing Examples

### Load test API:
```bash
# Install Apache Bench
sudo apt-get install apache2-utils

# Test health endpoint (1000 requests, 10 concurrent)
ab -n 1000 -c 10 http://localhost:5000/api/health/ping

# Test apps endpoint
ab -n 100 -c 5 "http://localhost:5000/api/v1/apps?limit=20"
```

### Monitor resource usage:
```bash
# Watch container stats
docker stats

# Check API memory usage
docker stats appcortex-api --no-stream

# Check worker memory usage
docker stats appcortex-worker --no-stream
```

---

## 🔐 Security Testing Examples

### Test rate limiting:
```bash
# Send 150 requests (should hit limit at 100)
for i in {1..150}; do
  curl -w "%{http_code}\n" -o /dev/null -s http://localhost:5000/api/v1/apps
done | grep 429 | wc -l
# Should show ~50 (requests that were rate limited)
```

### Test CORS:
```bash
# Should be blocked (wrong origin)
curl -H "Origin: http://evil.com" \
  -H "Access-Control-Request-Method: GET" \
  -X OPTIONS \
  http://localhost:5000/api/v1/apps
```

### Test SQL injection (should be safe):
```bash
curl "http://localhost:5000/api/v1/apps/search?q='; DROP TABLE apps; --"
# Should return empty results, not drop table
```

---

## 🎓 Learning Examples

### Example 1: Build a Simple Dashboard

```html
<!DOCTYPE html>
<html>
<head>
  <title>AppCortex Dashboard</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    .app { border: 1px solid #ccc; padding: 10px; margin: 10px 0; }
    .rating { color: gold; }
  </style>
</head>
<body>
  <h1>Top Apps</h1>
  <div id="apps"></div>

  <script>
    async function loadApps() {
      const response = await fetch('http://localhost:5000/api/v1/apps?sort=rating&order=desc&limit=10');
      const data = await response.json();
      
      const appsDiv = document.getElementById('apps');
      data.data.apps.forEach(app => {
        const appDiv = document.createElement('div');
        appDiv.className = 'app';
        appDiv.innerHTML = `
          <h3>${app.name}</h3>
          <p>Developer: ${app.developer}</p>
          <p class="rating">Rating: ${(app.rating / 100).toFixed(1)} ⭐</p>
          <p>Reviews: ${app.reviewCount?.toLocaleString()}</p>
        `;
        appsDiv.appendChild(appDiv);
      });
    }
    
    loadApps();
  </script>
</body>
</html>
```

---

### Example 2: Scraping Monitor Script

```bash
#!/bin/bash
# monitor-scraping.sh

while true; do
  clear
  echo "=== AppCortex Scraping Monitor ==="
  echo ""
  
  # Active jobs
  echo "Active Jobs:"
  curl -s "http://localhost:5000/api/v1/scraper/jobs?status=running" | jq -r '.data.jobs[] | "\(.store) - \(.jobType) - \(.progress)%"'
  
  echo ""
  echo "Recent Completions:"
  curl -s "http://localhost:5000/api/v1/scraper/jobs?status=completed" | jq -r '.data.jobs[0:5][] | "\(.store) - \(.processedItems) apps - \(.completedAt)"'
  
  echo ""
  echo "Press Ctrl+C to exit"
  sleep 5
done
```

---

**This appendix will be expanded with more examples as the project evolves.**

_Last updated: 2025-11-17_

