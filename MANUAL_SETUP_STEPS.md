# 🛠️ Manual Setup - Step by Step

Follow these steps **in order** to run AppCortex Backend manually.

---

## ✅ Step 1: Check Node.js (Already Done!)

```powershell
node --version
# Should show v18 or higher ✅
```

---

## ✅ Step 2: Install PostgreSQL

### Option A: Download and Install
1. Download: https://www.postgresql.org/download/windows/
2. Run installer (use default settings)
3. Remember the password you set for `postgres` user!
4. Default port: 5432

### Option B: Check if Already Installed
```powershell
# Check if PostgreSQL is installed
Get-Service -Name postgresql*
```

### Start PostgreSQL
```powershell
# Start the service
net start postgresql-x64-14
# (or whatever version you have)
```

---

## ✅ Step 3: Install Redis

### Option A: Using Chocolatey (Easiest)
```powershell
# Install Chocolatey if you don't have it
choco install redis-64

# Start Redis
redis-server
```

### Option B: Manual Download
1. Download: https://github.com/microsoftarchive/redis/releases
2. Extract to `C:\Redis`
3. Run: `C:\Redis\redis-server.exe`

### Option C: Use WSL (Windows Subsystem for Linux)
```powershell
wsl
sudo apt-get install redis-server
redis-server
```

### Keep Redis Running
Leave this terminal open with Redis running!

---

## ✅ Step 4: Create Database

Open a **new** PowerShell terminal:

```powershell
# Option A: Using psql
psql -U postgres
# Enter your postgres password
# Then run:
CREATE DATABASE appcortex;
\q

# Option B: Using command line
createdb -U postgres appcortex
```

---

## ✅ Step 5: Create .env File

Navigate to the project and create `.env`:

```powershell
cd C:\Users\bhara\Projects\appcortex\appcortex-backend
```

Create a file named `.env` with this content:

```env
NODE_ENV=development
PORT=5000
API_VERSION=v1

# Database - UPDATE THE PASSWORD!
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/appcortex

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=my-secret-key-for-development
JWT_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:3000

# Logging
LOG_LEVEL=debug

# Scraper
SCRAPER_RATE_LIMIT_DELAY_MS=2000
SCRAPER_MAX_RETRIES=3

# Worker
WORKER_CONCURRENCY=5
```

**⚠️ IMPORTANT:** Replace `YOUR_PASSWORD` with your actual PostgreSQL password!

---

## ✅ Step 6: Run Database Migrations

```powershell
npm run db:migrate
```

You should see: "Migrations completed successfully"

---

## ✅ Step 7: Start the Development Server

```powershell
npm run dev
```

You should see:
```
Server running on port 5000
```

---

## ✅ Step 8: Test It!

Open a **new** PowerShell terminal and test:

```powershell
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

## 🎉 Success! Your Server is Running!

Now you can:

### Test More Endpoints

```powershell
# List apps
curl http://localhost:5000/api/v1/apps

# Start a scraping job
curl -X POST http://localhost:5000/api/v1/scraper/start -H "Content-Type: application/json" -Body '{"store":"google_play","jobType":"top_apps","region":"US"}'

# Check jobs
curl http://localhost:5000/api/v1/scraper/jobs
```

---

## 🛑 To Stop

Press `Ctrl + C` in the terminal where the server is running.

---

## ❗ Troubleshooting

### Error: "Cannot connect to database"

**Fix 1:** Check PostgreSQL is running
```powershell
Get-Service postgresql*
net start postgresql-x64-14
```

**Fix 2:** Check your `.env` file has correct password
```env
DATABASE_URL=postgresql://postgres:YOUR_ACTUAL_PASSWORD@localhost:5432/appcortex
```

**Fix 3:** Test connection manually
```powershell
psql -U postgres -d appcortex
# If this works, your connection is fine
```

### Error: "Cannot connect to Redis"

**Fix:** Make sure Redis is running in another terminal
```powershell
redis-server
```

### Error: "Port 5000 already in use"

**Fix:** Kill the process using port 5000
```powershell
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F
```

### Error: "Module not found"

**Fix:** Install dependencies again
```powershell
npm install
```

---

## 📋 Summary of What Should Be Running

You should have **3 terminals open**:

1. **Terminal 1:** Redis server (`redis-server`)
2. **Terminal 2:** App server (`npm run dev`)
3. **Terminal 3:** For testing commands (`curl ...`)

PostgreSQL runs as a background service (no terminal needed).

---

## 💡 Next Steps

Once running:
1. Check `README.md` for API documentation
2. Try creating a scraping job
3. View logs in the `logs/` folder
4. Explore the API endpoints

---

**You're all set! 🚀**

