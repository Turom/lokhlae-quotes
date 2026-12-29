#!/bin/sh
# On the server: installs the latest commit of `main`, with the images that GitHub built for it.
#
#   ./scripts/deploy.sh
#
# The images are downloaded first. If GitHub has not published them yet, the script stops there and the site stays as it is.
set -eu
cd "$(dirname "$0")/.."

fail() {
    echo "✗ $1" >&2
    exit 1
}

if ! grep -q '^COMPOSE_FILE=compose.prod.yaml$' .env 2>/dev/null || ! grep -q '^IMAGE_TAG=' .env; then
    fail "This is not the server: its .env contains COMPOSE_FILE=compose.prod.yaml and IMAGE_TAG."
fi

previous=$(sed -n 's/^IMAGE_TAG=//p' .env)
git fetch --quiet origin main
new=$(git rev-parse origin/main)
echo "Installed: $previous"
echo "Latest:    $new"

# This IMAGE_TAG wins over the one in .env, for this command only.
IMAGE_TAG="$new" docker compose pull frontend backend \
    || fail "Nothing changed. The images of this commit are not available: check that its run on GitHub has finished and passed."

git merge --quiet --ff-only origin/main
# .bak makes the same command work with the sed of Linux and the one of macOS.
sed -i.bak "s/^IMAGE_TAG=.*/IMAGE_TAG=$new/" .env
rm .env.bak

# Creates the files that a new version needs in secrets/, and keeps the existing ones.
./scripts/generate-secrets.sh

docker compose up -d --wait \
    || fail "The new version did not start. See: docker compose logs. To go back, write IMAGE_TAG=$previous in .env, then run: docker compose up -d --wait"

# Compose does not notice a change in the Caddyfile. Without a change, this does nothing.
docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile \
    || fail "The new version runs, but Caddy refused the new Caddyfile and keeps the previous one."

# Keeps the images of this version and of the previous one, to go back quickly. When the script runs twice for the same
# commit, we don't know the previous one any more, so nothing is removed.
if [ "$previous" != "$new" ]; then
    docker image ls --filter 'reference=ghcr.io/turom/lokhlae-quotes-*' --format '{{.Repository}}:{{.Tag}}' \
        | grep -v -e ":$new\$" -e ":$previous\$" \
        | xargs -r docker image rm \
        || echo "! Some old images could not be removed. The site is not affected." >&2
fi

echo "✓ Installed: $new"
