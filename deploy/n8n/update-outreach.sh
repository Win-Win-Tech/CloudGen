#!/usr/bin/env bash
# Turn on capped n8n generated-lead email and the shared Hostinger mailbox split.
# Keeps the current .env secrets, including the n8n encryption key.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
INSTALL_DIR="${INSTALL_DIR:-/opt/cloudgen-n8n}"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run this update as root on the Hostinger VPS."
  exit 1
fi

if [[ ! -f "$INSTALL_DIR/.env" ]]; then
  echo "No existing install found at $INSTALL_DIR."
  exit 1
fi

if [[ "$ROOT" != "$INSTALL_DIR" ]]; then
  cp -a "$ROOT"/leads "$INSTALL_DIR"/
  cp -a "$ROOT"/workflows "$INSTALL_DIR"/
  cp -a "$ROOT"/docker-compose.yml "$INSTALL_DIR"/docker-compose.yml
  cp -a "$ROOT"/docker-compose.host.yml "$INSTALL_DIR"/docker-compose.host.yml
  cp -a "$ROOT"/install.sh "$INSTALL_DIR"/install.sh
  cp -a "$ROOT"/update-outreach.sh "$INSTALL_DIR"/update-outreach.sh
  cp -a "$ROOT"/README.md "$INSTALL_DIR"/README.md
  cp -a "$ROOT"/.env.example "$INSTALL_DIR"/.env.example
fi

cd "$INSTALL_DIR"

set_env() {
  local key="$1"
  local value="$2"
  if grep -q "^${key}=" .env; then
    sed -i "s|^${key}=.*|${key}=${value}|" .env
  else
    printf '%s=%s\n' "$key" "$value" >> .env
  fi
}

set_env OUTREACH_SEND_ENABLED "true"
set_env N8N_GENERATED_DAILY_LIMIT "15"
set_env N8N_FOLLOWUP_DAILY_LIMIT "5"
set_env SMTP_DAILY_LIMIT "48"
set_env SMTP_RESERVE_TRANSACTIONAL "8"
set_env SMTP_MAILBOX_CEILING "90"

if ! grep -q "^OUTREACH_DAILY_LIMIT=" .env; then
  printf '%s\n' "OUTREACH_DAILY_LIMIT=25" >> .env
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

PROFILE="${COMPOSE_PROFILES:-http}"
docker compose --profile "$PROFILE" up -d --build leads

echo "n8n generated-lead sending is on."
echo "OUTREACH_SEND_ENABLED: $(grep '^OUTREACH_SEND_ENABLED=' .env | cut -d= -f2- || echo missing)"
echo "N8N_GENERATED_DAILY_LIMIT: $(grep '^N8N_GENERATED_DAILY_LIMIT=' .env | cut -d= -f2- || echo missing)"
echo "N8N_FOLLOWUP_DAILY_LIMIT: $(grep '^N8N_FOLLOWUP_DAILY_LIMIT=' .env | cut -d= -f2- || echo missing)"
echo "SMTP_DAILY_LIMIT: $(grep '^SMTP_DAILY_LIMIT=' .env | cut -d= -f2- || echo missing)"
echo "SMTP_MAILBOX_CEILING: $(grep '^SMTP_MAILBOX_CEILING=' .env | cut -d= -f2- || echo missing)"
