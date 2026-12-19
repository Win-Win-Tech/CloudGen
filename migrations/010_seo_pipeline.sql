-- n8n / cron SEO pipeline run log.
CREATE TABLE IF NOT EXISTS seo_pipeline_runs (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ok BOOLEAN NOT NULL DEFAULT FALSE,
  issue_count INT NOT NULL DEFAULT 0,
  fixed_count INT NOT NULL DEFAULT 0,
  summary JSONB
);

CREATE INDEX IF NOT EXISTS seo_pipeline_runs_checked_idx
  ON seo_pipeline_runs (checked_at DESC);
