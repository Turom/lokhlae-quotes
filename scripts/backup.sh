#!/bin/sh
# On the server: saves the database outside the server, encrypted. A systemd timer runs it every night.
#
#   ./scripts/backup.sh
#
# pg_dump reads the database without stopping the site. restic encrypts the result and sends it to RESTIC_REPOSITORY.
# To get a backup back, see restore.sh.
set -eu
cd "$(dirname "$0")/.."

# generate-secrets.sh writes this text, and everybody can read it in the public repository.
if [ "$(cat secrets/backup_password)" = "to-fill" ]; then
    echo "✗ Write your own password in secrets/backup_password first." >&2
    exit 1
fi

# First a complete file, then the upload. With a direct pipe between the two, a dump that fails in the middle
# would still be saved as if it were a good backup.
dump=$(mktemp)
trap 'rm -f "$dump"' EXIT

# The logins are left out: a stolen backup must not contain any, and after a restore the users just log in again.
# Their tables are saved, but empty.
docker compose exec -T postgres \
    pg_dump --username quotes_owner --dbname quotes --format custom \
    --exclude-table-data spring_session --exclude-table-data spring_session_attributes > "$dump"

restic() {
    docker compose run --rm -T backup "$@"
}

# A run that was cut, by a restart of the server for example, leaves a lock that would block every night after it.
# This removes only the old locks, never the one of a restic that is running.
restic unlock </dev/null

restic backup --stdin --stdin-filename quotes.dump < "$dump"

# Keeps the last backup of each of the 30 latest days and the 12 latest months, and deletes the others.
restic forget --keep-daily 30 --keep-monthly 12 --prune </dev/null

# Reads everything back, to find damaged data now and not on the day of a restore. Fast, because the backups are small.
restic check --read-data </dev/null

echo "✓ Backup done"
