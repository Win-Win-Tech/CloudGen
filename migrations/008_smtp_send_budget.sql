-- Rolling daily SMTP usage so Hostinger free/trial mailboxes stay under plan caps.
CREATE TABLE IF NOT EXISTS smtp_send_log (
  id TEXT PRIMARY KEY,
  priority TEXT NOT NULL DEFAULT 'bulk',
  kind TEXT,
  subject TEXT,
  recipient_count INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS smtp_send_log_created_idx
  ON smtp_send_log (created_at DESC);

CREATE INDEX IF NOT EXISTS smtp_send_log_day_idx
  ON smtp_send_log ((created_at AT TIME ZONE 'Asia/Kolkata'));
