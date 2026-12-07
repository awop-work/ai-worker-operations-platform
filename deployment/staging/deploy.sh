#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
required_node_version="$(<"$repository_root/.nvmrc")"
if [[ ! "$required_node_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Invalid required Node.js version in .nvmrc." >&2
  exit 1
fi
if [[ "${DEPLOY_TARGET:-}" != "control-plane" ]]; then
  local_node_version="$(node --version)"
  if [[ "$local_node_version" != "v$required_node_version" ]]; then
    echo "Expected local Node.js v$required_node_version, got $local_node_version." >&2
    exit 1
  fi
fi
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
if [[ "${DEPLOY_TARGET:-}" == "control-plane" ]]; then
  deploy_values="$("$repository_root/scripts/awop-ops" validate-control-plane-deploy staging "$artifact_directory")"
  IFS=$'\t' read -r target release_id source_release_id base_url release_runtime <<< "$deploy_values"
else
if [[ ! -f "$artifact_directory/awop-node" || -L "$artifact_directory/awop-node" ]]; then
  echo "Linux Node.js runtime must be a regular file." >&2
  exit 1
fi
runtime_checksum="$(node -e 'const fs = require("node:fs"), crypto = require("node:crypto"); process.stdout.write(crypto.createHash("sha256").update(fs.readFileSync(process.argv[1])).digest("hex"))' "$artifact_directory/awop-node")"

manifest_values="$(node --input-type=module - "$manifest" "$artifact_directory/application.tar.gz" "$artifact_directory/service.unit" <<'NODE'
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const [file, archivePath, serviceUnitPath] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(file, "utf8"));

if (manifest.schemaVersion !== 3) {
  throw new Error("Invalid release manifest schemaVersion");
}
if (manifest.target !== "web" && manifest.target !== "control-plane") {
  throw new Error("Invalid release target");
}
if (!/^[0-9a-f]{40}$/u.test(manifest.application?.commit ?? "")) {
  throw new Error("Invalid application commit");
}

const hash = createHash("sha256");
for (const [name, path] of [
  ["application.tar.gz", archivePath],
  ["service.unit", serviceUnitPath],
]) {
  const content = readFileSync(path);
  hash.update(name);
  hash.update("\0");
  hash.update(String(content.byteLength));
  hash.update("\0");
  hash.update(content);
  hash.update("\0");
}
const artifactDigest = hash.digest("hex");
if (manifest.artifactDigest !== artifactDigest) {
  throw new Error("Artifact digest mismatch");
}
const sourceReleaseId = `${manifest.target}-${manifest.application.commit.slice(0, 12)}`;
if (manifest.sourceReleaseId !== sourceReleaseId) {
  throw new Error("Invalid sourceReleaseId");
}
const expectedReleaseId = `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`;
if (manifest.releaseId !== expectedReleaseId) {
  throw new Error("Invalid releaseId");
}
if (manifest.publicBaseUrl !== "https://stg.awop.app") {
  throw new Error("Unexpected staging publicBaseUrl");
}

process.stdout.write(
  [manifest.target, manifest.releaseId, manifest.sourceReleaseId, manifest.publicBaseUrl, manifest.runtime ?? "node"].join("\t"),
);
NODE
)"

IFS=$'\t' read -r target release_id source_release_id base_url release_runtime <<< "$manifest_values"

fi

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

cleanup() {
  ssh "${ssh_options[@]}" "$ssh_target" "rm -rf '$remote_directory'" >/dev/null 2>&1 || true
}
trap cleanup EXIT

ssh "${ssh_options[@]}" "$ssh_target" "mkdir -p '$remote_directory'"

transfer_files=(
  "$manifest"
  "$artifact_directory/application.tar.gz"
  "$artifact_directory/service.unit"
  "$artifact_directory/SHA256SUMS"
)
if [[ "$release_runtime" == "rust" ]]; then
  deploy_ops="${AWOP_RUST_DEPLOY_OPS:?Rust Control Plane deploy requires the Linux awop-ops binary}"
  if [[ "${deploy_ops##*/}" != awop-ops || ! -f "$deploy_ops" || -L "$deploy_ops" ]]; then
    echo "Invalid Rust Control Plane deploy verifier." >&2
    exit 1
  fi
  ops_checksum="$(sha256sum -- "$deploy_ops")"
  ops_checksum="${ops_checksum%% *}"
  runtime_checksum="$ops_checksum"
  transfer_files+=("$deploy_ops")
else
  transfer_files+=("$artifact_directory/awop-node")
fi

scp -P "$ssh_port" \
  -i "$AWOP_STAGING_SSH_KEY_FILE" \
  -o IdentitiesOnly=yes \
  -o UserKnownHostsFile="$AWOP_STAGING_KNOWN_HOSTS_FILE" \
  -o StrictHostKeyChecking=yes \
  -o BatchMode=yes \
  "${transfer_files[@]}" \
  "$ssh_target:$remote_directory/"

remote_command="bash -s -- '$remote_directory' '$release_id' '$base_url' '$required_node_version' '$runtime_checksum'"
deploy_phase=""
if [[ "${AWOP_STAGING_G1_BOOTSTRAP:-false}" == true ]]; then
  deploy_phase="g1-a"
fi
if [[ "$release_runtime" == "rust" ]]; then
  remote_command+=" '$deploy_phase' '$ops_checksum'"
  deployment_output="$(
    ssh "${ssh_options[@]}" "$ssh_target" "$remote_command" \
      < "$repository_root/deployment/staging/remote-deploy.sh"
  )"
  printf '%s\n' "$deployment_output" | sed '/^AWOP_ACCEPTED_RELEASE /d'
  printf '%s\n' "$deployment_output" |
    "$repository_root/scripts/awop-ops" accept-staging-receipt "$release_id" "$manifest" "$artifact_directory/accepted-release.json"
else
  if [[ -n "$deploy_phase" ]]; then remote_command+=" '$deploy_phase'"; fi
  ssh "${ssh_options[@]}" "$ssh_target" "$remote_command" \
    < "$repository_root/deployment/staging/remote-deploy.sh"
fi

echo "Staging $target release $release_id deployed successfully."
