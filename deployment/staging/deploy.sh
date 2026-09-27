#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
artifact_directory="${1:-$repository_root/release}"

: "${AWOP_STAGING_HOST:?AWOP_STAGING_HOST is required}"
: "${AWOP_STAGING_SSH_KEY_FILE:?AWOP_STAGING_SSH_KEY_FILE is required}"
: "${AWOP_STAGING_KNOWN_HOSTS_FILE:?AWOP_STAGING_KNOWN_HOSTS_FILE is required}"

ssh_user="${AWOP_STAGING_SSH_USER:-ubuntu}"
ssh_port="${AWOP_STAGING_SSH_PORT:-22}"
manifest="$artifact_directory/release-manifest.json"

for file in "$manifest" "$artifact_directory/application.tar.gz" "$artifact_directory/service.unit" "$artifact_directory/SHA256SUMS"; do
  if [[ ! -f "$file" ]]; then
    echo "Missing release artifact: $file" >&2
    exit 1
  fi
done

IFS=
remote_directory="/tmp/awop-deploy-${release_id}-${GITHUB_RUN_ID:-manual}-${GITHUB_RUN_ATTEMPT:-1}"
ssh_target="$ssh_user@$AWOP_STAGING_HOST"
ssh_options=(
  -p "$ssh_port"
  -i "$AWOP_STAGING_SSH_KEY_FILE"
  -o IdentitiesOnly=yes
  -o UserKnownHostsFile="$AWOP_STAGING_KNOWN_HOSTS_FILE"
  -o StrictHostKeyChecking=yes
  -o BatchMode=yes
)

ssh "${ssh_options[@]}" "$ssh_target" "mkdir -p '$remote_directory'"

scp -P "$ssh_port" \
  -i "$AWOP_STAGING_SSH_KEY_FILE" \
  -o IdentitiesOnly=yes \
  -o UserKnownHostsFile="$AWOP_STAGING_KNOWN_HOSTS_FILE" \
  -o StrictHostKeyChecking=yes \
  -o BatchMode=yes \
  "$manifest" \
  "$artifact_directory/application.tar.gz" \
  "$artifact_directory/service.unit" \
  "$artifact_directory/SHA256SUMS" \
  "$ssh_target:$remote_directory/"

cleanup() {
  ssh "${ssh_options[@]}" "$ssh_target" "rm -rf '$remote_directory'" >/dev/null 2>&1 || true
}
trap cleanup EXIT

ssh "${ssh_options[@]}" "$ssh_target" \
  "bash -s -- '$remote_directory' '$release_id' '$base_url'" \
  < "$repository_root/deployment/staging/remote-deploy.sh"

echo "Staging $target release $release_id deployed successfully."
\t' read -r target release_id base_url < <(node --input-type=module - "$manifest" <<'NODE'
import { readFileSync } from "node:fs";
const [file] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(file, "utf8"));
if (manifest.schemaVersion !== 2) {
  throw new Error("Invalid release manifest schemaVersion");
}
if (manifest.target !== "web" && manifest.target !== "control-plane") {
  throw new Error("Invalid release target");
}
if (!new RegExp(`^${manifest.target}-[0-9a-f]{12}#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
artifact_directory="${1:-$repository_root/release}"

: "${AWOP_STAGING_HOST:?AWOP_STAGING_HOST is required}"
: "${AWOP_STAGING_SSH_KEY_FILE:?AWOP_STAGING_SSH_KEY_FILE is required}"
: "${AWOP_STAGING_KNOWN_HOSTS_FILE:?AWOP_STAGING_KNOWN_HOSTS_FILE is required}"

ssh_user="${AWOP_STAGING_SSH_USER:-ubuntu}"
ssh_port="${AWOP_STAGING_SSH_PORT:-22}"
manifest="$artifact_directory/release-manifest.json"

for file in "$manifest" "$artifact_directory/application.tar.gz" "$artifact_directory/service.unit" "$artifact_directory/SHA256SUMS"; do
  if [[ ! -f "$file" ]]; then
    echo "Missing release artifact: $file" >&2
    exit 1
  fi
done

, "u").test(manifest.releaseId ?? "")) {
  throw new Error("Invalid releaseId");
}
if (manifest.publicBaseUrl !== "https://stg.awop.app") {
  throw new Error("Unexpected staging publicBaseUrl");
}
process.stdout.write(
  [manifest.target, manifest.releaseId, manifest.publicBaseUrl].join("\t") + "\n",
);
NODE
)

remote_directory="/tmp/awop-deploy-${release_id}-${GITHUB_RUN_ID:-manual}-${GITHUB_RUN_ATTEMPT:-1}"
ssh_target="$ssh_user@$AWOP_STAGING_HOST"
ssh_options=(
  -p "$ssh_port"
  -i "$AWOP_STAGING_SSH_KEY_FILE"
  -o IdentitiesOnly=yes
  -o UserKnownHostsFile="$AWOP_STAGING_KNOWN_HOSTS_FILE"
  -o StrictHostKeyChecking=yes
  -o BatchMode=yes
)

ssh "${ssh_options[@]}" "$ssh_target" "mkdir -p '$remote_directory'"

scp -P "$ssh_port" \
  -i "$AWOP_STAGING_SSH_KEY_FILE" \
  -o IdentitiesOnly=yes \
  -o UserKnownHostsFile="$AWOP_STAGING_KNOWN_HOSTS_FILE" \
  -o StrictHostKeyChecking=yes \
  -o BatchMode=yes \
  "$manifest" \
  "$artifact_directory/application.tar.gz" \
  "$artifact_directory/service.unit" \
  "$artifact_directory/SHA256SUMS" \
  "$ssh_target:$remote_directory/"

cleanup() {
  ssh "${ssh_options[@]}" "$ssh_target" "rm -rf '$remote_directory'" >/dev/null 2>&1 || true
}
trap cleanup EXIT

ssh "${ssh_options[@]}" "$ssh_target" \
  "bash -s -- '$remote_directory' '$release_id' '$base_url'" \
  < "$repository_root/deployment/staging/remote-deploy.sh"

echo "Staging $target release $release_id deployed successfully."
