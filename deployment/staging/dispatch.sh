#!/usr/bin/env bash
set -euo pipefail

target="${1:-}"

case "$target" in
  web|control-plane) ;;
  *)
    echo "Usage: npm run deploy:staging -- <web|control-plane>" >&2
    exit 1
    ;;
esac

if ! command -v gh >/dev/null 2>&1; then
  echo "GitHub CLI (gh) is required to dispatch the staging deployment." >&2
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "GitHub CLI is not authenticated. Run: gh auth login" >&2
  exit 1
fi

repository="awop-work/ai-worker-operations-platform"
workflow="deploy-staging.yml"
ref="${AWOP_DEPLOY_REF:-main}"

gh workflow run "$workflow" \
  --repo "$repository" \
  --ref "$ref" \
  -f "target=$target"

echo "Staging deployment dispatched for: $target"
echo "Watch runs with: gh run list --repo $repository --workflow $workflow"
