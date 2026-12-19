#!/usr/bin/env bash
# Refresh the n8n AI video marketing pipeline on an existing VPS install.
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
  cp -a "$ROOT"/Caddyfile "$INSTALL_DIR"/Caddyfile
  cp -a "$ROOT"/Caddyfile.http "$INSTALL_DIR"/Caddyfile.http
  cp -a "$ROOT"/install.sh "$INSTALL_DIR"/install.sh
  cp -a "$ROOT"/update-whatsapp.sh "$INSTALL_DIR"/update-whatsapp.sh
  cp -a "$ROOT"/update-seo.sh "$INSTALL_DIR"/update-seo.sh
  cp -a "$ROOT"/update-video.sh "$INSTALL_DIR"/update-video.sh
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

append_env VIDEO_AI_PROVIDER "auto"
append_env RUNWAY_API_KEY ""
append_env RUNWAY_MODEL "gen4.5"
append_env LUMA_API_KEY ""
append_env LUMA_MODEL "ray-flash-2"
append_env AI_VIDEO_DIR "/data/ai-videos"
append_env AI_VIDEO_FILE_SECRET ""
append_env OPENAI_API_KEY ""
append_env OPENAI_MODEL "gpt-4o-mini"

set -a
# shellcheck disable=SC1091
source .env
set +a

PROFILE="${COMPOSE_PROFILES:-http}"
docker compose --profile "$PROFILE" up -d --build leads
docker compose --profile "$PROFILE" up -d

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
  docker compose --profile "$PROFILE" exec -T n8n n8n publish:workflow --id="$id" || true
done

docker compose --profile "$PROFILE" restart n8n
video_set() {
  local key="$1"
  if grep -Eq "^${key}=.+" .env; then echo set; else echo missing; fi
}
echo "AI video marketing workflows are updated."
echo "Daily production: 9:00 IST  ·  poll: every 15 minutes"
echo "Status URL: ${N8N_PUBLIC_URL}/webhook/cloudgen-ai-video-status"
echo "RUNWAY_API_KEY: $(video_set RUNWAY_API_KEY)"
echo "LUMA_API_KEY: $(video_set LUMA_API_KEY)"
echo "OPENAI_API_KEY: $(video_set OPENAI_API_KEY)"
echo "Without a Runway or Luma key, the workflow still emails the script and the existing campaign video."
