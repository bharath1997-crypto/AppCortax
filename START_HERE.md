# 🎯 START HERE - Run AppCortex Backend

## ⚡ Fastest Way: Use Docker (Recommended)

This is the **EASIEST** method - everything included, no setup needed!

### Step 1: Make Sure Docker Desktop is Running

1. Open **Docker Desktop** application
2. Wait until it says "Docker Desktop is running"

### Step 2: Start the Project

```powershell
# Navigate to project
cd C:\Users\bhara\Projects\appcortex\appcortex-backend

# Start everything (PostgreSQL, Redis, API, Worker)
docker-compose up -d
```

### Step 3: Wait 30 seconds for services to start

```powershell
# Check if services are running
docker-compose ps

# Should show 4 services: postgres, redis, api, worker
```

### Step 4: Test It!

```powershell
# Test the API
curl http://localhost:5000/health/ping
```

Expected result:
```json
{
  "success": true,
  "message": "pong"
}
```

### ✅ That's It! You're Done!

Your AppCortex Backend is now running with:
- ✅ PostgreSQL database on port 5432
- ✅ Redis cache/queue on port 6379
- ✅ API server on port 5000
- ✅ Background worker for scraping jobs

---

## 📊 View Logs

```powershell
# View all logs
docker-compose logs -f

# View only API logs
docker-compose logs -f api

# View only worker logs
docker-compose logs -f worker
```

---

## 🛑 Stop the Project

```powershell
docker-compose down
```

---

## 🧪 Test the API

Once running, try these commands:

### 1. Health Check
```powershell
curl http://localhost:5000/health/ping
```

### 2. List Apps
```powershell
curl http://localhost:5000/api/v1/apps
```

### 3. Start Scraping Google Play
```powershell
curl -X POST http://localhost:5000/api/v1/scraper/start `
  -H "Content-Type: application/json" `
  -Body '{"store":"google_play","jobType":"top_apps","region":"US"}'
```

### 4. Check Job Status
```powershell
curl http://localhost:5000/api/v1/scraper/jobs
```

---

## 💡 Alternative: Run Without Docker

If you prefer to run without Docker, you'll need to:

### Prerequisites
1. ✅ **PostgreSQL 14+** - [Download](https://www.postgresql.org/download/windows/)
2. ✅ **Redis** - [Download](https://github.com/microsoftarchive/redis/releases)
3. ✅ **Node.js 18+** - Already installed ✅

### Steps

1. **Start PostgreSQL**
   ```powershell
   # Check if running
   Get-Service -Name postgresql*
   ```

2. **Start Redis**
   ```powershell
   redis-server
   ```

3. **Create Database**
   ```powershell
   createdb appcortex
   ```

4. **Create .env file**
   Copy the content from `.env.example` or use:
   ```powershell
   cd C:\Users\bhara\Projects\appcortex\appcortex-backend
   .\start-dev.ps1
   ```

5. **Run Migrations**
   ```powershell
   npm run db:migrate
   ```

6. **Start Server**
   ```powershell
   npm run dev
   ```

---

## ❗ Common Issues

### Docker Desktop Not Installed?

Download from: https://www.docker.com/products/docker-desktop

### Port 5000 Already in Use?

```powershell
# Find what's using it
netstat -ano | findstr :5000

# Kill it
taskkill /PID <PID> /F
```

### Docker Services Won't Start?

```powershell
# Reset and rebuild
docker-compose down -v
docker-compose up -d --build
```

---

## 🎉 Success Checklist

- [ ] Docker Desktop is running
- [ ] Ran `docker-compose up -d`
- [ ] Waited 30 seconds
- [ ] Ran `docker-compose ps` (shows 4 services running)
- [ ] Tested `curl http://localhost:5000/health/ping`
- [ ] Got successful response

---

## 📚 What's Next?

1. **Read the API docs** - Check `README.md`
2. **Create a scraping job** - Start collecting app data
3. **Query the database** - Use the API endpoints
4. **Monitor jobs** - Watch the worker logs

---

## 🆘 Need Help?

Check these files:
- `RUN_PROJECT.md` - Detailed running instructions
- `SETUP_INSTRUCTIONS.md` - Complete setup guide
- `TROUBLESHOOTING.md` - Common problems and solutions
- `README.md` - Full documentation

---

## ⚡ Quick Commands Reference

| Command | What It Does |
|---------|--------------|
| `docker-compose up -d` | Start everything |
| `docker-compose ps` | Check status |
| `docker-compose logs -f` | View logs |
| `docker-compose down` | Stop everything |
| `docker-compose restart api` | Restart API only |
| `curl http://localhost:5000/health/ping` | Test API |

---

**🚀 Ready to start? Run:**
```powershell
docker-compose up -d
```

**That's all you need!** ✨

