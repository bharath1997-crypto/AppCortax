# 📦 Installing PostgreSQL on Windows

## Quick Installation Guide

### Step 1: Download PostgreSQL

1. **Go to:** https://www.postgresql.org/download/windows/
2. **Click:** "Download the installer"
3. **Choose:** PostgreSQL 14, 15, or 16 (any version 14+)
4. **Select:** Windows x86-64

### Step 2: Run the Installer

1. **Run** the downloaded `.exe` file
2. **Click** "Next" through the welcome screen

### Step 3: Choose Installation Directory

- **Default is fine:** `C:\Program Files\PostgreSQL\16\`
- **Click** "Next"

### Step 4: Select Components

**Make sure these are checked:**
- [x] PostgreSQL Server
- [x] pgAdmin 4 (optional, but helpful for viewing database)
- [x] Command Line Tools ← **IMPORTANT!**
- [x] Stack Builder (optional)

**Click** "Next"

### Step 5: Choose Data Directory

- **Default is fine:** `C:\Program Files\PostgreSQL\16\data`
- **Click** "Next"

### Step 6: Set Password

⚠️ **THIS IS IMPORTANT!**

1. Enter a password for the `postgres` superuser
2. **WRITE IT DOWN!** You'll need this password.
   
   For example: `mypassword123`

3. Confirm the password
4. **Click** "Next"

### Step 7: Choose Port

- **Default:** 5432
- **Leave as is** unless you have a conflict
- **Click** "Next"

### Step 8: Choose Locale

- **Default** is fine
- **Click** "Next"

### Step 9: Install

- **Review** the summary
- **Click** "Next" to begin installation
- **Wait** 2-5 minutes for installation to complete

### Step 10: Finish

- **Uncheck** "Launch Stack Builder" (not needed)
- **Click** "Finish"

---

## ✅ Verify Installation

Open **PowerShell** and run:

```powershell
psql --version
```

You should see something like:
```
psql (PostgreSQL) 16.1
```

✅ **Success! PostgreSQL is installed!**

---

## 🔄 If "psql" Command Not Found

The installer might not have added PostgreSQL to your PATH.

### Fix: Add to PATH Manually

1. **Search** for "Environment Variables" in Windows Start Menu
2. **Click** "Edit the system environment variables"
3. **Click** "Environment Variables" button
4. Under "System variables", find and select **Path**
5. **Click** "Edit"
6. **Click** "New"
7. **Add** this path: `C:\Program Files\PostgreSQL\16\bin`
   (Replace 16 with your version number)
8. **Click** "OK" on all windows
9. **Restart** PowerShell

Now try again:
```powershell
psql --version
```

---

## 📝 What's Next?

After PostgreSQL is installed, you're ready for:

**STEP 2:** Create the database
**STEP 3:** Install Redis (optional)
**STEP 4:** Configure your project

See `YOUR_SETUP_CHECKLIST.md` for next steps!

---

## 🆘 Troubleshooting

### Installation Failed
- Make sure you have admin rights
- Close all PostgreSQL-related programs
- Try installing again

### Port 5432 Already in Use
- Another PostgreSQL or service is running
- Use a different port (like 5433)
- Or stop the conflicting service

### Forgot Password
- You'll need to reinstall or reset it
- Easiest: Reinstall and remember the password this time!

---

**Once PostgreSQL is installed, come back and we'll continue! 😊**

