# 05 - Express Server

**Express.js Setup, Configuration & Middleware Stack**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document explains how the Express server is configured, initialized, and how the middleware stack processes requests.

---

## 📦 Express Server Setup

### Entry Point: `src/index.ts`

The Express server is initialized in `src/index.ts`, which is the main entry point for the application.

```typescript
import express, { Express } from 'express';
import { config } from './config';
import routes from './routes';
import { errorHandler, notFoundHandler, apiLimiter } from './middleware';
import { logger } from './utils/logger';

const app: Express = express();

// ... middleware configuration ...

const server = app.listen(config.port, () => {
  logger.info(`Server running on port ${config.port}`);
});

export default app;
```

---

## 🔧 Server Configuration

### Port Configuration

```typescript
// From src/config/index.ts
const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  // ...
};
```

**Default Port:** `5000`  
**Environment Variable:** `PORT`

### Environment Modes

- **Development:** `NODE_ENV=development`
  - Console logging enabled
  - Detailed error messages
  - No compression in some cases

- **Production:** `NODE_ENV=production`
  - File logging only
  - Generic error messages
  - Full compression

---

## 🛡️ Middleware Stack (Execution Order)

The middleware stack is executed in the order it's defined. This order is critical for proper request processing.

### 1. Helmet (Security Headers)

**Purpose:** Sets various HTTP headers to help protect the app from well-known web vulnerabilities.

```typescript
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,  // 1 year
    includeSubDomains: true,
    preload: true,
  },
}));
```

**Headers Set:**
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `Content-Security-Policy: ...`

**Why First:** Security headers should be set before any other processing.

---

### 2. CORS (Cross-Origin Resource Sharing)

**Purpose:** Allows or restricts cross-origin requests.

```typescript
import cors from 'cors';

app.use(cors({
  origin: config.cors.origin,  // e.g., 'http://localhost:3000'
  credentials: true,
}));
```

**Configuration:**
- **Origin:** From `CORS_ORIGIN` env variable (default: `http://localhost:3000`)
- **Credentials:** `true` (allows cookies/auth headers)

**Headers Set:**
- `Access-Control-Allow-Origin: http://localhost:3000`
- `Access-Control-Allow-Credentials: true`

**Why Second:** CORS headers must be set before response is sent.

---

### 3. Compression

**Purpose:** Compresses response bodies using gzip.

```typescript
import compression from 'compression';

app.use(compression());
```

**What It Does:**
- Compresses JSON responses
- Reduces bandwidth usage
- Improves response time

**Why Third:** Compression should happen after security/CORS but before body parsing.

---

### 4. Body Parser

**Purpose:** Parses incoming request bodies.

```typescript
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
```

**Configuration:**
- **JSON Limit:** 10MB
- **URL-encoded:** Extended mode (supports nested objects)
- **Limit:** 10MB

**What It Does:**
- Parses `Content-Type: application/json` → `req.body`
- Parses `Content-Type: application/x-www-form-urlencoded` → `req.body`

**Why Fourth:** Body parsing needed before route handlers can access `req.body`.

---

### 5. Request Logging

**Purpose:** Logs all incoming requests with response time.

```typescript
app.use((req, res, next) => {
  const startTime = Date.now();
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, res.statusCode, responseTime, req.ip);
  });
  next();
});
```

**What It Logs:**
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

**Why Fifth:** Logging should happen after body parsing but before rate limiting.

---

### 6. Rate Limiting

**Purpose:** Limits the number of requests from a single IP.

```typescript
import { apiLimiter } from './middleware';

app.use('/api', apiLimiter);
```

**Configuration:**
```typescript
// From src/middleware/rateLimiter.ts
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,                   // 100 requests per window
  message: 'Too many requests from this IP',
  standardHeaders: true,
  legacyHeaders: false,
});
```

**What It Does:**
- Tracks requests per IP in Redis
- Returns `429 Too Many Requests` if limit exceeded
- Sets headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`

**Why Sixth:** Rate limiting should happen after logging but before route handlers.

---

### 7. Routes

**Purpose:** Handles all API endpoints.

```typescript
import routes from './routes';

app.use('/api', routes);
```

**Route Structure:**
```
/api
  ├─ /v1
  │  ├─ /apps
  │  ├─ /scraper
  │  └─ /market
  └─ /health
```

**Why Seventh:** Routes are the main handlers, should be after all middleware.

---

### 8. Root Route

**Purpose:** Provides basic API information.

```typescript
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'AppCortex Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});
```

**Response:**
```json
{
  "success": true,
  "message": "AppCortex Backend API",
  "version": "1.0.0",
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

---

### 9. 404 Handler

**Purpose:** Handles requests to non-existent routes.

```typescript
import { notFoundHandler } from './middleware';

app.use(notFoundHandler);
```

**Implementation:**
```typescript
export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Route ${req.method} ${req.path} not found`,
      code: 'NOT_FOUND',
    },
    timestamp: new Date().toISOString(),
  });
};
```

**Why Ninth:** Must be after all routes (catches unmatched routes).

---

### 10. Error Handler

**Purpose:** Handles all errors thrown during request processing.

```typescript
import { errorHandler } from './middleware';

app.use(errorHandler);
```

**Implementation:**
```typescript
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  logger.error('Request error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message = config.nodeEnv === 'production' 
    ? 'Internal server error' 
    : err.message;

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      code: err instanceof AppError ? err.code : 'INTERNAL_ERROR',
    },
    timestamp: new Date().toISOString(),
  });
};
```

**Why Last:** Error handler must be the last middleware (catches all errors).

---

## 🚀 Server Startup

### Initialization

```typescript
const server = app.listen(config.port, () => {
  logger.info(`Server running on port ${config.port}`, {
    environment: config.nodeEnv,
    port: config.port,
  });
});
```

**What Happens:**
1. Express creates HTTP server
2. Server listens on configured port
3. Logger logs startup message
4. Server ready to accept connections

---

## 🛑 Graceful Shutdown

### SIGTERM Handler

```typescript
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});
```

**What Happens:**
1. Docker sends SIGTERM signal
2. Server stops accepting new connections
3. Waits for existing requests to complete
4. Closes server
5. Exits process

### SIGINT Handler

```typescript
process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});
```

**What Happens:**
1. User presses Ctrl+C
2. Same graceful shutdown as SIGTERM

---

## 📊 Request Processing Timeline

```
Request Arrives
  │
  ├─ 0ms: Helmet (security headers)
  ├─ 1ms: CORS (origin check)
  ├─ 2ms: Compression (prepare)
  ├─ 3ms: Body Parser (parse JSON)
  ├─ 4ms: Request Logger (start timer)
  ├─ 5ms: Rate Limiter (check limit)
  ├─ 6ms: Route Handler (process request)
  ├─ 50ms: Database Query (execute)
  ├─ 51ms: Response Formatted
  ├─ 52ms: Compression (gzip response)
  ├─ 53ms: Logger (log completion)
  └─ 54ms: Response Sent
```

**Typical Response Time:** 50-200ms

---

## 🔍 Middleware Execution Flow

```
┌─────────────────┐
│  Incoming       │
│  Request        │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│   Helmet        │ ← Security headers
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│   CORS          │ ← Origin check
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ Compression     │ ← Prepare compression
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ Body Parser     │ ← Parse JSON/URL-encoded
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ Request Logger  │ ← Start timer
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ Rate Limiter    │ ← Check limit
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ Route Handler   │ ← Process request
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│   Response      │ ← Format JSON
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ Compression     │ ← Compress response
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ Request Logger  │ ← Log completion
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  Response       │
│  Sent           │
└─────────────────┘
```

---

## 🎯 Key Takeaways

1. **Middleware Order Matters:** Security → CORS → Compression → Body → Logging → Rate Limit → Routes → Error Handling
2. **Security First:** Helmet and CORS protect before any processing
3. **Error Handling Last:** Catches all errors from previous middleware
4. **Graceful Shutdown:** SIGTERM/SIGINT handlers ensure clean shutdown
5. **Request Logging:** All requests logged with response time

---

## 📝 Configuration Summary

| Setting | Value | Environment Variable |
|---------|-------|---------------------|
| Port | 5000 | `PORT` |
| JSON Limit | 10MB | - |
| Rate Limit | 100/15min | - |
| CORS Origin | localhost:3000 | `CORS_ORIGIN` |
| Log Level | info | `LOG_LEVEL` |

---

_Last updated: 2025-11-17_

