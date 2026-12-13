CREATE TABLE IF NOT EXISTS whatsapp_outreach_sends (
  id TEXT PRIMARY KEY,
  prospect_id TEXT,
  phone TEXT NOT NULL,
  organization TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL,
  error TEXT,
  provider_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_outreach_sends_phone_idx
  ON whatsapp_outreach_sends (phone);

CREATE INDEX IF NOT EXISTS whatsapp_outreach_sends_created_idx
  ON whatsapp_outreach_sends (created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_outreach_optouts (
  phone TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
