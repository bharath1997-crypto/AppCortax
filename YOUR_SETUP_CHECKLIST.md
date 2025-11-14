# ✅ YOUR PERSONAL SETUP CHECKLIST

Based on checking your system, here's what you need to do:

---

## ✅ What You Have

- ✅ **Node.js v25.0.0** - Perfect! (Need v18+)
- ✅ **Project files** - All ready
- ✅ **Dependencies** - Installed

---

## ❌ What You Need to Install

### 1. PostgreSQL (Database)

**Download & Install:**
1. Go to: https://www.postgresql.org/download/windows/
2. Download the installer (version 14 or higher)
3. Run the installer
4. **IMPORTANT:** Remember the password you set for `postgres` user!
5. Use default port: 5432

**Or check if it's already installed but not running:**
```powershell
# Check if service exists
Get-Service -Name postgresql*

# If it exists, start it:
net start postgresql-x64-14
```

---

### 2. Redis (Optional but Recommended)

**Option A: Install with Chocolatey (Easiest)**
```powershell
# Install Chocolatey if you don't have it
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# Then install Redis
choco install redis-64 -y
```

**Option B: Use WSL (Windows Subsystem for Linux)**
```powershell
# In PowerShell
wsl --install

# After WSL is installed, in WSL terminal:
sudo apt-get update
sudo apt-get install redis-server -y
redis-server
```

**Option C: Skip for now**
You can run without Redis initially (some background features won't work).

---

## 📝 STEP-BY-STEP COMMANDS (Copy & Paste)

Once PostgreSQL is installed:

### Step 1: Create Database
```powershell
# Option 1: Quick command
createdb -U postgres appcortex

# Option 2: If that doesn't work
psql -U postgres
# Then type:
CREATE DATABASE appcortex;
\q
```

---

### Step 2: Create .env File

Run this command to create the file:
```powershell
cd C:\Users\bhara\Projects\appcortex\appcortex-backend

@"
NODE_ENV=development
PORT=5000
API_VERSION=v1
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD_HERE@localhost:5432/appcortex
REDIS_URL=redis://localhost:6379
JWT_SECRET=dev-secret-key-change-later
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000,http://localhost:5173
LOG_LEVEL=debug
SCRAPER_RATE_LIMIT_DELAY_MS=2000
SCRAPER_MAX_RETRIES=3
WORKER_CONCURRENCY=5
"@ | Out-File -FilePath .env -Encoding utf8
```

**⚠️ IMPORTANT:** After running this, open `.env` and replace `YOUR_PASSWORD_HERE` with your actual PostgreSQL password!

---

### Step 3: Run Database Migrations
```powershell
npm run db:migrate
```

---

### Step 4: Start Redis (in a separate terminal, if installed)
```powershell
redis-server
```
Keep this terminal open!

---

### Step 5: Start the Server
```powershell
npm run dev
```

You should see:
```
Server running on port 5000
```

---

### Step 6: Test It (in another terminal)
```powershell
curl http://localhost:5000/health/ping
```

Expected:
```json
{"success":true,"message":"pong"}
```

---

## 🎯 QUICK START (If PostgreSQL Already Installed)

Just run these 4 commands:

```powershell
# 1. Navigate to project
cd C:\Users\bhara\Projects\appcortex\appcortex-backend

# 2. Create database (enter postgres password when asked)
createdb -U postgres appcortex

# 3. Create .env file (then edit it with your password!)
# See Step 2 above

# 4. Run migrations
npm run db:migrate

# 5. Start server
npm run dev
```

---

## 🆘 HELP - I'M STUCK!

### Problem: "psql: command not found"
**Solution:** PostgreSQL not installed or not in PATH.
- Install from: https://www.postgresql.org/download/windows/
- During install, check "Add to PATH"

### Problem: "password authentication failed"
**Solution:** Wrong password in `.env` file.
- Open `.env` file
- Update `DATABASE_URL` with correct password

### Problem: "database does not exist"
**Solution:** Create the database:
```powershell
createdb -U postgres appcortex
```

### Problem: "port 5000 already in use"
**Solution:** Kill the process:
```powershell
netstat -ano | findstr :5000
taskkill /PID <number> /F
```

---

## 📞 ALTERNATIVE: Use Docker (Much Easier!)

If this feels complicated, just use Docker:

```powershell
docker-compose up -d
```

This includes everything (PostgreSQL, Redis, API, Worker) - no setup needed!

---

## ✅ CHECKLIST

- [ ] PostgreSQL installed
- [ ] PostgreSQL service running
- [ ] Database `appcortex` created
- [ ] `.env` file created with correct password
- [ ] Migrations run successfully (`npm run db:migrate`)
- [ ] Server started (`npm run dev`)
- [ ] Health check works (`curl http://localhost:5000/health/ping`)

---

**Once all checked, you're running! 🎉**

Need more help? Check:
- `SIMPLE_START.txt` - Quick reference
- `MANUAL_SETUP_STEPS.md` - Detailed guide
- `SETUP_INSTRUCTIONS.md` - Complete instructions

