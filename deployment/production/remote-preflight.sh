#!/usr/bin/env bash
set -euo pipefail

preflight_directory="${1:?preflight directory is required}"
source_release_id="${2:?source release id is required}"
public_base_url="${3:?public base URL is required}"
required_node_version="${4:?required Node.js version is required}"
if [[ ! "$required_node_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Invalid required Node.js version." >&2
  exit 1
fi
runtime_checksum="${5:?Node.js runtime checksum is required}"
if [[ ! "$runtime_checksum" =~ ^[0-9a-f]{64}$ ]]; then
  echo "Invalid Node.js runtime checksum." >&2
  exit 1
fi
bootstrap_node="$preflight_directory/awop-node"
if [[ ! -f "$bootstrap_node" || -L "$bootstrap_node" ]]; then
  echo "Node.js runtime is missing or invalid." >&2
  exit 1
fi
actual_checksum="$(sha256sum -- "$bootstrap_node")"
if [[ "${actual_checksum%% *}" != "$runtime_checksum" ]]; then
  echo "Node.js runtime checksum mismatch." >&2
  exit 1
fi
chmod 711 -- "$preflight_directory"
chmod 755 -- "$bootstrap_node"
node_version="$("$bootstrap_node" --version)"
if [[ "$node_version" != "v$required_node_version" ]]; then
  echo "Expected Node.js v$required_node_version, got $node_version." >&2
  exit 1
fi
manifest="$preflight_directory/preflight-manifest.json"
if [[ ! -f "$manifest" || -L "$manifest" ]]; then
  echo "Preflight manifest is missing or invalid." >&2
  exit 1
fi
chmod 600 -- "$manifest"

case "$source_release_id" in
  control-plane-*)
    manifest_checksum="${6:?Control Plane manifest checksum is required}"
    application_commit="${7:?Control Plane commit is required}"
    workflow_run_id="${8:?Control Plane run id is required}"
    workflow_run_attempt="${9:?Control Plane attempt is required}"
    if [[ $# != 9 || ! "$manifest_checksum" =~ ^[0-9a-f]{64}$ ||
          ! "$application_commit" =~ ^[0-9a-f]{40}$ ||
          ! "$workflow_run_id" =~ ^[1-9][0-9]*$ || ! "$workflow_run_attempt" =~ ^[1-9][0-9]*$ ||
          "$source_release_id" != "control-plane-${application_commit:0:12}" ]]; then
      echo "Invalid Control Plane preflight binding." >&2
      exit 1
    fi
    actual_manifest_checksum="$(sha256sum -- "$manifest")"
    if [[ "${actual_manifest_checksum%% *}" != "$manifest_checksum" ]]; then
      echo "Control Plane preflight manifest checksum mismatch." >&2
      exit 1
    fi
    target="control-plane"
    migration_compatibility="expand-compatible"
    ;;
  web-*)
    if [[ $# != 5 ]]; then echo "Invalid Web preflight arguments." >&2; exit 1; fi
    manifest_values="$("$bootstrap_node" --input-type=module - "$manifest" 2>/dev/null <<'NODE'
import { readFileSync } from "node:fs";

const [manifestPath] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const repositories = {
  web: "awop-work/awop-web",
  "control-plane": "awop-work/awop-control-plane",
};
if (manifest.schemaVersion !== 2 || manifest.environment !== "production") {
  throw new Error("Invalid preflight manifest.");
}
if (!Object.hasOwn(repositories, manifest.target)) throw new Error("Invalid preflight target.");
if (manifest.application?.repository !== repositories[manifest.target]) {
  throw new Error("Invalid preflight repository.");
}
if (manifest.application?.branch !== "main" || !/^[0-9a-f]{40}$/u.test(manifest.application?.commit ?? "")) {
  throw new Error("Invalid preflight application identity.");
}
if (!/^[1-9][0-9]*$/u.test(manifest.workflowRunId ?? "") ||
    !/^[1-9][0-9]*$/u.test(manifest.workflowRunAttempt ?? "")) {
  throw new Error("Invalid preflight attempt identity.");
}
if (manifest.sourceReleaseId !== `${manifest.target}-${manifest.application.commit.slice(0, 12)}`) {
  throw new Error("Preflight source release identity mismatch.");
}
if (manifest.publicBaseUrl !== "https://awop.app") throw new Error("Invalid Production URL.");
if (!Array.isArray(manifest.migrations)) throw new Error("Invalid preflight Migration list.");
if (manifest.target !== "web" || manifest.migrations.length !== 0 || manifest.schemaChecksum !== null) {
  throw new Error("Web preflight unexpectedly contains Migration data.");
}
console.log(manifest.target);
console.log(manifest.application.commit);
console.log(manifest.migrationCompatibility ?? "not-applicable");
console.log(manifest.workflowRunId);
console.log(manifest.workflowRunAttempt);
NODE
)" || {
  echo "Production preflight release manifest is invalid." >&2
  exit 1
}
manifest_values_array=()
while IFS= read -r value; do manifest_values_array+=("$value"); done <<< "$manifest_values"
target="${manifest_values_array[0]}"
application_commit="${manifest_values_array[1]}"
migration_compatibility="${manifest_values_array[2]}"
workflow_run_id="${manifest_values_array[3]}"
workflow_run_attempt="${manifest_values_array[4]}"
    ;;
  *) echo "Invalid preflight source release id." >&2; exit 1 ;;
esac

if [[ "$source_release_id" != "$target-${application_commit:0:12}" || "$public_base_url" != "https://awop.app" ]]; then
  echo "Production preflight release identity does not match." >&2
  exit 1
fi

path_prefix=""
if [[ "${AWOP_DEPLOY_TEST_MODE:-}" == "true" ]]; then
  path_prefix="${DEPLOY_TEST_ROOT:?}"
fi
host_path() {
  printf '%s%s' "$path_prefix" "$1"
}
run_database_query() {
  local query="$1"
  sudo -u awop-control-plane "$bootstrap_node" --input-type=module - "$database_url_file" "$query" <<'NODE'
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const [databaseUrlFile, query] = process.argv.slice(2);
const url = new URL(readFileSync(databaseUrlFile, "utf8").trim());
if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") throw new Error("Invalid database URL.");
const schema = url.searchParams.get("schema") ?? "public";
if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(schema)) throw new Error("Invalid database schema.");
const env = {
  ...process.env,
  PGHOST: url.hostname.replace(/^\[|\]$/gu, ""),
  PGPORT: url.port || "5432",
  PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
  PGOPTIONS: `-c search_path=${schema}`,
};
const sslMode = url.searchParams.get("sslmode");
if (sslMode !== null) env.PGSSLMODE = sslMode;
for (const [parameter, variable] of [
  ["sslrootcert", "PGSSLROOTCERT"],
  ["sslcert", "PGSSLCERT"],
  ["sslkey", "PGSSLKEY"],
]) {
  const value = url.searchParams.get(parameter);
  if (value !== null) env[variable] = value;
}
const result = spawnSync("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", query], {
  env,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
});
if (result.error || result.status !== 0) process.exit(1);
process.stdout.write(result.stdout.trim());
NODE
}

if ! sudo -n true; then
  echo "Passwordless sudo is required for the deployment user." >&2
  exit 1
fi
if ! command -v caddy >/dev/null 2>&1; then
  echo "Caddy is required on the production host." >&2
  exit 1
fi

case "$target" in
  web)
    service_user="awop-web"
    link_path="$(host_path /opt/awop/web)"
    env_file="$(host_path /etc/awop/web.env)"
    ;;
  control-plane)
    service_user="awop-control-plane"
    link_path="$(host_path /opt/awop/control-plane)"
    env_file="$(host_path /etc/awop/control-plane.env)"
    ;;
esac
secrets_directory="$(host_path /etc/awop/secrets)"
database_url_file="$secrets_directory/database-url"
record_file="$(host_path "/var/lib/awop/deployments/$source_release_id.attempt-$workflow_run_id-$workflow_run_attempt.json")"
current_release="$(readlink -f "$link_path" 2>/dev/null || true)"
previous_release_id="${current_release##*/}"
pre_migration_status="not-applicable"
pending_migrations_json='[]'
post_migration_status="not-checked"
applied_migrations_json='{"status":"unknown","names":[]}'
deployment_status="in_progress"
current_stage="configuration"
stage_results=("release-identity:succeeded" "build:not-started")
record_temp="$(mktemp)"

record_release() {
  local stages
  stages="$(printf '%s\n' "${stage_results[@]}")"
  DEPLOYMENT_STATUS="$deployment_status" \
    CURRENT_STAGE="$current_stage" \
    PRE_MIGRATION_STATUS="$pre_migration_status" \
    PENDING_MIGRATIONS_JSON="$pending_migrations_json" \
    POST_MIGRATION_STATUS="$post_migration_status" \
    APPLIED_MIGRATIONS_JSON="$applied_migrations_json" \
    MIGRATION_COMPATIBILITY="$migration_compatibility" \
    PREVIOUS_RELEASE_ID="$previous_release_id" \
    STAGE_RESULTS="$stages" \
    "$bootstrap_node" --input-type=module - "$manifest" <<'NODE' > "$record_temp"
import { readFileSync } from "node:fs";

const [manifestPath] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const stages = Object.fromEntries(
  (process.env.STAGE_RESULTS ?? "")
    .split("\n")
    .filter(Boolean)
    .map((entry) => {
      const separator = entry.indexOf(":");
      return [entry.slice(0, separator), entry.slice(separator + 1)];
    }),
);
const controlPlane = manifest.target === "control-plane";
const record = {
  schemaVersion: 1,
  environment: "production",
  status: process.env.DEPLOYMENT_STATUS,
  currentStage: process.env.CURRENT_STAGE,
  sourceReleaseId: manifest.sourceReleaseId,
  target: manifest.target,
  application: manifest.application,
  workflowRunId: manifest.workflowRunId,
  workflowRunAttempt: manifest.workflowRunAttempt,
  previousReleaseId: process.env.PREVIOUS_RELEASE_ID || null,
  build: { status: "not-started", workflowRunId: manifest.workflowRunId ?? null },
  migration: {
    compatibility: {
      declaration: controlPlane ? process.env.MIGRATION_COMPATIBILITY : "not-applicable",
      verification: { status: controlPlane ? "unverified" : "not-applicable", evidence: [] },
    },
    preMigrationStatus: process.env.PRE_MIGRATION_STATUS,
    postMigrationStatus: process.env.POST_MIGRATION_STATUS,
    pendingMigrations: JSON.parse(process.env.PENDING_MIGRATIONS_JSON ?? "[]"),
    ...(controlPlane ? { sourceMigrations: manifest.migrations } : {}),
    appliedMigrations: JSON.parse(process.env.APPLIED_MIGRATIONS_JSON ?? '{"status":"unknown","names":[]}'),
    ...(controlPlane
      ? {
          previousReleaseId: process.env.PREVIOUS_RELEASE_ID || null,
          priorAndTargetReleaseCompatible: null,
          newSchemaDependencySwitch: "when a pending forward Migration is applied, before the target application is switched",
          oldSchemaRemovalCondition:
            "after the old application and runners no longer write to the target schema and reads and writes have switched",
        }
      : {}),
  },
  stages,
  recordedAt: new Date().toISOString(),
};
process.stdout.write(`${JSON.stringify(record, null, 2)}\n`);
NODE
  sudo install -d -o root -g root -m 0755 "$(dirname "$record_file")"
  sudo install -o root -g root -m 0644 "$record_temp" "$record_file"
}

record_stage() {
  stage_results+=("$1:$2")
  record_release
}

finish_record() {
  local exit_status=$?
  trap - EXIT
  if [[ "$exit_status" -eq 0 ]]; then
    deployment_status="preflight-succeeded"
    current_stage="preflight-complete"
  else
    deployment_status="failed"
    stage_results+=("$current_stage:failed")
  fi
  if ! record_release >/dev/null 2>&1; then
    echo "Failed to update the Production preflight record." >&2
  fi
  rm -f "$record_temp"
  if [[ "$exit_status" -eq 0 ]]; then
    echo "Production configuration and Migration preflight passed for $source_release_id."
  fi
  exit "$exit_status"
}

sudo install -d -o root -g root -m 0755 "$(dirname "$record_file")"
record_release
trap finish_record EXIT

if ! getent passwd "$service_user" >/dev/null; then
  echo "Production service user is missing." >&2
  exit 1
fi
if ! sudo -u "$service_user" test -r "$env_file"; then
  echo "Missing or unreadable production configuration." >&2
  exit 1
fi
stage_results+=("configuration:succeeded")
record_release

if [[ "$target" == "control-plane" ]]; then
  if ! psql --version | grep -Eq '^psql \(PostgreSQL\) 16\.'; then
    echo "PostgreSQL client major 16 is required." >&2
    exit 1
  fi

  secret_files=(
    "$database_url_file"
    "$secrets_directory/application-session-hmac.json"
    "$secrets_directory/oauth-state-hmac.json"
    "$secrets_directory/runner-device-hmac.json"
    "$secrets_directory/confirmation-code-hmac.json"
    "$secrets_directory/backup-encryption-key.json"
    "$secrets_directory/github-oauth-client-id"
    "$secrets_directory/github-oauth-client-secret"
  )
  for file in "${secret_files[@]}"; do
    if ! sudo -u awop-control-plane test -r "$file"; then
      echo "Missing or unreadable Production secret." >&2
      exit 1
    fi
    if [[ "$(sudo stat -c '%U:%G:%a' "$file")" != "awop-control-plane:awop-control-plane:600" ]]; then
      echo "Production secret ownership or mode is invalid." >&2
      exit 1
    fi
  done
  if [[ "$(sudo stat -c '%U:%G:%a' "$secrets_directory")" != "awop-control-plane:awop-control-plane:700" ]]; then
    echo "Production secret directory ownership or mode is invalid." >&2
    exit 1
  fi
  sudo -u awop-control-plane grep -Fxq 'APP_BASE_URL=https://awop.app' "$env_file"
  sudo -u awop-control-plane grep -Fxq 'AWOP_AUTH_HMAC_ENVIRONMENT=production' "$env_file"
  sudo -u awop-control-plane grep -Fxq "CREDENTIALS_DIRECTORY=$secrets_directory" "$env_file"
  sudo -u awop-control-plane grep -Fxq 'AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL=github-oauth-client-id' "$env_file"
  sudo -u awop-control-plane grep -Fxq 'AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL=github-oauth-client-secret' "$env_file"
  safety_worker_settings=(
    'AWOP_LIVENESS_CONCURRENCY=2'
    'AWOP_LIVENESS_BATCH_SIZE=50'
    'AWOP_CANCEL_CONCURRENCY=2'
    'AWOP_CANCEL_BATCH_SIZE=10'
    'AWOP_RESULT_CONCURRENCY=2'
    'AWOP_RESULT_BATCH_SIZE=20'
    'AWOP_SAFETY_POLL_INTERVAL_MS=100'
  )
  for setting in "${safety_worker_settings[@]}"; do
    if ! sudo -u awop-control-plane grep -Fxq "$setting" "$env_file"; then
      echo "Production Safety Worker configuration is missing or drifted: ${setting%%=*}." >&2
      exit 1
    fi
  done

  current_stage="migration-preflight"
  migration_table_query="SELECT to_regclass(current_schema() || '._prisma_migrations') IS NOT NULL;"
  migration_rows_query="SELECT migration_name || '|' || checksum || '|' || CASE WHEN rolled_back_at IS NOT NULL THEN 'rolled-back' WHEN finished_at IS NOT NULL THEN 'applied' ELSE 'incomplete' END FROM \"_prisma_migrations\" WHERE migration_name IS NOT NULL ORDER BY migration_name, started_at;"
  if ! migration_table_exists="$(run_database_query "$migration_table_query" 2>/dev/null)"; then
    echo "Control Plane Migration status could not be read safely." >&2
    exit 1
  fi
  if [[ "$migration_table_exists" == "t" ]]; then
    if ! migration_rows="$(run_database_query "$migration_rows_query" 2>/dev/null)"; then
      echo "Control Plane Migration status could not be read safely." >&2
      exit 1
    fi
  elif [[ "$migration_table_exists" == "f" ]]; then
    migration_rows=""
  else
    echo "Control Plane Migration status returned an unexpected result." >&2
    exit 1
  fi

  migration_state_file="$(mktemp)"
  if MIGRATION_ROWS="$migration_rows" "$bootstrap_node" --input-type=module - "$manifest" > "$migration_state_file" 2>/dev/null <<'NODE'
import { readFileSync } from "node:fs";

const [manifestPath] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const source = new Map(manifest.migrations.map(({ name, checksum }) => [name, checksum]));
const applied = new Set();
for (const line of (process.env.MIGRATION_ROWS ?? "").split("\n").filter(Boolean)) {
  const [name, checksum, status] = line.split("|");
  if (!/^[A-Za-z0-9_-]+$/u.test(name ?? "") || !/^[0-9a-f]{64}$/u.test(checksum ?? "")) {
    throw new Error("Invalid Migration status row.");
  }
  if (status === "rolled-back") continue;
  if (status !== "applied") throw new Error("Failed Migration is present.");
  const sourceChecksum = source.get(name);
  if (sourceChecksum === undefined || sourceChecksum !== checksum || applied.has(name)) {
    throw new Error("Migration history does not match the target tree.");
  }
  applied.add(name);
}
const pending = [...source.keys()].filter((name) => !applied.has(name));
const status = manifest.migrations.length === pending.length
  ? "empty"
  : pending.length === 0
    ? "up-to-date"
    : "pending-forward-migrations";
process.stdout.write(JSON.stringify({ status, pending }));
NODE
  then
    migration_state="$(cat "$migration_state_file")"
    rm -f "$migration_state_file"
  else
    rm -f "$migration_state_file"
    echo "Control Plane Migration status does not match the target tree." >&2
    exit 1
  fi
  pre_migration_status="$("$bootstrap_node" --input-type=module -e 'process.stdout.write(JSON.parse(process.argv[1]).status)' "$migration_state")"
  pending_migrations_json="$("$bootstrap_node" --input-type=module -e 'process.stdout.write(JSON.stringify(JSON.parse(process.argv[1]).pending))' "$migration_state")"
  record_stage "migration-preflight" "succeeded"
else
  record_stage "migration-preflight" "not-applicable"
fi

deployment_status="preflight-succeeded"
current_stage="preflight-complete"
record_release
trap - EXIT
rm -f "$record_temp"
echo "Production configuration and Migration preflight passed for $source_release_id."
exit 0
