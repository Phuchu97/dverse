#!/bin/sh
set -e

pnpm install --frozen-lockfile --dangerously-allow-all-builds

exec pnpm dev --hostname 0.0.0.0 --port 3000
