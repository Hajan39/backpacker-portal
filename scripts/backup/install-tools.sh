#!/usr/bin/env bash
# For GitHub's Ubuntu machines: pg_dump must be as new as the server.
set -euo pipefail
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y >/dev/null
sudo apt-get install -y -qq postgresql-client-17 age >/dev/null
echo /usr/lib/postgresql/17/bin >>"$GITHUB_PATH"
