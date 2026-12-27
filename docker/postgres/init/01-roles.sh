#!/bin/sh
# PostgreSQL runs this once, when its data volume is empty.
# It creates the two roles the backend uses, and installs the extension for the search.
set -eu

# psql reads the passwords from the secret files itself, so they never appear in a command line.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\set owner_password `cat /run/secrets/db_owner_password`
\set app_password `cat /run/secrets/db_app_password`

-- Owns the tables and runs the Flyway migrations.
CREATE ROLE quotes_owner LOGIN PASSWORD :'owner_password';
-- Used by the running application: rows only, no schema changes.
CREATE ROLE quotes_app LOGIN PASSWORD :'app_password';

REVOKE ALL ON DATABASE quotes FROM PUBLIC;
GRANT CONNECT ON DATABASE quotes TO quotes_owner, quotes_app;

-- Used by the search to ignore accents. Installed here because it needs the administrator.
CREATE EXTENSION unaccent;

ALTER SCHEMA public OWNER TO quotes_owner;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO quotes_app;

-- Every table that quotes_owner creates later gets these rights automatically.
ALTER DEFAULT PRIVILEGES FOR ROLE quotes_owner IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO quotes_app;
ALTER DEFAULT PRIVILEGES FOR ROLE quotes_owner IN SCHEMA public
    GRANT USAGE ON SEQUENCES TO quotes_app;
SQL
