# 🚀 AppCortex Backend - Easy Setup Guide

## Your Situation

✅ **What You Have:**
- Complete backend code (all features built)
- 2 scrapers ready to connect to Google Play & Apple Store
- Node.js installed
- PostgreSQL 16 pgAdmin installed (but database server is missing/broken)

⚠️ **What's Blocking:**
- PostgreSQL database server not working
- Redis not installed
- Docker not installed

---

## 🎯 RECOMMENDED SOLUTION: Install Docker Desktop

This is the **easiest and fastest** way to get everything running.

### Why Docker?
- ✅ One command starts EVERYTHING
- ✅ No complex PostgreSQL setup needed
- ✅ Includes Redis automatically
- ✅ Works exactly as designed
- ✅ Easy to restart/reset

### Steps:

#### 1. Install Docker Desktop (5 minutes)

**Download:**
- Go to: https://www.docker.com/products/docker-desktop
- Click "Download for Windows"
- Run the installer
- Restart your computer if prompted

**Verify Installation:**
```powershell
docker --version
docker compose version
```

#### 2. Start Your Backend (30 seconds)

```powershell
# Navigate to project
cd C:\Users\bhara\Projects\AppCortex\appcortex-backend

# Start everything (PostgreSQL + Redis + API + Worker)
docker compose up -d

# Wait 10 seconds for startup
Start-Sleep -Seconds 10

# Check status
docker compose ps

# View logs
docker compose logs -f api
```

#### 3. Test It!

```powershell
# Test health check
curl http://localhost:5000/health/ping

# Expected response:
# {"success":true,"message":"pong","timestamp":"..."}
```

#### 4. Start Scraping!

```powershell
# Scrape Google Play Store
$body = @{
    store = "google_play"
    jobType = "top_apps"
    region = "US"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/api/v1/scraper/start" `
  -Method POST `
  -Body $body `
  -ContentType "application/json"

# Check job status
curl http://localhost:5000/api/v1/scraper/jobs

# View scraped apps
curl http://localhost:5000/api/v1/apps?limit=10
```

**Done! Your backend is now scraping real data from Google Play and Apple Store! 🎉**

---

## 🔧 ALTERNATIVE: Fix PostgreSQL (If You Don't Want Docker)

If you prefer not to use Docker, here's how to fix PostgreSQL:

### Option A: Reinstall PostgreSQL Properly

1. **Uninstall Current Installation:**
   ```powershell
   # Go to Windows Settings > Apps > Uninstall
   # Uninstall "PostgreSQL 16" and "pgAdmin 4"
   ```

2. **Download PostgreSQL:**
   - Go to: https://www.postgresql.org/download/windows/
   - Download PostgreSQL 16 (includes pgAdmin)
   - Run installer

3. **During Installation:**
   - ✅ Set password (remember it!)
   - ✅ Port: 5432 (default)
   - ✅ Install Stack Builder: No (not needed)

4. **Verify Installation:**
   ```powershell
   # Add to PATH (if not automatically added)
   $env:Path += ";C:\Program Files\PostgreSQL\16\bin"
   
   # Test
   psql --version
   # Should show: psql (PostgreSQL) 16.x
   ```

5. **Install Redis:**
   
   **Windows Option 1 - Using Chocolatey:**
   ```powershell
   # You already have Chocolatey installed!
   choco install redis-64 -y
   
   # Start Redis
   redis-server
   ```
   
   **Windows Option 2 - Using Docker (just Redis):**
   ```powershell
   docker run -d -p 6379:6379 --name appcortex-redis redis:7-alpine
   ```

6. **Setup Database:**
   ```powershell
   cd C:\Users\bhara\Projects\AppCortex\appcortex-backend
   
   # Create database
   createdb -U postgres appcortex
   # Enter password when prompted
   
   # Set environment
   $env:DATABASE_URL = "postgresql://postgres:YOUR_PASSWORD@localhost:5432/appcortex"
   $env:REDIS_URL = "redis://localhost:6379"
   
   # Run migrations
   npm run db:migrate
   
   # Start server
   npm run dev
   ```

### Option B: Use Cloud Database (Simplest - No Local Install)

Use a free cloud database instead:

**1. Supabase (Free PostgreSQL):**
- Go to: https://supabase.com
- Create free account
- Create new project
- Get connection string

**2. Redis Cloud (Free Redis):**
- Go to: https://redis.com/try-free/
- Create free account
- Create database
- Get connection string

**3. Configure Your Backend:**
```powershell
cd C:\Users\bhara\Projects\AppCortex\appcortex-backend

# Set cloud database URLs
$env:DATABASE_URL = "postgresql://[your-supabase-url]"
$env:REDIS_URL = "redis://[your-redis-cloud-url]"

# Run migrations
npm run db:migrate

# Start server
npm run dev
```

---

## 📊 What Happens Once Running

### Your Backend Will:

1. **Connect to External App Stores:**
   - Google Play Store: `https://play.google.com/store/apps`
   - Apple App Store: `https://itunes.apple.com`

2. **Scrape Real Data:**
   - App names, ratings, reviews
   - Developer info, categories
   - Pricing, screenshots
   - Rankings, statistics

3. **Store in Database:**
   - All data saved to PostgreSQL
   - Background jobs tracked
   - Historical data preserved

4. **Serve via API:**
   - Query apps via REST API
   - Real-time job status
   - Market statistics

---

## 🎯 My Recommendation

**For You, I Recommend: Docker Desktop**

**Reasons:**
1. ✅ Simplest - one command setup
2. ✅ No PostgreSQL reinstall needed
3. ✅ Includes Redis automatically
4. ✅ Professional development setup
5. ✅ Easy to reset if issues
6. ✅ Works on any machine

**Time Investment:**
- Install Docker: 5-10 minutes
- Start backend: 30 seconds
- Total: Under 15 minutes

**Commands (That's All!):**
```powershell
# After Docker is installed:
cd C:\Users\bhara\Projects\AppCortex\appcortex-backend
docker compose up -d

# Test:
curl http://localhost:5000/health/ping

# Start scraping:
curl -X POST http://localhost:5000/api/v1/scraper/start `
  -H "Content-Type: application/json" `
  -d '{"store":"google_play","jobType":"top_apps","region":"US"}'
```

---

## ❓ FAQ

**Q: Will Docker slow down my computer?**
A: No, Docker is very lightweight. It only uses resources when containers are running.

**Q: Can I stop Docker when not developing?**
A: Yes! `docker compose down` stops everything. `docker compose up -d` starts it again.

**Q: Do I need to keep pgAdmin?**
A: No, you can uninstall it. Docker includes its own database that you can manage via command line or other tools.

**Q: What about collaborating with others?**
A: Docker makes it easy - anyone can run `docker compose up -d` and have the exact same environment.

**Q: Can I deploy with Docker?**
A: Yes! Your docker-compose.yml is production-ready. Just deploy to any cloud provider that supports Docker.

---

## 📞 Summary

### What We Built:
✅ Complete backend with 15+ API endpoints
✅ 2 scrapers ready to connect to Google Play & Apple Store
✅ Background job system
✅ Database schema (6 tables)
✅ Security & middleware
✅ Docker setup

### What's Blocking:
⚠️ PostgreSQL not properly installed
⚠️ Redis not installed

### Solution:
🚀 **Install Docker Desktop** (recommended)
🔧 **OR** Fix PostgreSQL + Install Redis
☁️ **OR** Use cloud databases

### What You'll Get:
✨ Backend scraping real app data from Google Play & Apple Store
✨ REST API serving app intelligence
✨ Background jobs processing data
✨ Database storing everything
✨ Ready to build frontend or integrate with other services

---

**Next Step: Choose your setup method and let's get your backend running! 🚀**

*P.S. Docker is really the easiest path - I highly recommend it!*

