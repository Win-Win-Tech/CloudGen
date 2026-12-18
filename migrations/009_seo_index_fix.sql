-- Daily Google index scan + auto-fix log.
CREATE TABLE IF NOT EXISTS seo_index_runs (
  id TEXT PRIMARY KEY,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  scanned INT NOT NULL DEFAULT 0,
  issues INT NOT NULL DEFAULT 0,
  fixed INT NOT NULL DEFAULT 0,
  sitemap_submitted BOOLEAN NOT NULL DEFAULT FALSE,
  summary JSONB
);

CREATE TABLE IF NOT EXISTS seo_index_issues (
  id TEXT PRIMARY KEY,
  run_id TEXT REFERENCES seo_index_runs(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  code TEXT NOT NULL,
  detail TEXT,
  auto_fixed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS seo_index_issues_created_idx
  ON seo_index_issues (created_at DESC);
