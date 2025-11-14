# 🚀 AppCortex Backend - Complete Setup Instructions

## 📋 Prerequisites

Before starting, ensure you have:
- ✅ Node.js 18+ (`node --version`)
- ✅ PostgreSQL 14+ (`psql --version`)
- ✅ Redis 7+ (`redis-cli --version`)
- ✅ npm 9+ (`npm --version`)

**OR** just Docker:
- ✅ Docker 20.10+ (`docker --version`)
- ✅ Docker Compose 2.0+ (`docker-compose --version`)

---

## 🐳 Option 1: Docker Quick Start (RECOMMENDED)

The easiest way to get started - everything in containers!

### Step 1: Create Environment File

Create a file named `.env` in the `appcortex-backend` directory with this content:

```env
# Database
DB_NAME=appcortex
DB_USER=postgres
DB_PASSWORD=postgres

# Application
NODE_ENV=development
PORT=5000
JWT_SECRET=your-secret-key-change-in-production
LOG_LEVEL=info

# Optional
OPENAI_API_KEY=
CORS_ORIGIN=http://localhost:3000
```

### Step 2: Start Everything

```bash
cd appcortex-backend
docker-compose up -d
```

### Step 3: Verify It's Running

```bash
# Check containers
docker-compose ps

# Test the API
curl http://localhost:5000/health/ping
```

Expected response:
```json
{
  "success": true,
  "message": "pong",
  "timestamp": "2024-01-15T..."
}
```

### Step 4: View Logs

```bash
# All services
docker-compose logs -f

# Just the API
docker-compose logs -f api

# Just the worker
docker-compose logs -f worker
```

**That's it! You're done! 🎉**

---

## 💻 Option 2: Manual Setup (For Development)

### Step 1: Install Dependencies

```bash
cd appcortex-backend
npm install
```

This will install all dependencies. Some deprecation warnings are normal and don't affect functionality.

### Step 2: Setup Database

```bash
# Create PostgreSQL database
createdb appcortex

# Or using psql
psql -U postgres -c "CREATE DATABASE appcortex;"
```

### Step 3: Create Environment File

Create `.env` file:

```env
NODE_ENV=development
PORT=5000
API_VERSION=v1
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/appcortex
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=info
SCRAPER_RATE_LIMIT_DELAY_MS=2000
SCRAPER_MAX_RETRIES=3
WORKER_CONCURRENCY=5
```

### Step 4: Run Database Migrations

```bash
npm run db:migrate
```

### Step 5: Start Redis

```bash
# On macOS (with Homebrew)
redis-server

# On Linux
sudo systemctl start redis

# On Windows (with WSL)
redis-server
```

### Step 6: Start Development Server

```bash
npm run dev
```

You should see:
```
Server running on port 5000
```

### Step 7: Test the API

```bash
curl http://localhost:5000/health/ping
```

---

## 🧪 Verify Installation

Run this comprehensive check:

```bash
node test-setup.js
```

Expected output:
```
✅ Passed: 44/45 tests
🎯 Success Rate: 97.8%
```

---

## 📊 Test the Features

### 1. Check Health

```bash
# Simple ping
curl http://localhost:5000/health/ping

# Detailed health check
curl http://localhost:5000/health/detailed
```

### 2. List Apps

```bash
# List all apps
curl http://localhost:5000/api/v1/apps

# With filters
curl "http://localhost:5000/api/v1/apps?store=google_play&limit=5"
```

### 3. Start a Scraping Job

```bash
curl -X POST http://localhost:5000/api/v1/scraper/start \
  -H "Content-Type: application/json" \
  -d '{
    "store": "google_play",
    "jobType": "top_apps",
    "region": "US"
  }'
```

Response:
```json
{
  "success": true,
  "message": "Scraping job created successfully",
  "data": {
    "id": "job-uuid",
    "status": "pending",
    ...
  }
}
```

### 4. Check Job Status

```bash
# List all jobs
curl http://localhost:5000/api/v1/scraper/jobs

# Get specific job
curl http://localhost:5000/api/v1/scraper/jobs/{job-id}
```

### 5. Search Apps

```bash
curl "http://localhost:5000/api/v1/apps/search?q=instagram"
```

### 6. Get Market Statistics

```bash
curl "http://localhost:5000/api/v1/market/stats?store=google_play"
```

---

## 🛠 Development Commands

```bash
# Development
npm run dev              # Start with hot reload
npm run build            # Build for production
npm start                # Start production server

# Database
npm run db:generate      # Generate migrations
npm run db:migrate       # Run migrations
npm run db:studio        # Open Drizzle Studio

# Code Quality
npm run lint             # Check code
npm run lint:fix         # Fix issues
npm test                 # Run tests

# Docker
docker-compose up -d     # Start all services
docker-compose down      # Stop all services
docker-compose logs -f   # View logs
docker-compose restart api  # Restart specific service
```

---

## 🔧 Troubleshooting

### Issue: Port Already in Use

```bash
# On Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# On macOS/Linux
lsof -ti:5000 | xargs kill -9
```

### Issue: Database Connection Failed

1. Check PostgreSQL is running:
   ```bash
   pg_isready
   ```

2. Verify connection string in `.env`:
   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/appcortex
   ```

3. Create database if it doesn't exist:
   ```bash
   createdb appcortex
   ```

### Issue: Redis Connection Failed

1. Check Redis is running:
   ```bash
   redis-cli ping
   # Should return: PONG
   ```

2. Start Redis if not running:
   ```bash
   redis-server
   ```

### Issue: npm install Failed

1. Clear npm cache:
   ```bash
   npm cache clean --force
   ```

2. Delete node_modules and reinstall:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

### Issue: TypeScript Build Errors

1. Ensure TypeScript is installed:
   ```bash
   npm install -D typescript
   ```

2. Check tsconfig.json exists:
   ```bash
   ls tsconfig.json
   ```

3. Try building:
   ```bash
   npm run build
   ```

### Issue: Docker Container Won't Start

1. Check logs:
   ```bash
   docker-compose logs api
   docker-compose logs postgres
   docker-compose logs redis
   ```

2. Rebuild containers:
   ```bash
   docker-compose down -v
   docker-compose up -d --build
   ```

3. Check if ports are available:
   ```bash
   # Check port 5000 (API)
   netstat -an | grep 5000
   
   # Check port 5432 (PostgreSQL)
   netstat -an | grep 5432
   
   # Check port 6379 (Redis)
   netstat -an | grep 6379
   ```

---

## 📚 Next Steps After Setup

1. **Read the Documentation**
   - Check `README.md` for complete API documentation
   - Review `QUICKSTART.md` for common tasks

2. **Explore the Database**
   - Run `npm run db:studio` to open Drizzle Studio
   - View the 6 database tables and their relationships

3. **Start Scraping**
   - Create your first scraping job
   - Monitor it in the worker logs
   - Query the scraped data via API

4. **Customize Configuration**
   - Adjust rate limits in `.env`
   - Configure worker concurrency
   - Set up OpenAI API key for analytics

5. **Add Your Features**
   - The architecture is ready for extension
   - Add new scrapers for other app stores
   - Implement authentication with the prepared JWT system
   - Add AI analytics with the OpenAI integration

---

## 🎓 Learning Resources

### Project Structure
```
src/
├── config/          # Configuration files
├── database/        # Schema and migrations
├── middleware/      # Express middleware
├── routes/          # API endpoints
├── scrapers/        # Store scrapers
├── utils/           # Utility functions
└── workers/         # Background jobs
```

### Key Files to Understand
1. `src/index.ts` - Main application entry
2. `src/database/schema.ts` - Database tables
3. `src/routes/*.routes.ts` - API endpoints
4. `src/scrapers/base.scraper.ts` - Scraper base class
5. `src/workers/scraper.worker.ts` - Job processing

---

## ✅ Verification Checklist

Before considering setup complete:

- [ ] Node.js, PostgreSQL, and Redis installed (or Docker)
- [ ] Dependencies installed (`npm install` completed)
- [ ] Database created and migrations run
- [ ] Environment variables configured (`.env` created)
- [ ] Server starts without errors (`npm run dev` works)
- [ ] Health check responds (`curl /health/ping` works)
- [ ] Can create a scraping job
- [ ] Logs are being written to `logs/` directory
- [ ] All tests pass (`node test-setup.js`)

---

## 🎉 Success!

If you've completed all steps and all checks pass, congratulations! Your AppCortex Backend is now running and ready for development.

**Happy coding! 🚀**

---

## 📞 Need Help?

- **Documentation:** Check `README.md`
- **Quick Start:** See `QUICKSTART.md`
- **Issues:** Review `TEST_RESULTS.md`
- **Support:** support@appcortex.ai

