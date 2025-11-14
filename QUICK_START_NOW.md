# ⚡ QUICK START - PostgreSQL Already Installed!

Great news! PostgreSQL v17 is already on your system.

---

## 🚀 Run These Commands (In Order)

### Step 1: Create Database

```powershell
createdb -U postgres appcortex
```

*It will ask for your PostgreSQL password - enter it and press Enter*

**Expected:** Should complete without error

---

### Step 2: Create .env File

```powershell
@"
NODE_ENV=development
PORT=5000
API_VERSION=v1
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/appcortex
REDIS_URL=redis://localhost:6379
JWT_SECRET=dev-secret-key-change-in-production
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000,http://localhost:5173
LOG_LEVEL=debug
SCRAPER_RATE_LIMIT_DELAY_MS=2000
SCRAPER_MAX_RETRIES=3
WORKER_CONCURRENCY=5
"@ | Out-File -FilePath .env -Encoding utf8
```

---

### Step 3: Edit .env with Your Password

```powershell
notepad .env
```

**Find this line:**
```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/appcortex
```

**Replace `YOUR_PASSWORD` with your actual PostgreSQL password**

**Save and close** Notepad

---

### Step 4: Run Migrations

```powershell
npm run db:migrate
```

**Expected:** `Migrations completed successfully ✅`

---

### Step 5: Start the Server

```powershell
npm run dev
```

**Expected:**
```
🚀 Server running on port 5000
📊 Database connected
```

---

### Step 6: Test It (Open New Terminal)

```powershell
curl http://localhost:5000/health/ping
```

**Expected:**
```json
{"success":true,"message":"pong","timestamp":"..."}
```

---

## 🎉 SUCCESS!

Your AppCortex backend is now running!

### What to try next:

**Detailed health check:**
```powershell
curl http://localhost:5000/health/detailed
```

**List apps:**
```powershell
curl http://localhost:5000/api/v1/apps
```

**Start a scraping job:**
```powershell
$body = @{
    store = "google_play"
    jobType = "top_apps"
    region = "US"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/api/v1/scraper/start" -Method POST -Body $body -ContentType "application/json"
```

---

## ⚠️ Troubleshooting

### "createdb: error: connection to server failed"

PostgreSQL service might not be running. Start it:

```powershell
net start postgresql-x64-17
```

Or check which service name:
```powershell
Get-Service postgresql*
```

### "password authentication failed"

Check your `.env` file has the correct password.

### "database already exists"

That's fine! Skip to Step 3.

---

## 📖 Full Documentation

- `README.md` - Complete documentation
- `START_HERE_MANUAL.md` - Detailed guide
- `SETUP_INSTRUCTIONS.md` - Full setup instructions

---

**Copy each command, run it, then move to the next! 🚀**

