#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
data="$PWD/.local-postgres/data"
if [ ! -f "$data/PG_VERSION" ]; then
  echo "The workspace PostgreSQL cluster has not been initialized. See README.md." >&2
  exit 1
fi

pg_ctl="$(brew --prefix postgresql@17)/bin/pg_ctl"
case "${1:-}" in
  start)
    if "$pg_ctl" -D "$data" status >/dev/null 2>&1; then
      echo "Workspace PostgreSQL is already running."
      exit 0
    fi
    exec "$pg_ctl" -D "$data" -l "$PWD/.local-postgres/server.log" -o "-h 127.0.0.1 -p 5432 -k \"$PWD/.local-postgres\"" -w start
    ;;
  stop) exec "$pg_ctl" -D "$data" -w stop ;;
  *) echo "Usage: sh scripts/local-postgres.sh start|stop" >&2; exit 1 ;;
esac
