#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
release_file="$repository_root/deployment/production/release.json"

"$repository_root/scripts/awop-ops" validate-release-config production "$release_file"

for file in \
  "$repository_root/deployment/production/systemd/awop-web.service" \
  "$repository_root/deployment/production/systemd/awop-control-plane.service"; do
  test -f "$file"
done

bash -n "$repository_root/deployment/production/deploy.sh"
bash -n "$repository_root/deployment/production/preflight.sh"
bash -n "$repository_root/deployment/production/remote-preflight.sh"
bash -n "$repository_root/deployment/production/remote-deploy.sh"

echo "Production deployment configuration is valid."
