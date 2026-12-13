#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
set -a
# shellcheck disable=SC1091
source .env
set +a
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p backups
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > "backups/n8n-${STAMP}.sql"
chmod 600 "backups/n8n-${STAMP}.sql"
echo "Wrote backups/n8n-${STAMP}.sql"
