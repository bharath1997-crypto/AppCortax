# 13 - DevOps & Deployment

**Infrastructure, Deployment, and Operations**

_Last updated: 2025-11-17_

---

## 🐳 Docker Architecture

### Dockerfile

**File:** `appcortex-backend/Dockerfile`

**Base Image:** `node:20-alpine`

**Why Alpine:**
- ✅ Tiny size (~5MB base)
- ✅ Security-focused
- ✅ Fast builds
- ✅ Production-ready

**Build Stages:**

```dockerfile
# Stage 1: Base
FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
COPY tsconfig.json ./
COPY drizzle.config.ts ./
RUN npm install && npm cache clean --force

# Copy source and migrations
COPY src ./src
COPY drizzle ./drizzle

# Install Chromium for Puppeteer
RUN apk add --no-cache \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ca-certificates \
    ttf-freefont

# Set Puppeteer to use installed Chromium
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
ENV NODE_ENV=production

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/health/ping', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["npx", "tsx", "src/index.ts"]
```

**Security Features:**
- ✅ Non-root user (nodejs:1001)
- ✅ Minimal base image
- ✅ No unnecessary packages
- ✅ Health check included

**Build Command:**
```bash
docker build -t appcortex-backend .
```

**Image Size:** ~180MB (with Chromium)

---

### Docker Compose

**File:** `appcortex-backend/docker-compose.yml`

**Services:**

#### 1. PostgreSQL
```yaml
postgres:
  image: postgres:16-alpine
  container_name: appcortex-postgres
  restart: unless-stopped
  environment:
    POSTGRES_DB: appcortex
    POSTGRES_USER: postgres
    POSTGRES_PASSWORD: postgres
  volumes:
    - postgres_data:/var/lib/postgresql/data
  ports:
    - "5432:5432"
  healthcheck:
    test: ["CMD-SHELL", "pg_isready -U postgres"]
    interval: 10s
    timeout: 5s
    retries: 5
  networks:
    - appcortex_network
```

#### 2. Redis
```yaml
redis:
  image: redis:7-alpine
  container_name: appcortex-redis
  restart: unless-stopped
  command: redis-server --appendonly yes
  volumes:
    - redis_data:/data
  ports:
    - "6379:6379"
  healthcheck:
    test: ["CMD", "redis-cli", "ping"]
    interval: 10s
    timeout: 5s
    retries: 5
  networks:
    - appcortex_network
```

#### 3. API Server
```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile
  container_name: appcortex-api
  restart: unless-stopped
  environment:
    NODE_ENV: development
    PORT: 5000
    DATABASE_URL: postgresql://postgres:postgres@postgres:5432/appcortex
    REDIS_URL: redis://redis:6379
    JWT_SECRET: change-me-in-production
    CORS_ORIGIN: http://localhost:3000
  ports:
    - "5000:5000"
  depends_on:
    postgres:
      condition: service_healthy
    redis:
      condition: service_healthy
  volumes:
    - ./logs:/app/logs
  networks:
    - appcortex_network
```

#### 4. Worker
```yaml
worker:
  build:
    context: .
    dockerfile: Dockerfile
  container_name: appcortex-worker
  restart: unless-stopped
  command: npx tsx src/workers/scraper.worker.ts
  environment:
    NODE_ENV: development
    DATABASE_URL: postgresql://postgres:postgres@postgres:5432/appcortex
    REDIS_URL: redis://redis:6379
    WORKER_CONCURRENCY: 5
  depends_on:
    postgres:
      condition: service_healthy
    redis:
      condition: service_healthy
  volumes:
    - ./logs:/app/logs
  networks:
    - appcortex_network
```

**Volumes:**
```yaml
volumes:
  postgres_data:
    driver: local
  redis_data:
    driver: local
```

**Network:**
```yaml
networks:
  appcortex_network:
    driver: bridge
```

---

### Docker Commands

**Start all services:**
```bash
docker-compose up -d
```

**View logs:**
```bash
docker-compose logs -f api
docker-compose logs -f worker
docker-compose logs -f postgres
docker-compose logs -f redis
```

**Stop all services:**
```bash
docker-compose down
```

**Rebuild and start:**
```bash
docker-compose up -d --build
```

**Execute commands in containers:**
```bash
# Run migrations
docker compose exec api npm run db:migrate

# Open database shell
docker compose exec postgres psql -U postgres -d appcortex

# Check Redis
docker compose exec redis redis-cli ping
```

**View container stats:**
```bash
docker stats
```

**Clean up:**
```bash
# Remove containers
docker-compose down

# Remove containers and volumes
docker-compose down -v

# Remove all unused Docker resources
docker system prune -a
```

---

## 🔧 Environment Configuration

### Environment Variables

**File:** `.env` (not in git)

```env
# Application
NODE_ENV=production
PORT=5000
API_VERSION=v1

# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/appcortex

# Redis
REDIS_URL=redis://localhost:6379

# Security
JWT_SECRET=your-super-secret-key-change-me
OPENAI_API_KEY=sk-your-api-key

# CORS
CORS_ORIGIN=https://appcortex.ai,https://www.appcortex.ai

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info

# Scraper
SCRAPER_RATE_LIMIT_DELAY_MS=2000
SCRAPER_MAX_RETRIES=3

# Worker
WORKER_CONCURRENCY=5
```

**Environment-Specific:**

**Development:**
```env
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/appcortex
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=debug
```

**Staging:**
```env
NODE_ENV=staging
DATABASE_URL=postgresql://user:pass@staging-db.example.com:5432/appcortex
CORS_ORIGIN=https://staging.appcortex.ai
LOG_LEVEL=info
```

**Production:**
```env
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@prod-db.example.com:5432/appcortex
CORS_ORIGIN=https://appcortex.ai
LOG_LEVEL=warn
JWT_SECRET=super-secure-random-string
```

---

## 📊 Health Checks

### Application Health

**Endpoint:** `GET /api/health/ping`

**Response:**
```json
{
  "success": true,
  "message": "pong",
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

**Use:** Liveness probe (is app running?)

---

**Endpoint:** `GET /api/health/detailed`

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "uptime": 86400,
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

**Use:** Readiness probe (is app ready to serve traffic?)

---

### Docker Health Checks

**Dockerfile:**
```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/health/ping', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"
```

**Check container health:**
```bash
docker ps
# CONTAINER ID   STATUS
# abc123         Up 5 minutes (healthy)
```

---

## 🚀 Deployment Strategies

### Current: Single Server (Docker Compose)

**Architecture:**
```
┌─────────────────────────────────────┐
│      Single Docker Host             │
│  ┌──────────────────────────────┐   │
│  │  API Container               │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │  Worker Container            │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │  PostgreSQL Container        │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │  Redis Container             │   │
│  └──────────────────────────────┘   │
└─────────────────────────────────────┘
```

**Pros:**
- ✅ Simple setup
- ✅ Low cost
- ✅ Easy to manage
- ✅ Good for MVP/development

**Cons:**
- ❌ Single point of failure
- ❌ Limited scalability
- ❌ No high availability

**Capacity:** ~1,000 requests/minute

---

### Future: Cloud Deployment (AWS/GCP/Azure)

**Architecture:**
```
┌─────────────────────────────────────────────────────────┐
│                    Load Balancer                        │
│              (ALB / Cloud Load Balancer)                │
└────────────────────┬────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌────────┐   ┌────────┐   ┌────────┐
   │ API 1  │   │ API 2  │   │ API 3  │  (Auto-scaling)
   └────────┘   └────────┘   └────────┘
        │            │            │
        └────────────┼────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   ┌─────────┐  ┌─────────┐  ┌──────────┐
   │ Primary │  │ Replica │  │ Replica  │
   │   DB    │  │   DB    │  │   DB     │
   └─────────┘  └─────────┘  └──────────┘
        │
        ▼
   ┌─────────┐
   │  Redis  │
   │ Cluster │
   └─────────┘
        │
        ▼
   ┌─────────────────────────────────┐
   │  Worker Pool (Auto-scaling)     │
   │  ┌────┐ ┌────┐ ┌────┐ ┌────┐   │
   │  │ W1 │ │ W2 │ │ W3 │ │ W4 │   │
   │  └────┘ └────┘ └────┘ └────┘   │
   └─────────────────────────────────┘
```

**Components:**

1. **Load Balancer**
   - Distributes traffic
   - SSL termination
   - Health checks

2. **API Servers (Auto-scaling)**
   - ECS/Fargate (AWS)
   - Cloud Run (GCP)
   - Container Instances (Azure)
   - Scale based on CPU/memory

3. **Database (Managed)**
   - RDS (AWS)
   - Cloud SQL (GCP)
   - Azure Database
   - Automatic backups
   - Read replicas

4. **Redis (Managed)**
   - ElastiCache (AWS)
   - Memorystore (GCP)
   - Azure Cache
   - Cluster mode

5. **Workers (Auto-scaling)**
   - Scale based on queue length
   - Separate from API servers

**Pros:**
- ✅ High availability
- ✅ Auto-scaling
- ✅ Managed services
- ✅ Automatic backups
- ✅ Multi-region support

**Cons:**
- ❌ Higher cost
- ❌ More complex
- ❌ Vendor lock-in

**Capacity:** ~100,000 requests/minute

---

## 🔄 CI/CD Pipeline (Planned)

### GitHub Actions Workflow

**File:** `.github/workflows/ci.yml`

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_DB: appcortex_test
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
        ports:
          - 5432:5432
      
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run linter
        run: npm run lint
      
      - name: Run tests
        run: npm test
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/appcortex_test
          REDIS_URL: redis://localhost:6379
      
      - name: Build
        run: npm run build
  
  deploy-staging:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/develop'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker image
        run: docker build -t appcortex-backend:staging .
      
      - name: Push to registry
        run: |
          echo ${{ secrets.DOCKER_PASSWORD }} | docker login -u ${{ secrets.DOCKER_USERNAME }} --password-stdin
          docker push appcortex-backend:staging
      
      - name: Deploy to staging
        run: |
          # Deploy commands here
  
  deploy-production:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker image
        run: docker build -t appcortex-backend:latest .
      
      - name: Push to registry
        run: |
          echo ${{ secrets.DOCKER_PASSWORD }} | docker login -u ${{ secrets.DOCKER_USERNAME }} --password-stdin
          docker push appcortex-backend:latest
      
      - name: Deploy to production
        run: |
          # Deploy commands here
```

**Pipeline Stages:**

1. **Test**
   - Lint code
   - Run unit tests
   - Run integration tests
   - Check code coverage

2. **Build**
   - Build TypeScript
   - Build Docker image
   - Tag image

3. **Deploy (Staging)**
   - Push image to registry
   - Deploy to staging environment
   - Run smoke tests

4. **Deploy (Production)**
   - Manual approval (future)
   - Push image to registry
   - Deploy to production
   - Run health checks

---

## 📝 Logging

### Winston Configuration

**File:** `src/utils/logger.ts`

**Transports:**

1. **File: combined.log**
   - All logs (info, warn, error)
   - Max size: 5MB
   - Max files: 5 (rotation)
   - Format: JSON

2. **File: error.log**
   - Errors only
   - Max size: 5MB
   - Max files: 5 (rotation)
   - Format: JSON

3. **Console** (development only)
   - Colorized output
   - Human-readable format

**Log Levels:**
- `error` - Errors that need attention
- `warn` - Warnings
- `info` - General information
- `debug` - Debugging information

**Example Logs:**

```json
{
  "timestamp": "2025-11-17 10:00:00",
  "level": "info",
  "message": "API request completed",
  "method": "GET",
  "path": "/api/v1/apps",
  "statusCode": 200,
  "responseTime": 45,
  "ip": "192.168.1.1"
}
```

```json
{
  "timestamp": "2025-11-17 10:05:00",
  "level": "error",
  "message": "Database query failed",
  "error": "Connection timeout",
  "stack": "Error: ...",
  "query": "SELECT * FROM apps"
}
```

---

### Log Aggregation (Future)

**Options:**

1. **ELK Stack**
   - Elasticsearch (storage)
   - Logstash (processing)
   - Kibana (visualization)

2. **CloudWatch (AWS)**
   - Native AWS integration
   - Automatic log collection
   - Alerts and dashboards

3. **Datadog**
   - Full observability platform
   - APM + Logs + Metrics
   - Expensive but powerful

---

## 📊 Monitoring (Planned)

### Metrics to Track

**Application Metrics:**
- Request rate (req/sec)
- Response time (p50, p95, p99)
- Error rate (%)
- Active connections

**System Metrics:**
- CPU usage (%)
- Memory usage (%)
- Disk usage (%)
- Network I/O

**Business Metrics:**
- Scraping jobs completed
- Apps scraped per hour
- API usage by endpoint
- User registrations (future)

---

### Prometheus + Grafana

**Prometheus Configuration:**
```yaml
scrape_configs:
  - job_name: 'appcortex-api'
    static_configs:
      - targets: ['api:5000']
    metrics_path: '/metrics'
    scrape_interval: 15s
```

**Grafana Dashboards:**
- API Performance
- Database Performance
- Worker Performance
- System Resources

---

## 🔐 Secrets Management

### Current: Environment Variables

```env
# .env (not in git)
DATABASE_URL=postgresql://...
JWT_SECRET=...
OPENAI_API_KEY=...
```

### Future: Secrets Manager

**AWS Secrets Manager:**
```typescript
import { SecretsManager } from 'aws-sdk';

const client = new SecretsManager({ region: 'us-east-1' });

const secret = await client.getSecretValue({
  SecretId: 'appcortex/production/database'
}).promise();

const dbUrl = JSON.parse(secret.SecretString).DATABASE_URL;
```

**Benefits:**
- ✅ Encrypted storage
- ✅ Automatic rotation
- ✅ Audit logs
- ✅ Fine-grained access control

---

## 🔄 Database Migrations

### Development

```bash
# Generate migration
npm run db:generate

# Run migration
npm run db:migrate

# Open Drizzle Studio
npm run db:studio
```

### Production

```bash
# Run migrations in production
docker compose exec api npm run db:migrate

# Or in CI/CD pipeline
kubectl exec -it api-pod -- npm run db:migrate
```

**Best Practices:**
- ✅ Always backup before migration
- ✅ Test migrations in staging first
- ✅ Have rollback plan
- ✅ Run migrations during low traffic

---

## 📦 Backup Strategy (Planned)

### Database Backups

**Automated Backups:**
- Daily full backups
- Hourly incremental backups
- 30-day retention
- Encrypted backups

**Manual Backups:**
```bash
# Backup
pg_dump -U postgres appcortex > backup.sql

# Restore
psql -U postgres appcortex < backup.sql
```

### Redis Backups

**AOF (Append-Only File):**
- Enabled in docker-compose
- Automatic persistence
- Point-in-time recovery

---

## 🚨 Disaster Recovery

### Recovery Time Objective (RTO)

**Target:** < 1 hour

**Steps:**
1. Detect failure
2. Spin up new infrastructure
3. Restore database from backup
4. Deploy application
5. Verify health checks
6. Update DNS

### Recovery Point Objective (RPO)

**Target:** < 1 hour

**Strategy:**
- Hourly database backups
- Redis AOF persistence
- Max 1 hour of data loss

---

**Next:** Read [18-backend-roadmap.md](18-backend-roadmap.md) for future development plans.

