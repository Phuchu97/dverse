#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

ENV_FILE="${1:-.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE"
  exit 1
fi

# shellcheck disable=SC1090
source "$ENV_FILE"

DOMAIN_WEB="${DOMAIN_WEB:-dverse.vn}"
DOMAIN_CMS="${DOMAIN_CMS:-cms.dverse.vn}"
DOMAIN_API="${DOMAIN_API:-api.dverse.vn}"
CERT_NAME="${CERT_NAME:-$DOMAIN_WEB}"
ACME_EMAIL="${ACME_EMAIL:-admin@dverse.vn}"

echo "==> Requesting Let's Encrypt certificate for:"
echo "    $DOMAIN_WEB, $DOMAIN_CMS, $DOMAIN_API"
echo "    cert name: $CERT_NAME"

docker compose --env-file "$ENV_FILE" --profile proxy up -d nginx

docker compose --env-file "$ENV_FILE" --profile proxy run --rm certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  --email "$ACME_EMAIL" \
  --agree-tos \
  --no-eff-email \
  -d "$DOMAIN_WEB" \
  -d "$DOMAIN_CMS" \
  -d "$DOMAIN_API" \
  --cert-name "$CERT_NAME"

echo "==> Reloading nginx with SSL..."
docker compose --env-file "$ENV_FILE" --profile proxy up -d --force-recreate nginx

echo ""
echo "SSL ready. URLs:"
echo "  https://${DOMAIN_WEB}"
echo "  https://${DOMAIN_CMS}"
echo "  https://${DOMAIN_API}/api/v1/health"
