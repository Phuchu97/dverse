#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

ENV_FILE="${1:-.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE — copy from .env.production.example first:"
  echo "  cp .env.production.example .env"
  exit 1
fi

# shellcheck disable=SC1090
source "$ENV_FILE"

if [[ "${JWT_SECRET:-}" == *"CHANGE_ME"* ]] || [[ -z "${JWT_SECRET:-}" ]]; then
  echo "Error: set JWT_SECRET in $ENV_FILE before deploying."
  exit 1
fi

echo "==> Building and starting production stack..."
docker compose --env-file "$ENV_FILE" --profile proxy up -d --build

echo ""
echo "==> Waiting for healthchecks..."
sleep 10
docker compose --env-file "$ENV_FILE" --profile proxy ps

echo ""
echo "Production URLs:"
echo "  Web:  https://${DOMAIN_WEB:-dverse.vn}  (sau khi chạy init-ssl.sh)"
echo "  CMS:  https://${DOMAIN_CMS:-cms.dverse.vn}"
echo "  API:  https://${DOMAIN_API:-api.dverse.vn}/api/v1/health"
echo ""
echo "Lần đầu deploy — cấp SSL:"
echo "  ./deploy/init-ssl.sh $ENV_FILE"
echo ""
echo "CMS login: admin@dverse.local / admin123 (change after first login)"
