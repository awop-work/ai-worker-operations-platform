#!/usr/bin/env bash
set -euo pipefail

target="${1:-}"

case "$target" in
  ""|both|web|control-plane) ;;
  *)
    echo "Usage: npm run deploy:production -- [web|control-plane|both]" >&2
    exit 1
    ;;
esac

if ! command -v gh >/dev/null 2>&1; then
  echo "GitHub CLI (gh) is required to dispatch the production deployment." >&2
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "GitHub CLI is not authenticated. Run: gh auth login" >&2
  exit 1
fi

repository="awop-work/ai-worker-operations-platform"
workflow="deploy-production.yml"
ref="${AWOP_DEPLOY_REF:-main}"

args=(
  "$workflow"
  --repo "$repository"
  --ref "$ref"
)

if [[ -n "$target" && "$target" != "both" ]]; then
  args+=(-f "target=$target")
fi

gh workflow run "${args[@]}"

display_target="${target:-both}"
echo "Production deployment dispatched for: $display_target"
echo "Watch runs with: gh run list --repo $repository --workflow $workflow"
