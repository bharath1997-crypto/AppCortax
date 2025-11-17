# 16 - Scaling Strategy

**Vertical & Horizontal Scaling, Sharding, Microservices**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document outlines the scaling strategy for AppCortex, from current MVP to future enterprise scale.

---

## 📊 Current Capacity

### MVP Stage (Current)

**Infrastructure:**
- Single API server
- Single worker process
- Single PostgreSQL database
- Single Redis instance

**Capacity:**
- **API Requests:** ~1,000 requests/minute
- **Scraping Jobs:** ~100 jobs/hour
- **Database Size:** ~100K apps
- **Concurrent Users:** ~100 users

---

## 🚀 Scaling Strategies

### Phase 1: Vertical Scaling (Easy Wins)

**When:** 1K-10K requests/minute

**Changes:**
- Increase server resources (CPU, RAM)
- Increase database connection pool
- Optimize database queries
- Add database indexes

**Cost:** Low (just upgrade server)  
**Effort:** Low (configuration changes)

**Example:**
```typescript
// Increase connection pool
const db = drizzle(postgres(connectionString, {
  max: 50,  // Up from 20
}));

// Increase worker concurrency
const worker = new Worker('scraper', handler, {
  concurrency: 10,  // Up from 5
});
```

**Capacity After:**
- **API Requests:** ~5,000 requests/minute
- **Scraping Jobs:** ~500 jobs/hour
- **Database Size:** ~1M apps

---

### Phase 2: Horizontal Scaling (API Servers)

**When:** 10K-100K requests/minute

**Changes:**
- Multiple API server instances
- Load balancer (nginx/HAProxy)
- Shared Redis (for rate limiting)
- Database read replicas

**Architecture:**
```
                    ┌─────────────┐
                    │ Load Balancer│
                    └──────┬───────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
   ┌────▼────┐       ┌────▼────┐       ┌────▼────┐
   │ API #1  │       │ API #2  │       │ API #3  │
   └────┬────┘       └────┬────┘       └────┬────┘
        │                  │                  │
        └──────────────────┼──────────────────┘
                           │
                    ┌──────▼──────┐
                    │  PostgreSQL  │
                    │  (Primary)   │
                    └──────────────┘
```

**Implementation:**
```yaml
# docker-compose.yml
services:
  api1:
    build: .
    ports: ["5001:5000"]
  
  api2:
    build: .
    ports: ["5002:5000"]
  
  api3:
    build: .
    ports: ["5003:5000"]
  
  nginx:
    image: nginx
    ports: ["80:80"]
    # Load balances to api1, api2, api3
```

**Capacity After:**
- **API Requests:** ~50,000 requests/minute
- **Concurrent Users:** ~5,000 users

---

### Phase 3: Database Scaling

**When:** 1M+ apps, 100K+ requests/minute

**Changes:**
- Database read replicas
- Connection pooling
- Query optimization
- Caching layer (Redis)

**Architecture:**
```
        ┌─────────────┐
        │  API Servers │
        └──────┬───────┘
               │
    ┌──────────┼──────────┐
    │          │          │
┌───▼───┐ ┌───▼───┐ ┌───▼───┐
│  DB   │ │  DB   │ │  DB   │
│Primary│ │Replica│ │Replica│
└───────┘ └───────┘ └───────┘
```

**Implementation:**
```typescript
// Read from replica, write to primary
const readDb = drizzle(postgres(replicaUrl));
const writeDb = drizzle(postgres(primaryUrl));

// Read queries
const apps = await readDb.select().from(apps);

// Write queries
await writeDb.insert(apps).values(newApp);
```

**Capacity After:**
- **API Requests:** ~100,000 requests/minute
- **Database Size:** ~10M apps
- **Read Throughput:** 10x improvement

---

### Phase 4: Caching Layer

**When:** High read traffic, repeated queries

**Changes:**
- Redis caching for popular queries
- Cache invalidation strategy
- CDN for static assets

**Implementation:**
```typescript
async function getApps(filters: AppFilters) {
  const cacheKey = `apps:${JSON.stringify(filters)}`;
  
  // Check cache
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }
  
  // Query database
  const apps = await db.select().from(apps);
  
  // Cache for 5 minutes
  await redis.setex(cacheKey, 300, JSON.stringify(apps));
  
  return apps;
}
```

**Capacity After:**
- **API Response Time:** <50ms (cached)
- **Database Load:** 80% reduction
- **Throughput:** 5x improvement

---

### Phase 5: Worker Scaling

**When:** Need to scrape millions of apps

**Changes:**
- Multiple worker processes
- Worker-specific queues
- Distributed scraping

**Architecture:**
```
        ┌─────────────┐
        │  API Server │
        └──────┬───────┘
               │
        ┌──────▼──────┐
        │   Redis     │
        │   (Queue)   │
        └──────┬──────┘
               │
    ┌──────────┼──────────┐
    │          │          │
┌───▼───┐ ┌───▼───┐ ┌───▼───┐
│Worker1│ │Worker2│ │Worker3│
└───────┘ └───────┘ └───────┘
```

**Implementation:**
```typescript
// Separate queues per region
const usQueue = new Queue('scraper:us', { connection });
const euQueue = new Queue('scraper:eu', { connection });
const asiaQueue = new Queue('scraper:asia', { connection });

// Workers process specific queues
const usWorker = new Worker('scraper:us', handler);
const euWorker = new Worker('scraper:eu', handler);
const asiaWorker = new Worker('scraper:asia', handler);
```

**Capacity After:**
- **Scraping Jobs:** ~10,000 jobs/hour
- **Apps Scraped:** ~1M apps/day

---

### Phase 6: Database Sharding (Future)

**When:** 100M+ apps, multiple regions

**Changes:**
- Shard by region or store
- Shard key: `region` or `store`
- Cross-shard queries

**Architecture:**
```
        ┌─────────────┐
        │  API Server │
        └──────┬───────┘
               │
    ┌──────────┼──────────┐
    │          │          │
┌───▼───┐ ┌───▼───┐ ┌───▼───┐
│Shard1 │ │Shard2 │ │Shard3 │
│(US)   │ │(EU)   │ │(Asia) │
└───────┘ └───────┘ └───────┘
```

**Implementation:**
```typescript
function getShard(region: string) {
  const shards = {
    'US': shard1,
    'EU': shard2,
    'Asia': shard3,
  };
  return shards[region] || shard1;
}

async function getApps(region: string) {
  const shard = getShard(region);
  return await shard.select().from(apps);
}
```

**Capacity After:**
- **Database Size:** Unlimited (per shard)
- **Write Throughput:** Linear scaling
- **Query Performance:** Maintained

---

### Phase 7: Microservices (Future)

**When:** Multiple teams, complex features

**Changes:**
- Separate services: API, Scrapers, Analytics, Auth
- Service-to-service communication
- Event-driven architecture

**Architecture:**
```
┌──────────┐  ┌──────────┐  ┌──────────┐
│   API     │  │ Scrapers │  │ Analytics│
│  Service  │  │ Service  │  │ Service  │
└─────┬─────┘  └─────┬─────┘  └─────┬─────┘
      │              │              │
      └──────────────┼──────────────┘
                     │
              ┌──────▼──────┐
              │   Message   │
              │    Queue    │
              └─────────────┘
```

**Benefits:**
- Independent scaling
- Team autonomy
- Technology diversity
- Fault isolation

**Trade-offs:**
- Increased complexity
- Network latency
- Distributed transactions
- Service discovery

---

## 📈 Scaling Metrics

### Performance Targets

| Metric | MVP | Phase 1 | Phase 2 | Phase 3 | Phase 4 |
|--------|-----|---------|---------|---------|---------|
| API Requests/min | 1K | 5K | 50K | 100K | 500K |
| Response Time (p95) | 200ms | 150ms | 100ms | 50ms | 30ms |
| Database Size | 100K | 1M | 10M | 50M | 100M+ |
| Concurrent Users | 100 | 1K | 5K | 10K | 50K+ |
| Scraping Jobs/hr | 100 | 500 | 2K | 5K | 10K+ |

---

## 💰 Cost Considerations

### Vertical Scaling
- **Cost:** Low (server upgrade)
- **Effort:** Low (configuration)
- **Limits:** Hardware constraints

### Horizontal Scaling
- **Cost:** Medium (multiple servers)
- **Effort:** Medium (load balancer setup)
- **Limits:** Database becomes bottleneck

### Database Scaling
- **Cost:** High (replicas, sharding)
- **Effort:** High (data migration)
- **Limits:** Complexity

### Caching
- **Cost:** Low (Redis is cheap)
- **Effort:** Low (code changes)
- **Limits:** Cache invalidation complexity

---

## 🎯 Scaling Checklist

### When to Scale

- [ ] API response time > 500ms (p95)
- [ ] Database CPU > 80%
- [ ] Queue backlog > 1000 jobs
- [ ] Error rate > 1%
- [ ] Memory usage > 90%

### How to Scale

1. **Monitor metrics** (response time, CPU, memory)
2. **Identify bottleneck** (API, database, workers)
3. **Choose strategy** (vertical vs horizontal)
4. **Implement changes** (gradual rollout)
5. **Monitor results** (verify improvement)

---

## 🔍 Monitoring & Alerts

### Key Metrics to Monitor

- **API:** Response time, error rate, throughput
- **Database:** Query time, connection pool, CPU
- **Workers:** Job processing time, queue length
- **Redis:** Memory usage, hit rate
- **Infrastructure:** CPU, memory, disk, network

### Alert Thresholds

- **Response Time:** >500ms (p95)
- **Error Rate:** >1%
- **Database CPU:** >80%
- **Queue Length:** >1000 jobs
- **Memory Usage:** >90%

---

## 🎯 Key Takeaways

1. **Start Simple:** Vertical scaling first
2. **Scale Horizontally:** When vertical limits reached
3. **Cache Aggressively:** Reduce database load
4. **Monitor Everything:** Know when to scale
5. **Plan Ahead:** Design for scale from start

---

_Last updated: 2025-11-17_

