# 🚀 AppCortex Backend - Quick Start Guide

Get up and running with AppCortex Backend in **5 minutes**!

## Prerequisites Check

Before you begin, ensure you have:

- ✅ Node.js 18 or higher (`node --version`)
- ✅ PostgreSQL 14 or higher (`psql --version`)
- ✅ Redis 7 or higher (`redis-cli --version`)
- ✅ npm 9 or higher (`npm --version`)

**OR** use Docker:

- ✅ Docker 20.10+ (`docker --version`)
- ✅ Docker Compose 2.0+ (`docker-compose --version`)

## 🎯 Option 1: Docker Quick Start (Recommended)

The fastest way to get started:

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/appcortex-backend.git
cd appcortex-backend

# 2. Copy environment file
cp .env.example .env

# 3. Start all services
docker-compose up -d

# 4. Check if services are running
docker-compose ps

# 5. View logs
docker-compose logs -f api
```

**That's it!** 🎉 The API is now running at `http://localhost:5000`

Test it:
```bash
curl http://localhost:5000/health/ping
```

## 💻 Option 2: Local Development Setup

### Step 1: Clone and Install

```bash
# Clone the repository
git clone https://github.com/yourusername/appcortex-backend.git
cd appcortex-backend

# Install dependencies
npm install
```

### Step 2: Configure Environment

```bash
# Copy environment template
cp .env.example .env
```

Edit `.env` with your settings:

```env
# Minimum required configuration
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/appcortex
REDIS_URL=redis://localhost:6379
```

### Step 3: Setup Database

```bash
# Create database
createdb appcortex

# Run migrations
npm run db:migrate

# Optional: Seed with sample data
npm run db:seed
```

### Step 4: Start Development Server

```bash
# Start the server
npm run dev
```

The API will start at `http://localhost:5000` 🚀

## 🧪 Test the API

### Health Check

```bash
curl http://localhost:5000/health/ping
```

Expected response:
```json
{
  "success": true,
  "message": "pong",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### List Apps

```bash
curl http://localhost:5000/api/v1/apps?limit=5
```

### Start a Scraping Job

```bash
curl -X POST http://localhost:5000/api/v1/scraper/start \
  -H "Content-Type: application/json" \
  -d '{
    "store": "google_play",
    "jobType": "top_apps",
    "region": "US"
  }'
```

## 📊 Access Services

- **API:** http://localhost:5000
- **Health Check:** http://localhost:5000/health/detailed
- **PostgreSQL:** localhost:5432
- **Redis:** localhost:6379

## 🔍 Verify Everything Works

Run this verification script:

```bash
# Check API
curl -f http://localhost:5000/health/ping || echo "❌ API not running"

# Check Database
psql -U postgres -d appcortex -c "SELECT 1" > /dev/null 2>&1 && echo "✅ Database connected" || echo "❌ Database not connected"

# Check Redis
redis-cli ping > /dev/null 2>&1 && echo "✅ Redis connected" || echo "❌ Redis not connected"
```

## 🛠 Common Commands

```bash
# Development
npm run dev              # Start dev server with hot reload
npm run build            # Build for production
npm start                # Start production server

# Database
npm run db:generate      # Generate migrations
npm run db:migrate       # Run migrations
npm run db:studio        # Open database studio

# Docker
docker-compose up -d     # Start all services
docker-compose down      # Stop all services
docker-compose logs -f   # View logs

# Code Quality
npm run lint             # Check code quality
npm test                 # Run tests
```

## 📝 Next Steps

Now that you're up and running:

1. **Read the API Documentation:** Check [README.md](./README.md) for all available endpoints
2. **Explore the Database:** Use `npm run db:studio` to open Drizzle Studio
3. **Start Scraping:** Create scraping jobs via the API
4. **Monitor Jobs:** Check job status at `/api/v1/scraper/jobs`
5. **View Logs:** Check the `logs/` directory

## 🐛 Troubleshooting

### Port Already in Use

```bash
# Find and kill process using port 5000
lsof -ti:5000 | xargs kill -9

# Or change port in .env
PORT=5001
```

### Database Connection Failed

```bash
# Ensure PostgreSQL is running
pg_isready

# Check connection string in .env
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/appcortex
```

### Redis Connection Failed

```bash
# Ensure Redis is running
redis-cli ping

# Check Redis URL in .env
REDIS_URL=redis://localhost:6379
```

### Docker Issues

```bash
# Reset Docker environment
docker-compose down -v
docker-compose up -d --build

# View specific service logs
docker-compose logs api
docker-compose logs postgres
docker-compose logs redis
```

## 💡 Pro Tips

1. **Use Environment Variables:** Never commit sensitive data to `.env`
2. **Enable Debug Logs:** Set `LOG_LEVEL=debug` in `.env` for detailed logs
3. **Use Makefile:** Run `make help` to see all available commands
4. **Monitor Jobs:** Keep an eye on the worker logs: `docker-compose logs -f worker`
5. **Database GUI:** Use tools like pgAdmin or DBeaver for visual database management

## 📚 Additional Resources

- [Complete Documentation](./README.md)
- [API Reference](./README.md#api-documentation)
- [Architecture Guide](./README.md#project-structure)
- [Deployment Guide](./README.md#deployment)

## 🆘 Need Help?

- **Issues:** [GitHub Issues](https://github.com/yourusername/appcortex-backend/issues)
- **Email:** support@appcortex.ai
- **Documentation:** Check the comprehensive technical documentation

---

**Happy Coding! 🚀**

*Made with ❤️ by the AppCortex Team*

