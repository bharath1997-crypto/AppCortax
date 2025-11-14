import axios from 'axios';
import { BaseScraper, AppData } from './base.scraper';

export class AppleStoreScraper extends BaseScraper {
  private baseUrl = 'https://itunes.apple.com';

  protected getStoreName(): string {
    return 'apple_store';
  }

  async scrapeApp(id: string): Promise<AppData> {
    await this.rateLimitDelay();

    const url = `${this.baseUrl}/lookup?id=${id}&country=${this.region}`;
    this.log('scraping_app', { appId: id, url });

    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      if (!response.data.results || response.data.results.length === 0) {
        throw new Error('App not found');
      }

      const appData = this.parseAppData(response.data.results[0]);

      if (!this.validateAppData(appData)) {
        throw new Error('Invalid app data extracted');
      }

      this.log('app_scraped', { appId: id });
      return appData;
    } catch (error) {
      this.log('scraping_error', { appId: id, error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  async scrapeTopApps(category?: string, limit: number = 100): Promise<AppData[]> {
    await this.rateLimitDelay();

    // Apple's RSS feed for top apps
    let url = `${this.baseUrl}/rss/topfreeapplications/limit=${limit}/json`;
    if (category) {
      url = `${this.baseUrl}/rss/topfreeapplications/limit=${limit}/genre=${category}/json`;
    }

    this.log('scraping_top_apps', { category, limit, url });

    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const entries = response.data.feed?.entry || [];
      const apps: AppData[] = [];

      for (const entry of entries.slice(0, limit)) {
        try {
          // Extract app ID from the URL
          const idMatch = entry.id?.attributes?.['im:id'];
          if (idMatch) {
            const app = await this.scrapeApp(idMatch);
            apps.push(app);
            await this.rateLimitDelay(); // Rate limit between apps
          }
        } catch (error) {
          this.log('app_scrape_failed', { entry, error: error instanceof Error ? error.message : String(error) });
        }
      }

      this.log('top_apps_scraped', { count: apps.length });
      return apps;
    } catch (error) {
      this.log('top_apps_error', { error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  async searchApps(query: string, limit: number = 20): Promise<AppData[]> {
    await this.rateLimitDelay();

    const url = `${this.baseUrl}/search?term=${encodeURIComponent(query)}&country=${this.region}&entity=software&limit=${limit}`;
    this.log('searching_apps', { query, limit, url });

    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const results = response.data.results || [];
      const apps: AppData[] = [];

      for (const result of results.slice(0, limit)) {
        try {
          const app = this.parseAppData(result);
          if (this.validateAppData(app)) {
            apps.push(app);
          }
        } catch (error) {
          this.log('search_app_parse_failed', { result, error: error instanceof Error ? error.message : String(error) });
        }
      }

      this.log('search_completed', { query, count: apps.length });
      return apps;
    } catch (error) {
      this.log('search_error', { query, error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  private parseAppData(data: any): AppData {
    // Extract screenshots
    const screenshots: string[] = [];
    if (data.screenshotUrls) {
      screenshots.push(...data.screenshotUrls);
    }
    if (data.ipadScreenshotUrls) {
      screenshots.push(...data.ipadScreenshotUrls);
    }

    // Parse release date
    const releasedAt = data.releaseDate ? new Date(data.releaseDate) : undefined;
    const updatedAt = data.currentVersionReleaseDate ? new Date(data.currentVersionReleaseDate) : undefined;

    return {
      storeId: data.trackId?.toString() || '',
      store: 'apple_store',
      name: data.trackName || data.trackCensoredName || '',
      bundleId: data.bundleId,
      category: data.primaryGenreName || data.genres?.[0],
      developer: data.artistName || data.sellerName,
      developerId: data.artistId?.toString(),
      description: data.description,
      icon: data.artworkUrl512 || data.artworkUrl100 || data.artworkUrl60,
      rating: this.normalizeRating(data.averageUserRating),
      reviewCount: data.userRatingCount,
      price: this.normalizePrice(data.price, data.currency),
      currency: data.currency || 'USD',
      inAppPurchases: data.hasInAppPurchases || false,
      version: data.version,
      size: data.fileSizeBytes ? parseInt(data.fileSizeBytes, 10) : undefined,
      releasedAt,
      updatedAt,
      screenshots: screenshots.length > 0 ? screenshots : undefined,
      region: this.region,
      metadata: {
        contentAdvisoryRating: data.contentAdvisoryRating,
        trackViewUrl: data.trackViewUrl,
        minimumOsVersion: data.minimumOsVersion,
        languageCodesISO2A: data.languageCodesISO2A,
        supportedDevices: data.supportedDevices,
      },
    };
  }
}

