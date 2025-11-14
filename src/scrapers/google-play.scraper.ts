import * as cheerio from 'cheerio';
import axios from 'axios';
import { BaseScraper, AppData } from './base.scraper';
import { logScraper } from '../utils/logger';

export class GooglePlayScraper extends BaseScraper {
  private baseUrl = 'https://play.google.com/store/apps';

  protected getStoreName(): string {
    return 'google_play';
  }

  async scrapeApp(id: string): Promise<AppData> {
    await this.rateLimitDelay();

    const url = `${this.baseUrl}/details?id=${id}&hl=${this.region.toLowerCase()}`;
    this.log('scraping_app', { appId: id, url });

    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const $ = cheerio.load(response.data);
      const appData = this.parseAppPage($, id);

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

    let url = `${this.baseUrl}/collection/top?hl=${this.region.toLowerCase()}`;
    if (category) {
      url = `${this.baseUrl}/category/${category}/collection/top?hl=${this.region.toLowerCase()}`;
    }

    this.log('scraping_top_apps', { category, limit, url });

    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const $ = cheerio.load(response.data);
      const appIds: string[] = [];

      // Extract app IDs from the page
      $('a[href*="/details?id="]').each((_, element) => {
        const href = $(element).attr('href');
        if (href) {
          const match = href.match(/id=([^&]+)/);
          if (match && match[1]) {
            appIds.push(match[1]);
          }
        }
      });

      // Remove duplicates and limit
      const uniqueIds = [...new Set(appIds)].slice(0, limit);

      // Scrape each app
      const apps: AppData[] = [];
      for (const appId of uniqueIds) {
        try {
          const app = await this.scrapeApp(appId);
          apps.push(app);
          await this.rateLimitDelay(); // Rate limit between apps
        } catch (error) {
          this.log('app_scrape_failed', { appId, error: error instanceof Error ? error.message : String(error) });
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

    const url = `${this.baseUrl}/search?q=${encodeURIComponent(query)}&hl=${this.region.toLowerCase()}`;
    this.log('searching_apps', { query, limit, url });

    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const $ = cheerio.load(response.data);
      const appIds: string[] = [];

      $('a[href*="/details?id="]').each((_, element) => {
        const href = $(element).attr('href');
        if (href) {
          const match = href.match(/id=([^&]+)/);
          if (match && match[1]) {
            appIds.push(match[1]);
          }
        }
      });

      const uniqueIds = [...new Set(appIds)].slice(0, limit);

      const apps: AppData[] = [];
      for (const appId of uniqueIds) {
        try {
          const app = await this.scrapeApp(appId);
          apps.push(app);
          await this.rateLimitDelay();
        } catch (error) {
          this.log('search_app_failed', { appId, error: error instanceof Error ? error.message : String(error) });
        }
      }

      this.log('search_completed', { query, count: apps.length });
      return apps;
    } catch (error) {
      this.log('search_error', { query, error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  private parseAppPage($: cheerio.CheerioAPI, appId: string): AppData {
    // Extract app name
    const name = $('h1').first().text().trim() || $('[itemprop="name"]').text().trim();

    // Extract rating
    const ratingText = $('[itemprop="ratingValue"]').text().trim();
    const rating = this.normalizeRating(ratingText ? parseFloat(ratingText) : undefined);

    // Extract review count
    const reviewCountText = $('[itemprop="ratingCount"]').text().trim().replace(/[^0-9]/g, '');
    const reviewCount = reviewCountText ? parseInt(reviewCountText, 10) : undefined;

    // Extract developer
    const developer = $('[itemprop="author"] a').text().trim() || $('a[href*="/store/apps/developer"]').first().text().trim();

    // Extract category
    const category = $('[itemprop="applicationCategory"]').text().trim() || $('a[itemprop="genre"]').text().trim();

    // Extract description
    const description = $('[itemprop="description"]').text().trim() || $('.DWPxHb').text().trim();

    // Extract icon
    const icon = $('img[itemprop="image"]').attr('src') || $('img[alt*="Icon"]').attr('src');

    // Extract price
    const priceText = $('[itemprop="price"]').text().trim() || $('span[aria-label*="Buy"]').text().trim();
    const price = priceText.includes('Free') || priceText === '' ? 0 : this.normalizePrice(priceText);

    // Extract screenshots
    const screenshots: string[] = [];
    $('img[alt*="Screenshot"]').each((_, element) => {
      const src = $(element).attr('src');
      if (src && !screenshots.includes(src)) {
        screenshots.push(src);
      }
    });

    return {
      storeId: appId,
      store: 'google_play',
      name,
      packageName: appId,
      category,
      developer,
      description,
      icon,
      rating,
      reviewCount,
      price,
      currency: 'USD',
      screenshots: screenshots.length > 0 ? screenshots : undefined,
      region: this.region,
    };
  }
}


