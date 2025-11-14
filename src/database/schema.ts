import { pgTable, uuid, varchar, text, integer, boolean, timestamp, jsonb, pgEnum, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const storeEnum = pgEnum('store', ['google_play', 'apple_store', 'huawei_store', 'samsung_store']);
export const rankTypeEnum = pgEnum('rank_type', ['free', 'paid', 'grossing', 'new', 'trending']);
export const jobStatusEnum = pgEnum('job_status', ['pending', 'running', 'completed', 'failed', 'cancelled']);
export const jobTypeEnum = pgEnum('job_type', ['full_scrape', 'top_apps', 'category', 'reviews', 'rankings_update']);

// Apps Table
export const apps = pgTable('apps', {
  id: uuid('id').defaultRandom().primaryKey(),
  storeId: varchar('store_id', { length: 255 }).notNull(),
  store: storeEnum('store').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  packageName: varchar('package_name', { length: 255 }),
  bundleId: varchar('bundle_id', { length: 255 }),
  category: varchar('category', { length: 100 }),
  developer: varchar('developer', { length: 255 }),
  developerId: varchar('developer_id', { length: 255 }),
  description: text('description'),
  shortDescription: text('short_description'),
  icon: text('icon'),
  screenshots: jsonb('screenshots'),
  rating: integer('rating').$type<number>().check('rating >= 0 AND rating <= 500'),
  reviewCount: integer('review_count').default(0),
  downloadCount: integer('download_count'),
  price: integer('price').default(0),
  currency: varchar('currency', { length: 10 }).default('USD'),
  inAppPurchases: boolean('in_app_purchases').default(false),
  version: varchar('version', { length: 50 }),
  size: integer('size'),
  releasedAt: timestamp('released_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
  region: varchar('region', { length: 5 }).notNull(),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  lastScrapedAt: timestamp('last_scraped_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  storeIdIdx: index('idx_apps_store_id').on(table.storeId),
  storeIdx: index('idx_apps_store').on(table.store),
  categoryIdx: index('idx_apps_category').on(table.category),
  developerIdx: index('idx_apps_developer').on(table.developer),
  regionIdx: index('idx_apps_region').on(table.region),
  storeRegionIdx: index('idx_apps_store_region').on(table.store, table.region),
  uniqueAppPerStoreRegion: uniqueIndex('unique_app_per_store_region').on(table.storeId, table.store, table.region),
}));

// App Rankings Table
export const appRankings = pgTable('app_rankings', {
  id: uuid('id').defaultRandom().primaryKey(),
  appId: uuid('app_id').notNull().references(() => apps.id, { onDelete: 'cascade' }),
  store: storeEnum('store').notNull(),
  category: varchar('category', { length: 100 }),
  region: varchar('region', { length: 5 }).notNull(),
  rankType: rankTypeEnum('rank_type').notNull(),
  rank: integer('rank').notNull().check('rank > 0'),
  date: timestamp('date', { withTimezone: true }).defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  appIdIdx: index('idx_rankings_app_id').on(table.appId),
  dateIdx: index('idx_rankings_date').on(table.date),
  rankIdx: index('idx_rankings_rank').on(table.rank),
  compositeIdx: index('idx_rankings_composite').on(table.store, table.category, table.rankType, table.date),
  uniqueRankingPerDay: uniqueIndex('unique_ranking_per_day').on(table.appId, table.rankType, table.category, table.date),
}));

// App Reviews Table
export const appReviews = pgTable('app_reviews', {
  id: uuid('id').defaultRandom().primaryKey(),
  appId: uuid('app_id').notNull().references(() => apps.id, { onDelete: 'cascade' }),
  store: storeEnum('store').notNull(),
  reviewId: varchar('review_id', { length: 255 }),
  author: varchar('author', { length: 255 }),
  rating: integer('rating').notNull().check('rating >= 1 AND rating <= 5'),
  title: varchar('title', { length: 500 }),
  content: text('content'),
  date: timestamp('date', { withTimezone: true }),
  helpful: integer('helpful').default(0),
  region: varchar('region', { length: 5 }),
  version: varchar('version', { length: 50 }),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  appIdIdx: index('idx_reviews_app_id').on(table.appId),
  dateIdx: index('idx_reviews_date').on(table.date),
  ratingIdx: index('idx_reviews_rating').on(table.rating),
  uniqueReviewPerStore: uniqueIndex('unique_review_per_store').on(table.store, table.reviewId),
}));

// App Analytics Table
export const appAnalytics = pgTable('app_analytics', {
  id: uuid('id').defaultRandom().primaryKey(),
  appId: uuid('app_id').notNull().references(() => apps.id, { onDelete: 'cascade' }),
  opportunityScore: integer('opportunity_score').$type<number>().check('opportunity_score >= 0 AND opportunity_score <= 100'),
  growthRate: integer('growth_rate'),
  competitionLevel: varchar('competition_level', { length: 50 }),
  trendAnalysis: jsonb('trend_analysis'),
  sentimentScore: integer('sentiment_score').$type<number>().check('sentiment_score >= -100 AND sentiment_score <= 100'),
  features: jsonb('features'),
  suggestions: jsonb('suggestions'),
  aiSummary: text('ai_summary'),
  calculatedAt: timestamp('calculated_at', { withTimezone: true }).defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  appIdUniqueIdx: uniqueIndex('idx_analytics_app_id').on(table.appId),
  opportunityIdx: index('idx_analytics_opportunity').on(table.opportunityScore),
  growthIdx: index('idx_analytics_growth').on(table.growthRate),
}));

// Scraper Jobs Table
export const scraperJobs = pgTable('scraper_jobs', {
  id: uuid('id').defaultRandom().primaryKey(),
  store: storeEnum('store').notNull(),
  jobType: jobTypeEnum('job_type').notNull(),
  region: varchar('region', { length: 5 }),
  status: jobStatusEnum('status').notNull().default('pending'),
  progress: integer('progress').default(0).check('progress >= 0 AND progress <= 100'),
  totalItems: integer('total_items'),
  processedItems: integer('processed_items').default(0),
  errorCount: integer('error_count').default(0),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  metadata: jsonb('metadata'),
}, (table) => ({
  statusIdx: index('idx_jobs_status').on(table.status),
  storeIdx: index('idx_jobs_store').on(table.store),
  createdIdx: index('idx_jobs_created').on(table.createdAt),
}));

// Market Stats Table
export const marketStats = pgTable('market_stats', {
  id: uuid('id').defaultRandom().primaryKey(),
  date: timestamp('date', { withTimezone: true }).notNull(),
  store: storeEnum('store').notNull(),
  region: varchar('region', { length: 5 }).notNull(),
  category: varchar('category', { length: 100 }),
  totalApps: integer('total_apps').default(0),
  newApps: integer('new_apps').default(0),
  updatedApps: integer('updated_apps').default(0),
  avgRating: integer('avg_rating').$type<number>(),
  totalDownloads: integer('total_downloads'),
  statistics: jsonb('statistics'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  dateIdx: index('idx_stats_date').on(table.date),
  storeRegionIdx: index('idx_stats_store_region').on(table.store, table.region),
  categoryIdx: index('idx_stats_category').on(table.category),
  uniqueStatsPerDay: uniqueIndex('unique_stats_per_day').on(table.date, table.store, table.region, table.category),
}));

// Relations
export const appsRelations = relations(apps, ({ many, one }) => ({
  rankings: many(appRankings),
  reviews: many(appReviews),
  analytics: one(appAnalytics),
}));

export const appRankingsRelations = relations(appRankings, ({ one }) => ({
  app: one(apps, {
    fields: [appRankings.appId],
    references: [apps.id],
  }),
}));

export const appReviewsRelations = relations(appReviews, ({ one }) => ({
  app: one(apps, {
    fields: [appReviews.appId],
    references: [apps.id],
  }),
}));

export const appAnalyticsRelations = relations(appAnalytics, ({ one }) => ({
  app: one(apps, {
    fields: [appAnalytics.appId],
    references: [apps.id],
  }),
}));


