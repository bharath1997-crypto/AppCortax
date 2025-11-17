# 11 - Logging System

**Winston Configuration & Structured Logging**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document explains the logging system in AppCortex, including Winston configuration, log types, and best practices.

---

## 📦 Winston Setup

### Location: `src/utils/logger.ts`

### Logger Configuration

```typescript
import winston from 'winston';
import { config } from '../config';
import path from 'path';
import fs from 'fs';

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      msg += ` ${JSON.stringify(meta)}`;
    }
    return msg;
  })
);

// Create logger
export const logger = winston.createLogger({
  level: config.logging.level,
  format: logFormat,
  defaultMeta: {
    service: 'appcortex-backend',
  },
  transports: [
    // Write all logs to combined.log
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880,  // 5MB
      maxFiles: 5,
    }),
    // Write errors to error.log
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880,  // 5MB
      maxFiles: 5,
    }),
  ],
});

// Add console transport in development
if (config.nodeEnv !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: consoleFormat,
    })
  );
}
```

---

## 📁 Log Files

### Log Directory Structure

```
appcortex-backend/
└── logs/
    ├── combined.log      # All logs (info, warn, error)
    ├── error.log         # Only errors
    └── (rotated files)   # combined.log.1, error.log.1, etc.
```

### Log Rotation

- **Max Size:** 5MB per file
- **Max Files:** 5 files (keeps last 5 rotations)
- **Total Retention:** ~25MB per log type

**Example:**
```
logs/
├── combined.log        (current, 5MB)
├── combined.log.1     (previous, 5MB)
├── combined.log.2     (older, 5MB)
├── error.log          (current, 2MB)
└── error.log.1        (previous, 1MB)
```

---

## 📊 Log Levels

Winston supports the following log levels (from highest to lowest priority):

1. **error** - Error events that might still allow the app to continue
2. **warn** - Warning messages
3. **info** - Informational messages (default)
4. **verbose** - Verbose messages
5. **debug** - Debug messages
6. **silly** - Silly messages

**Default Level:** `info` (set via `LOG_LEVEL` environment variable)

---

## 🔧 Log Format

### File Log Format (JSON)

All logs written to files are in JSON format:

```json
{
  "level": "info",
  "message": "Server running on port 5000",
  "service": "appcortex-backend",
  "timestamp": "2025-11-17 10:00:00",
  "environment": "development",
  "port": 5000
}
```

**Benefits:**
- Machine-readable
- Easy to parse and search
- Structured data
- Works with log aggregation tools

---

### Console Log Format (Development)

In development, logs are also printed to console with colors:

```
2025-11-17 10:00:00 [info]: Server running on port 5000 {"environment":"development","port":5000}
2025-11-17 10:00:15 [error]: Database connection failed {"error":"Connection timeout"}
```

**Benefits:**
- Human-readable
- Color-coded by level
- Immediate feedback during development

---

## 📝 Logging Functions

### Basic Logger

```typescript
import { logger } from './utils/logger';

// Info log
logger.info('Server started', { port: 5000 });

// Warning log
logger.warn('Rate limit approaching', { requests: 95, limit: 100 });

// Error log
logger.error('Database query failed', { query: 'SELECT * FROM apps', error: err.message });
```

---

### Structured Logging Helpers

#### logRequest

```typescript
export const logRequest = (
  method: string,
  path: string,
  statusCode: number,
  responseTime: number,
  ip?: string
) => {
  logger.info('API request completed', {
    method,
    path,
    statusCode,
    responseTime,
    ip,
  });
};
```

**Usage:**
```typescript
// Automatically called by Express middleware
app.use((req, res, next) => {
  const startTime = Date.now();
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, res.statusCode, responseTime, req.ip);
  });
  next();
});
```

**Example Log:**
```json
{
  "level": "info",
  "message": "API request completed",
  "method": "GET",
  "path": "/api/v1/apps",
  "statusCode": 200,
  "responseTime": 45,
  "ip": "127.0.0.1"
}
```

---

#### logError

```typescript
export const logError = (error: Error, context?: Record<string, unknown>) => {
  logger.error('Error occurred', {
    message: error.message,
    stack: error.stack,
    ...context,
  });
};
```

**Usage:**
```typescript
try {
  await db.query('SELECT * FROM apps');
} catch (error) {
  logError(error as Error, {
    query: 'SELECT * FROM apps',
    userId: req.user?.id,
  });
  throw error;
}
```

**Example Log:**
```json
{
  "level": "error",
  "message": "Error occurred",
  "error": {
    "message": "Connection timeout",
    "stack": "Error: Connection timeout\n    at ..."
  },
  "query": "SELECT * FROM apps",
  "userId": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

#### logScraper

```typescript
export const logScraper = (
  store: string,
  action: string,
  details?: Record<string, unknown>
) => {
  logger.info('Scraper action', {
    store,
    action,
    ...details,
  });
};
```

**Usage:**
```typescript
logScraper('google_play', 'scrape_started', {
  jobId: '660e8400-e29b-41d4-a716-446655440000',
  region: 'US',
  category: 'Games',
});

logScraper('google_play', 'scrape_completed', {
  jobId: '660e8400-e29b-41d4-a716-446655440000',
  appsScraped: 50,
  duration: 120000,
});
```

**Example Log:**
```json
{
  "level": "info",
  "message": "Scraper action",
  "store": "google_play",
  "action": "scrape_completed",
  "jobId": "660e8400-e29b-41d4-a716-446655440000",
  "appsScraped": 50,
  "duration": 120000
}
```

---

#### logWorker

```typescript
export const logWorker = (
  jobId: string,
  status: string,
  details?: Record<string, unknown>
) => {
  logger.info('Worker job', {
    jobId,
    status,
    ...details,
  });
};
```

**Usage:**
```typescript
logWorker('660e8400-e29b-41d4-a716-446655440000', 'started', {
  store: 'google_play',
  jobType: 'top_apps',
});

logWorker('660e8400-e29b-41d4-a716-446655440000', 'completed', {
  processedItems: 48,
  errorCount: 2,
  duration: 300000,
});
```

**Example Log:**
```json
{
  "level": "info",
  "message": "Worker job",
  "jobId": "660e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "processedItems": 48,
  "errorCount": 2,
  "duration": 300000
}
```

---

## 🎯 Logging Best Practices

### 1. Use Appropriate Log Levels

```typescript
// ✅ Good
logger.info('User logged in', { userId: user.id });
logger.warn('Rate limit approaching', { requests: 95 });
logger.error('Database connection failed', { error: err.message });

// ❌ Bad
logger.error('User logged in', { userId: user.id });  // Should be info
logger.info('Database connection failed', { error: err.message });  // Should be error
```

---

### 2. Include Context

```typescript
// ✅ Good
logger.error('Failed to scrape app', {
  appId: 'com.spotify.music',
  store: 'google_play',
  error: err.message,
  attempt: 2,
});

// ❌ Bad
logger.error('Failed to scrape app');  // No context
```

---

### 3. Use Structured Data

```typescript
// ✅ Good
logger.info('Scraper job completed', {
  jobId: '660e8400-e29b-41d4-a716-446655440000',
  store: 'google_play',
  appsScraped: 50,
  duration: 120000,
});

// ❌ Bad
logger.info(`Scraper job ${jobId} completed for ${store}, scraped ${appsScraped} apps in ${duration}ms`);
// Harder to parse and search
```

---

### 4. Don't Log Sensitive Data

```typescript
// ❌ Bad
logger.info('User registered', {
  email: user.email,  // OK
  password: user.password,  // ❌ Never log passwords
  apiKey: user.apiKey,  // ❌ Never log API keys
});

// ✅ Good
logger.info('User registered', {
  email: user.email,
  userId: user.id,
});
```

---

### 5. Log Errors with Stack Traces

```typescript
// ✅ Good
try {
  await db.query('SELECT * FROM apps');
} catch (error) {
  logger.error('Database query failed', {
    error: error.message,
    stack: error.stack,  // Include stack trace
    query: 'SELECT * FROM apps',
  });
}

// ❌ Bad
catch (error) {
  logger.error('Database query failed');  // No details
}
```

---

## 📊 Log Analysis

### Common Log Queries

**Find all errors:**
```bash
grep '"level":"error"' logs/combined.log
```

**Find slow requests (>1000ms):**
```bash
grep '"responseTime":[0-9]\{4,\}' logs/combined.log
```

**Find scraper errors:**
```bash
grep '"store":"google_play"' logs/error.log
```

**Find rate limit hits:**
```bash
grep '"statusCode":429' logs/combined.log
```

---

## 🔍 Log Monitoring (Future)

### Planned Integrations

- **Sentry:** Error tracking and alerting
- **Datadog:** Log aggregation and analysis
- **ELK Stack:** Elasticsearch, Logstash, Kibana
- **CloudWatch:** AWS log management

---

## 🎯 Key Takeaways

1. **Structured Logging:** All logs are JSON for easy parsing
2. **Log Rotation:** Automatic rotation prevents disk space issues
3. **Multiple Transports:** File + console (development)
4. **Helper Functions:** Specialized logging for requests, errors, scrapers, workers
5. **Context:** Always include relevant context in logs

---

## 📝 Configuration

### Environment Variables

- `LOG_LEVEL`: Log level (default: `info`)
  - Options: `error`, `warn`, `info`, `verbose`, `debug`, `silly`
- `NODE_ENV`: Environment (affects console logging)
  - `development`: Console + file logging
  - `production`: File logging only

---

_Last updated: 2025-11-17_

