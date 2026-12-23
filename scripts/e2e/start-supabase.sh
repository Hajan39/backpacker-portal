#!/usr/bin/env bash
# Start a throwaway Supabase and load the live schema (no data) into it.
#
#   scripts/e2e/start-supabase.sh schema.dump [migration.sql ...]
#
# The dump comes from the "DB Schema Backup" workflow. supabase/migrations
# alone cannot build the database: the first tables predate it. Pass migrations
# that are newer than the dump as further arguments.
set -euo pipefail

DUMP=$(realpath "${1:?usage: start-supabase.sh schema.dump}")
shift
STACK=${STACK_DIR:-$(mktemp -d)}
DB=supabase_db_e2e

# Own project directory, so the CLI does not try to run the migrations.
mkdir -p "$STACK/supabase"
cat >"$STACK/supabase/config.toml" <<'TOML'
project_id = "e2e"
[api]
port = 54321
schemas = ["public", "graphql_public"]
extra_search_path = ["public", "extensions"]
max_rows = 1000
[db]
port = 54322
major_version = 17
[auth]
site_url = "http://127.0.0.1:4175"
enable_signup = true
[auth.email]
enabled = true
enable_confirmations = false
[auth.rate_limit]
sign_in_sign_ups = 1000
[analytics]
enabled = false
TOML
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
sql -At <<'SQL' >&2
select 'FKEY '||conrelid::regclass||': '||conname||' '||pg_get_constraintdef(oid) from pg_constraint where contype='f' and connamespace='public'::regnamespace order by 1;
select 'SRC '||line from (select unnest(string_to_array(pg_get_functiondef(oid),chr(10))) line from pg_proc where proname in ('search_users','guard_users_write','handle_new_user') and pronamespace='public'::regnamespace) x;
SQL

# Publications are not part of a schema dump.
for file in "$@" supabase/migrations/20261224000007_realtime_tables.sql; do
  echo "Applying $file" >&2
  sql --single-transaction <"$file" >&2
done
sql -At >&2 <<'SQL'
select 'TRG ' || c.relname || ': ' || pg_get_triggerdef(t.oid) from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and not t.tgisinternal order by 1;
select 'CHK ' || conrelid::regclass || ': ' || pg_get_constraintdef(oid) from pg_constraint where contype in ('c','u') and connamespace = 'public'::regnamespace order by 1;
select 'COL ' || table_name || ': ' || string_agg(column_name || ' ' || data_type || case when is_nullable = 'NO' then '!' else '' end || coalesce(' =' || left(column_default, 30), ''), ', ' order by ordinal_position) from information_schema.columns where table_schema = 'public' and table_name in ('listing_offers','listing_transfers','listing_transfer_notifications','user_settings','messages','conversations','applications','listings','users') group by table_name;
select 'POL ' || tablename || ' ' || cmd || ' ' || policyname || ': ' || coalesce(qual,'') || ' / ' || coalesce(with_check,'') from pg_policies where schemaname='public' order by 1;
select 'FN ' || p.oid::regprocedure || ' definer=' || prosecdef from pg_proc p where pronamespace = 'public'::regnamespace order by 1;
select 'SRC ' || proname || ' ' || prosrc from pg_proc p where pronamespace = 'public'::regnamespace and prosrc ~* 'listing_transfer_notifications';
SQL
sql -c "notify pgrst, 'reload schema'"
sql -At -c "select 'Loaded ' || count(*) || ' tables' from pg_tables where schemaname = 'public'" >&2

npx --yes "supabase@${SUPABASE_CLI_VERSION:-3.8.0}" status --workdir "$STACK" -o env
