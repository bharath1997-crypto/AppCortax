# 🚀 MANUAL SETUP - START HERE

You chose manual setup! Let's do this step-by-step.

---

## 📋 YOUR PROGRESS

- ✅ Node.js installed (v25.0.0)
- ✅ Project files ready
- ⏳ **NEXT:** Install PostgreSQL
- ⏳ **THEN:** Install Redis (optional)
- ⏳ **THEN:** Configure & Run

---

## 🎯 STEP 1: Install PostgreSQL (DO THIS FIRST!)

### Quick Install:
1. **Go to:** https://www.postgresql.org/download/windows/
2. **Download** and run the installer
3. **Remember the password** you set!
4. **Use port:** 5432 (default)

**Full guide:** See `INSTALL_POSTGRESQL.md` for detailed instructions with screenshots.

⏱️ **Time:** 5-10 minutes

---

## ⏸️ STOP HERE UNTIL POSTGRESQL IS INSTALLED

Once PostgreSQL is installed, come back and continue below!

---

## 🎯 STEP 2: Create Database (After PostgreSQL is installed)

Open PowerShell in this directory:

```powershell
cd C:\Users\bhara\Projects\appcortex\appcortex-backend
```

**Create the database:**

```powershell
# This will ask for your PostgreSQL password
createdb -U postgres appcortex
```

If that doesn't work, try this:

```powershell
psql -U postgres
# Enter your password
# Then type these commands:
CREATE DATABASE appcortex;
\q
```

✅ **Expected:** "CREATE DATABASE" message

---

## 🎯 STEP 3: Create .env File

**Copy this entire command and run it:**

```powershell
@"
NODE_ENV=development
PORT=5000
API_VERSION=v1
DATABASE_URL=postgresql://postgres:CHANGE_THIS_PASSWORD@localhost:5432/appcortex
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

**NOW EDIT THE FILE:**

```powershell
notepad .env
```

**Change this line:**
```
DATABASE_URL=postgresql://postgres:CHANGE_THIS_PASSWORD@localhost:5432/appcortex
```

**To:**
```
DATABASE_URL=postgresql://postgres:YOUR_ACTUAL_PASSWORD@localhost:5432/appcortex
```

Replace `YOUR_ACTUAL_PASSWORD` with the password you set during PostgreSQL installation!

**Save and close** the file.

---

## 🎯 STEP 4: Run Database Migrations

```powershell
npm run db:migrate
```

✅ **Expected:** "Migrations completed successfully ✅"

---

## 🎯 STEP 5: Start the Server!

```powershell
npm run dev
```

✅ **Expected:** 
```
🚀 Server running on port 5000
📊 Database connected
```

---

## 🎯 STEP 6: Test It!

**Open a NEW PowerShell window** and run:

```powershell
curl http://localhost:5000/health/ping
```

✅ **Expected:**
```json
{"success":true,"message":"pong","timestamp":"..."}
```

---

## 🎉 SUCCESS! Your server is running!

### What You Can Do Now:

**1. View detailed health:**
```powershell
curl http://localhost:5000/health/detailed
```

**2. List apps (empty at first):**
```powershell
curl http://localhost:5000/api/v1/apps
```

**3. Start a scraping job:**
```powershell
$body = @{
    store = "google_play"
    jobType = "top_apps"
    region = "US"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/api/v1/scraper/start" -Method POST -Body $body -ContentType "application/json"
```

**4. Check jobs:**
```powershell
curl http://localhost:5000/api/v1/scraper/jobs
```

---

## 🔧 OPTIONAL: Install Redis

Redis enables background job processing. Without it, scraping jobs won't process automatically.

**Install with Chocolatey:**
```powershell
# Install Chocolatey (if not installed)
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# Install Redis
choco install redis-64 -y
```

**Start Redis (in a separate terminal):**
```powershell
redis-server
```

**Restart your API server** and jobs will process automatically!

---

## 📊 Project Structure

```
appcortex-backend/
├── src/
│   ├── index.ts           # Main server
│   ├── routes/            # API endpoints
│   ├── database/          # Database schema
│   ├── scrapers/          # Store scrapers
│   └── workers/           # Background jobs
├── logs/                  # Application logs
├── .env                   # Your configuration
└── package.json
```

---

## 🆘 Troubleshooting

### "password authentication failed"
→ Check `.env` file has correct password

### "database appcortex does not exist"
→ Run: `createdb -U postgres appcortex`

### "port 5000 already in use"
→ Kill the process:
```powershell
netstat -ano | findstr :5000
taskkill /PID <number> /F
```

### "MODULE_NOT_FOUND"
→ Run: `npm install`

### "Cannot connect to database"
→ Make sure PostgreSQL service is running:
```powershell
Get-Service postgresql*
net start postgresql-x64-16
```

---

## 📖 Documentation

- `README.md` - Complete project documentation
- `SETUP_INSTRUCTIONS.md` - Detailed setup guide
- `YOUR_SETUP_CHECKLIST.md` - Personal checklist
- `INSTALL_POSTGRESQL.md` - PostgreSQL installation guide

---

## ✅ QUICK CHECKLIST

Copy these commands in order once PostgreSQL is installed:

```powershell
# 1. Navigate to project
cd C:\Users\bhara\Projects\appcortex\appcortex-backend

# 2. Create database
createdb -U postgres appcortex

# 3. Create .env file (see STEP 3 above)

# 4. Edit .env with your password
notepad .env

# 5. Run migrations
npm run db:migrate

# 6. Start server
npm run dev

# 7. Test (in new terminal)
curl http://localhost:5000/health/ping
```

---

**You're doing great! Follow each step and you'll be running in no time! 🚀**

