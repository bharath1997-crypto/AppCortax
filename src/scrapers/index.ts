import { BaseScraper } from './base.scraper';
import { GooglePlayScraper } from './google-play.scraper';
import { AppleStoreScraper } from './apple-store.scraper';

export type StoreType = 'google_play' | 'apple_store';

export function createScraper(store: StoreType, region: string = 'US'): BaseScraper {
  const scrapers = {
    google_play: GooglePlayScraper,
    apple_store: AppleStoreScraper,
  };

  const ScraperClass = scrapers[store];
  if (!ScraperClass) {
    throw new Error(`Scraper not found for store: ${store}`);
  }

  return new ScraperClass(region);
}

export { BaseScraper, GooglePlayScraper, AppleStoreScraper };
export type { AppData } from './base.scraper';

