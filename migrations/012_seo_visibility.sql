-- Rank, competitor, backlink and AI visibility history for the SEO pipeline.
CREATE TABLE IF NOT EXISTS seo_rank_snapshots (
  id TEXT PRIMARY KEY,
  checked_on DATE NOT NULL,
  keyword TEXT NOT NULL,
  region TEXT NOT NULL,
  position DOUBLE PRECISION,
  clicks INT NOT NULL DEFAULT 0,
  impressions INT NOT NULL DEFAULT 0,
  page TEXT,
  visible BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS seo_rank_snapshots_day_idx
  ON seo_rank_snapshots (checked_on DESC, keyword);

CREATE TABLE IF NOT EXISTS seo_backlink_snapshots (
  id TEXT PRIMARY KEY,
  checked_on DATE NOT NULL,
  referring_domain TEXT NOT NULL,
  source TEXT NOT NULL,
  sessions INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS seo_backlink_snapshots_day_idx
  ON seo_backlink_snapshots (checked_on DESC, referring_domain);

CREATE TABLE IF NOT EXISTS seo_competitor_snapshots (
  id TEXT PRIMARY KEY,
  checked_on DATE NOT NULL,
  competitor TEXT NOT NULL,
  url TEXT NOT NULL,
  title TEXT,
  phrases JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seo_ai_visibility (
  id TEXT PRIMARY KEY,
  checked_on DATE NOT NULL,
  region TEXT NOT NULL,
  prompt TEXT NOT NULL,
  mentioned BOOLEAN NOT NULL DEFAULT FALSE,
  excerpt TEXT,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
