#!/usr/bin/env bash
set -euo pipefail

# Run from a checked-out, inactive release directory with production env injected.
# On the first media upgrade, follow the legacy import steps in README.md before retiring old uploads.
node scripts/check-release-env.mjs
npm ci --include=dev
npx prisma generate
npm run lint
npm audit --audit-level=high
npm run build

npx prisma migrate deploy
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save
