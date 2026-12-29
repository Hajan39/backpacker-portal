#!/bin/sh
# Runs on the host that keeps the backups, for the one key GitHub has. Whatever
# that key asks for, it can only do this: list, put, get and remove backups in
# ~/backups. It gets no shell and sees no other file. setup-store.sh installs it.
set -euf
umask 077
cd "$HOME/backups"

refuse() {
  echo "refused: $1" >&2
  exit 1
}
backup_name() {
  case $1 in
    *[!0-9TZa-z.]*) refuse "name" ;;
    20??????T??????Z.tar.age) ;;
    *) refuse "name" ;;
  esac
}

# Splits into words only, -f keeps * from meaning files.
# shellcheck disable=SC2086
set -- ${SSH_ORIGINAL_COMMAND:-}
action=${1:-}
[ $# -gt 0 ] && shift
case "$action $#" in
  "list 0")
    find . -type f -name '*.tar.age' | while read -r file; do
      echo "$(wc -c <"$file" | tr -d ' ') ${file#./}"
    done
    ;;
  "put 2")
    backup_name "$1"
    [ ! -e "$1" ] || refuse "it is there already"
    # A broken connection must not leave half a file under a good name.
    trap 'rm -f "$1.part"' EXIT
    cat >"$1.part"
    [ "$(wc -c <"$1.part" | tr -d ' ')" = "$2" ] || refuse "size"
    mv "$1.part" "$1"
    ;;
  "get 1")
    backup_name "$1"
    cat "$1"
    ;;
  "remove 1")
    backup_name "$1"
    rm "$1"
    ;;
  *) refuse "command" ;;
esac
