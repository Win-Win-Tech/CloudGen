#!/usr/bin/env bash
# Refresh the n8n WhatsApp pipeline on an existing VPS install.
# Keeps the current .env, including the n8n encryption key.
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
  cp -a "$ROOT"/update-whatsapp.sh "$INSTALL_DIR"/update-whatsapp.sh
  cp -a "$ROOT"/README.md "$INSTALL_DIR"/README.md
  cp -a "$ROOT"/.env.example "$INSTALL_DIR"/.env.example
fi

cd "$INSTALL_DIR"

append_env() {
  local key="$1"
  local value="$2"
  if ! grep -q "^${key}=" .env; then
    printf '%s=%s\n' "$key" "$value" >> .env
  fi
}

append_env WHATSAPP_TOKEN ""
append_env WHATSAPP_PHONE_NUMBER_ID ""
append_env WHATSAPP_SEND_ENABLED "false"
append_env WHATSAPP_OUTREACH_TEMPLATE ""
append_env WHATSAPP_DEMO_TEMPLATE ""
append_env WHATSAPP_OUTREACH_TEMPLATE_PARAMS "3"
append_env WHATSAPP_DEMO_TEMPLATE_PARAMS "4"
append_env WHATSAPP_TEMPLATE_LANG "en_US"
append_env WHATSAPP_OUTREACH_DAILY_LIMIT "20"
append_env WHATSAPP_VERIFY_TOKEN ""
append_env OPENAI_API_KEY ""
append_env OPENAI_MODEL "gpt-4o-mini"

set -a
# shellcheck disable=SC1091
source .env
set +a

PROFILE="${COMPOSE_PROFILES:-http}"
docker compose --profile "$PROFILE" up -d --build leads

mkdir -p /tmp/cloudgen-workflows
rm -f /tmp/cloudgen-workflows/*.json
for file in workflows/cg*.json; do
  sed -e "s/__LEADS_INTERNAL_TOKEN__/${LEADS_INTERNAL_TOKEN}/g" -e "s#__LEADS_BASE_URL__#http://leads:8787#g" "$file" > "/tmp/cloudgen-workflows/$(basename "$file")"
done

docker compose --profile "$PROFILE" exec -T n8n mkdir -p /tmp/cloudgen-workflows
for file in /tmp/cloudgen-workflows/*.json; do
  docker compose --profile "$PROFILE" cp "$file" "n8n:/tmp/cloudgen-workflows/$(basename "$file")"
done
docker compose --profile "$PROFILE" exec -T n8n n8n import:workflow --separate --input=/tmp/cloudgen-workflows

for id in cgDailyOutreach cgDailyReport cgFollowups cgLeadIntake cgLeadStatus cgProspectIntake cgUnsubscribe cgWhatsAppDaily cgWhatsAppReminders cgWhatsAppInbound cgWhatsAppVerify cgWhatsAppStatus cgAiVideoDaily cgAiVideoPoll cgAiVideoStatus; do
  docker compose --profile "$PROFILE" exec -T n8n n8n publish:workflow --id="$id" || true
done

docker compose --profile "$PROFILE" restart n8n
whatsapp_set() {
  local key="$1"
  if grep -Eq "^${key}=.+" .env; then echo set; else echo missing; fi
}
echo "WhatsApp pipeline workflows are updated."
echo "Callback URL: ${N8N_PUBLIC_URL}/webhook/cloudgen-whatsapp"
echo "Status URL: ${N8N_PUBLIC_URL}/webhook/cloudgen-whatsapp-status"
echo "WHATSAPP_TOKEN: $(whatsapp_set WHATSAPP_TOKEN)"
echo "WHATSAPP_PHONE_NUMBER_ID: $(whatsapp_set WHATSAPP_PHONE_NUMBER_ID)"
echo "WHATSAPP_SEND_ENABLED: $(grep '^WHATSAPP_SEND_ENABLED=' .env | cut -d= -f2- || echo missing)"
echo "WHATSAPP_OUTREACH_TEMPLATE: $(whatsapp_set WHATSAPP_OUTREACH_TEMPLATE)"
echo "WHATSAPP_DEMO_TEMPLATE: $(whatsapp_set WHATSAPP_DEMO_TEMPLATE)"
