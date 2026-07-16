FROM nginx:1.27-alpine

RUN apk add --no-cache gettext wget

COPY nginx.conf /etc/nginx/nginx.conf
COPY templates/ /etc/nginx/templates/
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

EXPOSE 80 443

HEALTHCHECK --interval=15s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost:80/health > /dev/null 2>&1 || exit 1

ENTRYPOINT ["/docker-entrypoint.sh"]
