#!/bin/sh
# Loads the real quotes from a JSON file into the PostgreSQL container.
#
#   ./scripts/import-quotes.sh <file>             refuses if the table already has quotes
#   ./scripts/import-quotes.sh --replace <file>   erases every quote first, and the IDs start again at 1
#
# The file must stay out of Git. It is a list of objects, of which only text, author and postedAt are read.
# From version 1.0 on, never use --replace on the production database: shared links contain the IDs.
set -eu

replace=false
if [ "${1:-}" = "--replace" ]; then
    replace=true
    shift
fi
if [ $# -ne 1 ]; then
    echo "Usage: $0 [--replace] <file>" >&2
    exit 1
fi

# One CSV line per quote, oldest first, so that the IDs follow the dates.
# The other fields stop here: they are never sent to the database. A null author gives an empty value,
# which PostgreSQL reads as null.
rows=$(jq -r 'sort_by(.postedAt)[] | [.text, .author, .postedAt] | @csv' "$1")
if [ -z "$rows" ]; then
    echo "No quote in $1" >&2
    exit 1
fi

cd "$(dirname "$0")/.."

# quotes_owner owns the table, which `truncate` needs. No password: PostgreSQL trusts connections
# made from inside its own container.
sql() {
    docker compose exec -T postgres \
        psql -v ON_ERROR_STOP=1 --quiet --username quotes_owner --dbname quotes "$@"
}

existing=$(sql --tuples-only --no-align -c 'select count(*) from quotes' </dev/null)
if [ "$existing" -ne 0 ] && [ "$replace" = false ]; then
    echo "The table already has $existing quotes. Add --replace to erase them first." >&2
    exit 1
fi

# One transaction: if a single quote is refused, nothing changes.
printf '%s\n' "$rows" | sql --single-transaction \
    -c 'truncate quotes restart identity' \
    -c 'copy quotes (content, author, posted_at) from stdin with (format csv)'

echo "Quotes in the database: $(sql --tuples-only --no-align -c 'select count(*) from quotes' </dev/null)"
