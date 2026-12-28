#!/usr/bin/env bash
# Install or refresh only the n8n daily blog pipeline.
# Leaves every other workflow, the leads service and the current .env untouched.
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
  mkdir -p "$INSTALL_DIR/blog"
  cp -a "$ROOT"/blog/. "$INSTALL_DIR"/blog/
  cp -a "$ROOT"/update-blog.sh "$INSTALL_DIR"/update-blog.sh
fi

cd "$INSTALL_DIR"

if ! grep -q "^DAILY_BLOG_COUNT=" .env; then
  printf '\nDAILY_BLOG_COUNT=3\n' >> .env
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

if [[ -z "${CLOUDGEN_CRON_SECRET:-}" ]]; then
  echo "Set CLOUDGEN_CRON_SECRET in $INSTALL_DIR/.env to the website CRON_SECRET, then rerun."
  exit 1
fi

SITE_URL="${CLOUDGEN_SITE_URL:-https://www.cloudgentechnologies.com}"
SITE_URL="${SITE_URL%/}"

status="$(curl -s -o /dev/null -w '%{http_code}' --max-time 60 \
  -H "Authorization: Bearer ${CLOUDGEN_CRON_SECRET}" \
  "$SITE_URL/api/cron/blog-daily" || true)"
if [[ "$status" != "200" ]]; then
  echo "The website blog endpoint returned HTTP $status."
  echo "Deploy the latest website code first and check that CLOUDGEN_CRON_SECRET matches CRON_SECRET."
  exit 1
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
chmod 700 "$TMP_DIR"

SITE_URL="$SITE_URL" OUT="$TMP_DIR/cgDailyBlog.json" python3 - <<'PY'
import json, os

def esc(value):
    return json.dumps(value)[1:-1]

key = os.environ.get("OPENAI_API_KEY", "").strip()
count = os.environ.get("DAILY_BLOG_COUNT", "3").strip() or "3"
count = str(min(max(int(count), 1), 6))
values = {
    "__CLOUDGEN_SITE_URL__": os.environ["SITE_URL"],
    "__CLOUDGEN_CRON_SECRET__": os.environ["CLOUDGEN_CRON_SECRET"].strip(),
    "__DAILY_BLOG_COUNT__": count,
    "__OPENAI_API_KEY__": key,
    "__OPENAI_MODEL__": os.environ.get("OPENAI_MODEL", "").strip() or "gpt-4o-mini",
    "__OPENAI_ENABLED__": "true" if key else "false",
}
with open("blog/cgDailyBlog.json", encoding="utf-8") as f:
    text = f.read()
for name, value in values.items():
    text = text.replace(name, esc(value))
json.loads(text)
with open(os.environ["OUT"], "w", encoding="utf-8") as f:
    f.write(text)
PY
chmod 644 "$TMP_DIR/cgDailyBlog.json"

PROFILE="${COMPOSE_PROFILES:-http}"
docker compose --profile "$PROFILE" cp "$TMP_DIR/cgDailyBlog.json" n8n:/tmp/cgDailyBlog.json
docker compose --profile "$PROFILE" exec -T n8n n8n import:workflow --input=/tmp/cgDailyBlog.json
docker compose --profile "$PROFILE" exec -T n8n rm -f /tmp/cgDailyBlog.json || true
docker compose --profile "$PROFILE" exec -T n8n n8n publish:workflow --id=cgDailyBlog
docker compose --profile "$PROFILE" restart n8n

echo "Daily blog pipeline installed."
echo "Runs every day at 6:30 IST and publishes ${DAILY_BLOG_COUNT:-3} post(s)."
if [[ -n "${OPENAI_API_KEY:-}" ]]; then
  echo "AI rewrite: enabled with the n8n OPENAI_API_KEY."
else
  echo "AI rewrite: uses the website OPENAI_API_KEY if set, otherwise the built-in editorial writer."
fi
echo "To publish today's posts now, open 'CloudGen daily blog pipeline' in n8n and click Execute workflow."
