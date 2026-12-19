-- Persist Hostinger rate-limit pauses across serverless restarts.
CREATE TABLE IF NOT EXISTS smtp_budget_state (
  id TEXT PRIMARY KEY,
  paused_until TIMESTAMPTZ
);

INSERT INTO smtp_budget_state (id, paused_until)
VALUES ('default', NULL)
ON CONFLICT (id) DO NOTHING;
