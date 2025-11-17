import { logScraper } from '../utils/logger';
import { config } from '../config';

export interface AppData {
  storeId: string;
  store: 'google_play' | 'apple_store';
  name: string;
  packageName?: string;
  bundleId?: string;
  category?: string;
  developer?: string;
  developerId?: string;
  description?: string;
  shortDescription?: string;
  icon?: string;
  screenshots?: string[];
  rating?: number; // 0-500 (multiply by 100)
  reviewCount?: number;
  downloadCount?: number;
  price?: number; // in cents
  currency?: string;
  inAppPurchases?: boolean;
  version?: string;
  size?: number;
  releasedAt?: Date;
  updatedAt?: Date;
  region: string;
  metadata?: Record<string, unknown>;
}

export abstract class BaseScraper {
  protected region: string;
  protected rateLimitDelayMs: number;

  constructor(region: string = 'US') {
    this.region = region;
    this.rateLimitDelayMs = config.scraper.rateLimitDelayMs;
  }

  // Abstract methods that must be implemented
  abstract scrapeApp(id: string): Promise<AppData>;
  abstract scrapeTopApps(category?: string, limit?: number): Promise<AppData[]>;
  abstract searchApps(query: string, limit?: number): Promise<AppData[]>;

  // Utility methods
  protected async waitRateLimit(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, this.rateLimitDelayMs));
  }

  protected async retry<T>(
    fn: () => Promise<T>,
    maxRetries: number = config.scraper.maxRetries
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        logScraper(this.getStoreName(), 'retry_attempt', {
          attempt,
          maxRetries,
          error: lastError.message,
        });

        if (attempt < maxRetries) {
          // Exponential backoff
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError || new Error('Retry failed');
  }

  protected validateAppData(data: Partial<AppData>): boolean {
    if (!data.storeId || !data.name || !data.store) {
      return false;
    }

    if (data.rating !== undefined && (data.rating < 0 || data.rating > 500)) {
      return false;
    }

    return true;
  }

  protected normalizeRating(rating: number | string | undefined): number | undefined {
    if (rating === undefined) return undefined;
    const num = typeof rating === 'string' ? parseFloat(rating) : rating;
    if (isNaN(num)) return undefined;
    // Convert to integer (multiply by 100)
    return Math.round(num * 100);
  }

  protected normalizePrice(price: number | string | undefined, currency: string = 'USD'): number {
    if (price === undefined || price === null) return 0;
    const num = typeof price === 'string' ? parseFloat(price.replace(/[^0-9.]/g, '')) : price;
    if (isNaN(num)) return 0;
    // Convert to cents
    return Math.round(num * 100);
  }

  protected abstract getStoreName(): string;

  // Helper to log scraping actions
  protected log(action: string, details?: Record<string, unknown>) {
    logScraper(this.getStoreName(), action, {
      region: this.region,
      ...details,
    });
  }
}


