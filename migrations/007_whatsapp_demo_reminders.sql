ALTER TABLE demo_requests ADD COLUMN IF NOT EXISTS preferred_demo_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS whatsapp_demo_reminders (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  phone TEXT NOT NULL,
  full_name TEXT NOT NULL,
  organization TEXT NOT NULL,
  interest TEXT,
  kind TEXT NOT NULL,
  message TEXT NOT NULL,
  template_params TEXT,
  send_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  provider_id TEXT,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS whatsapp_demo_reminders_due_idx
  ON whatsapp_demo_reminders (status, send_at);
