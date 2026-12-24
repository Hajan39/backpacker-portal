#!/usr/bin/env bash
# Everything that is needed to build the site's data again, in one file that
# only the holder of the private key can open.
#
#   scripts/backup/create.sh out.tar.age
#
# Needs DB_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and AGE_RECIPIENT, the
# *public* key ("age1..."). Prints counts, never data: the logs are public.
set -euo pipefail

OUT=$(realpath "${1:?usage: create.sh out.tar.age}")
HERE=$(cd "$(dirname "$0")" && pwd)
: "${DB_URL:?}" "${SUPABASE_URL:?}" "${SUPABASE_SERVICE_ROLE_KEY:?}" "${AGE_RECIPIENT:?}"
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
umask 077
mkdir "$WORK/files"

# Accounts second: whoever signs up in between is then one too many, which
# does no harm, instead of missing.
pg_dump "$DB_URL" --schema=public --schema=private --no-owner -Fc -f "$WORK/app.dump"
pg_dump "$DB_URL" --data-only -t auth.users -t auth.identities --no-owner -Fc -f "$WORK/auth.dump"
psql "$DB_URL" -X -v ON_ERROR_STOP=1 -At -f "$HERE/before.sql" >"$WORK/before.sql"
psql "$DB_URL" -X -v ON_ERROR_STOP=1 -At -f "$HERE/after.sql" >"$WORK/after.sql"
psql "$DB_URL" -X -v ON_ERROR_STOP=1 -At -f "$HERE/files.sql" >"$WORK/files.jsonl"
node "$HERE/files.mjs" download "$WORK/files.jsonl" "$WORK/files"
date -u +%Y-%m-%dT%H:%M:%SZ >"$WORK/created"

tar -C "$WORK" -cf - app.dump auth.dump before.sql after.sql files.jsonl files created |
  age --encrypt --recipient "$AGE_RECIPIENT" --output "$OUT"
echo "Backup: $(stat -c %s "$OUT") bytes, $(wc -l <"$WORK/files.jsonl") files"
