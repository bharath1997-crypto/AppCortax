DO $$ BEGIN
 CREATE TYPE "job_status" AS ENUM('pending', 'running', 'completed', 'failed', 'cancelled');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "job_type" AS ENUM('full_scrape', 'top_apps', 'category', 'reviews', 'rankings_update');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "rank_type" AS ENUM('free', 'paid', 'grossing', 'new', 'trending');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "store" AS ENUM('google_play', 'apple_store', 'huawei_store', 'samsung_store');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "app_analytics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"app_id" uuid NOT NULL,
	"opportunity_score" integer,
	"growth_rate" integer,
	"competition_level" varchar(50),
	"trend_analysis" jsonb,
	"sentiment_score" integer,
	"features" jsonb,
	"suggestions" jsonb,
	"ai_summary" text,
	"calculated_at" timestamp with time zone DEFAULT now(),
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "app_rankings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"app_id" uuid NOT NULL,
	"store" "store" NOT NULL,
	"category" varchar(100),
	"region" varchar(5) NOT NULL,
	"rank_type" "rank_type" NOT NULL,
	"rank" integer NOT NULL,
	"date" timestamp with time zone DEFAULT now(),
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "app_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"app_id" uuid NOT NULL,
	"store" "store" NOT NULL,
	"review_id" varchar(255),
	"author" varchar(255),
	"rating" integer NOT NULL,
	"title" varchar(500),
	"content" text,
	"date" timestamp with time zone,
	"helpful" integer DEFAULT 0,
	"region" varchar(5),
	"version" varchar(50),
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "apps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" varchar(255) NOT NULL,
	"store" "store" NOT NULL,
	"name" varchar(255) NOT NULL,
	"package_name" varchar(255),
	"bundle_id" varchar(255),
	"category" varchar(100),
	"developer" varchar(255),
	"developer_id" varchar(255),
	"description" text,
	"short_description" text,
	"icon" text,
	"screenshots" jsonb,
	"rating" integer,
	"review_count" integer DEFAULT 0,
	"download_count" integer,
	"price" integer DEFAULT 0,
	"currency" varchar(10) DEFAULT 'USD',
	"in_app_purchases" boolean DEFAULT false,
	"version" varchar(50),
	"size" integer,
	"released_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"region" varchar(5) NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now(),
	"last_scraped_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "market_stats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"store" "store" NOT NULL,
	"region" varchar(5) NOT NULL,
	"category" varchar(100),
	"total_apps" integer DEFAULT 0,
	"new_apps" integer DEFAULT 0,
	"updated_apps" integer DEFAULT 0,
	"avg_rating" integer,
	"total_downloads" integer,
	"statistics" jsonb,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "scraper_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store" "store" NOT NULL,
	"job_type" "job_type" NOT NULL,
	"region" varchar(5),
	"status" "job_status" DEFAULT 'pending' NOT NULL,
	"progress" integer DEFAULT 0,
	"total_items" integer,
	"processed_items" integer DEFAULT 0,
	"error_count" integer DEFAULT 0,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"metadata" jsonb
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "idx_analytics_app_id" ON "app_analytics" ("app_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_analytics_opportunity" ON "app_analytics" ("opportunity_score");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_analytics_growth" ON "app_analytics" ("growth_rate");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_rankings_app_id" ON "app_rankings" ("app_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_rankings_date" ON "app_rankings" ("date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_rankings_rank" ON "app_rankings" ("rank");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_rankings_composite" ON "app_rankings" ("store","category","rank_type","date");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "unique_ranking_per_day" ON "app_rankings" ("app_id","rank_type","category","date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_reviews_app_id" ON "app_reviews" ("app_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_reviews_date" ON "app_reviews" ("date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_reviews_rating" ON "app_reviews" ("rating");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "unique_review_per_store" ON "app_reviews" ("store","review_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_apps_store_id" ON "apps" ("store_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_apps_store" ON "apps" ("store");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_apps_category" ON "apps" ("category");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_apps_developer" ON "apps" ("developer");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_apps_region" ON "apps" ("region");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_apps_store_region" ON "apps" ("store","region");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "unique_app_per_store_region" ON "apps" ("store_id","store","region");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_stats_date" ON "market_stats" ("date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_stats_store_region" ON "market_stats" ("store","region");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_stats_category" ON "market_stats" ("category");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "unique_stats_per_day" ON "market_stats" ("date","store","region","category");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_jobs_status" ON "scraper_jobs" ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_jobs_store" ON "scraper_jobs" ("store");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_jobs_created" ON "scraper_jobs" ("created_at");--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "app_analytics" ADD CONSTRAINT "app_analytics_app_id_apps_id_fk" FOREIGN KEY ("app_id") REFERENCES "apps"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "app_rankings" ADD CONSTRAINT "app_rankings_app_id_apps_id_fk" FOREIGN KEY ("app_id") REFERENCES "apps"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "app_reviews" ADD CONSTRAINT "app_reviews_app_id_apps_id_fk" FOREIGN KEY ("app_id") REFERENCES "apps"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
