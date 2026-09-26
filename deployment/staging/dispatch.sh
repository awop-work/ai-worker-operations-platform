#!/usr/bin/env bash
set -euo pipefail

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

gh workflow run "$workflow" --repo "$repository" --ref "$ref"

echo "Staging deployment dispatched from ref: $ref"
echo "Watch runs with: gh run list --repo $repository --workflow $workflow"
