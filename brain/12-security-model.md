# 12 - Security Model

**Defense-in-Depth Security Architecture**

_Last updated: 2025-11-17_

---

## 🛡️ Security Philosophy

**Principle:** Defense in Depth - Multiple layers of security

**Goals:**
1. Protect user data
2. Prevent unauthorized access
3. Defend against common attacks
4. Maintain system integrity
5. Ensure data privacy

---

## 🔐 Security Layers

### Layer 1: Network Security

**Current:**
- Docker network isolation
- Internal service communication only
- No direct database/Redis exposure

**Future:**
- VPC (Virtual Private Cloud)
- Firewall rules
- DDoS protection (CloudFlare)
- WAF (Web Application Firewall)

---

### Layer 2: Application Security

#### Helmet.js (Security Headers)

**File:** `src/index.ts`

```typescript
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"]
    }
  },
  hsts: {
    maxAge: 31536000,        // 1 year
    includeSubDomains: true,
    preload: true
  }
}));
```

**Headers Set:**

1. **Content-Security-Policy (CSP)**
   - Prevents XSS attacks
   - Controls resource loading
   - Blocks inline scripts (unless whitelisted)

2. **Strict-Transport-Security (HSTS)**
   - Forces HTTPS
   - Prevents downgrade attacks
   - 1-year max age

3. **X-Content-Type-Options**
   - `nosniff` - Prevents MIME sniffing
   - Blocks incorrect content type execution

4. **X-Frame-Options**
   - `DENY` - Prevents clickjacking
   - No iframe embedding

5. **X-XSS-Protection**
   - `1; mode=block` - Browser XSS filter
   - Blocks detected XSS attacks

6. **Referrer-Policy**
   - `no-referrer` - Don't leak referrer
   - Privacy protection

---

#### CORS (Cross-Origin Resource Sharing)

```typescript
import cors from 'cors';

app.use(cors({
  origin: config.cors.origin,  // Whitelist specific origins
  credentials: true,           // Allow cookies
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

**Configuration:**
```env
CORS_ORIGIN=http://localhost:3000,https://appcortex.ai
```

**Security Benefits:**
- ✅ Prevents unauthorized cross-origin requests
- ✅ Whitelists trusted origins only
- ✅ Protects against CSRF attacks
- ✅ Allows credential sharing (cookies, auth headers)

**Production Setup:**
```typescript
// Development
origin: ['http://localhost:3000']

// Production
origin: ['https://appcortex.ai', 'https://www.appcortex.ai']
```

---

#### Rate Limiting

**File:** `src/middleware/rateLimit.middleware.ts`

**1. General API Limiter**
```typescript
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,                  // 100 requests per window
  message: {
    success: false,
    error: {
      message: 'Too many requests',
      code: 'RATE_LIMIT_EXCEEDED'
    }
  },
  skip: (req) => req.path.includes('/health')  // Skip health checks
});
```

**2. Scraper Limiter (Stricter)**
```typescript
export const scraperLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 10,              // 10 requests per minute
  message: {
    success: false,
    error: {
      message: 'Too many scraper requests',
      code: 'SCRAPER_RATE_LIMIT'
    }
  }
});
```

**3. Search Limiter**
```typescript
export const searchLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 30               // 30 searches per minute
});
```

**Protection Against:**
- ✅ Brute force attacks
- ✅ DDoS attacks
- ✅ API abuse
- ✅ Resource exhaustion

**Headers Returned:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1700222400
```

---

### Layer 3: Input Validation

#### Zod Schema Validation

**File:** `src/middleware/validation.middleware.ts`

```typescript
import { z } from 'zod';

// Validation middleware
export function validate(schema: z.ZodSchema) {
  return (req, res, next) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      throw new ValidationError('Validation failed', error.errors);
    }
  };
}
```

**Example Schemas:**

```typescript
// Scraper job validation
const startScraperSchema = z.object({
  store: z.enum(['google_play', 'apple_store']),
  jobType: z.enum(['full_scrape', 'top_apps', 'category', 'reviews']),
  region: z.string().length(2).optional(),
  category: z.string().optional()
});

// Query parameter validation
const listAppsQuerySchema = z.object({
  store: z.enum(['google_play', 'apple_store']).optional(),
  category: z.string().optional(),
  region: z.string().length(2).optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional()
});
```

**Benefits:**
- ✅ Type-safe validation
- ✅ Runtime type checking
- ✅ Prevents injection attacks
- ✅ Clear error messages
- ✅ Automatic type inference

**Validation Errors:**
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "store",
        "message": "Invalid enum value"
      }
    ]
  }
}
```

---

### Layer 4: Database Security

#### SQL Injection Protection

**Drizzle ORM (Parameterized Queries)**

```typescript
// ✅ SAFE - Parameterized query
const apps = await db
  .select()
  .from(apps)
  .where(eq(apps.store, userInput));  // Automatically escaped

// ❌ UNSAFE - String concatenation (DON'T DO THIS)
const query = `SELECT * FROM apps WHERE store = '${userInput}'`;
```

**How Drizzle Protects:**
1. All queries use prepared statements
2. User input is never concatenated into SQL
3. Parameters are properly escaped
4. Type checking prevents invalid queries

**Example Attack Prevention:**
```typescript
// Malicious input
const userInput = "'; DROP TABLE apps; --";

// Drizzle query (SAFE)
const apps = await db
  .select()
  .from(apps)
  .where(eq(apps.name, userInput));

// Generated SQL (parameterized)
// SELECT * FROM apps WHERE name = $1
// Parameters: ["'; DROP TABLE apps; --"]
// Result: Searches for literal string, no SQL injection
```

---

#### Database Access Control

**Connection Security:**
```typescript
const client = postgres(connectionString, {
  ssl: process.env.NODE_ENV === 'production',  // SSL in production
  max: 20,                                     // Connection limit
  idle_timeout: 30,
  connect_timeout: 10
});
```

**Future: Database User Permissions**
```sql
-- API user (read/write to specific tables)
CREATE USER api_user WITH PASSWORD 'secure_password';
GRANT SELECT, INSERT, UPDATE ON apps TO api_user;
GRANT SELECT, INSERT, UPDATE ON scraper_jobs TO api_user;

-- Read-only user (for analytics)
CREATE USER readonly_user WITH PASSWORD 'secure_password';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO readonly_user;
```

---

### Layer 5: Authentication & Authorization (Planned)

#### JWT (JSON Web Tokens)

**Package:** `jsonwebtoken@9.0.2` (installed, not yet used)

**Planned Implementation:**

```typescript
import jwt from 'jsonwebtoken';

// Generate token
const token = jwt.sign(
  { userId: user.id, email: user.email },
  config.jwt.secret,
  { expiresIn: '7d' }
);

// Verify token
const decoded = jwt.verify(token, config.jwt.secret);
```

**Token Structure:**
```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "iat": 1700222400,
  "exp": 1700827200
}
```

**Middleware:**
```typescript
export const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    throw new UnauthorizedError('No token provided');
  }
  
  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    req.user = decoded;
    next();
  } catch (error) {
    throw new UnauthorizedError('Invalid token');
  }
};

// Usage
router.get('/api/v1/users/me', requireAuth, handler);
```

---

#### Password Hashing

**Package:** `bcrypt@5.1.1` (installed, not yet used)

**Planned Implementation:**

```typescript
import bcrypt from 'bcrypt';

// Hash password (registration)
const hashedPassword = await bcrypt.hash(password, 10);  // 10 rounds

// Verify password (login)
const isValid = await bcrypt.compare(password, hashedPassword);
```

**Security Features:**
- ✅ Salted hashing (unique salt per password)
- ✅ Adaptive work factor (configurable rounds)
- ✅ Slow by design (prevents brute force)
- ✅ Industry standard

**Never:**
- ❌ Store plain text passwords
- ❌ Use MD5 or SHA1 for passwords
- ❌ Use same salt for all passwords

---

### Layer 6: Error Handling

**File:** `src/middleware/error.middleware.ts`

#### Secure Error Responses

```typescript
export const errorHandler = (err, req, res, next) => {
  // Log full error (server-side)
  logger.error('Error occurred', {
    message: err.message,
    stack: err.stack,
    method: req.method,
    path: req.path
  });
  
  // Send sanitized error (client-side)
  if (err instanceof AppError && err.isOperational) {
    // Trusted error - send details
    return res.status(err.statusCode).json({
      success: false,
      error: {
        message: err.message,
        code: err.code
      }
    });
  }
  
  // Untrusted error - hide details in production
  const message = process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : err.message;
  
  res.status(500).json({
    success: false,
    error: {
      message,
      code: 'INTERNAL_ERROR'
    }
  });
};
```

**Security Benefits:**
- ✅ Don't leak sensitive information
- ✅ Hide stack traces in production
- ✅ Log full errors server-side
- ✅ Send generic errors to client

**Example:**

```typescript
// Development
{
  "error": {
    "message": "Database connection failed: password authentication failed",
    "stack": "Error: ... at postgres.connect ..."
  }
}

// Production
{
  "error": {
    "message": "Internal server error",
    "code": "INTERNAL_ERROR"
  }
}
```

---

## 🔒 Data Security

### Sensitive Data Handling

**Environment Variables:**
```env
# ✅ GOOD - Stored in .env (not in git)
DATABASE_URL=postgresql://user:password@localhost:5432/db
JWT_SECRET=super-secret-key-change-in-production
OPENAI_API_KEY=sk-...

# ❌ BAD - Never hardcode secrets
const password = 'hardcoded-password';  // DON'T DO THIS
```

**Secrets Management (Future):**
- AWS Secrets Manager
- HashiCorp Vault
- Environment-specific secrets

---

### Data Encryption

**In Transit:**
- ✅ HTTPS/TLS (production)
- ✅ SSL for database connections
- ✅ Encrypted Redis connections (future)

**At Rest:**
- 🎯 Database encryption (future)
- 🎯 Encrypted backups (future)
- 🎯 Encrypted logs (future)

---

## 🚨 Attack Prevention

### 1. XSS (Cross-Site Scripting)

**Prevention:**
- ✅ CSP headers (Helmet)
- ✅ Input validation (Zod)
- ✅ Output encoding (automatic in JSON)
- ✅ No `eval()` or `innerHTML`

**Example:**
```typescript
// Malicious input
const userInput = "<script>alert('XSS')</script>";

// Zod validation
const schema = z.object({
  name: z.string().max(255)
});

// Stored as string, not executed
await db.insert(apps).values({ name: userInput });

// Returned as JSON (automatically escaped)
res.json({ name: userInput });
// Client receives: {"name":"<script>alert('XSS')</script>"}
// Browser doesn't execute it
```

---

### 2. CSRF (Cross-Site Request Forgery)

**Prevention:**
- ✅ CORS restrictions
- ✅ SameSite cookies (future)
- ✅ CSRF tokens (future)

**Future Implementation:**
```typescript
import csrf from 'csurf';

const csrfProtection = csrf({ cookie: true });

app.post('/api/v1/scraper/start', csrfProtection, handler);
```

---

### 3. SQL Injection

**Prevention:**
- ✅ Parameterized queries (Drizzle)
- ✅ Input validation (Zod)
- ✅ No raw SQL strings

---

### 4. NoSQL Injection

**Not Applicable:** We use PostgreSQL (relational), not NoSQL

---

### 5. DDoS (Distributed Denial of Service)

**Prevention:**
- ✅ Rate limiting (express-rate-limit)
- 🎯 CloudFlare protection (future)
- 🎯 Auto-scaling (future)
- 🎯 Load balancing (future)

---

### 6. Brute Force

**Prevention:**
- ✅ Rate limiting on login (future)
- 🎯 Account lockout (future)
- 🎯 CAPTCHA (future)
- 🎯 2FA (future)

---

## 📊 Security Monitoring

### Logging

**What We Log:**
- ✅ All API requests (method, path, status, time)
- ✅ All errors (message, stack, context)
- ✅ Authentication attempts (future)
- ✅ Failed validations
- ✅ Rate limit violations

**What We DON'T Log:**
- ❌ Passwords
- ❌ API keys
- ❌ JWT tokens
- ❌ Credit card numbers
- ❌ Personal sensitive data

**Log Sanitization:**
```typescript
const sanitize = (data) => {
  const sanitized = { ...data };
  delete sanitized.password;
  delete sanitized.apiKey;
  delete sanitized.token;
  return sanitized;
};

logger.info('User registered', sanitize(userData));
```

---

### Alerts (Future)

**Alert On:**
- 🎯 Multiple failed login attempts
- 🎯 Unusual API usage patterns
- 🎯 Database connection failures
- 🎯 High error rates
- 🎯 Suspicious scraping patterns

---

## 🔐 Security Checklist

### Current Status

**Implemented:**
- ✅ Helmet security headers
- ✅ CORS restrictions
- ✅ Rate limiting
- ✅ Input validation (Zod)
- ✅ SQL injection protection (Drizzle)
- ✅ Error sanitization
- ✅ Secure logging
- ✅ Docker network isolation

**Planned:**
- 🎯 JWT authentication
- 🎯 Password hashing (bcrypt)
- 🎯 CSRF protection
- 🎯 SSL/TLS certificates
- 🎯 Database encryption
- 🎯 Security monitoring
- 🎯 Penetration testing
- 🎯 Security audits

---

## 🎯 Security Best Practices

### Code Level

1. **Never trust user input**
   - Always validate
   - Always sanitize
   - Always escape

2. **Use parameterized queries**
   - Never concatenate SQL
   - Use ORM (Drizzle)

3. **Hash passwords**
   - Use bcrypt
   - Never store plain text

4. **Validate on server**
   - Don't rely on client validation
   - Validate all inputs

5. **Principle of least privilege**
   - Minimal permissions
   - Separate user roles

---

### Deployment Level

1. **Use HTTPS**
   - SSL/TLS certificates
   - Force HTTPS (HSTS)

2. **Keep dependencies updated**
   - Regular `npm audit`
   - Update vulnerable packages

3. **Environment variables**
   - Never commit secrets
   - Use `.env` files
   - Use secrets managers

4. **Regular backups**
   - Database backups
   - Encrypted backups
   - Test restore procedures

5. **Monitor and alert**
   - Log everything
   - Alert on anomalies
   - Regular security reviews

---

**Next:** Read [13-devops-deployment.md](13-devops-deployment.md) for deployment architecture.

