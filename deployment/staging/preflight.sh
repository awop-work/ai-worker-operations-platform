#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
target="${1:?deployment target is required}"
source_directory="${2:?target source directory is required}"
application_commit="${3:?target commit is required}"
application_repository="${4:?target repository is required}"
application_branch="${5:?target branch is required}"
migration_compatibility="${6:-}"
public_base_url="${7:?public base URL is required}"
workflow_run_id="${8:?workflow run id is required}"
workflow_run_attempt="${9:?workflow run attempt is required}"

case "$target" in
  web)
    expected_repository="awop-work/awop-web"
    ;;
  control-plane)
    expected_repository="awop-work/awop-control-plane"
    ;;
  *)
    echo "Unsupported Staging preflight target." >&2
    exit 1
    ;;
esac

if [[ "$application_repository" != "$expected_repository" ||
      "$application_branch" != "develop" ||
      ! "$application_commit" =~ ^[0-9a-f]{40}$ ||
      "$public_base_url" != "https://stg.awop.app" ||
      ! "$workflow_run_id" =~ ^[1-9][0-9]*$ ||
      ! "$workflow_run_attempt" =~ ^[1-9][0-9]*$ ]]; then
  echo "Invalid Staging preflight release identity." >&2
  exit 1
fi
if [[ "$target" == "control-plane" && "$migration_compatibility" != "expand-compatible" ]]; then
  echo "Control Plane preflight requires the declared expand-compatible contract." >&2
  exit 1
fi

: "${AWOP_STAGING_HOST:?AWOP_STAGING_HOST is required}"
: "${AWOP_STAGING_SSH_KEY_FILE:?AWOP_STAGING_SSH_KEY_FILE is required}"
: "${AWOP_STAGING_KNOWN_HOSTS_FILE:?AWOP_STAGING_KNOWN_HOSTS_FILE is required}"
for file in "$AWOP_STAGING_SSH_KEY_FILE" "$AWOP_STAGING_KNOWN_HOSTS_FILE"; do
  if [[ ! -f "$file" ]]; then
    echo "Staging SSH configuration file is missing." >&2
    exit 1
  fi
done

temporary_directory="$(mktemp -d)"
remote_directory=""
ssh_user="${AWOP_STAGING_SSH_USER:-ubuntu}"
ssh_port="${AWOP_STAGING_SSH_PORT:-22}"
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
  if [[ -n "$remote_directory" ]]; then
    ssh "${ssh_options[@]}" "$ssh_target" "rm -rf -- '$remote_directory'" >/dev/null 2>&1 || true
  fi
  rm -rf "$temporary_directory"
}
trap cleanup EXIT

node --input-type=module - \
  "$target" "$source_directory" "$application_commit" "$application_repository" \
  "$application_branch" "$migration_compatibility" "$public_base_url" \
  "$workflow_run_id" "$workflow_run_attempt" \
  "$temporary_directory/preflight-manifest.json" <<'NODE'
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [target, sourceDirectory, commit, repository, branch, compatibility, publicBaseUrl,
  workflowRunId, workflowRunAttempt, output] =
  process.argv.slice(2);
const migrationsRoot = join(sourceDirectory, "prisma", "migrations");
const migrations = [];
let schemaChecksum = null;

if (target === "control-plane") {
  const schemaPath = join(sourceDirectory, "prisma", "schema.prisma");
  if (!existsSync(schemaPath) || !existsSync(migrationsRoot)) {
    throw new Error("Control Plane schema or Migration tree is missing.");
  }
  schemaChecksum = createHash("sha256").update(readFileSync(schemaPath)).digest("hex");
  const directories = readdirSync(migrationsRoot)
    .filter((name) => statSync(join(migrationsRoot, name)).isDirectory())
    .sort();
  if (directories.length === 0) throw new Error("Control Plane Migration tree is empty.");
  for (const name of directories) {
    const migrationPath = join(migrationsRoot, name, "migration.sql");
    if (!/^[A-Za-z0-9_-]+$/u.test(name) || !existsSync(migrationPath)) {
      throw new Error("Control Plane Migration tree is invalid.");
    }
    migrations.push({
      name,
      checksum: createHash("sha256").update(readFileSync(migrationPath)).digest("hex"),
    });
  }
}

const manifest = {
  schemaVersion: 1,
  environment: "staging",
  target,
  releaseId: `${target}-${commit.slice(0, 12)}`,
  publicBaseUrl,
  application: { repository, branch, commit },
  workflowRunId,
  workflowRunAttempt,
  ...(target === "control-plane" ? { migrationCompatibility: compatibility } : {}),
  schemaChecksum,
  migrations,
};
writeFileSync(output, `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
NODE

release_id="$target-${application_commit:0:12}"
remote_directory="/tmp/awop-preflight-${release_id}-${workflow_run_id}-${workflow_run_attempt}"
ssh "${ssh_options[@]}" "$ssh_target" "mkdir -p -- '$remote_directory' && chmod 700 -- '$remote_directory'"
scp -P "$ssh_port" \
  -i "$AWOP_STAGING_SSH_KEY_FILE" \
  -o IdentitiesOnly=yes \
  -o UserKnownHostsFile="$AWOP_STAGING_KNOWN_HOSTS_FILE" \
  -o StrictHostKeyChecking=yes \
  -o BatchMode=yes \
  "$temporary_directory/preflight-manifest.json" \
  "$ssh_target:$remote_directory/"

remote_command="bash -s -- '$remote_directory' '$release_id' '$public_base_url'"
ssh "${ssh_options[@]}" "$ssh_target" "$remote_command" \
  < "$repository_root/deployment/staging/remote-preflight.sh"

echo "Staging configuration and Migration preflight passed for $release_id."
