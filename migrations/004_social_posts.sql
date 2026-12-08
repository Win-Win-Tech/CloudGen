CREATE TABLE IF NOT EXISTS social_posts (
  id BIGSERIAL PRIMARY KEY,
  date_key TEXT NOT NULL,
  network TEXT NOT NULL,
  campaign_id TEXT NOT NULL,
  external_id TEXT,
  ok BOOLEAN NOT NULL DEFAULT false,
  skipped BOOLEAN NOT NULL DEFAULT false,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS social_posts_day_network_idx
  ON social_posts (date_key, network, campaign_id);
