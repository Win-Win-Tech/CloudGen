-- Outreach CRM ledger + scheduled follow-ups (dates for every send).

ALTER TABLE outreach_sends
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'initial';

ALTER TABLE outreach_sends
  ADD COLUMN IF NOT EXISTS step_key TEXT;

ALTER TABLE outreach_sends
  ADD COLUMN IF NOT EXISTS organization TEXT;

ALTER TABLE outreach_sends
  ADD COLUMN IF NOT EXISTS full_name TEXT;

CREATE INDEX IF NOT EXISTS outreach_sends_kind_idx
  ON outreach_sends (kind, created_at DESC);

CREATE TABLE IF NOT EXISTS outreach_followups (
  id TEXT PRIMARY KEY,
  prospect_id TEXT REFERENCES outreach_prospects(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  organization TEXT,
  full_name TEXT,
  step_key TEXT NOT NULL,
  due_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  send_id TEXT,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  UNIQUE (email, step_key)
);

CREATE INDEX IF NOT EXISTS outreach_followups_due_idx
  ON outreach_followups (status, due_at);

CREATE INDEX IF NOT EXISTS outreach_followups_email_idx
  ON outreach_followups (lower(email));
