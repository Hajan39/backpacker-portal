#!/usr/bin/env bash
# Restores a backup into a NEW, EMPTY Supabase project or a local stack.
#
#   scripts/backup/restore.sh backup.tar.age private-key.txt
#
# Needs DB_URL, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY of the target. It
# refuses a database that has tables or accounts, so never the live one.
set -euo pipefail

BACKUP=$(realpath "${1:?usage: restore.sh backup.tar.age private-key.txt}")
KEY=$(realpath "${2:?usage: restore.sh backup.tar.age private-key.txt}")
HERE=$(cd "$(dirname "$0")" && pwd)
: "${DB_URL:?}" "${SUPABASE_URL:?}" "${SUPABASE_SERVICE_ROLE_KEY:?}"
sql() { psql "$DB_URL" -X -q -v ON_ERROR_STOP=1 "$@"; }

if [ "$(sql -At -c "select (select count(*) from pg_tables where schemaname in ('public', 'private'))
    + (select count(*) from auth.users) + (select count(*) from storage.objects)")" != 0 ]; then
  echo "The target is not empty. Restore only into a new project." >&2
  exit 1
fi

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
umask 077
age --decrypt --identity "$KEY" "$BACKUP" | tar -C "$WORK" -xf -
echo "Backup of $(cat "$WORK/created")"

# A new project lets everybody use every new table. The backup grants exactly
# what the live database does.
sql <<'SQL'
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke all on functions from anon, authenticated, service_role;
SQL
sql -f "$WORK/before.sql"

pg_restore -l "$WORK/app.dump" |
  grep -vE ' (SCHEMA - public|COMMENT - SCHEMA public|DEFAULT ACL) ' >"$WORK/list"
app() { pg_restore -d "$DB_URL" --no-owner --exit-on-error -L "$WORK/list" "$@" "$WORK/app.dump"; }
app --section=pre-data
pg_restore -d "$DB_URL" --no-owner --exit-on-error --data-only "$WORK/auth.dump"
app --section=data
app --section=post-data
# Before the triggers on files, which are for members and not for a restore.
grep -E '^insert into storage.buckets' "$WORK/after.sql" | sql || true
node "$HERE/files.mjs" upload "$WORK/files.jsonl" "$WORK/files"
grep -vE '^insert into storage.buckets' "$WORK/after.sql" >"$WORK/rest.sql"
sql --single-transaction -f "$WORK/rest.sql"

# Uploading made this program the owner of every file.
{
  echo "create temp table backup_files (line jsonb);"
  echo "copy backup_files from stdin with (format csv, delimiter e'\\x02', quote e'\\x01');"
  cat "$WORK/files.jsonl"
  echo '\.'
  echo "update storage.objects o set owner_id = line ->> 'owner', created_at = (line ->> 'created')::timestamptz
        from backup_files where o.bucket_id = line ->> 'bucket' and o.name = line ->> 'name';"
  echo "notify pgrst, 'reload schema';"
} | sql
echo "Restored."
