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
TEMPLATES=$(realpath "$(dirname "$0")/../../supabase/templates")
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
[auth.mfa.totp]
enroll_enabled = true
verify_enabled = true
[auth.passkey]
enabled = true
[auth.webauthn]
rp_display_name = "Backpacker Portal"
rp_id = "localhost"
rp_origins = ["http://localhost:4175"]
[auth.rate_limit]
sign_in_sign_ups = 1000
email_sent = 1000
[local_smtp]
enabled = true
port = 54324
[analytics]
enabled = false
TOML
# The sign-in e-mails as they are in production. The CLI reads them only from its
# own project. A JSON string is one of TOML too.
cp -r "$TEMPLATES" "$STACK/supabase/templates"
for mail in confirmation recovery email_change magic_link; do
  cat >>"$STACK/supabase/config.toml" <<TOML
[auth.email.template.$mail]
subject = $(jq ".$mail" "$TEMPLATES/subjects.json")
content_path = "./supabase/templates/$mail.html"
TOML
done
npx --yes "supabase@${SUPABASE_CLI_VERSION:-3.8.0}" start --workdir "$STACK" \
  --exclude studio,imgproxy,vector,logflare,edge-runtime,postgres-meta,supavisor >&2

sql() { docker exec -i "$DB" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }

# Without this every restored table would be open to every role, which the live
# database is not: the dump grants exactly what production grants.
sql <<'SQL'
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke all on functions from anon, authenticated, service_role;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists btree_gist with schema extensions;
SQL

docker cp "$DUMP" "$DB:/tmp/schema.dump" >&2
docker exec "$DB" sh -c \
  "pg_restore -l /tmp/schema.dump | grep -vE ' (SCHEMA - public|COMMENT - SCHEMA public|DEFAULT ACL) ' >/tmp/list"
docker exec "$DB" pg_restore -U postgres -d postgres --no-owner --exit-on-error \
  -L /tmp/list /tmp/schema.dump >&2
# Buckets and their policies, when the backup has them next to the dump.
STORAGE=$(dirname "$DUMP")/storage.sql
if [ -f "$STORAGE" ]; then
  grep "^create policy" "$STORAGE" >&2 || true
  sql <"$STORAGE" >&2
else
  sql -c \
    "insert into storage.buckets (id, name, public) values ('listings', 'listings', true), ('profiles', 'profiles', true) on conflict (id) do nothing" >&2
fi
# Publications are not part of a schema dump.
for file in "$@" supabase/migrations/*_realtime_*.sql; do
  echo "Applying $file" >&2
  sql --single-transaction <"$file" >&2
done
sql -c "notify pgrst, 'reload schema'"
sql -At -c "select 'Loaded ' || count(*) || ' tables' from pg_tables where schemaname = 'public'" >&2

npx --yes "supabase@${SUPABASE_CLI_VERSION:-3.8.0}" status --workdir "$STACK" -o env
