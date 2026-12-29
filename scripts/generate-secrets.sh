#!/bin/sh
# Creates the passwords in secrets/, which Git ignores, and files to fill for the values that only you know.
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

# You write these ones yourself. Until then the site works, but without the login or without the backups.
#   google_client_id, google_client_secret    from the Google console
#   user_emails                               the Google accounts that may log in, separated by commas
#   backup_password                           encrypts the backups: also keep it outside the server
#   backup_storage_key                        the key of the storage that receives the backups
for name in google_client_id google_client_secret user_emails backup_password backup_storage_key; do
    if [ -s "secrets/$name" ]; then
        echo "kept    secrets/$name"
    else
        # Spring refuses to start with an empty client ID.
        printf 'to-fill' > "secrets/$name"
        chmod 644 "secrets/$name"
        echo "to fill secrets/$name"
    fi
done
