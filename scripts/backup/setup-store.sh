#!/usr/bin/env bash
# Prepares ~/backups on the host and a key that can do nothing but keep backups
# there. Run once on your own computer, on Windows in Git Bash:
#
#   scripts/backup/setup-store.sh u123456789@203.0.113.7:65002
#
# The address is in hPanel under SSH Access. Asks for the SSH password, keeps it
# nowhere. Running it again replaces the key.
set -euo pipefail

ADDRESS=${1:?usage: setup-store.sh user@host:port}
OUT=${2:-backup-store}
HERE=$(cd "$(dirname "$0")" && pwd)
PORT=${ADDRESS##*:}
LOGIN=${ADDRESS%:*}
if [ "$PORT" = "$ADDRESS" ]; then
  echo "The port is missing: user@host:port" >&2
  exit 1
fi
umask 077
mkdir "$OUT"
ssh-keygen -q -t ed25519 -N "" -C backpacker-backup -f "$OUT/key"

{
  echo "set -eu; umask 077; mkdir -p \"\$HOME/backups\" \"\$HOME/.ssh\""
  echo "cat >\"\$HOME/backups/gate.sh\" <<'GATE'"
  cat "$HERE/gate.sh"
  echo "GATE"
  echo "keys=\"\$HOME/.ssh/authorized_keys\"; touch \"\$keys\""
  echo "grep -v ' backpacker-backup\$' \"\$keys\" >\"\$keys.new\" || true"
  # A last line without an end would swallow ours.
  echo "[ ! -s \"\$keys.new\" ] || [ -z \"\$(tail -c 1 \"\$keys.new\")\" ] || echo >>\"\$keys.new\""
  echo "echo 'restrict,command=\"sh \$HOME/backups/gate.sh\" $(cat "$OUT/key.pub")' >>\"\$keys.new\""
  echo "cp \"\$keys\" \"\$keys.before-backup\"; mv \"\$keys.new\" \"\$keys\""
} | ssh -p "$PORT" -o UserKnownHostsFile="$OUT/known_hosts" -o HashKnownHosts=no \
  -o StrictHostKeyChecking=ask "$LOGIN" sh -s

BACKUP_SSH_ADDRESS=$ADDRESS BACKUP_SSH_KEY=$(cat "$OUT/key") \
  BACKUP_SSH_KNOWN_HOSTS=$(cat "$OUT/known_hosts") node "$HERE/remote.mjs" list
echo "The key works. Put these into the secrets of GitHub, then delete the folder $OUT:"
echo "  BACKUP_SSH_ADDRESS      $ADDRESS"
echo "  BACKUP_SSH_KEY          the whole file $OUT/key"
echo "  BACKUP_SSH_KNOWN_HOSTS  the whole file $OUT/known_hosts"
