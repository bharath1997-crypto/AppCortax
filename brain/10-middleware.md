# 10 - Middleware

**Error Handling, Validation & Rate Limiting**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document explains all custom middleware in the AppCortex backend, including error handling, request validation, and rate limiting.

---

## 🛡️ Middleware Overview

The AppCortex backend uses three types of custom middleware:

1. **Error Handling** (`error.middleware.ts`)
2. **Request Validation** (`validation.middleware.ts`)
3. **Rate Limiting** (`rateLimit.middleware.ts`)

All middleware is located in `src/middleware/`.

---

## ❌ Error Handling Middleware

### Location: `src/middleware/error.middleware.ts`

### Custom Error Classes

#### AppError (Base Class)

```typescript
export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  code?: string;

  constructor(message: string, statusCode: number = 500, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}
```

**Purpose:** Base class for all custom errors.

**Properties:**
- `statusCode`: HTTP status code (e.g., 400, 404, 500)
- `isOperational`: Marks error as expected/trusted
- `code`: Error code string (e.g., 'VALIDATION_ERROR')

---

#### ValidationError

```typescript
export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, 400, 'VALIDATION_ERROR');
    this.details = details;
  }
  details?: unknown;
}
```

**Usage:**
```typescript
throw new ValidationError('Invalid input', { field: 'email', issue: 'invalid format' });
```

**Response:**
```json
{
  "success": false,
  "error": {
    "message": "Invalid input",
    "code": "VALIDATION_ERROR",
    "details": { "field": "email", "issue": "invalid format" }
  }
}
```

---

#### NotFoundError

```typescript
export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    const message = id ? `${resource} with id ${id} not found` : `${resource} not found`;
    super(message, 404, 'NOT_FOUND');
  }
}
```

**Usage:**
```typescript
throw new NotFoundError('App', '550e8400-e29b-41d4-a716-446655440000');
```

**Response:**
```json
{
  "success": false,
  "error": {
    "message": "App with id 550e8400-e29b-41d4-a716-446655440000 not found",
    "code": "NOT_FOUND"
  }
}
```

---

#### UnauthorizedError

```typescript
export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}
```

**Usage:**
```typescript
if (!user) {
  throw new UnauthorizedError('Authentication required');
}
```

---

#### ForbiddenError

```typescript
export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}
```

**Usage:**
```typescript
if (!user.hasPermission('admin')) {
  throw new ForbiddenError('Insufficient permissions');
}
```

---

#### RateLimitError

```typescript
export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_EXCEEDED');
  }
}
```

**Usage:** Automatically thrown by rate limiter middleware.

---

### Error Handler Middleware

```typescript
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Log error
  logError(err instanceof Error ? err : new Error(err.message), {
    method: req.method,
    path: req.path,
    ip: req.ip,
  });

  // Operational errors (trusted errors)
  if (err instanceof AppError && err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        message: err.message,
        code: err.code,
        ...(err instanceof ValidationError && err.details ? { details: err.details } : {}),
      },
      timestamp: new Date().toISOString(),
    });
  }

  // Programming errors (untrusted errors)
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message = process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : err.message;

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      code: 'INTERNAL_ERROR',
      ...(process.env.NODE_ENV !== 'production' ? { stack: err.stack } : {}),
    },
    timestamp: new Date().toISOString(),
  });
};
```

**What It Does:**
1. Logs error with context (method, path, IP)
2. Checks if error is operational (trusted)
3. Returns appropriate response:
   - **Operational:** Returns error message and code
   - **Programming:** Returns generic message in production, details in development

**Security:** Prevents leaking internal errors in production.

---

### Async Handler Wrapper

```typescript
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
```

**Purpose:** Wraps async route handlers to catch errors automatically.

**Usage:**
```typescript
// Without asyncHandler (manual error handling)
router.get('/apps', async (req, res, next) => {
  try {
    const apps = await appsService.findAll();
    res.json({ success: true, data: apps });
  } catch (error) {
    next(error);
  }
});

// With asyncHandler (automatic error handling)
router.get('/apps', asyncHandler(async (req, res) => {
  const apps = await appsService.findAll();
  res.json({ success: true, data: apps });
}));
```

**Benefit:** Cleaner code, automatic error propagation.

---

### 404 Handler

```typescript
export const notFoundHandler = (req: Request, res: Response) => {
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

**Purpose:** Handles requests to non-existent routes.

**Response:**
```json
{
  "success": false,
  "error": {
    "message": "Route GET /api/v1/invalid not found",
    "code": "NOT_FOUND"
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

---

## ✅ Validation Middleware

### Location: `src/middleware/validation.middleware.ts`

### Body Validation

```typescript
export function validate(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        throw new ValidationError('Validation failed', error.errors);
      }
      next(error);
    }
  };
}
```

**Usage:**
```typescript
import { z } from 'zod';
import { validate } from '../middleware';

const createAppSchema = z.object({
  storeId: z.string().min(1),
  name: z.string().min(1),
  store: z.enum(['google_play', 'apple_store']),
});

router.post('/apps', validate(createAppSchema), asyncHandler(async (req, res) => {
  // req.body is guaranteed to be valid
  const app = await appsService.create(req.body);
  res.json({ success: true, data: app });
}));
```

**What It Does:**
1. Validates `req.body` against Zod schema
2. If valid: Calls `next()`
3. If invalid: Throws `ValidationError` with details

---

### Query Validation

```typescript
export function validateQuery(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.query);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        throw new ValidationError('Query validation failed', error.errors);
      }
      next(error);
    }
  };
}
```

**Usage:**
```typescript
const listAppsSchema = z.object({
  store: z.enum(['google_play', 'apple_store']).optional(),
  category: z.string().optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional(),
});

router.get('/apps', validateQuery(listAppsSchema), asyncHandler(async (req, res) => {
  // req.query is guaranteed to be valid
  const apps = await appsService.findAll(req.query);
  res.json({ success: true, data: apps });
}));
```

---

### Parameter Validation

```typescript
export function validateParams(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.params);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        throw new ValidationError('Parameter validation failed', error.errors);
      }
      next(error);
    }
  };
}
```

**Usage:**
```typescript
const idSchema = z.object({
  id: z.string().uuid(),
});

router.get('/apps/:id', validateParams(idSchema), asyncHandler(async (req, res) => {
  // req.params.id is guaranteed to be valid UUID
  const app = await appsService.findById(req.params.id);
  res.json({ success: true, data: app });
}));
```

---

## 🚦 Rate Limiting Middleware

### Location: `src/middleware/rateLimit.middleware.ts`

### General API Rate Limiter

```typescript
export const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,  // 15 minutes
  max: config.rateLimit.maxRequests,     // 100 requests
  message: {
    success: false,
    error: {
      message: 'Too many requests, please try again later',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path.includes('/health'),
  handler: (req, res) => {
    throw new RateLimitError('Too many requests, please try again later');
  },
});
```

**Configuration:**
- **Window:** 15 minutes
- **Max Requests:** 100 per window
- **Skip:** Health check endpoints
- **Headers:** Sets `X-RateLimit-Limit`, `X-RateLimit-Remaining`

**Usage:**
```typescript
app.use('/api', apiLimiter);
```

**Response When Limit Exceeded:**
```json
{
  "success": false,
  "error": {
    "message": "Too many requests, please try again later",
    "code": "RATE_LIMIT_EXCEEDED"
  }
}
```

**HTTP Status:** 429 Too Many Requests

---

### Scraper Rate Limiter

```typescript
export const scraperLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 10,               // 10 requests per minute
  message: {
    success: false,
    error: {
      message: 'Too many scraper requests, please try again later',
      code: 'SCRAPER_RATE_LIMIT',
    },
  },
});
```

**Purpose:** Stricter limit for scraper endpoints (prevents abuse).

**Usage:**
```typescript
router.post('/scraper/start', scraperLimiter, asyncHandler(async (req, res) => {
  // ...
}));
```

---

### Search Rate Limiter

```typescript
export const searchLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 30,               // 30 searches per minute
});
```

**Purpose:** Moderate limit for search endpoints.

**Usage:**
```typescript
router.get('/apps/search', searchLimiter, asyncHandler(async (req, res) => {
  // ...
}));
```

---

## 🔄 Middleware Execution Flow

```
Request
  │
  ├─ Rate Limiter (if applicable)
  │  └─ If limit exceeded: Return 429
  │  └─ If OK: Continue
  │
  ├─ Validation Middleware
  │  ├─ validate() → Checks req.body
  │  ├─ validateQuery() → Checks req.query
  │  └─ validateParams() → Checks req.params
  │  └─ If invalid: Throw ValidationError
  │  └─ If valid: Continue
  │
  ├─ Route Handler
  │  └─ Process request
  │  └─ If error: Throw AppError
  │
  └─ Error Handler (if error occurred)
     └─ Log error
     └─ Return formatted error response
```

---

## 📊 Error Response Format

### Standard Error Response

```json
{
  "success": false,
  "error": {
    "message": "Error message here",
    "code": "ERROR_CODE"
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

### Validation Error Response

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "path": ["email"],
        "message": "Invalid email format"
      }
    ]
  },
  "timestamp": "2025-11-17T10:00:00.000Z"
}
```

---

## 🎯 Key Takeaways

1. **Error Classes:** Use custom error classes for consistent error handling
2. **Validation:** Zod schemas validate all input (body, query, params)
3. **Rate Limiting:** Multiple limiters for different endpoint types
4. **Error Handler:** Catches all errors and formats responses consistently
5. **Async Handler:** Wraps async routes for automatic error handling

---

## 📝 Common Validation Schemas

### Example: Create App Schema

```typescript
const createAppSchema = z.object({
  storeId: z.string().min(1),
  name: z.string().min(1).max(255),
  store: z.enum(['google_play', 'apple_store']),
  developer: z.string().optional(),
  category: z.string().optional(),
  rating: z.number().int().min(0).max(500).optional(),
});
```

### Example: List Apps Query Schema

```typescript
const listAppsSchema = z.object({
  store: z.enum(['google_play', 'apple_store']).optional(),
  category: z.string().optional(),
  page: z.string().regex(/^\d+$/).transform(Number).default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).default('20'),
  sort: z.enum(['rating', 'name', 'createdAt']).optional(),
  order: z.enum(['asc', 'desc']).optional(),
});
```

---

_Last updated: 2025-11-17_

