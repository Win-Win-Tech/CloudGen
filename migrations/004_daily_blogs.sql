-- Auto-generated daily SEO blogs for SmartPatrol core solutions.

CREATE TABLE IF NOT EXISTS daily_blog_posts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  solution_id TEXT NOT NULL,
  region TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  date_key TEXT NOT NULL,
  reading_minutes INTEGER NOT NULL DEFAULT 6,
  keywords_json TEXT NOT NULL DEFAULT '[]',
  related_slugs_json TEXT NOT NULL DEFAULT '[]',
  sections_json TEXT NOT NULL DEFAULT '[]',
  facebook_post_id TEXT,
  youtube_video_id TEXT,
  campaign_theme TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS daily_blog_posts_date_solution_uidx
  ON daily_blog_posts (date_key, solution_id);

CREATE INDEX IF NOT EXISTS daily_blog_posts_date_key_idx
  ON daily_blog_posts (date_key DESC);

CREATE INDEX IF NOT EXISTS daily_blog_posts_region_idx
  ON daily_blog_posts (region);
