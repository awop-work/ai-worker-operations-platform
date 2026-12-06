#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
required_node_version="$(<"$repository_root/.nvmrc")"
if [[ ! "$required_node_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Invalid required Node.js version in .nvmrc." >&2
  exit 1
fi
target="${1:?deployment target is required}"
if [[ "$target" != "control-plane" ]]; then
  local_node_version="$(node --version)"
  if [[ "$local_node_version" != "v$required_node_version" ]]; then
    echo "Expected local Node.js v$required_node_version, got $local_node_version." >&2
    exit 1
  fi
fi
source_directory="${2:?target source directory is required}"
application_commit="${3:?target commit is required}"
application_repository="${4:?target repository is required}"
application_branch="${5:?target branch is required}"
migration_compatibility="${6:-}"
public_base_url="${7:?public base URL is required}"
workflow_run_id="${8:?workflow run id is required}"
workflow_run_attempt="${9:?workflow run attempt is required}"
runtime_file="${10:?Linux preflight executable is required}"
if [[ ! -f "$runtime_file" || -L "$runtime_file" ]]; then
  echo "Linux preflight executable is missing or invalid." >&2
  exit 1
fi

case "$target" in
  web)
    expected_repository="awop-work/awop-web"
    ;;
  control-plane)
    expected_repository="awop-work/awop-control-plane"
    ;;
  *)
    echo "Unsupported Production preflight target." >&2
    exit 1
    ;;
esac

if [[ "$application_repository" != "$expected_repository" ||
      "$application_branch" != "main" ||
      ! "$application_commit" =~ ^[0-9a-f]{40}$ ||
      "$public_base_url" != "https://awop.app" ||
      ! "$workflow_run_id" =~ ^[1-9][0-9]*$ ||
      ! "$workflow_run_attempt" =~ ^[1-9][0-9]*$ ]]; then
  echo "Invalid Production preflight release identity." >&2
  exit 1
fi
if [[ "$target" == "control-plane" && "$migration_compatibility" != "expand-compatible" ]]; then
  echo "Control Plane preflight requires the declared expand-compatible contract." >&2
  exit 1
fi

: "${AWOP_PRODUCTION_HOST:?AWOP_PRODUCTION_HOST is required}"
: "${AWOP_PRODUCTION_SSH_KEY_FILE:?AWOP_PRODUCTION_SSH_KEY_FILE is required}"
: "${AWOP_PRODUCTION_KNOWN_HOSTS_FILE:?AWOP_PRODUCTION_KNOWN_HOSTS_FILE is required}"
for file in "$AWOP_PRODUCTION_SSH_KEY_FILE" "$AWOP_PRODUCTION_KNOWN_HOSTS_FILE"; do
  if [[ ! -f "$file" ]]; then
    echo "Production SSH configuration file is missing." >&2
    exit 1
  fi
done

temporary_directory="$(mktemp -d)"
remote_directory=""
ssh_user="${AWOP_PRODUCTION_SSH_USER:-ubuntu}"
ssh_port="${AWOP_PRODUCTION_SSH_PORT:-22}"
ssh_target="$ssh_user@$AWOP_PRODUCTION_HOST"
ssh_options=(
  -p "$ssh_port"
  -i "$AWOP_PRODUCTION_SSH_KEY_FILE"
  -o IdentitiesOnly=yes
  -o UserKnownHostsFile="$AWOP_PRODUCTION_KNOWN_HOSTS_FILE"
  -o StrictHostKeyChecking=yes
  -o BatchMode=yes
)

cleanup() {
  if [[ -n "$remote_directory" ]]; then
    ssh "${ssh_options[@]}" "$ssh_target" "rm -rf -- '$remote_directory'" >/dev/null 2>&1 || true
  fi
  rm -rf "$temporary_directory"
}
trap cleanup EXIT

if [[ "$target" == "control-plane" ]]; then
  cp -- "$runtime_file" "$temporary_directory/awop-ops"
  chmod 600 -- "$temporary_directory/awop-ops"
  db_file="${11:?Linux awop-db is required}"
  if [[ ! -f "$db_file" || -L "$db_file" ]]; then
    echo "Linux awop-db is missing or invalid." >&2
    exit 1
  fi
  cp -- "$db_file" "$temporary_directory/awop-db"
  chmod 600 -- "$temporary_directory/awop-db"
  db_checksum="$(shasum -a 256 "$temporary_directory/awop-db")"
  db_checksum="${db_checksum%% *}"
  binding="$("$repository_root/scripts/awop-ops" control-plane-preflight \
    "production" "$source_directory" "$application_commit" "$application_repository" \
    "$application_branch" "$migration_compatibility" "$public_base_url" \
    "$workflow_run_id" "$workflow_run_attempt" "$temporary_directory/preflight-manifest.json" \
    "$temporary_directory/awop-ops")"
  read -r manifest_checksum bound_commit bound_run_id bound_attempt runtime_checksum extra <<< "$binding"
  if [[ ! "$manifest_checksum" =~ ^[0-9a-f]{64}$ || "$bound_commit" != "$application_commit" ||
        "$bound_run_id" != "$workflow_run_id" || "$bound_attempt" != "$workflow_run_attempt" || \
        ! "$runtime_checksum" =~ ^[0-9a-f]{64}$ || -n "${extra:-}" ]]; then
    echo "Invalid Control Plane preflight binding." >&2
    exit 1
  fi
else
cp -- "$runtime_file" "$temporary_directory/awop-node"
runtime_checksum="$(node -e 'const fs = require("node:fs"), crypto = require("node:crypto"); process.stdout.write(crypto.createHash("sha256").update(fs.readFileSync(process.argv[1])).digest("hex"))' "$temporary_directory/awop-node")"
node --input-type=module - \
  "$target" "$application_commit" "$application_repository" "$application_branch" "$public_base_url" \
  "$workflow_run_id" "$workflow_run_attempt" "$temporary_directory/preflight-manifest.json" <<'NODE'
import { writeFileSync } from "node:fs";
const [target, commit, repository, branch, publicBaseUrl, workflowRunId, workflowRunAttempt, output] = process.argv.slice(2);
const manifest = {
  schemaVersion: 2,
  environment: "production",
  target,
  sourceReleaseId: `${target}-${commit.slice(0, 12)}`,
  publicBaseUrl,
  application: { repository, branch, commit },
  workflowRunId,
  workflowRunAttempt,
  schemaChecksum: null,
  migrations: [],
};
writeFileSync(output, `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
NODE
fi

source_release_id="$target-${application_commit:0:12}"
remote_directory="/tmp/awop-preflight-${source_release_id}-${workflow_run_id}-${workflow_run_attempt}"
ssh "${ssh_options[@]}" "$ssh_target" "mkdir -p -- '$remote_directory' && chmod 700 -- '$remote_directory'"
transfer_files=("$temporary_directory/preflight-manifest.json")
if [[ "$target" == "control-plane" ]]; then
  transfer_files+=("$temporary_directory/awop-ops" "$temporary_directory/awop-db")
else
  transfer_files+=("$temporary_directory/awop-node")
fi
scp -P "$ssh_port" \
  -i "$AWOP_PRODUCTION_SSH_KEY_FILE" \
  -o IdentitiesOnly=yes \
  -o UserKnownHostsFile="$AWOP_PRODUCTION_KNOWN_HOSTS_FILE" \
  -o StrictHostKeyChecking=yes \
  -o BatchMode=yes \
  "${transfer_files[@]}" \
  "$ssh_target:$remote_directory/"

remote_command="bash -s -- '$remote_directory' '$source_release_id' '$public_base_url' '$required_node_version' '$runtime_checksum'"
if [[ "$target" == "control-plane" ]]; then
  remote_command+=" '$manifest_checksum' '$bound_commit' '$bound_run_id' '$bound_attempt' '$db_checksum'"
fi
ssh "${ssh_options[@]}" "$ssh_target" "$remote_command" \
  < "$repository_root/deployment/production/remote-preflight.sh"

echo "Production configuration and Migration preflight passed for source $source_release_id."
