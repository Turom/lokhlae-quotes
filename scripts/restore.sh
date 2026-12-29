#!/bin/sh
# On the server: restores a backup made by backup.sh.
#
#   ./scripts/restore.sh --test [snapshot]      restores into a temporary database, counts the quotes, then deletes it
#   ./scripts/restore.sh --replace [snapshot]   puts the backup in place of the site's database
#
# Without a snapshot, it takes the latest one. To list them: docker compose run --rm backup snapshots
#
# --replace does not erase the previous database: it stays beside the new one, under the name quotes_before_restore.
set -eu

mode=${1:-}
snapshot=${2:-latest}
if [ "$mode" != "--test" ] && [ "$mode" != "--replace" ]; then
    echo "Usage: $0 --test|--replace [snapshot]" >&2
    exit 1
fi

cd "$(dirname "$0")/.."

fail() {
    echo "✗ $1" >&2
    exit 1
}

# Creating a database and the unaccent extension needs the administrator.
sql() {
    docker compose exec -T -e PGOPTIONS=--client-min-messages=warning postgres \
        psql -v ON_ERROR_STOP=1 --quiet --tuples-only --no-align --username postgres "$@" </dev/null
}

if [ "$mode" = "--replace" ]; then
    existing=$(sql -c "select count(*) from pg_database where datname = 'quotes_before_restore'")
    [ "$existing" -eq 0 ] || fail "A previous restore left quotes_before_restore. When you no longer need it, delete it:
  docker compose exec postgres dropdb --username postgres quotes_before_restore"
fi

dump=$(mktemp)
trap 'rm -f "$dump"' EXIT
docker compose run --rm -T backup dump "$snapshot" /quotes.dump > "$dump" </dev/null

# Both modes restore into a new, separate database. The site keeps running on its own one during this time.
sql -c 'drop database if exists quotes_restored'
sql -c 'create database quotes_restored'
# One transaction: if anything fails, nothing is restored.
docker compose exec -T postgres \
    pg_restore --username postgres --dbname quotes_restored --single-transaction --exit-on-error < "$dump"

echo "Quotes in the backup: $(sql --dbname quotes_restored -c 'select count(*) from quotes')"
echo "Quotes on the site:   $(sql --dbname quotes -c 'select count(*) from quotes' 2>/dev/null || echo 'no table')"

if [ "$mode" = "--test" ]; then
    sql -c 'drop database quotes_restored'
    echo "✓ This backup can be restored. The site's database was not touched."
    exit 0
fi

# The rights on the database itself are not in the backup. The same lines are in docker/postgres/init/01-roles.sh.
sql -c 'revoke all on database quotes_restored from public' \
    -c 'grant connect on database quotes_restored to quotes_owner, quotes_app'

# PostgreSQL only renames a database that nobody uses, so the backend stops for a moment.
docker compose stop backend
# One transaction again: either both names change, or none.
if ! sql --single-transaction \
    -c 'alter database quotes rename to quotes_before_restore' \
    -c 'alter database quotes_restored rename to quotes'; then
    docker compose up -d --wait backend
    fail "The names could not be changed. The site runs on its previous database."
fi
docker compose up -d --wait backend \
    || fail "The backup is in place, but the backend did not start. See: docker compose logs backend"

echo "✓ The site runs on the backup. Its previous database is kept as quotes_before_restore."
