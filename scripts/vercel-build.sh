#!/usr/bin/env bash
# Vercel runs this instead of "npm run build" (it looks for a "vercel-build" script).
# On PRODUCTION deploys it first applies any new database migrations from
# supabase/migrations, then builds the site. If a migration fails, the deploy stops
# and the previous version of the site stays live.
# Preview deploys skip the database step, so unmerged changes never touch the real data.
set -euo pipefail

if [ "${VERCEL_ENV:-}" = "production" ]; then
  if [ -z "${POSTGRES_URL_NON_POOLING:-}" ]; then
    echo "Database: no connection settings found, skipping migrations."
  else
    echo "Database: applying new migrations..."
    DO_NOT_TRACK=1 npx supabase db push --db-url "$POSTGRES_URL_NON_POOLING" --yes
  fi
else
  echo "Database: ${VERCEL_ENV:-local} build, migrations only run on production deploys."
fi

npx next build
