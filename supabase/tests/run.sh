#!/usr/bin/env bash
# Builds a throwaway copy of the database, loads the migrations and sample data,
# and runs supabase/tests/schema-test.sql. Needs a local Postgres.
# Usage: DATABASE_URL=postgres://postgres@localhost:5432/postgres npm run db:test
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL to a local Postgres you can create databases in}"
cd "$(dirname "$0")/../.."
DB="fiona_cup_test_$$"
psql "$DATABASE_URL" -qAt -c "create database $DB" >/dev/null
TEST_URL="${DATABASE_URL%/*}/$DB"
cleanup() { psql "$DATABASE_URL" -qAt -c "drop database if exists $DB with (force)" >/dev/null; }
trap cleanup EXIT
# The roles Supabase already has
psql "$TEST_URL" -qAt -v ON_ERROR_STOP=1 >/dev/null <<'SQL'
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
SQL
for f in supabase/migrations/*.sql; do psql "$TEST_URL" -qAt -v ON_ERROR_STOP=1 -f "$f" >/dev/null; done
psql "$TEST_URL" -qAt -v ON_ERROR_STOP=1 -f supabase/seed.sql >/dev/null
psql "$TEST_URL" -qAt -v ON_ERROR_STOP=1 -f supabase/tests/schema-test.sql
