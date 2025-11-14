# 🚀 How to Run AppCortex Backend

## Quick Start (Choose One Method)

### Method 1: Using npm (Simplest)

```powershell
# Navigate to project
cd C:\Users\bhara\Projects\appcortex\appcortex-backend

# Start development server
npm run dev
```

The server will start on **http://localhost:5000**

---

### Method 2: Using PowerShell Script

```powershell
cd C:\Users\bhara\Projects\appcortex\appcortex-backend
.\start-dev.ps1
```

---

### Method 3: Using Docker (Most Reliable)

```powershell
cd C:\Users\bhara\Projects\appcortex\appcortex-backend
docker-compose up -d
```

---

## ⚠️ Prerequisites

Before running, ensure you have:

### Option A: Local Setup
- ✅ PostgreSQL running on port 5432
- ✅ Redis running on port 6379
- ✅ Node.js 18+ installed

### Option B: Docker Setup (Recommended)
- ✅ Docker Desktop installed and running
- ✅ No other setup needed!

---

## 🧪 Test If It's Running

Open a **new terminal** and run:

```powershell
# Test health endpoint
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

---

## 📊 What Happens When You Run?

1. **Server starts** on port 5000
2. **Database connects** to PostgreSQL
3. **Redis connects** for job queue
4. **API becomes available** at http://localhost:5000
5. **Worker starts** for background jobs

---

## 🐛 Troubleshooting

### Issue: "Cannot connect to database"

**Solution 1 - Start PostgreSQL:**
```powershell
# Check if PostgreSQL is running
Get-Service -Name postgresql*

# Or install/start PostgreSQL
# Download from: https://www.postgresql.org/download/windows/
```

**Solution 2 - Use Docker instead:**
```powershell
docker-compose up -d
```

### Issue: "Cannot connect to Redis"

**Solution 1 - Start Redis:**
```powershell
# Install Redis for Windows
# Download from: https://github.com/microsoftarchive/redis/releases

# Or use WSL
wsl
redis-server
```

**Solution 2 - Use Docker instead:**
```powershell
docker-compose up -d
```

### Issue: "Port 5000 already in use"

**Solution:**
```powershell
# Find what's using port 5000
netstat -ano | findstr :5000

# Kill the process (replace PID with actual number)
taskkill /PID <PID> /F

# Or change port in .env file
PORT=5001
```

---

## 🎯 Recommended: Use Docker!

The **easiest** way to run without any setup:

```powershell
# One command starts everything!
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f api

# Stop when done
docker-compose down
```

This includes:
- ✅ PostgreSQL database
- ✅ Redis cache/queue
- ✅ API server
- ✅ Background worker
- ✅ All configured and connected!

---

## 📝 Quick Reference

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run db:migrate` | Run database migrations |
| `docker-compose up -d` | Start with Docker |
| `docker-compose logs -f` | View Docker logs |
| `docker-compose down` | Stop Docker services |

---

## ✅ Verify It's Working

After starting, test these endpoints:

```powershell
# 1. Health check
curl http://localhost:5000/health/ping

# 2. Detailed health
curl http://localhost:5000/health/detailed

# 3. List apps
curl http://localhost:5000/api/v1/apps

# 4. Create a scraping job
curl -X POST http://localhost:5000/api/v1/scraper/start `
  -H "Content-Type: application/json" `
  -d '{\"store\":\"google_play\",\"jobType\":\"top_apps\",\"region\":\"US\"}'
```

---

## 🎉 Success!

If you see the health check response, **you're all set!** 

The AppCortex Backend is now running and ready to:
- ✅ Accept API requests
- ✅ Scrape app stores
- ✅ Process background jobs
- ✅ Store data in PostgreSQL

---

## 📚 Next Steps

1. **Read API Documentation**: Check `README.md`
2. **Create Your First Job**: Use the scraper API
3. **Query Data**: Use the apps API
4. **Monitor Jobs**: Check job status

---

## 💡 Pro Tips

1. **Use Docker** - It's the most reliable way to run
2. **Check logs** - Look in `logs/` directory or use `docker-compose logs`
3. **Use Postman** - Better for testing APIs than curl
4. **Monitor jobs** - Watch the worker logs to see progress

---

**Need Help?** Check `SETUP_INSTRUCTIONS.md` or `TROUBLESHOOTING.md`

