# 02 - Tech Stack Overview

**Complete Technology Stack Breakdown**

_Last updated: 2025-11-17_

---

## 🎯 Stack Philosophy

### Why These Technologies?

AppCortex backend is built with **production-ready, battle-tested technologies** that prioritize:

1. **Type Safety** - TypeScript eliminates entire classes of bugs
2. **Performance** - Node.js handles high concurrency efficiently
3. **Scalability** - Architecture supports horizontal scaling
4. **Developer Experience** - Modern tools, great documentation
5. **Cost Efficiency** - Open-source stack reduces operational costs
6. **Community Support** - Large ecosystems, active maintenance

---

## 🏗️ Core Stack (The Foundation)

### Runtime & Language

#### **Node.js 18+**
**Role:** JavaScript runtime environment

**Why Node.js:**
- ✅ Non-blocking I/O perfect for scraping and API serving
- ✅ Single language (JavaScript/TypeScript) across stack
- ✅ Massive ecosystem (NPM has 2M+ packages)
- ✅ Excellent for I/O-bound operations (our use case)
- ✅ Easy horizontal scaling
- ✅ Great performance for web services

**Version:** 18+ (LTS)  
**Installed:** Yes (required)  
**Configuration:** `package.json` engines field

#### **TypeScript 5.3**
**Role:** Type-safe superset of JavaScript

**Why TypeScript:**
- ✅ Catch errors at compile-time, not runtime
- ✅ Excellent IDE support (autocomplete, refactoring)
- ✅ Self-documenting code (types as documentation)
- ✅ Easier refactoring in large codebases
- ✅ Better collaboration (types make intent clear)
- ✅ Gradual adoption (can mix JS and TS)

**Version:** 5.3  
**Installed:** Yes  
**Configuration:** `tsconfig.json`

**Key tsconfig settings:**
```json
{
  "target": "ES2020",
  "module": "CommonJS",
  "strict": true,
  "esModuleInterop": true
}
```

#### **tsx**
**Role:** Execute TypeScript without compilation step

**Why tsx:**
- ✅ Run TS files directly (no build step in dev)
- ✅ Faster development iteration
- ✅ Hot reload support
- ✅ Perfect for scripts and workers

**Used in:**
- `npm run dev` (development server)
- `npm run db:migrate` (migration scripts)
- Worker processes

---

## 🌐 Web Framework

### **Express.js 4.18**
**Role:** HTTP server and routing framework

**Why Express:**
- ✅ Most popular Node.js framework (battle-tested)
- ✅ Minimalist, unopinionated (we control architecture)
- ✅ Huge middleware ecosystem
- ✅ Simple, intuitive API
- ✅ Great documentation and community
- ✅ Performance proven at scale

**Alternatives considered:**
- Fastify (faster but smaller ecosystem)
- Koa (modern but less popular)
- NestJS (too opinionated for our needs)

**Our Express setup:**
- Security: Helmet.js
- CORS: cors middleware
- Compression: compression middleware
- Body parsing: express.json(), express.urlencoded()
- Rate limiting: express-rate-limit
- Error handling: Custom error middleware

**Entry point:** `src/index.ts`

---

## 🗄️ Database Layer

### **PostgreSQL 16**
**Role:** Primary relational database

**Why PostgreSQL:**
- ✅ Most advanced open-source RDBMS
- ✅ ACID compliance (data integrity)
- ✅ Excellent JSON support (JSONB columns)
- ✅ Full-text search built-in
- ✅ Powerful indexing (B-tree, GiST, GIN)
- ✅ Great performance at scale
- ✅ Free and open-source
- ✅ Mature replication and backup tools

**Alternatives considered:**
- MySQL (less advanced features)
- MongoDB (not suitable for relational data)
- SQLite (not suitable for production)

**Our schema:**
- 6 tables (apps, app_rankings, app_reviews, app_analytics, scraper_jobs, market_stats)
- 4 enums (store, rank_type, job_status, job_type)
- 26 indexes for query performance
- JSONB columns for flexible metadata

**Connection:** Docker container `postgres:16-alpine`  
**Port:** 5432  
**Database:** `appcortex`

### **Drizzle ORM 0.29**
**Role:** Type-safe database query builder

**Why Drizzle:**
- ✅ Full TypeScript support (types inferred from schema)
- ✅ SQL-like syntax (easy for SQL developers)
- ✅ Lightweight (no heavy abstractions)
- ✅ Excellent PostgreSQL support
- ✅ Automatic migration generation
- ✅ No decorators or magic (explicit is better)
- ✅ Great performance (minimal overhead)

**Alternatives considered:**
- Prisma (too heavy, slower, proprietary schema language)
- TypeORM (decorator-heavy, complex)
- Sequelize (old, not type-safe)
- Knex (not type-safe)

**Our Drizzle setup:**
- Schema: `src/database/schema.ts`
- Connection: `src/database/index.ts`
- Migrations: `drizzle/` folder
- Config: `drizzle.config.ts`

**Example query:**
```typescript
const apps = await db
  .select()
  .from(apps)
  .where(eq(apps.store, 'google_play'))
  .limit(20);
```

### **postgres (driver) 3.4**
**Role:** PostgreSQL client for Node.js

**Why postgres:**
- ✅ Modern, fast PostgreSQL driver
- ✅ Connection pooling built-in
- ✅ Promise-based API
- ✅ Excellent error handling
- ✅ Works perfectly with Drizzle

**Connection pooling:**
```typescript
const client = postgres(connectionString, {
  max: 20,              // 20 connections
  idle_timeout: 30,     // 30s idle timeout
  connect_timeout: 10,  // 10s connect timeout
});
```

---

## 🔄 Queue & Workers

### **Redis 7+**
**Role:** In-memory data store for queues and caching

**Why Redis:**
- ✅ Blazing fast (in-memory)
- ✅ Perfect for job queues
- ✅ Pub/sub support
- ✅ Persistence options (AOF, RDB)
- ✅ Simple, reliable
- ✅ Industry standard for queues

**Our Redis usage:**
- Job queues (BullMQ backend)
- Future: API response caching
- Future: Session storage

**Connection:** Docker container `redis:7-alpine`  
**Port:** 6379  
**Persistence:** AOF (append-only file) enabled

### **BullMQ 5.1**
**Role:** Robust job queue system

**Why BullMQ:**
- ✅ Built on Redis (reliable, fast)
- ✅ Excellent TypeScript support
- ✅ Advanced features (retries, delays, priorities)
- ✅ Job progress tracking
- ✅ Automatic retries with backoff
- ✅ Job events (completed, failed, progress)
- ✅ Dashboard available (Bull Board)

**Alternatives considered:**
- Agenda (MongoDB-based, slower)
- Bee-Queue (simpler but less features)
- Kue (unmaintained)

**Our queues:**
1. **scraperQueue** - Handles scraping jobs
   - Job types: top_apps, category, full_scrape, reviews
   - Retries: 3 attempts with exponential backoff
   - Concurrency: 5 jobs in parallel

2. **analyticsQueue** - Handles AI analytics (planned)
   - Job types: sentiment_analysis, opportunity_scoring
   - Retries: 2 attempts
   - Concurrency: 3 jobs in parallel

**Worker:** `src/workers/scraper.worker.ts`

### **ioredis 5.3**
**Role:** Redis client for Node.js

**Why ioredis:**
- ✅ Most feature-complete Redis client
- ✅ Cluster support
- ✅ Sentinel support
- ✅ Promise-based API
- ✅ Used internally by BullMQ

---

## 🕷️ Scraping Stack

### **Axios 1.6**
**Role:** HTTP client for API requests

**Why Axios:**
- ✅ Promise-based (async/await support)
- ✅ Automatic JSON parsing
- ✅ Request/response interceptors
- ✅ Timeout support
- ✅ Error handling
- ✅ Browser and Node.js support

**Our usage:**
- Fetch app store pages
- Call iTunes Search API
- Future: API integrations

### **Cheerio 1.0**
**Role:** HTML parsing (jQuery for Node.js)

**Why Cheerio:**
- ✅ jQuery syntax (familiar, easy)
- ✅ Fast HTML parsing
- ✅ Server-side only (lightweight)
- ✅ Perfect for web scraping

**Our usage:**
- Parse Google Play Store HTML
- Extract app metadata
- Navigate DOM structure

**Example:**
```typescript
const $ = cheerio.load(html);
const appName = $('h1[itemprop="name"]').text();
const rating = $('div[itemprop="ratingValue"]').text();
```

### **Puppeteer 21.6**
**Role:** Headless browser automation

**Why Puppeteer:**
- ✅ Full Chrome/Chromium control
- ✅ JavaScript execution (for dynamic pages)
- ✅ Screenshot capability
- ✅ Network interception
- ✅ Official Google project

**Our usage:**
- Future: JavaScript-heavy app store pages
- Future: Screenshot capture
- Currently: Installed but not actively used (Cheerio sufficient for now)

**Docker setup:**
- Chromium installed in container
- `PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser`

---

## 🛡️ Security & Middleware

### **Helmet.js 7.1**
**Role:** Security headers middleware

**Why Helmet:**
- ✅ Sets secure HTTP headers automatically
- ✅ Protects against common vulnerabilities
- ✅ CSP (Content Security Policy)
- ✅ HSTS (HTTP Strict Transport Security)
- ✅ X-Frame-Options, X-Content-Type-Options, etc.

**Our configuration:**
```typescript
app.use(helmet({
  contentSecurityPolicy: { /* CSP rules */ },
  hsts: { maxAge: 31536000, includeSubDomains: true }
}));
```

### **CORS 2.8**
**Role:** Cross-Origin Resource Sharing

**Why CORS middleware:**
- ✅ Control which origins can access API
- ✅ Credential support
- ✅ Preflight handling

**Our configuration:**
```typescript
app.use(cors({
  origin: config.cors.origin,  // From env var
  credentials: true
}));
```

### **express-rate-limit 7.1**
**Role:** Rate limiting middleware

**Why rate limiting:**
- ✅ Prevent abuse
- ✅ Protect against DDoS
- ✅ Fair resource allocation

**Our limiters:**
1. **apiLimiter** - 100 requests per 15 minutes (general API)
2. **scraperLimiter** - 10 requests per minute (expensive operations)
3. **searchLimiter** - 30 requests per minute (search endpoints)

### **Zod 3.22**
**Role:** Schema validation and type inference

**Why Zod:**
- ✅ TypeScript-first validation
- ✅ Type inference (validation + types in one)
- ✅ Excellent error messages
- ✅ Composable schemas
- ✅ Runtime type safety

**Our usage:**
- Validate request bodies
- Validate query parameters
- Validate environment variables

**Example:**
```typescript
const schema = z.object({
  store: z.enum(['google_play', 'apple_store']),
  region: z.string().length(2)
});

router.post('/scraper/start', validate(schema), handler);
```

### **bcrypt 5.1**
**Role:** Password hashing (planned for auth)

**Why bcrypt:**
- ✅ Industry standard for password hashing
- ✅ Adaptive (configurable work factor)
- ✅ Salt built-in

**Status:** Installed, not yet used (auth not implemented)

### **jsonwebtoken 9.0**
**Role:** JWT token generation/verification (planned)

**Why JWT:**
- ✅ Stateless authentication
- ✅ Standard format (RFC 7519)
- ✅ Works across services

**Status:** Installed, not yet used (auth not implemented)

---

## 📝 Logging & Monitoring

### **Winston 3.11**
**Role:** Structured logging library

**Why Winston:**
- ✅ Multiple transports (file, console, HTTP)
- ✅ Log levels (error, warn, info, debug)
- ✅ JSON formatting
- ✅ Log rotation
- ✅ Highly configurable

**Our setup:**
- **combined.log** - All logs (5MB max, 5 files)
- **error.log** - Errors only (5MB max, 5 files)
- **Console** - Development only (colorized)

**Log format:**
```json
{
  "timestamp": "2025-11-17 08:00:00",
  "level": "info",
  "message": "API request completed",
  "method": "GET",
  "path": "/api/v1/apps",
  "statusCode": 200,
  "responseTime": 45
}
```

---

## 🐳 Infrastructure & DevOps

### **Docker**
**Role:** Containerization platform

**Why Docker:**
- ✅ Consistent environments (dev = prod)
- ✅ Easy dependency management
- ✅ Isolation and security
- ✅ Simple deployment
- ✅ Industry standard

**Our Dockerfile:**
- Base: `node:20-alpine` (small, secure)
- Multi-stage potential (currently single stage)
- Non-root user (nodejs:1001)
- Chromium installed for Puppeteer
- Health check configured

### **Docker Compose**
**Role:** Multi-container orchestration

**Why Docker Compose:**
- ✅ Define entire stack in YAML
- ✅ One command to start everything
- ✅ Service dependencies
- ✅ Volume management
- ✅ Network isolation

**Our services:**
1. **postgres** - PostgreSQL database
2. **redis** - Redis cache/queue
3. **api** - Backend API server
4. **worker** - Background job worker

**Command:** `docker-compose up -d`

### **Alpine Linux**
**Role:** Container base OS

**Why Alpine:**
- ✅ Tiny (5MB base image)
- ✅ Security-focused
- ✅ Fast builds
- ✅ apk package manager

---

## 🧪 Development Tools

### **ESLint 8.56**
**Role:** Code linting and style enforcement

**Why ESLint:**
- ✅ Catch bugs before runtime
- ✅ Enforce code style
- ✅ TypeScript support
- ✅ Customizable rules

**Configuration:** `.eslintrc.js` (TypeScript rules)

### **Jest 29.7** (Configured, not fully used)
**Role:** Testing framework

**Why Jest:**
- ✅ Zero config for most projects
- ✅ Snapshot testing
- ✅ Coverage reports
- ✅ Mocking built-in

**Status:** Configured in `package.json`, tests not written yet

### **Drizzle Kit 0.20**
**Role:** Database migration tool

**Why Drizzle Kit:**
- ✅ Automatic migration generation
- ✅ Schema diffing
- ✅ Drizzle Studio (database GUI)

**Commands:**
- `npm run db:generate` - Generate migrations
- `npm run db:studio` - Open database GUI

### **Make**
**Role:** Task automation

**Why Make:**
- ✅ Simple task runner
- ✅ Cross-platform (with some adjustments)
- ✅ Standard tool

**Makefile:** Common commands (install, dev, docker-up, etc.)

### **Cursor AI**
**Role:** AI-powered IDE

**Why Cursor:**
- ✅ AI code completion
- ✅ AI code explanation
- ✅ AI refactoring
- ✅ Context-aware assistance

**Status:** Primary development environment

---

## 🔮 Planned/Future Stack

### **OpenAI API** (Planned)
**Role:** AI-powered analytics and insights

**Why OpenAI:**
- ✅ State-of-the-art language models
- ✅ Excellent API
- ✅ Multiple model options

**Planned usage:**
- App analytics generation
- Review sentiment analysis
- Opportunity scoring
- Market insights

**Status:** Package installed, API key needed, integration pending

### **GitHub Actions** (Planned)
**Role:** CI/CD pipeline

**Why GitHub Actions:**
- ✅ Native GitHub integration
- ✅ Free for public repos
- ✅ Powerful workflow engine
- ✅ Large action marketplace

**Planned workflows:**
- Run tests on PR
- Build Docker images
- Deploy to staging/production

**Status:** Not configured yet

### **Prometheus + Grafana** (Planned)
**Role:** Metrics and monitoring

**Why Prometheus:**
- ✅ Industry standard for metrics
- ✅ Pull-based model
- ✅ Powerful query language (PromQL)

**Why Grafana:**
- ✅ Beautiful dashboards
- ✅ Multiple data sources
- ✅ Alerting

**Status:** Not implemented yet

---

## 📊 Stack Statistics

**Total Dependencies:**
- Production: 28 packages
- Development: 14 packages
- **Total: 42 packages**

**Languages:**
- TypeScript: ~3,000 lines
- SQL: ~500 lines (migrations)
- YAML: ~200 lines (Docker Compose)
- Markdown: ~5,000 lines (documentation)

**Container Images:**
- node:20-alpine (~180MB)
- postgres:16-alpine (~230MB)
- redis:7-alpine (~30MB)

**Total Stack Size:**
- node_modules: ~200MB
- Docker images: ~440MB
- Source code: ~5MB

---

## 🎯 Stack Decision Matrix

| Technology | Alternatives | Why We Chose It | Trade-offs |
|------------|-------------|-----------------|------------|
| Node.js | Python, Go, Java | Great for I/O, huge ecosystem | Not best for CPU-heavy tasks |
| TypeScript | JavaScript, Flow | Type safety, tooling | Compilation step |
| Express | Fastify, Koa, NestJS | Mature, flexible, popular | Not the fastest |
| PostgreSQL | MySQL, MongoDB | Advanced features, JSON support | More complex than MySQL |
| Drizzle | Prisma, TypeORM | Lightweight, SQL-like | Smaller community |
| Redis | Memcached, RabbitMQ | Versatile, fast, reliable | In-memory only |
| BullMQ | Agenda, Bee-Queue | Feature-rich, reliable | Redis dependency |
| Docker | Kubernetes, bare metal | Simple, standard | Overhead for small apps |

---

## 🔄 Stack Evolution

### Version 1.0 (Current)
- Node.js + TypeScript + Express
- PostgreSQL + Drizzle
- Redis + BullMQ
- Docker Compose

### Version 2.0 (Planned)
- Add OpenAI integration
- Add authentication (JWT)
- Add caching layer
- Add monitoring (Prometheus/Grafana)

### Version 3.0 (Future)
- Kubernetes for orchestration
- Microservices architecture
- GraphQL API layer
- Real-time WebSocket support

---

**Next:** Read [03-high-level-architecture.md](03-high-level-architecture.md) to see how these technologies work together.

