# AppCortex Backend

> 🚀 **Production-ready Node.js/TypeScript backend for app market intelligence**

AppCortex Backend aggregates, analyzes, and serves intelligence data from multiple app stores worldwide, enabling developers, investors, and analysts to make data-driven decisions about the global app economy.

[![Node](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Database Schema](#database-schema)
- [Development](#development)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)

## ✨ Features

### Data Aggregation
- 🌐 Multi-store scraping (Google Play, Apple App Store)
- 📊 Real-time data collection
- 📈 Historical trend tracking
- ⭐ Review and rating aggregation

### Analytics & Intelligence
- 🤖 AI-powered market insights (OpenAI integration)
- 📉 Opportunity score calculation
- 💬 Sentiment analysis from reviews
- 🎯 Competitive intelligence

### API Services
- 🔌 RESTful API with 15+ endpoints
- 🔍 Search and filtering capabilities
- 📄 Pagination support
- ⚡ Real-time app data access

### Background Processing
- 📥 Queue-based job system (BullMQ)
- ⏰ Scheduled scraping operations
- 🔄 Automatic retries with exponential backoff
- 📊 Job progress tracking

## 🛠 Tech Stack

- **Runtime:** Node.js 18+ with TypeScript 5.3
- **Framework:** Express.js 4.18
- **Database:** PostgreSQL 14+ with Drizzle ORM
- **Cache/Queue:** Redis 7+ with BullMQ
- **Scraping:** Cheerio, Axios, Puppeteer
- **Logging:** Winston
- **Security:** Helmet.js, bcrypt, JWT
- **Containerization:** Docker with multi-stage builds

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 7+
- npm 9+

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/appcortex-backend.git
   cd appcortex-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Run database migrations**
   ```bash
   npm run db:migrate
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:5000`

### Using Docker

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

## 📁 Project Structure

```
appcortex-backend/
├── src/
│   ├── config/           # Configuration management
│   ├── database/         # Database schema and connection
│   ├── middleware/       # Express middleware
│   ├── routes/           # API route handlers
│   ├── scrapers/         # Store scrapers
│   ├── workers/          # Background job workers
│   ├── utils/            # Utility functions
│   └── index.ts          # Application entry point
├── drizzle/              # Database migrations
├── logs/                 # Application logs
├── tests/                # Test files
├── .env.example          # Environment variables template
├── package.json          # Dependencies
├── tsconfig.json         # TypeScript configuration
└── Dockerfile            # Docker configuration
```

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api/v1
```

### Key Endpoints

#### Health Check
```http
GET /health/ping
GET /health/detailed
```

#### Apps
```http
GET    /apps                    # List all apps
GET    /apps/:id                # Get single app
GET    /apps/search?q=query     # Search apps
```

#### Market
```http
GET    /market/stats            # Market statistics
GET    /market/categories       # Category statistics
```

#### Scraper
```http
POST   /scraper/start           # Start scraping job
GET    /scraper/jobs            # List jobs
GET    /scraper/jobs/:id        # Get job status
```

### Response Format

**Success Response:**
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": {
    "message": "Error message",
    "code": "ERROR_CODE"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## 🗄 Database Schema

### Core Tables

- **apps** - Core app metadata from all stores
- **app_rankings** - Historical ranking data
- **app_reviews** - User reviews
- **app_analytics** - AI-generated insights
- **scraper_jobs** - Background job tracking
- **market_stats** - Aggregated statistics

### Relationships

```
apps (1) ←→ (N) app_rankings
apps (1) ←→ (N) app_reviews
apps (1) ←→ (1) app_analytics
```

## 💻 Development

### Available Scripts

```bash
# Development
npm run dev              # Start development server with hot reload
npm run build            # Build for production
npm start                # Start production server

# Database
npm run db:generate      # Generate migrations
npm run db:migrate       # Run migrations
npm run db:seed          # Seed database
npm run db:studio        # Open Drizzle Studio

# Code Quality
npm run lint             # Run ESLint
npm run lint:fix         # Fix ESLint errors

# Testing
npm test                 # Run tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate coverage report
```

### Using Makefile

```bash
make help                # Show all commands
make install             # Install dependencies
make dev                 # Start development
make db-setup            # Setup database
make docker-up           # Start Docker containers
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## 🚢 Deployment

### Environment Variables

```env
# Application
NODE_ENV=production
PORT=5000

# Database
DATABASE_URL=postgresql://user:password@host:5432/appcortex

# Redis
REDIS_URL=redis://host:6379

# Security
JWT_SECRET=your-super-secret-key
OPENAI_API_KEY=sk-your-api-key

# CORS
CORS_ORIGIN=https://yourdomain.com
```

### Docker Deployment

```bash
# Build image
docker build -t appcortex-backend .

# Run container
docker run -p 5000:5000 --env-file .env appcortex-backend
```

### Docker Compose

```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 📊 Monitoring

### Health Checks

- **Liveness:** `GET /health/ping`
- **Readiness:** `GET /health/detailed`

### Logs

Logs are stored in the `logs/` directory:
- `combined.log` - All logs
- `error.log` - Error logs only

### Metrics

Application metrics are available at `/metrics` (Prometheus format)

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **Bharath** - *Lead Developer & Architect*

## 🙏 Acknowledgments

- Built with inspiration from the app economy ecosystem
- Documentation powered by comprehensive technical research
- Community feedback and contributions

## 📧 Contact

For questions or support:
- Email: support@appcortex.ai
- Documentation: [Technical Docs](./ARCHITECTURE.md)
- Issues: [GitHub Issues](https://github.com/yourusername/appcortex-backend/issues)

---

**Made with ❤️ by the AppCortex Team**

