#!/bin/sh
# Creates the local development passwords in secrets/, which Git ignores.
# Existing files are kept, so it is safe to run again.
set -eu
cd "$(dirname "$0")/.."

# The folder is what protects the files: only its owner can enter it.
mkdir -p secrets
chmod 700 secrets

for name in db_superuser_password db_owner_password db_app_password; do
    if [ -e "secrets/$name" ]; then
        echo "kept    secrets/$name"
    else
        openssl rand -hex 32 | tr -d '\n' > "secrets/$name"
        # Readable inside the containers, whose users have other IDs than yours.
        chmod 444 "secrets/$name"
        echo "created secrets/$name"
    fi
done
