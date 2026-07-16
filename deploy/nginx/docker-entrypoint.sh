#!/bin/sh
set -e

export DOMAIN_WEB="${DOMAIN_WEB:-dverse.vn}"
export DOMAIN_CMS="${DOMAIN_CMS:-cms.dverse.vn}"
export DOMAIN_API="${DOMAIN_API:-api.dverse.vn}"
export CERT_NAME="${CERT_NAME:-$DOMAIN_WEB}"

CERT_FILE="/etc/letsencrypt/live/${CERT_NAME}/fullchain.pem"
TEMPLATE_DIR="/etc/nginx/templates"
CONF_DIR="/etc/nginx/conf.d"

rm -f "${CONF_DIR}/00-http.conf" "${CONF_DIR}/01-https.conf"

if [ -f "$CERT_FILE" ]; then
  echo "nginx: SSL cert found at ${CERT_FILE} — enabling HTTPS"
  envsubst '${DOMAIN_WEB} ${DOMAIN_CMS} ${DOMAIN_API}' \
    < "${TEMPLATE_DIR}/http-redirect.conf.template" > "${CONF_DIR}/00-http.conf"
  envsubst '${DOMAIN_WEB} ${DOMAIN_CMS} ${DOMAIN_API} ${CERT_NAME}' \
    < "${TEMPLATE_DIR}/https.conf.template" > "${CONF_DIR}/01-https.conf"
else
  echo "nginx: no SSL cert — HTTP proxy only"
  echo "nginx: run ./deploy/init-ssl.sh after DNS is ready"
  envsubst '${DOMAIN_WEB} ${DOMAIN_CMS} ${DOMAIN_API}' \
    < "${TEMPLATE_DIR}/http-proxy.conf.template" > "${CONF_DIR}/00-http.conf"
fi

exec nginx -g 'daemon off;'
