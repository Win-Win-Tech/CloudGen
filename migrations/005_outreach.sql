-- Agentic B2B outreach prospects + send log for SmartPatrol daily campaigns.

CREATE TABLE IF NOT EXISTS outreach_prospects (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  title TEXT,
  organization TEXT NOT NULL,
  company_type TEXT NOT NULL,
  industry TEXT NOT NULL,
  region TEXT,
  country TEXT,
  phone TEXT,
  website TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'approved',
  notes TEXT,
  last_contacted_at TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS outreach_prospects_email_lower_idx
  ON outreach_prospects (lower(email));

CREATE INDEX IF NOT EXISTS outreach_prospects_status_idx
  ON outreach_prospects (status);

CREATE INDEX IF NOT EXISTS outreach_prospects_segment_idx
  ON outreach_prospects (company_type, industry);

CREATE TABLE IF NOT EXISTS outreach_sends (
  id TEXT PRIMARY KEY,
  prospect_id TEXT REFERENCES outreach_prospects(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  segment_key TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL,
  error TEXT,
  provider TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS outreach_sends_created_idx
  ON outreach_sends (created_at DESC);

CREATE INDEX IF NOT EXISTS outreach_sends_email_idx
  ON outreach_sends (lower(email));
