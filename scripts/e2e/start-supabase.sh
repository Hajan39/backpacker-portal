#!/usr/bin/env bash
# Start a throwaway Supabase and load the live schema (no data) into it.
#
#   scripts/e2e/start-supabase.sh schema.dump
#
# The dump comes from the "DB Schema Backup" workflow. supabase/migrations
# alone cannot build the database: the first tables predate it.
set -euo pipefail

DUMP=$(realpath "${1:?usage: start-supabase.sh schema.dump}")
REPO=$(cd "$(dirname "$0")/../.." && pwd)
STACK=${STACK_DIR:-$(mktemp -d)}
DB=supabase_db_e2e

# Own project directory, so the CLI does not try to run the migrations.
mkdir -p "$STACK/supabase"
sed -e 's/^project_id = .*/project_id = "e2e"/' \
  -e 's/^major_version = .*/major_version = 17/' \
  -e '/^\[inbucket\]/,/^$/d' \
  "$REPO/supabase/config.toml" >"$STACK/supabase/config.toml"
npx --yes "supabase@${SUPABASE_CLI_VERSION:-3.8.0}" start --workdir "$STACK" \
  --exclude studio,imgproxy,vector,logflare,edge-runtime,postgres-meta,supavisor,mailpit >&2

sql() { docker exec -i "$DB" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }

# Without this every restored table would be open to every role, which the live
# database is not: the dump grants exactly what production grants.
sql <<'SQL'
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke all on functions from anon, authenticated, service_role;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;
SQL

docker cp "$DUMP" "$DB:/tmp/schema.dump" >&2
docker exec "$DB" sh -c \
  "pg_restore -l /tmp/schema.dump | grep -vE ' (SCHEMA - public|COMMENT - SCHEMA public|DEFAULT ACL) ' >/tmp/list"
docker exec "$DB" pg_restore -U postgres -d postgres --no-owner --exit-on-error \
  -L /tmp/list /tmp/schema.dump >&2
sql -c "notify pgrst, 'reload schema'"
sql -At -c "select 'Loaded ' || count(*) || ' tables' from pg_tables where schemaname = 'public'" >&2

npx --yes "supabase@${SUPABASE_CLI_VERSION:-3.8.0}" status --workdir "$STACK" -o env
