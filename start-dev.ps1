# AppCortex Backend - Development Startup Script

Write-Host "🚀 Starting AppCortex Backend..." -ForegroundColor Cyan
Write-Host ""

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "⚠️  .env file not found. Creating from template..." -ForegroundColor Yellow
    
    $envContent = @"
# AppCortex Backend Environment Configuration

# Application
NODE_ENV=development
PORT=5000
API_VERSION=v1

# Database (Update with your PostgreSQL credentials)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/appcortex

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=dev-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# OpenAI (Optional - for AI analytics)
OPENAI_API_KEY=

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=debug

# Scraper Configuration
SCRAPER_RATE_LIMIT_DELAY_MS=2000
SCRAPER_MAX_RETRIES=3

# Worker Configuration
WORKER_CONCURRENCY=5
"@
    
    $envContent | Out-File -FilePath ".env" -Encoding utf8
    Write-Host "✅ Created .env file" -ForegroundColor Green
    Write-Host ""
    Write-Host "📝 Please update DATABASE_URL and REDIS_URL in .env if needed" -ForegroundColor Yellow
    Write-Host ""
}

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "📦 Installing dependencies..." -ForegroundColor Cyan
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to install dependencies" -ForegroundColor Red
        exit 1
    }
}

# Display startup info
Write-Host "✅ Environment configured" -ForegroundColor Green
Write-Host "✅ Dependencies installed" -ForegroundColor Green
Write-Host ""
Write-Host "📊 Server will start on: http://localhost:5000" -ForegroundColor Cyan
Write-Host "🔍 Health check: http://localhost:5000/health/ping" -ForegroundColor Cyan
Write-Host "📚 API docs: http://localhost:5000/api/v1/apps" -ForegroundColor Cyan
Write-Host ""
Write-Host "⚠️  Note: Make sure PostgreSQL and Redis are running!" -ForegroundColor Yellow
Write-Host ""
Write-Host "Starting development server..." -ForegroundColor Green
Write-Host ""

# Start the dev server
npm run dev

