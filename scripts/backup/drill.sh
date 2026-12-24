#!/usr/bin/env bash
# Backs up a throwaway Supabase (scripts/e2e/start-supabase.sh), empties it,
# restores it and compares. Never point it at a real project: it deletes all.
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
: "${DB_URL:?}" "${API_URL:?}" "${SERVICE_ROLE_KEY:?}" "${ANON_KEY:?}"
[[ "$DB_URL" =~ @(127\.0\.0\.1|localhost): && "$API_URL" =~ ^http://(127\.0\.0\.1|localhost): ]] ||
  { echo "Only for a local Supabase" >&2; exit 1; }
export SUPABASE_URL=$API_URL SUPABASE_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY
W=$(mktemp -d)
trap 'rm -rf "$W"' EXIT
sql() { psql "$DB_URL" -X -q -v ON_ERROR_STOP=1 -At "$@"; }
api() { curl -sS --fail-with-body -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" "$@"; }
sign_in() {
  curl -sS -o /dev/null -w '%{http_code}' -H "apikey: $ANON_KEY" -H "Content-Type: application/json" \
    -d "{\"email\":\"ann@example.com\",\"password\":\"$1\"}" "$API_URL/auth/v1/token?grant_type=password"
}
must() { [ "$2" = "$3" ] || { echo "FAILED $1: $2, expected $3" >&2; exit 1; }; echo "ok $1"; }

echo "== Data"
for name in ann bob; do
  api -o /dev/null -H "Content-Type: application/json" "$API_URL/auth/v1/admin/users" \
    -d "{\"email\":\"$name@example.com\",\"password\":\"correct-horse-$name\",\"email_confirm\":true,\"user_metadata\":{\"name\":\"$name\"}}"
done
ann=$(sql -c "select id from auth.users where email = 'ann@example.com'")
bob=$(sql -c "select id from auth.users where email = 'bob@example.com'")
sql <<SQL
insert into public.users (id, email, name) values ('$ann', 'ann@example.com', 'Ann'), ('$bob', 'bob@example.com', 'Bob')
  on conflict (id) do nothing;
insert into public.listings (owner_id, title, description, category, status)
  select '$ann', 'Stan č. ' || i, E'Řádek\n"dva"\t🏕', 'camping_gear', 'for_sale' from generate_series(1, 50) i;
with c as (insert into public.conversations (type, participant_ids) values ('USER', array['$ann', '$bob']) returning id)
  insert into public.messages (conversation_id, sender_id, text) select id, '$bob', 'Hi' from c;
SQL
head -c 200000 /dev/urandom >"$W/photo"
[ "$(sql -c "select count(*) from storage.buckets where id = 'listings'")" = 1 ] ||
  sql -c "insert into storage.buckets (id, name, public) values ('listings', 'listings', true)"
api -o /dev/null -H "Content-Type: image/jpeg" --data-binary "@$W/photo" "$API_URL/storage/v1/object/listings/$ann/drill%20photo.jpg"
sql -c "update storage.objects set owner_id = '$ann'"

# Every row, and every rule about who may see it.
fingerprint() {
  sql -c "select format('select %L, count(*), md5(coalesce(string_agg(t::text, chr(10) order by t::text collate \"C\"), '''')) from %I.%I t;',
      schemaname || '.' || tablename, schemaname, tablename) from pg_tables
    where schemaname in ('public', 'private') or (schemaname = 'auth' and tablename in ('users', 'identities'))
    order by schemaname, tablename" | sql -f -
  sql <<'SQL'
select 'policy', schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check from pg_policies
  where schemaname in ('public', 'private', 'storage');
select 'table', c.oid::regclass, c.relrowsecurity, c.relforcerowsecurity,
  (select string_agg(a::text, ',' order by a::text) from unnest(c.relacl) a)
  from pg_class c where c.relkind in ('r', 'v') and c.relnamespace in ('public'::regnamespace, 'private'::regnamespace);
select 'function', p.oid::regprocedure, md5(pg_get_functiondef(p.oid)),
  (select string_agg(a::text, ',' order by a::text) from unnest(p.proacl) a)
  from pg_proc p where p.prokind = 'f' and p.pronamespace in ('public'::regnamespace, 'private'::regnamespace);
select 'trigger', tgrelid::regclass, pg_get_triggerdef(oid) from pg_trigger where not tgisinternal
  and tgfoid in (select oid from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace));
select 'constraint', conrelid::regclass, conname, pg_get_constraintdef(oid) from pg_constraint
  where connamespace in ('public'::regnamespace, 'private'::regnamespace);
select 'index', indexdef from pg_indexes where schemaname in ('public', 'private');
select 'live', tablename from pg_publication_tables where pubname = 'supabase_realtime';
select 'bucket', id, public, file_size_limit, allowed_mime_types from storage.buckets;
select 'file', bucket_id, name, owner_id, created_at, metadata ->> 'mimetype', metadata ->> 'size' from storage.objects;
SQL
}
fingerprint | LC_ALL=C sort >"$W/before"
must "something to compare" "$([ "$(wc -l <"$W/before")" -gt 500 ] && echo yes)" yes

echo "== Backup"
age-keygen -o "$W/key" 2>/dev/null
AGE_RECIPIENT=$(age-keygen -y "$W/key") "$HERE/create.sh" "$W/made.tar.age"
must "nothing readable in the file" "$(grep -c "ann@example.com" "$W/made.tar.age" || true)" 0

echo "== Private bucket"
export S3_ENDPOINT=${S3_ENDPOINT:-$API_URL/storage/v1/s3} S3_BUCKET=drill-backups
export AWS_ACCESS_KEY_ID=$S3_PROTOCOL_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$S3_PROTOCOL_ACCESS_KEY_SECRET
export AWS_DEFAULT_REGION=${S3_PROTOCOL_REGION:-local}
sql -c "insert into storage.buckets (id, name, public) values ('$S3_BUCKET', '$S3_BUCKET', false)"
names() { sql -c "select count(*) from storage.objects where bucket_id = '$S3_BUCKET'"; }
printf x >"$W/x"
for days in 90 80 70; do KEEP_LAST=99 "$HERE/store.sh" "$W/x" "$(date -u -d "$days days ago" +%Y%m%dT%H%M%SZ)" >/dev/null; done
KEEP_LAST=7 "$HERE/store.sh" "$W/made.tar.age" >/dev/null
must "old ones stay while there are few" "$(names)" 4
now=$(date -u -d "1 minute" +%Y%m%dT%H%M%SZ)
KEEP_LAST=2 "$HERE/store.sh" "$W/made.tar.age" "$now"
must "older than 35 days are removed" "$(names)" 2
aws --endpoint-url "$S3_ENDPOINT" s3 cp --only-show-errors "s3://$S3_BUCKET/backups/$now.tar.age" "$W/back.tar.age"
cmp "$W/made.tar.age" "$W/back.tar.age"

echo "== Not over existing data"
if "$HERE/restore.sh" "$W/back.tar.age" "$W/key" 2>/dev/null; then echo "FAILED: restored over data" >&2; exit 1; fi
echo "ok refused"

echo "== Empty project"
for bucket in $(sql -c "select id from storage.buckets"); do
  api -o /dev/null -X POST "$API_URL/storage/v1/bucket/$bucket/empty"
  for _ in $(seq 1 20); do
    [ "$(sql -c "select count(*) from storage.objects where bucket_id = '$bucket'")" = 0 ] && break
    sleep 1
  done
  api -o /dev/null -X DELETE "$API_URL/storage/v1/bucket/$bucket"
done
sql 2>/dev/null <<'SQL'
select format('drop policy %I on storage.objects', policyname) from pg_policies where schemaname = 'storage' and tablename = 'objects' \gexec
drop schema public cascade;
drop schema private cascade;
delete from auth.users;
create schema public;
grant usage on schema public to anon, authenticated, service_role;
SQL
must "empty" "$(sql -c "select (select count(*) from pg_tables where schemaname in ('public', 'private')) + (select count(*) from auth.users) + (select count(*) from storage.buckets)")" 0

echo "== Restore"
age-keygen -o "$W/other" 2>/dev/null
if "$HERE/restore.sh" "$W/back.tar.age" "$W/other" 2>/dev/null; then echo "FAILED: opened with another key" >&2; exit 1; fi
echo "ok another key does not open it"
"$HERE/restore.sh" "$W/back.tar.age" "$W/key"

fingerprint | LC_ALL=C sort >"$W/after"
if ! diff "$W/before" "$W/after"; then echo "FAILED: the restored database differs" >&2; exit 1; fi
echo "ok $(wc -l <"$W/before") lines of counts, contents and rules are the same"
api "$API_URL/storage/v1/object/listings/$ann/drill%20photo.jpg" >"$W/photo.back"
cmp "$W/photo" "$W/photo.back"
echo "ok the photo is the same"
must "signing in with the old password" "$(sign_in correct-horse-ann)" 200
must "signing in with a wrong one" "$(sign_in wrong)" 400
