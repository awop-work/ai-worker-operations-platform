#!/usr/bin/env bash
set -euo pipefail

incoming_directory="${1:?incoming directory is required}"
release_id="${2:?release id is required}"
public_base_url="${3:?public base URL is required}"

if [[ ! "$release_id" =~ ^[0-9a-f]{12}-[0-9a-f]{12}$ ]]; then
  echo "Invalid release id." >&2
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

cd "$incoming_directory"
sha256sum -c SHA256SUMS

node_version="$(node --version)"
if [[ "$node_version" != "v24.14.0" ]]; then
  echo "Expected Node.js v24.14.0, got $node_version." >&2
  exit 1
fi
if ! psql --version | grep -Eq '^psql \(PostgreSQL\) 16\.'; then
  echo "PostgreSQL client major 16 is required." >&2
  exit 1
fi
if ! command -v caddy >/dev/null 2>&1; then
  echo "Caddy is required on the staging host." >&2
  exit 1
fi

for user_name in awop-web awop-control-plane; do
  if ! getent passwd "$user_name" >/dev/null; then
    echo "Missing service user: $user_name" >&2
    exit 1
  fi
done

if ! sudo -u awop-web test -r /etc/awop/web.env; then
  echo "Missing or unreadable staging configuration: /etc/awop/web.env" >&2
  exit 1
fi
if ! sudo -u awop-control-plane test -r /etc/awop/control-plane.env; then
  echo "Missing or unreadable staging configuration: /etc/awop/control-plane.env" >&2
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
done

if [[ "$(sudo stat -c '%U:%G:%a' /etc/awop/secrets)" != "awop-control-plane:awop-control-plane:700" ]]; then
  echo "/etc/awop/secrets ownership or mode is invalid." >&2
  exit 1
fi
for file in /etc/awop/secrets/database-url \
  /etc/awop/secrets/application-session-hmac.json \
  /etc/awop/secrets/oauth-state-hmac.json \
  /etc/awop/secrets/runner-device-hmac.json \
  /etc/awop/secrets/confirmation-code-hmac.json \
  /etc/awop/secrets/backup-encryption-key.json; do
  if [[ "$(sudo stat -c '%U:%G:%a' "$file")" != "awop-control-plane:awop-control-plane:600" ]]; then
    echo "Secret ownership or mode is invalid: $file" >&2
    exit 1
  fi
done

sudo -u awop-control-plane grep -Fxq 'APP_BASE_URL=https://stg.awop.app' /etc/awop/control-plane.env
sudo -u awop-control-plane grep -Fxq 'AWOP_AUTH_HMAC_ENVIRONMENT=staging' /etc/awop/control-plane.env
sudo -u awop-control-plane grep -Fxq 'CREDENTIALS_DIRECTORY=/etc/awop/secrets' /etc/awop/control-plane.env

release_root="/opt/awop/releases/$release_id"
web_release="$release_root/web"
control_plane_release="$release_root/control-plane"

current_web="$(readlink -f /opt/awop/web 2>/dev/null || true)"
current_control_plane="$(readlink -f /opt/awop/control-plane 2>/dev/null || true)"

if [[ -d "$release_root" && "$current_web" != "$web_release" && "$current_control_plane" != "$control_plane_release" ]]; then
  sudo rm -rf "$release_root"
fi

if [[ ! -d "$release_root" ]]; then
  sudo install -d -o root -g root -m 0755 /opt/awop/releases
  sudo install -d -o root -g root -m 0755 "$release_root"
  sudo install -d -o root -g awop-web -m 0750 "$web_release"
  sudo install -d -o root -g awop-control-plane -m 0750 "$control_plane_release"

  sudo tar --no-same-owner -xzf web.tar.gz -C "$web_release"
  sudo tar --no-same-owner -xzf control-plane.tar.gz -C "$control_plane_release"

  sudo chown -R root:awop-web "$web_release"
  sudo chown -R root:awop-control-plane "$control_plane_release"
  sudo chmod -R o-rwx "$web_release" "$control_plane_release"
fi

for path in /opt/awop/web /opt/awop/control-plane; do
  if [[ -d "$path" && ! -L "$path" ]]; then
    if sudo find "$path" -mindepth 1 -print -quit | grep -q .; then
      echo "Refusing to replace non-empty application directory: $path" >&2
      exit 1
    fi
    sudo rmdir "$path"
  fi
done

sudo install -m 0644 \
  "$control_plane_release/deployment/staging/systemd/awop-web.service" \
  /etc/systemd/system/awop-web.service
sudo install -m 0644 \
  "$control_plane_release/deployment/staging/systemd/awop-control-plane.service" \
  /etc/systemd/system/awop-control-plane.service
sudo systemctl daemon-reload

migration_compatibility="$(node --input-type=module - "$incoming_directory/release-manifest.json" <<'NODE'
import { readFileSync } from "node:fs";
const [file] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(file, "utf8"));
if (!["initial-clean-deploy", "expand-compatible"].includes(manifest.migrationCompatibility)) {
  throw new Error("Invalid migrationCompatibility in release manifest");
}
process.stdout.write(manifest.migrationCompatibility);
NODE
)"

if [[ "$migration_compatibility" == "initial-clean-deploy" ]] &&
  sudo find /var/lib/awop/deployments -maxdepth 1 -name '*.json' -print -quit 2>/dev/null | grep -q .; then
  echo "initial-clean-deploy cannot be used after a recorded Staging release." >&2
  exit 1
fi

set +e
sudo -u awop-control-plane sh -c '
  set -eu
  export DATABASE_URL="$(cat /etc/awop/secrets/database-url)"
  exec "$1/node_modules/.bin/prisma" migrate status --schema="$1/prisma/schema.prisma"
' sh "$control_plane_release"
pre_status="$?"
set -e
echo "Pre-deploy Prisma migrate status exit code: $pre_status"

sudo -u awop-control-plane sh -c '
  set -eu
  export DATABASE_URL="$(cat /etc/awop/secrets/database-url)"
  cd "$1"
  exec /usr/local/bin/npm run db:migrate
' sh "$control_plane_release"

switch_link() {
  local link_path="$1"
  local target_path="$2"
  local temporary_path="${link_path}.next"

  sudo rm -f "$temporary_path"
  sudo ln -s "$target_path" "$temporary_path"
  sudo mv -Tf "$temporary_path" "$link_path"
}

switch_link /opt/awop/web "$web_release"
switch_link /opt/awop/control-plane "$control_plane_release"

sudo systemctl enable awop-control-plane.service awop-web.service >/dev/null
sudo systemctl restart awop-control-plane.service
sudo systemctl restart awop-web.service

curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  http://127.0.0.1:3001/api/health >/dev/null
curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  http://127.0.0.1:3000/ >/dev/null

sudo -u awop-control-plane sh -c '
  set -eu
  export DATABASE_URL="$(cat /etc/awop/secrets/database-url)"
  exec "$1/node_modules/.bin/prisma" migrate status --schema="$1/prisma/schema.prisma"
' sh "$control_plane_release"

curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  "$public_base_url/" >/dev/null
curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  "$public_base_url/api/health" >/dev/null

sudo install -d -o root -g awop-control-plane -m 0750 /var/lib/awop/deployments
sudo install -o root -g awop-control-plane -m 0640 \
  "$incoming_directory/release-manifest.json" \
  "/var/lib/awop/deployments/$release_id.json"

echo "Release $release_id passed migration, service, and public health checks."
