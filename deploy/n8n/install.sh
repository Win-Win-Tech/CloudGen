#!/usr/bin/env bash
# Install n8n lead generation on a Hostinger VPS (Ubuntu/Debian).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
INSTALL_DIR="${INSTALL_DIR:-/opt/cloudgen-n8n}"
N8N_DOMAIN="${N8N_DOMAIN:-}"
OWNER_EMAIL="${N8N_OWNER_EMAIL:-sales@cloudgentechnologies.com}"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run this installer as root on the Hostinger VPS."
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  apt-get update
  apt-get install -y ca-certificates curl gnupg
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/${ID} ${VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list
  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi

if ! docker compose version >/dev/null 2>&1; then
  apt-get update
  apt-get install -y docker-compose-plugin || apt-get install -y docker-compose-v2
fi

systemctl enable --now docker >/dev/null 2>&1 || service docker start >/dev/null 2>&1 || true

mkdir -p "$INSTALL_DIR"
if [[ "$ROOT" != "$INSTALL_DIR" ]]; then
  cp -a "$ROOT"/. "$INSTALL_DIR"/
fi
cd "$INSTALL_DIR"

rand() { openssl rand -hex 24; }

if [[ ! -f .env ]]; then
  PUBLIC_IP="$(curl -4 -fsS https://api.ipify.org || hostname -I | awk '{print $1}')"
  if [[ -n "$N8N_DOMAIN" ]]; then
    HOST="$N8N_DOMAIN"
    PROTOCOL="https"
    PUBLIC_URL="https://${N8N_DOMAIN}"
    PROFILE="tls"
  else
    HOST="$PUBLIC_IP"
    PROTOCOL="http"
    PUBLIC_URL="http://${PUBLIC_IP}:5678"
    PROFILE="http"
  fi
  OWNER_PASSWORD="${N8N_OWNER_PASSWORD:-Cg$(rand | cut -c1-10)9A}"
  cat > .env <<EOF
N8N_HOST=${HOST}
N8N_PROTOCOL=${PROTOCOL}
N8N_PUBLIC_URL=${PUBLIC_URL}
WEBHOOK_URL=${PUBLIC_URL}/
N8N_EDITOR_BASE_URL=${PUBLIC_URL}/
N8N_ENCRYPTION_KEY=$(rand)
N8N_OWNER_EMAIL=${OWNER_EMAIL}
N8N_OWNER_PASSWORD=${OWNER_PASSWORD}
POSTGRES_USER=n8n
POSTGRES_PASSWORD=$(rand)
POSTGRES_DB=n8n
LEADS_INTERNAL_TOKEN=$(rand)
N8N_WEBHOOK_SECRET=$(rand)
UNSUBSCRIBE_SECRET=$(rand)
SMTP_HOST=${SMTP_HOST:-smtp.hostinger.com}
SMTP_PORT=${SMTP_PORT:-465}
SMTP_SECURE=${SMTP_SECURE:-true}
SMTP_USER=${SMTP_USER:-sales@cloudgentechnologies.com}
SMTP_PASS=${SMTP_PASS:-}
MAIL_FROM="${MAIL_FROM:-CloudGen Technologies <sales@cloudgentechnologies.com>}"
IMAP_HOST=${IMAP_HOST:-imap.hostinger.com}
IMAP_PORT=${IMAP_PORT:-993}
IMAP_ENABLED=${IMAP_ENABLED:-true}
LEAD_INBOX=${LEAD_INBOX:-sales@cloudgentechnologies.com}
DAILY_EMAIL_CC=${DAILY_EMAIL_CC:-sales@cloudgentechnologies.com}
SALES_ALERTS_ENABLED=${SALES_ALERTS_ENABLED:-true}
INBOUND_NURTURE_ENABLED=${INBOUND_NURTURE_ENABLED:-false}
OUTREACH_SEND_ENABLED=${OUTREACH_SEND_ENABLED:-true}
OUTREACH_DAILY_LIMIT=${OUTREACH_DAILY_LIMIT:-25}
N8N_GENERATED_DAILY_LIMIT=${N8N_GENERATED_DAILY_LIMIT:-15}
N8N_FOLLOWUP_DAILY_LIMIT=${N8N_FOLLOWUP_DAILY_LIMIT:-5}
SMTP_DAILY_LIMIT=${SMTP_DAILY_LIMIT:-48}
SMTP_RESERVE_TRANSACTIONAL=${SMTP_RESERVE_TRANSACTIONAL:-8}
SMTP_MAILBOX_CEILING=${SMTP_MAILBOX_CEILING:-90}
CLOUDGEN_SITE_URL=${CLOUDGEN_SITE_URL:-https://www.cloudgentechnologies.com}
CLOUDGEN_CRON_SECRET=${CLOUDGEN_CRON_SECRET:-}
WHATSAPP_TOKEN=${WHATSAPP_TOKEN:-}
WHATSAPP_PHONE_NUMBER_ID=${WHATSAPP_PHONE_NUMBER_ID:-}
WHATSAPP_SEND_ENABLED=${WHATSAPP_SEND_ENABLED:-false}
WHATSAPP_OUTREACH_TEMPLATE=${WHATSAPP_OUTREACH_TEMPLATE:-}
WHATSAPP_DEMO_TEMPLATE=${WHATSAPP_DEMO_TEMPLATE:-}
WHATSAPP_OUTREACH_TEMPLATE_PARAMS=${WHATSAPP_OUTREACH_TEMPLATE_PARAMS:-3}
WHATSAPP_DEMO_TEMPLATE_PARAMS=${WHATSAPP_DEMO_TEMPLATE_PARAMS:-4}
WHATSAPP_TEMPLATE_LANG=${WHATSAPP_TEMPLATE_LANG:-en_US}
WHATSAPP_OUTREACH_DAILY_LIMIT=${WHATSAPP_OUTREACH_DAILY_LIMIT:-20}
WHATSAPP_VERIFY_TOKEN=${WHATSAPP_VERIFY_TOKEN:-}
OPENAI_API_KEY=${OPENAI_API_KEY:-}
OPENAI_MODEL=${OPENAI_MODEL:-gpt-4o-mini}
VIDEO_AI_PROVIDER=${VIDEO_AI_PROVIDER:-auto}
RUNWAY_API_KEY=${RUNWAY_API_KEY:-}
RUNWAY_MODEL=${RUNWAY_MODEL:-gen4.5}
LUMA_API_KEY=${LUMA_API_KEY:-}
LUMA_MODEL=${LUMA_MODEL:-ray-flash-2}
AI_VIDEO_DIR=/data/ai-videos
AI_VIDEO_FILE_SECRET=${AI_VIDEO_FILE_SECRET:-}
COMPOSE_PROFILES=${PROFILE}
EOF
  chmod 600 .env
  umask 077
  cat > owner-credentials.txt <<EOF
n8n editor: ${PUBLIC_URL}
Owner email: ${OWNER_EMAIL}
Owner password: ${OWNER_PASSWORD}
EOF
  chmod 600 owner-credentials.txt
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

PROFILE="${COMPOSE_PROFILES:-http}"

if command -v ufw >/dev/null 2>&1; then
  ufw allow OpenSSH >/dev/null 2>&1 || ufw allow 22/tcp || true
  if [[ "$PROFILE" == "tls" ]]; then
    ufw allow 80/tcp || true
    ufw allow 443/tcp || true
  else
    ufw allow 5678/tcp || true
  fi
fi

docker compose --profile "$PROFILE" up -d --build

echo "Waiting for n8n..."
ready=0
for _ in $(seq 1 80); do
  if docker compose --profile "$PROFILE" exec -T n8n wget -q -O - http://127.0.0.1:5678/healthz >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 3
done
if [[ "$ready" -ne 1 ]]; then
  echo "n8n did not become ready."
  docker compose --profile "$PROFILE" logs --tail 80 n8n || true
  exit 1
fi


# Create the owner account on a fresh instance. Ignore the error if it already exists.
docker compose --profile "$PROFILE" exec -T n8n wget -q -O - \
  --header "Content-Type: application/json" \
  --post-data "{\"email\":\"${N8N_OWNER_EMAIL}\",\"firstName\":\"CloudGen\",\"lastName\":\"Sales\",\"password\":\"${N8N_OWNER_PASSWORD}\"}" \
  http://127.0.0.1:5678/rest/owner/setup >/tmp/n8n-owner-setup.log 2>&1 || true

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

for id in cgDailyOutreach cgDailyReport cgFollowups cgLeadIntake cgLeadStatus cgProspectIntake cgUnsubscribe cgWhatsAppDaily cgWhatsAppReminders cgWhatsAppInbound cgWhatsAppVerify cgWhatsAppStatus cgSeoPipeline cgSeoIndexRecover cgSeoMonitor cgAiVideoDaily cgAiVideoPoll cgAiVideoStatus; do
  docker compose --profile "$PROFILE" exec -T n8n n8n publish:workflow --id="$id"
done

docker compose --profile "$PROFILE" restart n8n
sleep 10

echo "n8n lead generation is installed."
echo "Editor: ${N8N_PUBLIC_URL}"
echo "Lead webhook: ${N8N_PUBLIC_URL}/webhook/cloudgen-lead"
echo "Webhook secret is N8N_WEBHOOK_SECRET in ${INSTALL_DIR}/.env"
echo "Owner login is stored in ${INSTALL_DIR}/owner-credentials.txt"
docker compose --profile "$PROFILE" ps
