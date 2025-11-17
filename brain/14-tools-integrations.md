# 14 - Tools & Integrations

**Complete Reference of All Tools, Services & External APIs**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document provides a comprehensive reference for all tools, services, and integrations used in the AppCortex backend. For detailed setup instructions, see `/tools-and-integrations.md` in the project root.

---

## 📦 Core Stack

### Runtime & Language

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| Node.js | 18+ | JavaScript runtime | ✅ Connected |
| TypeScript | 5.3 | Type-safe language | ✅ Connected |
| tsx | Latest | TS execution without compilation | ✅ Connected |

---

### Web Framework

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| Express.js | 4.18 | HTTP server, routing, middleware | ✅ Connected |

**Configuration:** `src/index.ts`

---

### Database

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| PostgreSQL | 16 | Relational database | ✅ Connected |
| Drizzle ORM | 0.29 | Type-safe query builder | ✅ Connected |
| postgres | 3.4 | PostgreSQL driver | ✅ Connected |
| Drizzle Kit | 0.20 | Migration generation | ✅ Connected |

**Connection:** Docker service `postgres`, port 5432  
**Schema:** `src/database/schema.ts`  
**Migrations:** `drizzle/` folder

---

### Queue & Cache

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| Redis | 7+ | Queue backend + cache | ✅ Connected |
| BullMQ | 5.1 | Job queue system | ✅ Connected |
| ioredis | 5.3 | Redis client | ✅ Connected |

**Connection:** Docker service `redis`, port 6379  
**Queues:** `src/queues/` folder

---

## 🕷️ Scraping Tools

### HTTP Clients

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| Axios | 1.6 | HTTP requests | ✅ Connected |
| Cheerio | 1.0 | HTML parsing | ✅ Connected |
| Puppeteer | 21.6 | Headless browser | ✅ Connected |

**Usage:** All scrapers use Axios for HTTP, Cheerio for parsing

---

### External APIs

| Service | Type | Purpose | Status | Auth |
|---------|------|---------|--------|------|
| Google Play Store | Web scraping | Android app data | ✅ Connected | None |
| Apple App Store | iTunes API | iOS app data | ✅ Connected | None |
| OpenAI API | REST API | AI analytics (planned) | ⏳ Planned | API Key |

---

## 🛡️ Security & Middleware

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| Helmet.js | 7.1 | Security headers | ✅ Connected |
| CORS | 2.8 | Cross-origin requests | ✅ Connected |
| express-rate-limit | 7.1 | Rate limiting | ✅ Connected |
| Zod | 3.22 | Request validation | ✅ Connected |
| bcrypt | Latest | Password hashing (planned) | ⏳ Planned |
| jsonwebtoken | Latest | JWT tokens (planned) | ⏳ Planned |

---

## 📊 Logging & Monitoring

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| Winston | 3.11 | Structured logging | ✅ Connected |
| Sentry | - | Error tracking (planned) | ⏳ Planned |
| Datadog | - | Monitoring (planned) | ⏳ Planned |

**Log Files:** `logs/combined.log`, `logs/error.log`

---

## 🐳 Infrastructure

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| Docker | Latest | Containerization | ✅ Connected |
| Docker Compose | Latest | Multi-container orchestration | ✅ Connected |
| Alpine Linux | Latest | Container base image | ✅ Connected |

**Configuration:** `Dockerfile`, `docker-compose.yml`

---

## 🛠️ Development Tools

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| Cursor AI | Latest | AI-assisted IDE | ✅ Connected |
| ESLint | 8.56 | Code linting | ✅ Connected |
| Jest | Latest | Testing framework | ⏳ Configured |
| GitHub | - | Version control | ✅ Connected |
| NPM | Latest | Package management | ✅ Connected |

---

## 📋 Integration Details

### Google Play Store

**Type:** Web scraping  
**Method:** HTTP GET + Cheerio parsing  
**Rate Limit:** 2 seconds between requests  
**Endpoint:** `https://play.google.com/store/apps/...`  
**Scraper:** `src/scrapers/google-play.scraper.ts`

---

### Apple App Store

**Type:** iTunes Search API  
**Method:** REST API calls  
**Rate Limit:** 2 seconds between requests  
**Endpoint:** `https://itunes.apple.com/search`  
**Scraper:** `src/scrapers/apple-store.scraper.ts`

---

### OpenAI API (Planned)

**Type:** REST API  
**Method:** HTTP POST  
**Purpose:** AI analytics, sentiment analysis  
**Endpoint:** `https://api.openai.com/v1/chat/completions`  
**Auth:** API Key (stored in `OPENAI_API_KEY` env var)

---

## 🔧 Configuration

### Environment Variables

```bash
# Database
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/appcortex

# Redis
REDIS_URL=redis://redis:6379

# Server
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000

# Logging
LOG_LEVEL=info

# OpenAI (planned)
OPENAI_API_KEY=sk-...

# Security
JWT_SECRET=change-me-in-production
```

---

## 📊 Tool Status Summary

**Connected:** 27 tools  
**Planned:** 8 tools  
**Total:** 35 tools

---

## 🔗 Related Documentation

- **Setup Guide:** `/tools-and-integrations.md` (project root)
- **Tech Stack:** `brain/02-tech-stack-overview.md`
- **Architecture:** `brain/03-high-level-architecture.md`

---

_Last updated: 2025-11-17_

