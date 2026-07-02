#!/bin/sh
set -e

# Sync deps when host package.json changes (named volume for node_modules).
pnpm install --frozen-lockfile --dangerously-allow-all-builds

exec pnpm dev --host 0.0.0.0 --port 5173
