#!/usr/bin/env bash
set -euo pipefail

incoming_directory="${1:?incoming directory is required}"
release_id="${2:?release id is required}"
public_base_url="${3:?public base URL is required}"

cd "$incoming_directory"
sha256sum -c SHA256SUMS

readarray -t manifest_values < <(node --input-type=module - "$incoming_directory/release-manifest.json" <<'NODE'
import { readFileSync } from "node:fs";
const [file] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(file, "utf8"));
if (manifest.schemaVersion !== 2) throw new Error("Invalid release manifest schemaVersion");
if (manifest.target !== "web" && manifest.target !== "control-plane") {
  throw new Error("Invalid release target");
}
if (!/^[0-9a-f]{40}$/u.test(manifest.application?.commit ?? "")) {
  throw new Error("Invalid application commit");
}
if (manifest.publicBaseUrl !== "https://stg.awop.app") {
  throw new Error("Unexpected staging publicBaseUrl");
}
if (manifest.releaseId !== `${manifest.target}-${manifest.application.commit.slice(0, 12)}`) {
  throw new Error("Release identity mismatch");
}
if (
  manifest.target === "control-plane" &&
  manifest.migrationCompatibility !== "expand-compatible"
) {
  throw new Error("Control Plane staging deploy requires expand-compatible migration contract");
}
console.log(manifest.target);
console.log(manifest.application.commit);
NODE
)

target="${manifest_values[0]}"
application_commit="${manifest_values[1]}"

if [[ "$release_id" != "$target-${application_commit:0:12}" ]]; then
  echo "Release id does not match manifest." >&2
  exit 1
fi
if [[ "$public_base_url" != "https://stg.awop.app" ]]; then
  echo "Unexpected staging public base URL." >&2
  exit 1
fi
if ! sudo -n true; then
  echo "Passwordless sudo is required for the deployment user." >&2
  exit 1
fi

node_version="$(node --version)"
if [[ "$node_version" != "v24.14.0" ]]; then
  echo "Expected Node.js v24.14.0, got $node_version." >&2
  exit 1
fi
if ! command -v caddy >/dev/null 2>&1; then
  echo "Caddy is required on the staging host." >&2
  exit 1
fi

case "$target" in
  web)
    service_user="awop-web"
    service_group="awop-web"
    service_name="awop-web.service"
    link_path="/opt/awop/web"
    env_file="/etc/awop/web.env"
    local_health="http://127.0.0.1:3000/"
    public_health="$public_base_url/"
    ;;
  control-plane)
    service_user="awop-control-plane"
    service_group="awop-control-plane"
    service_name="awop-control-plane.service"
    link_path="/opt/awop/control-plane"
    env_file="/etc/awop/control-plane.env"
    local_health="http://127.0.0.1:3001/api/health"
    public_health="$public_base_url/api/health"
    ;;
esac

if ! getent passwd "$service_user" >/dev/null; then
  echo "Missing service user: $service_user" >&2
  exit 1
fi
if ! sudo -u "$service_user" test -r "$env_file"; then
  echo "Missing or unreadable staging configuration: $env_file" >&2
  exit 1
fi

if [[ "$target" == "control-plane" ]]; then
  if ! psql --version | grep -Eq '^psql \(PostgreSQL\) 16\.'; then
    echo "PostgreSQL client major 16 is required." >&2
    exit 1
  fi

  secret_files=(
    /etc/awop/secrets/database-url
    /etc/awop/secrets/application-session-hmac.json
    /etc/awop/secrets/oauth-state-hmac.json
    /etc/awop/secrets/runner-device-hmac.json
    /etc/awop/secrets/confirmation-code-hmac.json
    /etc/awop/secrets/backup-encryption-key.json
  )
  for file in "${secret_files[@]}"; do
    if ! sudo -u awop-control-plane test -r "$file"; then
      echo "Missing or unreadable staging secret: $file" >&2
      exit 1
    fi
    if [[ "$(sudo stat -c '%U:%G:%a' "$file")" != "awop-control-plane:awop-control-plane:600" ]]; then
      echo "Secret ownership or mode is invalid: $file" >&2
      exit 1
    fi
  done

  if [[ "$(sudo stat -c '%U:%G:%a' /etc/awop/secrets)" != "awop-control-plane:awop-control-plane:700" ]]; then
    echo "/etc/awop/secrets ownership or mode is invalid." >&2
    exit 1
  fi

  sudo -u awop-control-plane grep -Fxq 'APP_BASE_URL=https://stg.awop.app' /etc/awop/control-plane.env
  sudo -u awop-control-plane grep -Fxq 'AWOP_AUTH_HMAC_ENVIRONMENT=staging' /etc/awop/control-plane.env
  sudo -u awop-control-plane grep -Fxq 'CREDENTIALS_DIRECTORY=/etc/awop/secrets' /etc/awop/control-plane.env
fi

release_root="/opt/awop/releases/$release_id"
current_release="$(readlink -f "$link_path" 2>/dev/null || true)"

if [[ -d "$release_root" && "$current_release" != "$release_root" ]]; then
  sudo rm -rf "$release_root"
fi

if [[ ! -d "$release_root" ]]; then
  sudo install -d -o root -g root -m 0755 /opt/awop/releases
  sudo install -d -o root -g "$service_group" -m 0750 "$release_root"
  sudo tar --no-same-owner -xzf application.tar.gz -C "$release_root"
  sudo chown -R root:"$service_group" "$release_root"
  sudo chmod -R o-rwx "$release_root"
fi

if [[ -d "$link_path" && ! -L "$link_path" ]]; then
  if sudo find "$link_path" -mindepth 1 -print -quit | grep -q .; then
    echo "Refusing to replace non-empty application directory: $link_path" >&2
    exit 1
  fi
  sudo rmdir "$link_path"
fi

sudo install -m 0644 service.unit "/etc/systemd/system/$service_name"
sudo systemctl daemon-reload

if [[ "$target" == "control-plane" ]]; then
  set +e
  sudo -u awop-control-plane sh -c '
    set -eu
    export DATABASE_URL="$(cat /etc/awop/secrets/database-url)"
    exec "$1/node_modules/.bin/prisma" migrate status --schema="$1/prisma/schema.prisma"
  ' sh "$release_root"
  pre_status="$?"
  set -e
  echo "Pre-deploy Prisma migrate status exit code: $pre_status"

  sudo -u awop-control-plane sh -c '
    set -eu
    export DATABASE_URL="$(cat /etc/awop/secrets/database-url)"
    cd "$1"
    exec /usr/local/bin/npm run db:migrate
  ' sh "$release_root"
fi

temporary_link="${link_path}.next"
sudo rm -f "$temporary_link"
sudo ln -s "$release_root" "$temporary_link"
sudo mv -Tf "$temporary_link" "$link_path"

sudo systemctl enable "$service_name" >/dev/null
sudo systemctl restart "$service_name"

curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  "$local_health" >/dev/null

if [[ "$target" == "control-plane" ]]; then
  sudo -u awop-control-plane sh -c '
    set -eu
    export DATABASE_URL="$(cat /etc/awop/secrets/database-url)"
    exec "$1/node_modules/.bin/prisma" migrate status --schema="$1/prisma/schema.prisma"
  ' sh "$release_root"
fi

curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  --resolve stg.awop.app:443:127.0.0.1 \
  "$public_health" >/dev/null

sudo install -d -o root -g awop-control-plane -m 0750 /var/lib/awop/deployments
sudo install -o root -g awop-control-plane -m 0640 \
  "$incoming_directory/release-manifest.json" \
  "/var/lib/awop/deployments/$release_id.json"

echo "Release $release_id passed $target deployment checks."
