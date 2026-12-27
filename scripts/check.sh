#!/usr/bin/env bash
# The checks that have to pass before a PR. The Stop hook runs this in cloud
# sessions; CI adds the release build and Playwright, which are too slow here.
#
#   scripts/check.sh        checks the sides that changed since origin/main
#   scripts/check.sh all    checks both sides
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

base=$(git merge-base HEAD origin/main 2>/dev/null) || base=""
if [[ "${1:-}" == all || -z "$base" ]]; then
  changed=$'api/\nfrontend/'
else
  changed=$(git diff --name-only "$base"; git ls-files --others --exclude-standard)
fi

# Identifies the exact content of one side, so an unchanged side that already
# passed is not built again every time Claude ends a turn.
fingerprint() {
  { git ls-files -s -- "$1"; git diff -- "$1"
    git ls-files -z --others --exclude-standard -- "$1" | xargs -0 -r sha256sum
  } | git hash-object --stdin
}

api() (
  cd api &&
    cargo fmt --all --check &&
    cargo clippy --all-targets --locked -- -D warnings &&
    cargo test --locked
)

frontend() (
  cd frontend &&
    export API_URL="${API_URL:-/api}" INTERNAL_API_URL="${INTERNAL_API_URL:-http://127.0.0.1:3002}" &&
    pnpm install --frozen-lockfile &&
    pnpm run build
)

logs=$(mktemp -d)
trap 'rm -rf "$logs"' EXIT
sides=()
declare -A pid print
for side in api frontend; do
  grep -q "^$side/" <<<"$changed" || continue
  print[$side]=$(fingerprint "$side")
  stamp="$(git rev-parse --git-path "check-$side")"
  if [[ "${1:-}" != all && "$(cat "$stamp" 2>/dev/null)" == "${print[$side]}" ]]; then
    echo "$side: already passed, no changes since"
    continue
  fi
  "$side" >"$logs/$side" 2>&1 &
  pid[$side]=$!
  sides+=("$side")
done

failed=()
for side in "${sides[@]}"; do
  if wait "${pid[$side]}"; then
    echo "$side: passed"
    echo "${print[$side]}" >"$(git rev-parse --git-path "check-$side")"
  else
    failed+=("$side")
    echo "--- $side"
    tail -n 60 "$logs/$side"
  fi
done

if ((${#failed[@]})); then
  echo "Failed: ${failed[*]}"
  exit 1
fi
echo "All checks passed"
