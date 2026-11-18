#!/usr/bin/env bash
set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
required_node_version="$(<"$repository_root/.nvmrc")"
if [[ ! "$required_node_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Invalid required Node.js version in .nvmrc." >&2
  exit 1
fi
local_node_version="$(node --version)"
if [[ "$local_node_version" != "v$required_node_version" ]]; then
  echo "Expected local Node.js v$required_node_version, got $local_node_version." >&2
  exit 1
fi
target="${1:?deployment target is required}"
source_directory="${2:?target source directory is required}"
application_commit="${3:?target commit is required}"
application_repository="${4:?target repository is required}"
application_branch="${5:?target branch is required}"
migration_compatibility="${6:-}"
public_base_url="${7:?public base URL is required}"
workflow_run_id="${8:?workflow run id is required}"
workflow_run_attempt="${9:?workflow run attempt is required}"
runtime_file="${10:?Linux Node.js runtime is required}"
if [[ ! -f "$runtime_file" || -L "$runtime_file" ]]; then
  echo "Linux Node.js runtime is missing or invalid." >&2
  exit 1
fi
runtime_checksum="$(node -e 'const fs = require("node:fs"), crypto = require("node:crypto"); process.stdout.write(crypto.createHash("sha256").update(fs.readFileSync(process.argv[1])).digest("hex"))' "$runtime_file")"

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

node --input-type=module - \
  "$target" "$source_directory" "$application_commit" "$application_repository" \
  "$application_branch" "$migration_compatibility" "$public_base_url" \
  "$workflow_run_id" "$workflow_run_attempt" \
  "$temporary_directory/preflight-manifest.json" <<'NODE'
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [target, sourceDirectory, commit, repository, branch, compatibility, publicBaseUrl,
  workflowRunId, workflowRunAttempt, output] =
  process.argv.slice(2);
const migrationsRoot = join(sourceDirectory, "prisma", "migrations");
const migrations = [];
let schemaChecksum = null;

function prismaSchemaFiles(directory, schemaRoot = directory) {
  const files = [];
  for (const name of readdirSync(directory).sort()) {
    const path = join(directory, name);
    const relativePath = path.slice(schemaRoot.length + 1).split("/").join("/");
    if (relativePath === "migrations" || relativePath.startsWith("migrations/")) continue;

    const stats = lstatSync(path);
    if (stats.isSymbolicLink()) {
      throw new Error("Control Plane Prisma schema tree cannot contain symbolic links.");
    }
    if (stats.isDirectory()) {
      files.push(...prismaSchemaFiles(path, schemaRoot));
    } else if (name.endsWith(".prisma")) {
      if (!stats.isFile()) throw new Error("Control Plane Prisma schema file is invalid.");
      files.push({ path, relativePath });
    }
  }
  return files.sort((left, right) =>
    left.relativePath < right.relativePath ? -1 : left.relativePath > right.relativePath ? 1 : 0,
  );
}

function checksumPrismaSchemaTree(prismaDirectory) {
  const rootStats = lstatSync(prismaDirectory);
  if (!rootStats.isDirectory() || rootStats.isSymbolicLink()) {
    throw new Error("Control Plane Prisma schema directory is invalid.");
  }
  const files = prismaSchemaFiles(prismaDirectory);
  if (!files.some(({ relativePath }) => relativePath === "schema.prisma")) {
    throw new Error("Control Plane root Prisma schema is missing.");
  }
  const checksum = createHash("sha256");
  for (const { path, relativePath } of files) {
    const content = readFileSync(path);
    checksum.update(relativePath);
    checksum.update("\0");
    checksum.update(String(content.byteLength));
    checksum.update("\0");
    checksum.update(content);
    checksum.update("\0");
  }
  return checksum.digest("hex");
}

if (target === "control-plane") {
  const prismaDirectory = join(sourceDirectory, "prisma");
  const schemaPath = join(prismaDirectory, "schema.prisma");
  if (!existsSync(schemaPath) || !existsSync(migrationsRoot)) {
    throw new Error("Control Plane schema or Migration tree is missing.");
  }
  schemaChecksum = checksumPrismaSchemaTree(prismaDirectory);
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
  schemaVersion: 2,
  environment: "production",
  target,
  sourceReleaseId: `${target}-${commit.slice(0, 12)}`,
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

source_release_id="$target-${application_commit:0:12}"
cp -- "$runtime_file" "$temporary_directory/awop-node"
remote_directory="/tmp/awop-preflight-${source_release_id}-${workflow_run_id}-${workflow_run_attempt}"
ssh "${ssh_options[@]}" "$ssh_target" "mkdir -p -- '$remote_directory' && chmod 700 -- '$remote_directory'"
scp -P "$ssh_port" \
  -i "$AWOP_PRODUCTION_SSH_KEY_FILE" \
  -o IdentitiesOnly=yes \
  -o UserKnownHostsFile="$AWOP_PRODUCTION_KNOWN_HOSTS_FILE" \
  -o StrictHostKeyChecking=yes \
  -o BatchMode=yes \
  "$temporary_directory/preflight-manifest.json" \
  "$temporary_directory/awop-node" \
  "$ssh_target:$remote_directory/"

remote_command="bash -s -- '$remote_directory' '$source_release_id' '$public_base_url' '$required_node_version' '$runtime_checksum'"
ssh "${ssh_options[@]}" "$ssh_target" "$remote_command" \
  < "$repository_root/deployment/production/remote-preflight.sh"

echo "Production configuration and Migration preflight passed for source $source_release_id."
