#!/usr/bin/env bash
# Sends a backup to a private S3-compatible bucket and removes old ones.
#
#   scripts/backup/store.sh backup.tar.age [time]
#
# Needs S3_ENDPOINT, S3_BUCKET, AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.
# Keeps KEEP_DAYS days (35), and always the newest KEEP_LAST (7), so a backup
# that has stopped running does not slowly delete what is left.
set -euo pipefail

FILE=${1:?usage: store.sh backup.tar.age [time]}
NOW=${2:-$(date -u +%Y%m%dT%H%M%SZ)}
: "${S3_ENDPOINT:?}" "${S3_BUCKET:?}" "${AWS_ACCESS_KEY_ID:?}" "${AWS_SECRET_ACCESS_KEY:?}"
export AWS_DEFAULT_REGION=${AWS_DEFAULT_REGION:-auto}
# Not every S3-compatible service knows the newer checksums.
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
s3() { aws --endpoint-url "$S3_ENDPOINT" s3api "$@" --bucket "$S3_BUCKET"; }

aws --endpoint-url "$S3_ENDPOINT" s3 cp --only-show-errors "$FILE" "s3://$S3_BUCKET/backups/$NOW.tar.age"
stored=$(s3 head-object --key "backups/$NOW.tar.age" --query ContentLength --output text)
[ "$stored" = "$(stat -c %s "$FILE")" ] || { echo "The stored backup is not complete" >&2; exit 1; }

limit=$(date -u -d "${KEEP_DAYS:-35} days ago" +%Y%m%dT%H%M%SZ)
s3 list-objects-v2 --prefix backups/ --query 'Contents[].Key' --output text | tr '\t' '\n' |
  { grep -E '^backups/[0-9]{8}T[0-9]{6}Z\.tar\.age$' || true; } | sort -r |
  tail -n +$((${KEEP_LAST:-7} + 1)) | while read -r key; do
  if [[ "$key" < "backups/$limit" ]]; then
    s3 delete-object --key "$key" >/dev/null
    echo "Removed $key"
  fi
done
echo "Stored backups/$NOW.tar.age"
