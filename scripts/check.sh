#!/bin/bash
# Runs on this computer what GitHub runs in .github/workflows/checks.yml.
#
#   ./scripts/check.sh           everything (needs Docker running)
#   ./scripts/check.sh --quick   only the format of both sides and the lint of the frontend
set -euo pipefail
cd "$(dirname "$0")/.."

fail() {
    echo "✗ $1" >&2
    exit 1
}

# Git may start this script with another Node.js than the one of the project.
wanted_node=$(cat frontend/.nvmrc)
if [ "$(node --version 2>/dev/null | sed 's/^v//; s/\..*//')" != "$wanted_node" ]; then
    nvm_script="${NVM_DIR:-$HOME/.nvm}/nvm.sh"
    [ -s "$nvm_script" ] || fail "Node.js $wanted_node is needed."
    # nvm does not support the strict options above.
    set +eu
    . "$nvm_script" --no-use
    nvm use "$wanted_node" > /dev/null || fail "Node.js $wanted_node is needed: nvm install $wanted_node"
    set -eu
fi

frontend_quick_checks() {
    (cd frontend && npm run --silent format:check && npm run --silent lint)
}

if [ "${1:-}" = "--quick" ]; then
    frontend_quick_checks || fail "Frontend format or lint. To fix the format: cd frontend && npm run format"
    (cd backend && ./gradlew --quiet --console=plain spotlessCheck) || fail "Kotlin format. To fix it: cd backend && ./gradlew spotlessApply"
    echo "✓ Quick checks passed"
    exit 0
fi

docker info > /dev/null 2>&1 || fail "Docker is not running. The backend tests need it."

fingerprint() {
    find frontend/src/app/api -type f -exec shasum {} + | sort
}

echo "Generated Angular services…"
before=$(fingerprint)
(cd backend && ./gradlew --quiet --console=plain generateAngularClient > /dev/null) || fail "Generation of the Angular services"
[ "$before" = "$(fingerprint)" ] || fail "The Angular services were out of date. They are regenerated now: review and commit them."

# The two sides don't depend on each other, so they run at the same time.
echo "Backend and frontend…"
backend_log=$(mktemp)
trap 'rm -f "$backend_log"' EXIT
(cd backend && ./gradlew --console=plain build) > "$backend_log" 2>&1 &
backend=$!

frontend_result=0
(frontend_quick_checks && cd frontend && npm test -- --no-watch && npm run build) || frontend_result=$?

if ! wait "$backend"; then
    cat "$backend_log"
    fail "Backend"
fi
[ "$frontend_result" = 0 ] || fail "Frontend"

uncommitted=$(git status --short)
if [ -n "$uncommitted" ]; then
    echo "! These files were checked here, but they are not committed, so GitHub will not see them:"
    echo "$uncommitted"
fi
echo "✓ Everything passed"
