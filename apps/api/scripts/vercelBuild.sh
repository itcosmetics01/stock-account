#!/bin/sh
# The API's build on Vercel (apps/api/vercel.json). Vercel runs it in apps/api, then serves the
# default export of dist/app.js. It builds the shared package, then the API as `npm run build` does
# anywhere (prisma generate + tsc). Migrations run on production deploys only, so a preview of a
# branch never changes the production database.
set -eu
cd ../..

npm run build -w @stock-sales/shared
npm run build -w @stock-sales/api

if [ "${VERCEL_ENV:-}" = "production" ]; then
  npm run db:deploy -w @stock-sales/api
else
  echo "Not a production deploy (VERCEL_ENV=${VERCEL_ENV:-unset}): database migrations skipped."
fi
