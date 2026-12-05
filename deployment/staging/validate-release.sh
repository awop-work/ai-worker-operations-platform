#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
release_file="$repository_root/deployment/staging/release.json"

"$repository_root/scripts/awop-ops" validate-release-config staging "$release_file"

for file in \
  "$repository_root/deployment/staging/systemd/awop-web.service" \
  "$repository_root/deployment/staging/systemd/awop-control-plane.service"; do
  test -f "$file"
done

bash -n "$repository_root/deployment/staging/deploy.sh"
bash -n "$repository_root/deployment/staging/preflight.sh"
bash -n "$repository_root/deployment/staging/remote-preflight.sh"
bash -n "$repository_root/deployment/staging/remote-deploy.sh"

echo "Staging deployment configuration is valid."
