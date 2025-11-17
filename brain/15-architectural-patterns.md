# 15 - Architectural Patterns

**Design Patterns & SOLID Principles**

_Last updated: 2025-11-17_

---

## 🎯 Purpose

This document explains the design patterns and architectural principles used throughout the AppCortex backend codebase.

---

## 🏗️ Design Patterns

### 1. Repository Pattern

**Purpose:** Abstract data access layer

**Implementation:**
- Drizzle ORM acts as repository abstraction
- Services use Drizzle instead of raw SQL
- Database queries centralized in service layer

**Example:**
```typescript
// Service layer (src/services/apps.service.ts)
export class AppsService {
  async findAll(filters: AppFilters) {
    // Repository pattern: abstract database access
    return await db
      .select()
      .from(apps)
      .where(eq(apps.store, filters.store));
  }
}
```

**Benefits:**
- Easy to swap database implementations
- Testable (can mock repository)
- Centralized query logic

---

### 2. Factory Pattern

**Purpose:** Create scraper instances dynamically

**Implementation:**
```typescript
// src/scrapers/index.ts
export function createScraper(
  store: StoreType,
  region: string = 'US'
): BaseScraper {
  const scrapers = {
    google_play: GooglePlayScraper,
    apple_store: AppleStoreScraper,
  };
  
  const ScraperClass = scrapers[store];
  return new ScraperClass(region);
}
```

**Usage:**
```typescript
const scraper = createScraper('google_play', 'US');
const apps = await scraper.scrapeTopApps('Music', 50);
```

**Benefits:**
- Easy to add new scrapers
- Type-safe store selection
- Consistent interface

---

### 3. Strategy Pattern

**Purpose:** Different scraping strategies for different stores

**Implementation:**
- `BaseScraper` defines strategy interface
- `GooglePlayScraper` implements web scraping strategy
- `AppleStoreScraper` implements API strategy

**Example:**
```typescript
// Base strategy interface
abstract class BaseScraper {
  abstract scrapeApp(id: string): Promise<AppData>;
}

// Concrete strategies
class GooglePlayScraper extends BaseScraper {
  async scrapeApp(id: string) {
    // Web scraping strategy
    const html = await axios.get(`https://play.google.com/...`);
    return parseHTML(html);
  }
}

class AppleStoreScraper extends BaseScraper {
  async scrapeApp(id: string) {
    // API strategy
    const response = await axios.get(`https://itunes.apple.com/...`);
    return parseAPI(response);
  }
}
```

**Benefits:**
- Easy to add new strategies
- Strategies are interchangeable
- Each strategy optimized for its store

---

### 4. Middleware Pattern

**Purpose:** Chain request processing functions

**Implementation:**
```typescript
// Express middleware chain
app.use(helmet());           // Security
app.use(cors());             // CORS
app.use(compression());      // Compression
app.use(express.json());     // Body parsing
app.use(logRequest);         // Logging
app.use(rateLimiter);        // Rate limiting
app.use('/api', routes);     // Routes
app.use(errorHandler);       // Error handling
```

**Benefits:**
- Modular request processing
- Easy to add/remove middleware
- Clear execution order

---

### 5. Observer Pattern

**Purpose:** Event-driven job processing

**Implementation:**
```typescript
// BullMQ worker events
scraperWorker.on('completed', (job) => {
  logger.info('Job completed', { jobId: job.id });
});

scraperWorker.on('failed', (job, error) => {
  logger.error('Job failed', { jobId: job.id, error });
});

scraperWorker.on('progress', (job, progress) => {
  logger.info('Job progress', { jobId: job.id, progress });
});
```

**Benefits:**
- Decoupled event handling
- Multiple observers can listen
- Easy to add new event handlers

---

### 6. Singleton Pattern

**Purpose:** Single instance of shared resources

**Implementation:**
```typescript
// Database connection (singleton)
// src/database/index.ts
export const db = drizzle(connection);

// Logger (singleton)
// src/utils/logger.ts
export const logger = winston.createLogger({...});
```

**Benefits:**
- Single connection pool
- Shared logger instance
- Prevents resource leaks

---

### 7. Dependency Injection

**Purpose:** Inject dependencies instead of hardcoding

**Implementation:**
```typescript
// Config injected into components
import { config } from './config';

// Services use injected database
export class AppsService {
  constructor(private db: Database) {}
  
  async findAll() {
    return await this.db.select().from(apps);
  }
}
```

**Benefits:**
- Testable (can inject mocks)
- Flexible (easy to swap implementations)
- Loose coupling

---

## 🎯 SOLID Principles

### 1. Single Responsibility Principle (SRP)

**Each class/module has one reason to change.**

**Examples:**
- `AppsService`: Only handles app business logic
- `GooglePlayScraper`: Only scrapes Google Play
- `ErrorHandler`: Only handles errors

**Violation Example:**
```typescript
// ❌ Bad: Multiple responsibilities
class AppManager {
  async scrapeApps() { /* ... */ }
  async sendEmail() { /* ... */ }
  async generateReport() { /* ... */ }
}

// ✅ Good: Single responsibility
class AppScraper {
  async scrapeApps() { /* ... */ }
}

class EmailService {
  async sendEmail() { /* ... */ }
}

class ReportGenerator {
  async generateReport() { /* ... */ }
}
```

---

### 2. Open/Closed Principle (OCP)

**Open for extension, closed for modification.**

**Example:**
```typescript
// Base scraper (closed for modification)
abstract class BaseScraper {
  abstract scrapeApp(id: string): Promise<AppData>;
}

// New scrapers (open for extension)
class HuaweiScraper extends BaseScraper {
  async scrapeApp(id: string) {
    // New implementation without modifying BaseScraper
  }
}
```

**Benefits:**
- Add new scrapers without changing existing code
- Backward compatible
- Less risk of breaking changes

---

### 3. Liskov Substitution Principle (LSP)

**Subtypes must be substitutable for their base types.**

**Example:**
```typescript
// Any scraper can replace BaseScraper
function processScraper(scraper: BaseScraper) {
  return scraper.scrapeApp('com.spotify.music');
}

// All of these work:
processScraper(new GooglePlayScraper('US'));
processScraper(new AppleStoreScraper('US'));
processScraper(new HuaweiScraper('US'));
```

**Benefits:**
- Polymorphism works correctly
- Easy to swap implementations
- Consistent interface

---

### 4. Interface Segregation Principle (ISP)

**Clients shouldn't depend on interfaces they don't use.**

**Example:**
```typescript
// ❌ Bad: Large interface
interface Scraper {
  scrapeApp(): Promise<AppData>;
  scrapeReviews(): Promise<Review[]>;
  scrapeRankings(): Promise<Ranking[]>;
  scrapeAnalytics(): Promise<Analytics>;
}

// ✅ Good: Segregated interfaces
interface AppScraper {
  scrapeApp(): Promise<AppData>;
}

interface ReviewScraper {
  scrapeReviews(): Promise<Review[]>;
}

interface RankingScraper {
  scrapeRankings(): Promise<Ranking[]>;
}
```

**Benefits:**
- Clients only depend on what they need
- Easier to implement
- Less coupling

---

### 5. Dependency Inversion Principle (DIP)

**Depend on abstractions, not concretions.**

**Example:**
```typescript
// ❌ Bad: Depends on concrete class
class AppsService {
  async findAll() {
    const db = new PostgreSQLConnection();  // Concrete dependency
    return await db.query('SELECT * FROM apps');
  }
}

// ✅ Good: Depends on abstraction
class AppsService {
  constructor(private db: Database) {}  // Abstract dependency
  
  async findAll() {
    return await this.db.select().from(apps);
  }
}
```

**Benefits:**
- Easy to swap implementations
- Testable (can inject mocks)
- Flexible architecture

---

## 🏛️ Architectural Layers

### Layered Architecture

```
┌─────────────────────┐
│   API Layer         │  Routes, Controllers
├─────────────────────┤
│   Service Layer     │  Business Logic
├─────────────────────┤
│   Repository Layer  │  Data Access (Drizzle)
├─────────────────────┤
│   Database Layer    │  PostgreSQL
└─────────────────────┘
```

**Benefits:**
- Clear separation of concerns
- Easy to test each layer
- Scalable architecture

---

## 🔄 Data Flow Pattern

### Request → Response Flow

```
Client Request
  ↓
API Layer (Routes)
  ↓
Controller (Validation)
  ↓
Service Layer (Business Logic)
  ↓
Repository Layer (Data Access)
  ↓
Database
  ↓
Response (Back up the chain)
```

**Benefits:**
- Predictable flow
- Easy to debug
- Clear responsibilities

---

## 🎯 Key Takeaways

1. **Patterns Used:** Repository, Factory, Strategy, Middleware, Observer, Singleton, Dependency Injection
2. **SOLID Principles:** All five principles applied throughout codebase
3. **Layered Architecture:** Clear separation of concerns
4. **Abstraction:** Depend on interfaces, not implementations
5. **Extensibility:** Easy to add new features without modifying existing code

---

## 📚 Further Reading

- **Design Patterns:** "Design Patterns: Elements of Reusable Object-Oriented Software" (Gang of Four)
- **SOLID Principles:** "Clean Code" by Robert C. Martin
- **Architecture:** "Building Microservices" by Sam Newman

---

_Last updated: 2025-11-17_

