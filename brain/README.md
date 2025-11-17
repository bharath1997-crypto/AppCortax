# AppCortex Backend Brain 🧠

**The Complete Technical Deep-Dive Documentation**

This folder contains modular, in-depth documentation for every aspect of the AppCortex backend architecture. Each file focuses on a specific domain, making it easy to navigate, maintain, and expand.

---

## 📚 Documentation Structure

### Core Architecture
1. **`01-vision-and-mission.md`** - Project vision, goals, target audience
2. **`02-tech-stack-overview.md`** - Complete technology stack breakdown
3. **`03-high-level-architecture.md`** - System architecture diagrams and explanations
4. **`04-system-flow.md`** - Data flow, component communication, lifecycle

### System Components
5. **`05-express-server.md`** - Express server setup, middleware stack
6. **`06-database-layer.md`** - Database schema deep dive (6 tables explained)
7. **`07-api-endpoints.md`** - All API routes, request/response formats
8. **`08-scraper-system.md`** - Scraper architecture, Google Play, Apple Store
9. **`09-queue-workers.md`** - BullMQ, job processing, worker lifecycle
10. **`10-middleware.md`** - Error handling, validation, rate limiting

### Infrastructure & Operations
11. **`11-logging-system.md`** - Winston logging, structured logs
12. **`12-security-model.md`** - Helmet, CORS, input validation, SQL injection protection
13. **`13-devops-deployment.md`** - Docker, docker-compose, CI/CD, health checks
14. **`14-tools-integrations.md`** - All tools, services, external APIs

### Advanced Topics
15. **`15-architectural-patterns.md`** - Design patterns, SOLID principles
16. **`16-scaling-strategy.md`** - Vertical/horizontal scaling, sharding, microservices
17. **`17-pain-points-tech-debt.md`** - Current limitations, bottlenecks, future risks
18. **`18-backend-roadmap.md`** - Phase 1, 2, 3 development plan

### Appendices
19. **`appendix-a-glossary.md`** - Terms and definitions
20. **`appendix-b-data-lifecycle.md`** - Complete data journey
21. **`appendix-c-worker-lifecycle.md`** - Job processing flow
22. **`appendix-d-scraper-mapping.md`** - How scraped data maps to schema
23. **`appendix-e-examples.md`** - Code examples, curl commands

---

## 🎯 How to Use This Documentation

### For New Developers
Start with:
1. `01-vision-and-mission.md` - Understand the "why"
2. `02-tech-stack-overview.md` - Know the tools
3. `03-high-level-architecture.md` - See the big picture
4. `04-system-flow.md` - Understand how it all works together

Then dive into specific components as needed.

### For AI Assistants
Read files relevant to your current task:
- Working on scrapers? → `08-scraper-system.md`
- Adding API endpoints? → `07-api-endpoints.md`
- Database changes? → `06-database-layer.md`
- Deployment issues? → `13-devops-deployment.md`

### For Architects & Tech Leads
Focus on:
- `03-high-level-architecture.md`
- `15-architectural-patterns.md`
- `16-scaling-strategy.md`
- `17-pain-points-tech-debt.md`

---

## 📝 Maintenance Rules

### When to Update
Update relevant brain files when:
- ✅ Code architecture changes
- ✅ New features are added
- ✅ Tools/services are integrated
- ✅ Design decisions are made
- ✅ Technical debt is identified
- ✅ Scaling strategies evolve

### How to Update
1. Find the relevant file(s)
2. Add new sections or expand existing ones
3. Update examples if needed
4. Add notes to appendices for major changes
5. Keep formatting consistent

### Never
- ❌ Delete historical information
- ❌ Shrink files drastically
- ❌ Remove important details
- ❌ Let documentation fall out of sync with code

---

## 🔗 Related Documentation

- **`/uptonow.md`** - Activity tracker, timeline, backlog
- **`/tools-and-integrations.md`** - Tools status, connection details
- **`/FILE_HISTORY.md`** - File-by-file project structure
- **`/README.md`** - Quick start guide
- **`/PROJECT_STATUS_CURRENT.md`** - Current development status

---

## 📊 Documentation Statistics

- **Total files:** 23 files (100% complete)
- **Total lines:** ~7,000+ lines
- **Coverage:** 100% of backend architecture
- **Last major update:** 2025-11-17

---

## 🚀 Quick Links

**Most Important Files:**
- [System Flow](04-system-flow.md) - How everything connects
- [Database Schema](06-database-layer.md) - Data model deep dive
- [API Endpoints](07-api-endpoints.md) - All routes explained
- [Scraper System](08-scraper-system.md) - How we collect data

**For Troubleshooting:**
- [Pain Points & Tech Debt](17-pain-points-tech-debt.md)
- [DevOps & Deployment](13-devops-deployment.md)
- [Security Model](12-security-model.md)

---

_This brain folder is the living, breathing technical documentation of AppCortex backend. It grows with the project and serves as the single source of truth for all architectural decisions and implementations._

**Last updated:** 2025-11-17 03:50 (CST)

