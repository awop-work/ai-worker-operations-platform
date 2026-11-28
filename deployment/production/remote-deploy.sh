#!/usr/bin/env bash
set -euo pipefail

incoming_directory="${1:?incoming directory is required}"
release_id="${2:?release id is required}"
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
bootstrap_node="$incoming_directory/awop-node"
if [[ ! -f "$bootstrap_node" || -L "$bootstrap_node" ]]; then
  echo "Node.js runtime is missing or invalid." >&2
  exit 1
fi
actual_checksum="$(sha256sum -- "$bootstrap_node")"
if [[ "${actual_checksum%% *}" != "$runtime_checksum" ]]; then
  echo "Node.js runtime checksum mismatch." >&2
  exit 1
fi
chmod 711 -- "$incoming_directory"
chmod 755 -- "$bootstrap_node"
node_version="$("$bootstrap_node" --version)"
if [[ "$node_version" != "v$required_node_version" ]]; then
  echo "Expected Node.js v$required_node_version, got $node_version." >&2
  exit 1
fi
manifest="$incoming_directory/release-manifest.json"

cd "$incoming_directory"
sha256sum -c SHA256SUMS

manifest_values=()
while IFS= read -r value; do manifest_values+=("$value"); done < <("$bootstrap_node" --input-type=module - "$incoming_directory/release-manifest.json" "$incoming_directory/application.tar.gz" "$incoming_directory/service.unit" <<'NODE'
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const [file, archivePath, serviceUnitPath] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(file, "utf8"));
if (manifest.schemaVersion !== 3) throw new Error("Invalid release manifest schemaVersion");
if (manifest.target !== "web" && manifest.target !== "control-plane") {
  throw new Error("Invalid release target");
}
if (!/^[0-9a-f]{40}$/u.test(manifest.application?.commit ?? "")) {
  throw new Error("Invalid application commit");
}
if (manifest.publicBaseUrl !== "https://awop.app") {
  throw new Error("Unexpected production publicBaseUrl");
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
if (manifest.artifactDigest !== artifactDigest) throw new Error("Artifact digest mismatch");
const sourceReleaseId = `${manifest.target}-${manifest.application.commit.slice(0, 12)}`;
if (manifest.sourceReleaseId !== sourceReleaseId) throw new Error("Source release identity mismatch");
if (manifest.releaseId !== `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`) {
  throw new Error("Release identity mismatch");
}
if (
  manifest.target === "control-plane" &&
  manifest.migrationCompatibility !== "expand-compatible"
) {
  throw new Error("Control Plane production deploy requires expand-compatible migration contract");
}
if (!/^[1-9][0-9]*$/u.test(manifest.workflowRunId ?? "") ||
    !/^[1-9][0-9]*$/u.test(manifest.workflowRunAttempt ?? "")) {
  throw new Error("Invalid deployment attempt identity");
}
const runtime = manifest.runtime === undefined ? "node" : manifest.runtime;
if (runtime !== "node" && (runtime !== "rust" || manifest.target !== "control-plane")) {
  throw new Error("Invalid release runtime");
}
if (runtime === "rust") {
  if (manifest.environment !== "production" ||
      manifest.application.repository !== "awop-work/awop-control-plane" ||
      manifest.application.branch !== "main") {
    throw new Error("Invalid Rust Production source");
  }
  const origin = manifest.stagingRelease;
  if (origin === undefined) {
    if (manifest.builtFromCommit !== manifest.application.commit) {
      throw new Error("Missing Rust Production build provenance");
    }
  } else {
    const commit = origin?.commit ?? manifest.application.commit;
    if (manifest.builtFromCommit !== undefined || !/^[0-9a-f]{40}$/u.test(commit) ||
        origin?.releaseId !== `control-plane-${commit.slice(0, 12)}-${artifactDigest.slice(0, 16)}` ||
        !/^[1-9][0-9]*$/u.test(origin.workflowRunId ?? "") ||
        !/^[1-9][0-9]*$/u.test(origin.workflowRunAttempt ?? "")) {
      throw new Error("Invalid Rust release provenance");
    }
  }
}
console.log(manifest.target);
console.log(manifest.application.commit);
console.log(manifest.migrationCompatibility ?? "not-applicable");
console.log(manifest.workflowRunId);
console.log(manifest.workflowRunAttempt);
console.log(manifest.sourceReleaseId);
console.log(manifest.artifactDigest);
console.log(runtime);
NODE
)

target="${manifest_values[0]}"
application_commit="${manifest_values[1]}"
migration_compatibility="${manifest_values[2]}"
workflow_run_id="${manifest_values[3]}"
workflow_run_attempt="${manifest_values[4]}"
source_release_id="${manifest_values[5]}"
artifact_digest="${manifest_values[6]}"
release_runtime="${manifest_values[7]}"

path_prefix=""
if [[ "${AWOP_DEPLOY_TEST_MODE:-}" == "true" ]]; then
  path_prefix="${DEPLOY_TEST_ROOT:?}"
fi
host_path() {
  printf '%s%s' "$path_prefix" "$1"
}

if [[ "$release_id" != "$source_release_id-${artifact_digest:0:16}" ]]; then
  echo "Release id does not match manifest." >&2
  exit 1
fi
if [[ "$public_base_url" != "https://awop.app" ]]; then
  echo "Unexpected production public base URL." >&2
  exit 1
fi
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
    service_group="awop-web"
    service_name="awop-web.service"
    link_path="$(host_path /opt/awop/web)"
    env_file="$(host_path /etc/awop/web.env)"
    local_health="http://127.0.0.1:3000/"
    public_health="$public_base_url/"
    ;;
  control-plane)
    service_user="awop-control-plane"
    service_group="awop-control-plane"
    service_name="awop-control-plane.service"
    link_path="$(host_path /opt/awop/control-plane)"
    env_file="$(host_path /etc/awop/control-plane.env)"
    local_health="http://127.0.0.1:3001/api/health"
    public_health="$public_base_url/api/health"
    ;;
esac
secrets_directory="$(host_path /etc/awop/secrets)"
database_url_file="$secrets_directory/database-url"
service_unit_path="$(host_path "/etc/systemd/system/$service_name")"

release_root="$(host_path "/opt/awop/releases/$release_id")"
if [[ "$release_runtime" == "rust" ]]; then
  current_release="$(readlink -e "$link_path" 2>/dev/null || true)"
  if [[ -z "$current_release" && ( -L "$link_path" || -e "$link_path" ) ]]; then
    echo "Cannot resolve the current release; deployment stopped." >&2
    exit 1
  fi
else
  current_release="$(readlink -f "$link_path" 2>/dev/null || true)"
fi
previous_release_id="${current_release##*/}"
release_record_file="$(host_path "/var/lib/awop/deployments/$release_id.json")"
record_file="$(host_path "/var/lib/awop/deployments/$release_id.attempt-$workflow_run_id-$workflow_run_attempt.json")"

preflight_record_file="$(host_path "/var/lib/awop/deployments/$source_release_id.attempt-$workflow_run_id-$workflow_run_attempt.json")"

if ! preflight_metadata_json="$(
  sudo -n cat -- "$preflight_record_file" 2>/dev/null |
    "$bootstrap_node" --input-type=module -e '
import { readFileSync } from "node:fs";

const [manifestPath] = process.argv.slice(1);
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const preflight = JSON.parse(readFileSync(0, "utf8"));
const pendingMigrations = preflight.migration?.pendingMigrations;

function matchesDeploymentAttempt() {
  return preflight.sourceReleaseId === manifest.sourceReleaseId &&
    preflight.target === manifest.target &&
    preflight.application?.commit === manifest.application?.commit &&
    preflight.workflowRunId === manifest.workflowRunId &&
    preflight.workflowRunAttempt === manifest.workflowRunAttempt;
}

function hasPendingMigrationEvidence() {
  return Array.isArray(pendingMigrations) &&
    !pendingMigrations.some((name) => typeof name !== "string" || !/^[A-Za-z0-9_-]+$/u.test(name)) &&
    new Set(pendingMigrations).size === pendingMigrations.length;
}

if (manifest.runtime === "rust" && (
  !Array.isArray(manifest.migrations) || manifest.migrations.length === 0 ||
  JSON.stringify(manifest.migrations) !== JSON.stringify(preflight.migration?.sourceMigrations)
)) {
  throw new Error("Rust archive migration checksums do not match source preflight.");
}
if (preflight.status !== "preflight-succeeded" ||
    !matchesDeploymentAttempt() || !hasPendingMigrationEvidence()) {
  throw new Error("No matching successful Production preflight record.");
}
process.stdout.write(JSON.stringify({
  preMigrationStatus: preflight.migration.preMigrationStatus,
  pendingMigrations,
  stages: preflight.stages,
}));
    ' "$manifest" 2>/dev/null
)"; then
  echo "A matching successful Production preflight record is required before deployment." >&2
  exit 1
fi
preflight_migration_status="$("$bootstrap_node" --input-type=module -e 'process.stdout.write(JSON.parse(process.argv[1]).preMigrationStatus ?? "not-checked")' "$preflight_metadata_json")"
pending_migrations_json="$("$bootstrap_node" --input-type=module -e 'process.stdout.write(JSON.stringify(JSON.parse(process.argv[1]).pendingMigrations))' "$preflight_metadata_json")"

record_temp="$(mktemp)"
deployment_status="in_progress"
current_stage="configuration"
verify_replacement_hold=false
pre_migration_status="not-checked"
post_migration_status="not-checked"
applied_migrations_json='{"status":"not-attempted","names":[]}'
prior_service_stop_status="not-required"
rollback_status="not-attempted"
rollback_reason="not-required"
rollback_health_status="not-checked"
rollback_schema_status="not-checked"
prior_schema_compatibility="unknown"
stage_results=()
while IFS= read -r stage_result; do
  [[ -n "$stage_result" ]] && stage_results+=("$stage_result")
done < <("$bootstrap_node" --input-type=module -e '
  const metadata = JSON.parse(process.argv[1]);
  for (const [stage, result] of Object.entries(metadata.stages ?? {})) {
    console.log(`${stage}:${result}`);
  }
' "$preflight_metadata_json")
stage_results+=("build:succeeded")

record_release() {
  local stages
  stages="$(printf '%s\n' "${stage_results[@]}")"
  DEPLOYMENT_STATUS="$deployment_status" \
    CURRENT_STAGE="$current_stage" \
    PRE_MIGRATION_STATUS="$pre_migration_status" \
    POST_MIGRATION_STATUS="$post_migration_status" \
    APPLIED_MIGRATIONS_JSON="$applied_migrations_json" \
    PRIOR_SERVICE_STOP_STATUS="$prior_service_stop_status" \
    ROLLBACK_STATUS="$rollback_status" \
    ROLLBACK_REASON="$rollback_reason" \
    ROLLBACK_HEALTH_STATUS="$rollback_health_status" \
    ROLLBACK_SCHEMA_STATUS="$rollback_schema_status" \
    PRIOR_SCHEMA_COMPATIBILITY="$prior_schema_compatibility" \
    PREFLIGHT_MIGRATION_STATUS="$preflight_migration_status" \
    PENDING_MIGRATIONS_JSON="$pending_migrations_json" \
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
const target = manifest.target;
const record = {
  schemaVersion: 1,
  environment: "production",
  status: process.env.DEPLOYMENT_STATUS,
  currentStage: process.env.CURRENT_STAGE,
  releaseId: manifest.releaseId,
  sourceReleaseId: manifest.sourceReleaseId,
  artifactDigest: manifest.artifactDigest,
  ...(manifest.runtime === "rust" ? {
    runtime: "rust",
    ...(manifest.stagingRelease === undefined
      ? { builtFromCommit: manifest.builtFromCommit }
      : { stagingRelease: manifest.stagingRelease }),
  } : {}),
  target,
  application: manifest.application,
  workflowRunId: manifest.workflowRunId,
  workflowRunAttempt: manifest.workflowRunAttempt,
  previousReleaseId: process.env.PREVIOUS_RELEASE_ID || null,
  build: { status: "succeeded", workflowRunId: manifest.workflowRunId },
  migration: {
    compatibility: {
      declaration: target === "control-plane"
        ? process.env.MIGRATION_COMPATIBILITY
        : "not-applicable",
      verification: {
        status: target === "control-plane" ? "unverified" : "not-applicable",
        evidence: [],
      },
    },
    preMigrationStatus: process.env.PRE_MIGRATION_STATUS,
    postMigrationStatus: process.env.POST_MIGRATION_STATUS,
    preflightMigrationStatus: process.env.PREFLIGHT_MIGRATION_STATUS,
    pendingMigrations: JSON.parse(process.env.PENDING_MIGRATIONS_JSON ?? "[]"),
    appliedMigrations: target === "control-plane"
      ? JSON.parse(process.env.APPLIED_MIGRATIONS_JSON ?? '{"status":"unknown","names":[]}')
      : { status: "not-applicable", names: [] },
    ...(target === "control-plane"
      ? {
          previousReleaseId: process.env.PREVIOUS_RELEASE_ID || null,
          priorAndTargetReleaseCompatible: process.env.PRIOR_SCHEMA_COMPATIBILITY === "true"
            ? true
            : process.env.PRIOR_SCHEMA_COMPATIBILITY === "false"
              ? false
              : null,
          priorServiceStopStatus: process.env.PRIOR_SERVICE_STOP_STATUS,
          compatibilityWindow:
            "Prior/target compatibility remains unverified. With pending forward Migrations, the prior service stops first to prevent old writes receiving the new PENDING default before switch; the Migration initializes existing bindings as ACCEPTED.",
          newSchemaDependencySwitch: "when a pending forward Migration is applied, before the target application is switched",
          oldSchemaRemovalCondition:
            "after the old application and runners no longer write to the target schema and reads and writes have switched",
        }
      : {}),
  },
  rollback: {
    status: process.env.ROLLBACK_STATUS,
    reason: process.env.ROLLBACK_REASON,
    healthStatus: process.env.ROLLBACK_HEALTH_STATUS,
    schemaStatus: process.env.ROLLBACK_SCHEMA_STATUS,
  },
  stages,
  recordedAt: new Date().toISOString(),
};
process.stdout.write(`${JSON.stringify(record, null, 2)}\n`);
NODE
  sudo install -d -o root -g root -m 0755 "$(dirname "$record_file")"
  sudo install -o root -g root -m 0644 "$record_temp" "$record_file"
}

publish_release_record() {
  if [[ "$deployment_status" != "succeeded" ]]; then
    local prior_status
    if ! prior_status="$(sudo -n "$bootstrap_node" --input-type=module - "$release_record_file" <<'NODE'
import { readFileSync } from "node:fs";
const [recordPath] = process.argv.slice(2);
let contents;
try {
  contents = readFileSync(recordPath, "utf8");
} catch (error) {
  if (error.code === "ENOENT") process.exit(0);
  throw error;
}
process.stdout.write(JSON.parse(contents).status === "succeeded" ? "succeeded" : "");
NODE
    )"; then
      return 1
    fi
    if [[ "$prior_status" == "succeeded" ]]; then
      return 0
    fi
  fi
  sudo install -o root -g root -m 0644 "$record_temp" "$release_record_file"
}

record_stage() {
  stage_results+=("$1:$2")
  record_release
}

stop_after_failed_recovery() {
  if sudo systemctl stop "$service_name"; then
    stage_results+=("application-stop:succeeded")
  else
    stage_results+=("application-stop:failed")
    rollback_status="failed"
    rollback_reason="recovery-stop-failed"
  fi
  record_stage "application-rollback" "$([[ "$rollback_status" == "failed" ]] && echo "failed" || echo "skipped")"
}

stop_for_unknown_migration_state() {
  rollback_status="skipped"
  rollback_reason="migration-state-unknown"
  rollback_health_status="not-run"
  rollback_schema_status="unknown"
  stage_results+=("$current_stage:failed")
  if sudo systemctl stop "$service_name"; then
    record_stage "application-stop" "succeeded"
  else
    rollback_status="failed"
    rollback_reason="migration-state-stop-failed"
    record_stage "application-stop" "failed"
  fi
}

run_rust_db() {
  local release="$1"; shift
  sudo -u awop-control-plane sh -c '
    set -eu
    release="$1"; export CREDENTIALS_DIRECTORY="$2"
    export AWOP_DATABASE_URL_CREDENTIAL=database-url
    shift 2
    test ! -L "$release/bin" && test ! -L "$release/bin/awop-db" &&
      test -f "$release/bin/awop-db" && test -x "$release/bin/awop-db" || exit 1
    exec "$release/bin/awop-db" "$@"
  ' sh "$release" "$secrets_directory" "$@"
}

# Keep the Rust database CLI in charge of an application-only return to Node.
drain_release=""
returning_to_node=false
if [[ "$release_runtime" == "rust" ]]; then
  drain_release="$release_root"
elif [[ "$target" == "control-plane" && -n "$current_release" ]] &&
     [[ -e "$current_release/bin/awop-control-plane" || -L "$current_release/bin/awop-control-plane" ||
        -e "$current_release/RELEASE-MANIFEST.json" ]]; then
  if [[ ! "$previous_release_id" =~ ^control-plane-[0-9a-f]{12}-[0-9a-f]{16}$ ||
        "$current_release" != "$(host_path "/opt/awop/releases/$previous_release_id")" ]]; then
    echo "Cannot identify the active Rust Control Plane release." >&2
    exit 1
  fi
  drain_release="$current_release"
  returning_to_node=true
fi

deploy_hold="$(host_path /etc/awop/hold-new-executions.deploy)"
hold_owner="production-$workflow_run_id-$workflow_run_attempt"
owns_hold=false

release_deploy_hold() {
  if [[ "$owns_hold" == true ]]; then
    sudo -n sh -ec '
      test -f "$1" && test ! -L "$1" && test "$(cat "$1")" = "$2" || exit 1
      rm -- "$1"
    ' sh "$deploy_hold" "$hold_owner" || return 1
    owns_hold=false
  fi
}

admission_held() {
  local headers
  headers="$(curl --disable --noproxy '*' --fail --silent --show-error --max-time 5 \
    --dump-header - --output /dev/null "$local_health")" || return 1
  awk '
    /^HTTP\// { healthy = ($2 == 200); held = 0; next }
    tolower($0) ~ /^x-awop-admission:[[:space:]]*held[[:space:]]*$/ { held = 1 }
    END { exit !(healthy && held) }
  ' <<< "$headers"
}

rollback_after_application_failure() {
  local failed_stage="$1"
  stage_results+=("$failed_stage:failed")
  rollback_status="skipped"
  rollback_reason="previous-release-unverified"
  rollback_health_status="not-run"
  rollback_schema_status="$([[ "$target" == "control-plane" ]] && echo "not-confirmed" || echo "not-applicable")"

  if [[ -n "$drain_release" ]] && { ! admission_held || ! run_rust_db "$drain_release" check-drain-local; }; then
    rollback_reason="drain-incomplete-or-unavailable"
    record_stage "application-rollback" "skipped"
    echo "Rollback deferred while Control Plane work may still be active." >&2
    return 0
  fi

  local prior_record
  prior_record="$(host_path "/var/lib/awop/deployments/$previous_release_id.json")"
  local prior_release_root
  prior_release_root="$(host_path "/opt/awop/releases/$previous_release_id")"
  local migration_compatibility_verified="false"
  if [[ "$target" == "control-plane" ]]; then
    rollback_reason="schema-compatibility-unverified"
    if [[ "$pre_migration_status" == "up-to-date" && "$pending_migrations_json" == "[]" ]]; then
      migration_compatibility_verified="true"
    fi
  fi

  if [[ -z "$previous_release_id" || ! "$previous_release_id" =~ ^${target}-[0-9a-f]{12}-[0-9a-f]{16}$ ||
    "$current_release" != "$prior_release_root" || ! -d "$prior_release_root" || -L "$prior_release_root" ]]; then
    rollback_reason="previous-release-unverified"
    stop_after_failed_recovery
    return 0
  fi
  if [[ "$target" == "control-plane" && "$migration_compatibility_verified" != "true" ]]; then
    rollback_reason="schema-compatibility-unverified"
    stop_after_failed_recovery
    return 0
  fi
  local prior_runtime
  if ! prior_runtime="$("$bootstrap_node" --input-type=module - "$prior_record" "$previous_release_id" "$target" "$migration_compatibility_verified" <<'NODE'
import { readFileSync } from "node:fs";
const [recordPath, releaseId, target, migrationCompatible] = process.argv.slice(2);
try {
  const record = JSON.parse(readFileSync(recordPath, "utf8"));
  const commit = record.application?.commit;
  const artifactDigest = record.artifactDigest;
  const sourceReleaseId = `${target}-${commit?.slice(0, 12)}`;
  const migration = record.migration;

  function matchesReleaseIdentity() {
    return record.releaseId === releaseId && record.target === target &&
      typeof commit === "string" && /^[0-9a-f]{40}$/u.test(commit) &&
      typeof artifactDigest === "string" && /^[0-9a-f]{64}$/u.test(artifactDigest) &&
      record.sourceReleaseId === sourceReleaseId &&
      releaseId === `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`;
  }

  function hasSuccessfulReleaseProvenance() {
    return record.environment === "production" && record.status === "succeeded" &&
      record.currentStage === "release-success" && matchesReleaseIdentity() &&
      record.stages?.["release-success"] === "succeeded";
  }

  function hasCompatibleMigrationEvidence() {
    return target !== "control-plane" || (migrationCompatible === "true" &&
      migration?.postMigrationStatus === "up-to-date" &&
      ["none", "applied"].includes(migration?.appliedMigrations?.status) &&
      Array.isArray(migration?.appliedMigrations?.names));
  }

  const runtime = record.runtime === undefined ? "node" : record.runtime;
  if (!hasSuccessfulReleaseProvenance() || !hasCompatibleMigrationEvidence() ||
      (runtime !== "node" && (runtime !== "rust" || target !== "control-plane"))) process.exit(1);
  console.log(runtime);
} catch {
  process.exit(1);
}
NODE
  )"; then
    rollback_reason="previous-release-unverified"
    stop_after_failed_recovery
    return 0
  fi

  if [[ "$target" == "control-plane" ]]; then
    rollback_reason="schema-compatibility-unverified"
    local prior_schema_status_output
    if [[ "$prior_runtime" == "rust" ]]; then
      if ! run_rust_db "$prior_release_root" check-local "$prior_release_root/prisma/migrations" >/dev/null 2>&1; then
        stop_after_failed_recovery
        return 0
      fi
    else
      if ! prior_schema_status_output="$(sudo -u awop-control-plane sh -c '
        set -eu
        if [ -e "$2/.awop-runtime" ] || [ -L "$2/.awop-runtime" ] || [ -e "$2/.awop-runtime-version" ] || [ -L "$2/.awop-runtime-version" ]; then
          [ -x "$2/.awop-runtime/bin/node" ] || exit 1
          PATH="$2/.awop-runtime/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
          export PATH
        fi
        export DATABASE_URL="$(cat "$1")"
        exec "$2/node_modules/.bin/prisma" migrate status --schema="$2/prisma"
      ' sh "$database_url_file" "$prior_release_root" 2>&1)"; then
        stop_after_failed_recovery
        return 0
      fi
      if grep -Eqi 'not yet been applied:' <<< "$prior_schema_status_output"; then
        prior_schema_compatibility="false"
        stop_after_failed_recovery
        return 0
      fi
      if grep -Eqi 'failed migration|P100[0-9]|P101[0-9]|P30[0-9][0-9]|diverg|modified migration|missing from.*directory|^Error:' <<< "$prior_schema_status_output" ||
          ! grep -Eqi 'database schema is up to date' <<< "$prior_schema_status_output"; then
        stop_after_failed_recovery
        return 0
      fi
    fi
    rollback_schema_status="confirmed"
    prior_schema_compatibility="true"
  fi

  rollback_status="failed"
  rollback_reason="recovery-check-failed"
  rollback_health_status="not-run"
  if [[ "$target" == "control-plane" ]]; then rollback_schema_status="not-checked"; fi
  local rollback_link="${link_path}.rollback"
  if ! sudo rm -f "$rollback_link" || ! sudo ln -s "$prior_release_root" "$rollback_link" ||
      ! sudo mv -Tf "$rollback_link" "$link_path"; then
    rollback_reason="application-switch-failed"
    stop_after_failed_recovery
    return 0
  fi
  if ! sudo systemctl restart "$service_name"; then
    rollback_reason="application-start-failed"
    stop_after_failed_recovery
    return 0
  fi
  if ! curl --fail --silent --show-error --retry 15 --retry-all-errors --retry-delay 2 \
      "$local_health" >/dev/null; then
    rollback_reason="recovery-health-failed"
    rollback_health_status="failed"
    stop_after_failed_recovery
    return 0
  fi
  if [[ "$verify_replacement_hold" == true ]] && ! admission_held; then
    rollback_reason="rollback-admission-unconfirmed"
    rollback_health_status="failed"
    record_stage "application-rollback" "failed"
    return 0
  fi
  rollback_health_status="passed"
  if [[ "$target" == "control-plane" ]]; then
    local rollback_status_output
    if [[ "$prior_runtime" == "rust" ]]; then
      if ! run_rust_db "$prior_release_root" check-local "$prior_release_root/prisma/migrations" >/dev/null 2>&1; then
        rollback_reason="recovery-schema-check-failed"
        rollback_schema_status="failed"
        stop_after_failed_recovery
        return 0
      fi
    else
      if ! rollback_status_output="$(sudo -u awop-control-plane sh -c '
        set -eu
        if [ -e "$2/.awop-runtime" ] || [ -L "$2/.awop-runtime" ] || [ -e "$2/.awop-runtime-version" ] || [ -L "$2/.awop-runtime-version" ]; then
          [ -x "$2/.awop-runtime/bin/node" ] || exit 1
          PATH="$2/.awop-runtime/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
          export PATH
        fi
        export DATABASE_URL="$(cat "$1")"
        exec "$2/node_modules/.bin/prisma" migrate status --schema="$2/prisma"
      ' sh "$database_url_file" "$prior_release_root" 2>&1)" ||
          grep -Eqi 'not yet been applied:|failed migration|P100[0-9]|P101[0-9]|P30[0-9][0-9]|diverg|modified migration|missing from.*directory|^Error:' <<< "$rollback_status_output"; then
        rollback_reason="recovery-schema-check-failed"
        rollback_schema_status="failed"
        stop_after_failed_recovery
        return 0
      fi
    fi
    rollback_schema_status="passed"
  else
    rollback_schema_status="not-applicable"
  fi
  if ! curl --fail --silent --show-error --retry 15 --retry-all-errors --retry-delay 2 \
      --resolve awop.app:443:127.0.0.1 "$public_health" >/dev/null; then
    rollback_reason="recovery-health-failed"
    rollback_health_status="failed"
    stop_after_failed_recovery
    return 0
  fi
  rollback_status="succeeded"
  rollback_reason="prior-release-restored"
  record_stage "application-rollback" "succeeded"
}

finish_record() {
  local exit_status=$?
  trap - EXIT
  if [[ "$exit_status" -ne 0 || "$deployment_status" != "succeeded" ]]; then
    if [[ "$current_stage" == "prior-drain" || "$rollback_status" == "succeeded" ]]; then
      release_deploy_hold || echo "Could not release the deployment admission hold." >&2
    fi
    deployment_status="failed"
    if [[ "$exit_status" -eq 0 ]]; then exit_status=1; fi
    local stage_result
    local failed_stage_recorded="false"
    for stage_result in "${stage_results[@]}"; do
      if [[ "$stage_result" == "$current_stage:failed" ]]; then
        failed_stage_recorded="true"
        break
      fi
    done
    if [[ "$failed_stage_recorded" != "true" ]]; then
      stage_results+=("$current_stage:failed")
    fi
    if ! record_release >/dev/null 2>&1; then
      echo "Failed to update the production release record." >&2
    elif ! publish_release_record >/dev/null 2>&1; then
      echo "Failed to preserve the Production release record." >&2
    fi
  elif ! publish_release_record >/dev/null 2>&1; then
    deployment_status="failed"
    current_stage="release-record"
    stage_results+=("release-record:failed")
    record_release >/dev/null 2>&1 || true
    echo "Failed to publish the successful Production release record." >&2
    exit_status=1
  fi
  rm -f "$record_temp"
  exit "$exit_status"
}

sudo install -d -o root -g root -m 0755 "$(dirname "$record_file")"
record_release
trap finish_record EXIT

if ! getent passwd "$service_user" >/dev/null; then
  echo "Missing service user: $service_user" >&2
  exit 1
fi
if ! sudo -u "$service_user" test -r "$env_file"; then
  echo "Missing or unreadable production configuration: $env_file" >&2
  exit 1
fi
record_stage "configuration" "succeeded"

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
      echo "Missing or unreadable production secret: $file" >&2
      exit 1
    fi
    if [[ "$(sudo stat -c '%U:%G:%a' "$file")" != "awop-control-plane:awop-control-plane:600" ]]; then
      echo "Secret ownership or mode is invalid: $file" >&2
      exit 1
    fi
  done

  if [[ "$(sudo stat -c '%U:%G:%a' "$secrets_directory")" != "awop-control-plane:awop-control-plane:700" ]]; then
    echo "/etc/awop/secrets ownership or mode is invalid." >&2
    exit 1
  fi

  sudo -u awop-control-plane grep -Fxq 'APP_BASE_URL=https://awop.app' "$env_file"
  sudo -u awop-control-plane grep -Fxq 'AWOP_AUTH_HMAC_ENVIRONMENT=production' "$env_file"
  sudo -u awop-control-plane grep -Fxq "CREDENTIALS_DIRECTORY=$secrets_directory" "$env_file"
  if [[ "$release_runtime" == "rust" ]]; then
    sudo -u awop-control-plane grep -Fxq 'AWOP_DATABASE_URL_CREDENTIAL=database-url' "$env_file"
  fi
  sudo -u awop-control-plane grep -Fxq 'AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL=github-oauth-client-id' "$env_file"
  sudo -u awop-control-plane grep -Fxq 'AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL=github-oauth-client-secret' "$env_file"

fi

current_stage="release-preparation"
if [[ "$release_runtime" == "rust" ]]; then
  # Validate entry types and names before extracting with elevated permissions.
  if ! archive_entries="$(LC_ALL=C TAR_OPTIONS= tar -tvzf application.tar.gz)" ||
     ! "$bootstrap_node" --input-type=module - "$archive_entries" <<'NODE'
const seen = new Set();
for (const entry of process.argv[2].split("\n")) {
  const path = / (\.\/[A-Za-z0-9_./-]*)$/u.exec(entry)?.[1];
  if (path === undefined || seen.has(path)) process.exit(1);
  seen.add(path);
  if (entry.startsWith("drwxr-xr-x") && /^(?:\.\/|\.\/(?:bin|prisma|prisma\/migrations(?:\/[A-Za-z0-9_-]+)?)\/)$/u.test(path)) continue;
  const expectedMode = path.startsWith("./bin/") ? "-rwxr-xr-x" : "-rw-r--r--";
  if (entry.startsWith(expectedMode) && /^\.\/(?:README\.md|operations\.json|RELEASE-MANIFEST\.json|bin\/awop-(?:db|control-plane)|prisma\/migrations\/(?:migration_lock\.toml|[A-Za-z0-9_-]+\/migration\.sql))$/u.test(path)) continue;
  process.exit(1);
}
NODE
  then
    echo "Unsafe Rust Control Plane archive." >&2
    exit 1
  fi
fi
if [[ -e "$release_root" || -L "$release_root" ]]; then
  if [[ ! -d "$release_root" || -L "$release_root" ]]; then
    echo "Existing release path is not a directory; refusing to reuse it." >&2
    exit 1
  fi
  if ! sudo bash -s -- "$incoming_directory/application.tar.gz" "$release_root" >/dev/null 2>&1 <<'VERIFY_RELEASE'
set -euo pipefail

archive="${1:?application archive is required}"
existing_release="${2:?existing release is required}"
verification_root="$(mktemp -d)"
trap 'rm -rf -- "$verification_root"' EXIT

expected_release="$verification_root/expected"
expected_paths="$verification_root/expected-paths"
existing_paths="$verification_root/existing-paths"
expected_link_target="$verification_root/expected-link-target"
existing_link_target="$verification_root/existing-link-target"
mkdir "$expected_release"
tar --no-same-owner -xzf "$archive" -C "$expected_release"
find "$expected_release" -mindepth 1 -print0 > "$expected_paths"
find "$existing_release" -mindepth 1 -print0 > "$existing_paths"

matches_entry() {
  local expected_path="$1"
  local existing_path="$2"

  if [[ -L "$expected_path" ]]; then
    [[ -L "$existing_path" ]] || return 1
    readlink "$expected_path" > "$expected_link_target" || return 1
    readlink "$existing_path" > "$existing_link_target" || return 1
    cmp -s "$expected_link_target" "$existing_link_target"
  elif [[ -d "$expected_path" ]]; then
    [[ -d "$existing_path" && ! -L "$existing_path" ]]
  elif [[ -f "$expected_path" ]]; then
    [[ -f "$existing_path" && ! -L "$existing_path" ]] && cmp -s "$expected_path" "$existing_path"
  else
    return 1
  fi
}

while IFS= read -r -d '' expected_path; do
  relative_path="${expected_path#"$expected_release"/}"
  existing_path="$existing_release/$relative_path"
  [[ -e "$existing_path" || -L "$existing_path" ]] || exit 1
  matches_entry "$expected_path" "$existing_path" || exit 1
done < "$expected_paths"

while IFS= read -r -d '' existing_path; do
  relative_path="${existing_path#"$existing_release"/}"
  expected_path="$expected_release/$relative_path"
  [[ -e "$expected_path" || -L "$expected_path" ]] || exit 1
done < "$existing_paths"
VERIFY_RELEASE
  then
    echo "Existing release does not match the input Artifact; refusing to reuse it." >&2
    exit 1
  fi
else
  sudo install -d -o root -g root -m 0755 "$(host_path /opt/awop/releases)"
  sudo install -d -o root -g "$service_group" -m 0750 "$release_root"
  sudo tar --no-same-owner -xzf application.tar.gz -C "$release_root"
  sudo chown -R root:"$service_group" "$release_root"
  sudo chmod -R o-rwx "$release_root"
fi
if [[ "$release_runtime" == "rust" ]]; then
  rust_migrations="$("$bootstrap_node" -e 'console.log(JSON.stringify(JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).migrations))' "$manifest")"
  if ! sudo -u awop-control-plane "$bootstrap_node" --input-type=module - "$release_root" "$rust_migrations" <<'NODE'
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
const [root, migrationJson] = process.argv.slice(2);
const migrations = JSON.parse(migrationJson);
const files = JSON.parse(readFileSync(join(root, "RELEASE-MANIFEST.json"), "utf8")).files;
for (const name of ["awop-control-plane", "awop-db"]) {
  const path = `bin/${name}`;
  const file = join(root, path);
  const mode = lstatSync(file).mode;
  const content = readFileSync(file);
  if ((mode & 0o177770) !== 0o100750 || !content.subarray(0, 6).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1])) ||
      content.length < 64 || content.readUInt16LE(18) !== 62 ||
      createHash("sha256").update(content).digest("hex") !== files[path]) process.exit(1);
}
for (const { name, checksum } of migrations) {
  const path = `prisma/migrations/${name}/migration.sql`;
  if (files[path] !== checksum ||
      createHash("sha256").update(readFileSync(join(root, path))).digest("hex") !== checksum) process.exit(1);
}
NODE
  then
    echo "Rust Control Plane release files or migration checksums do not match the manifest." >&2
    exit 1
  fi
elif ! sudo bash -s -- "$release_root" "$runtime_checksum" "$required_node_version" <<'VERIFY_AWOP_RUNTIME'
set -euo pipefail
runtime="$1/.awop-runtime"
if [[ ! -f "$1/.awop-runtime-version" || -L "$1/.awop-runtime-version" || "$(<"$1/.awop-runtime-version")" != "$3" ||
      ! -d "$runtime" || -L "$runtime" || ! -d "$runtime/bin" || -L "$runtime/bin" ||
      ! -f "$runtime/bin/node" || -L "$runtime/bin/node" || ! -x "$runtime/bin/node" ||
      ! -f "$runtime/bin/npm" || ! -x "$runtime/bin/npm" ]]; then
  echo "Release Node.js runtime is missing or invalid." >&2
  exit 1
fi
checksum="$(sha256sum -- "$runtime/bin/node")"
if [[ "${checksum%% *}" != "$2" ]]; then
  echo "Release Node.js runtime does not match the bootstrap runtime checksum." >&2
  exit 1
fi
VERIFY_AWOP_RUNTIME
then
  exit 1
fi
if [[ "$release_runtime" == "node" ]]; then
  release_node_version="$(sudo -u "$service_user" "$release_root/.awop-runtime/bin/node" --version)"
  if [[ "$release_node_version" != "v$required_node_version" ]]; then
    echo "Release Node.js runtime version does not match v$required_node_version." >&2
    exit 1
  fi
fi
record_stage "release-preparation" "succeeded"

if [[ "$target" == "control-plane" && "$release_runtime" == "node" ]]; then
  current_stage="migration-preflight"
  if ! sudo bash -s -- "$release_root" <<'VERIFY_CONTROL_PLANE_RELEASE'
set -euo pipefail

release_root="${1:?release root is required}"
schema_path="$release_root/prisma/schema.prisma"
migrations_root="$release_root/prisma/migrations"

if [[ ! -f "$schema_path" || ! -d "$migrations_root" ]]; then
  echo "Control Plane release has no Prisma schema or migration tree." >&2
  exit 1
fi

migration_count=0
while IFS= read -r migration_directory; do
  migration_count=$((migration_count + 1))
  migration_name="${migration_directory##*/}"
  if [[ ! "$migration_name" =~ ^[A-Za-z0-9_-]+$ || ! -f "$migration_directory/migration.sql" ]]; then
    echo "Control Plane release has an invalid Prisma migration tree." >&2
    exit 1
  fi
done < <(find "$migrations_root" -mindepth 1 -maxdepth 1 -type d -print | sort)

if [[ "$migration_count" -eq 0 ]]; then
  echo "Control Plane release migration tree is empty." >&2
  exit 1
fi
VERIFY_CONTROL_PLANE_RELEASE
  then
    exit 1
  fi

  if ! sudo -u awop-control-plane sh -c '
    set -eu
    if [ -e "$2/.awop-runtime" ] || [ -L "$2/.awop-runtime" ] || [ -e "$2/.awop-runtime-version" ] || [ -L "$2/.awop-runtime-version" ]; then
      [ -x "$2/.awop-runtime/bin/node" ] || exit 1
      PATH="$2/.awop-runtime/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
      export PATH
    fi
    export DATABASE_URL="$(cat "$1")"
    exec "$2/node_modules/.bin/prisma" validate --schema="$2/prisma"
  ' sh "$database_url_file" "$release_root" >/dev/null 2>&1; then
    echo "Control Plane Prisma schema validation failed." >&2
    exit 1
  fi
fi

if [[ -d "$link_path" && ! -L "$link_path" ]]; then
  if sudo find "$link_path" -mindepth 1 -print -quit | grep -q .; then
    echo "Refusing to replace non-empty application directory: $link_path" >&2
    exit 1
  fi
  sudo rmdir "$link_path"
fi

if [[ "$target" == "control-plane" ]]; then
  current_stage="migration-preflight"
  if [[ "$release_runtime" == "rust" ]]; then
    rust_migration_plan="$(mktemp "$incoming_directory/migration-plan.XXXXXXXX")"
    if ! run_rust_db "$release_root" plan-local "$release_root/prisma/migrations" > "$rust_migration_plan" ||
       ! "$bootstrap_node" --input-type=module - "$rust_migration_plan" "$manifest" "$pending_migrations_json" <<'NODE'
import { readFileSync } from "node:fs";
const [planFile, manifestFile, pendingJson] = process.argv.slice(2);
const plan = JSON.parse(readFileSync(planFile, "utf8"));
const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
const names = JSON.parse(pendingJson);
const expected = manifest.migrations.filter(({ name }) => names.includes(name));
if (plan.version !== 1 || expected.length !== names.length ||
    JSON.stringify(plan.pending) !== JSON.stringify(expected)) process.exit(1);
NODE
    then
      echo "Rust Control Plane migration plan does not match the verified preflight." >&2
      exit 1
    fi
    chmod 644 "$rust_migration_plan"
    pre_migration_status="$preflight_migration_status"
  else
    set +e
    pre_status_output="$(sudo -u awop-control-plane sh -c '
      set -eu
      if [ -e "$2/.awop-runtime" ] || [ -L "$2/.awop-runtime" ] || [ -e "$2/.awop-runtime-version" ] || [ -L "$2/.awop-runtime-version" ]; then
        [ -x "$2/.awop-runtime/bin/node" ] || exit 1
        PATH="$2/.awop-runtime/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
        export PATH
      fi
      export DATABASE_URL="$(cat "$1")"
      exec "$2/node_modules/.bin/prisma" migrate status --schema="$2/prisma"
    ' sh "$database_url_file" "$release_root" 2>&1)"
    pre_status="$?"
    set -e
    if grep -Eqi 'failed migration|P100[0-9]|P101[0-9]|P30[0-9][0-9]|diverg|modified migration|missing from.*directory|^Error:' <<< "$pre_status_output"; then
      echo "Control Plane migration status could not be verified safely." >&2
      exit 1
    elif grep -Eqi 'not yet been applied:' <<< "$pre_status_output"; then
      pre_migration_status="pending-forward-migrations"
    elif [[ "$pre_status" -eq 0 ]]; then
      pre_migration_status="up-to-date"
    else
      echo "Control Plane migration status could not be verified safely." >&2
      exit 1
    fi
  fi
  record_stage "migration-preflight" "succeeded"

  if [[ "$returning_to_node" == true ]]; then
    if [[ "$pending_migrations_json" != "[]" || "$pre_migration_status" != "up-to-date" ]] ||
       ! run_rust_db "$drain_release" check-local "$release_root/prisma/migrations"; then
      echo "The legacy application does not match the active database history; cutback deferred." >&2
      exit 1
    fi
  fi
  if [[ -n "$drain_release" && -n "$current_release" ]]; then
    current_stage="prior-drain"
    if [[ -e "$deploy_hold" || -L "$deploy_hold" ]]; then
      echo "An earlier deployment hold requires reconciliation." >&2
      exit 1
    fi
    # Cross-runtime cutovers retain the independent operator hold.
    if [[ "$release_runtime" == rust ]] && sudo -u awop-control-plane test -f "$current_release/bin/awop-control-plane"; then
      sudo -n sh -ec '
        set -C
        umask 022
        printf "%s\n" "$2" > "$1"
      ' sh "$deploy_hold" "$hold_owner"
      owns_hold=true
      for ((i = 0; i < 60; i++)); do
        if admission_held && run_rust_db "$drain_release" check-drain-local; then break; fi
        sleep 5
      done
    fi
    if ! admission_held; then
      echo "The running Control Plane has not acknowledged the admission hold; leaving it in place." >&2
      exit 1
    fi
    verify_replacement_hold=true
    if ! run_rust_db "$drain_release" check-drain-local; then
      echo "Control Plane drain is incomplete or unavailable; leaving the current release in place." >&2
      exit 1
    fi
    record_stage "$current_stage" "succeeded"
  fi

  if [[ "$pending_migrations_json" != "[]" && -n "$previous_release_id" ]]; then
    current_stage="prior-service-stop"
    prior_service_stop_status="not-attempted"
    if sudo systemctl stop "$service_name"; then
      prior_service_stop_status="succeeded"
      record_stage "prior-service-stop" "succeeded"
    else
      prior_service_stop_status="failed"
      echo "Could not stop the prior Control Plane service before Migration; deployment stopped." >&2
      exit 1
    fi
  fi

  current_stage="migration-apply"
  applied_migrations_json='{"status":"unknown","names":[]}'
  if [[ "$release_runtime" == "rust" ]]; then
    if [[ "$pending_migrations_json" != "[]" ]] &&
       ! run_rust_db "$release_root" apply-planned-local "$release_root/prisma/migrations" "$rust_migration_plan" >/dev/null 2>&1; then
      echo "Control Plane forward Migration failed; deployment stopped." >&2
      stop_for_unknown_migration_state
      exit 1
    fi
  elif [[ "$returning_to_node" != true ]] && ! sudo -u awop-control-plane sh -c '
    set -eu
    if [ -e "$2/.awop-runtime" ] || [ -L "$2/.awop-runtime" ] || [ -e "$2/.awop-runtime-version" ] || [ -L "$2/.awop-runtime-version" ]; then
      [ -x "$2/.awop-runtime/bin/node" ] || exit 1
      PATH="$2/.awop-runtime/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
      export PATH
    fi
    export DATABASE_URL="$(cat "$1")"
    cd "$2"
    exec "$2/.awop-runtime/bin/npm" run db:migrate
  ' sh "$database_url_file" "$release_root" >/dev/null 2>&1; then
    echo "Control Plane forward Migration failed; deployment stopped." >&2
    stop_for_unknown_migration_state
    exit 1
  fi
  record_stage "migration-apply" "succeeded"
else
  record_stage "migration" "not-applicable"
fi

current_stage="service-configuration"
sudo install -m 0644 service.unit "$service_unit_path"
sudo systemctl daemon-reload

current_stage="application-switch"
temporary_link="${link_path}.next"
sudo rm -f "$temporary_link"
sudo ln -s "$release_root" "$temporary_link"
sudo mv -Tf "$temporary_link" "$link_path"
record_stage "application-switch" "succeeded"

current_stage="application-start"
if ! sudo systemctl enable "$service_name" >/dev/null || ! sudo systemctl restart "$service_name"; then
  rollback_after_application_failure "application-start"
  exit 1
fi
record_stage "application-start" "succeeded"

current_stage="local-health"
if ! curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  "$local_health" >/dev/null; then
  rollback_after_application_failure "local-health"
  exit 1
fi
if [[ "$verify_replacement_hold" == true ]] && ! admission_held; then
  echo "The replacement Control Plane did not retain the admission hold." >&2
  rollback_after_application_failure "local-health"
  exit 1
fi
record_stage "local-health" "succeeded"

if [[ "$target" == "control-plane" ]]; then
  current_stage="migration-recheck"
  post_status_output=""
  if [[ "$release_runtime" == "rust" ]]; then
    if ! run_rust_db "$release_root" check-local "$release_root/prisma/migrations" >/dev/null 2>&1; then
      post_migration_status="failed"
      echo "Control Plane migration status did not pass after deployment." >&2
      stop_for_unknown_migration_state
      exit 1
    fi
  else
    if ! post_status_output="$(sudo -u awop-control-plane sh -c '
      set -eu
      if [ -e "$2/.awop-runtime" ] || [ -L "$2/.awop-runtime" ] || [ -e "$2/.awop-runtime-version" ] || [ -L "$2/.awop-runtime-version" ]; then
        [ -x "$2/.awop-runtime/bin/node" ] || exit 1
        PATH="$2/.awop-runtime/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
        export PATH
      fi
      export DATABASE_URL="$(cat "$1")"
      exec "$2/node_modules/.bin/prisma" migrate status --schema="$2/prisma"
    ' sh "$database_url_file" "$release_root" 2>&1)"; then
      post_migration_status="failed"
      echo "Control Plane migration status did not pass after deployment." >&2
      stop_for_unknown_migration_state
      exit 1
    fi
    if grep -Eqi 'not yet been applied:|failed migration|P100[0-9]|P101[0-9]|P30[0-9][0-9]|diverg|modified migration|missing from.*directory|^Error:' <<< "$post_status_output"; then
      post_migration_status="failed"
      echo "Control Plane migration status did not pass after deployment." >&2
      stop_for_unknown_migration_state
      exit 1
    fi
  fi
  applied_migrations_json="$("$bootstrap_node" --input-type=module - "$pending_migrations_json" <<'NODE'
const [pendingJson] = process.argv.slice(2);
const names = JSON.parse(pendingJson);
if (!Array.isArray(names) || names.some((name) => typeof name !== "string")) {
  throw new Error("Verified preflight Migration set is invalid.");
}
process.stdout.write(JSON.stringify({ status: names.length === 0 ? "none" : "applied", names }));
NODE
)"
  post_migration_status="up-to-date"
  record_stage "migration-recheck" "succeeded"
fi

current_stage="public-health"
if ! curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  --resolve awop.app:443:127.0.0.1 \
  "$public_health" >/dev/null; then
  rollback_after_application_failure "public-health"
  exit 1
fi
record_stage "public-health" "succeeded"

if [[ "$owns_hold" == true ]]; then
  current_stage="admission-resume"
  release_deploy_hold
  record_stage "$current_stage" "succeeded"
fi
deployment_status="succeeded"
current_stage="release-success"
record_stage "release-success" "succeeded"
echo "Release $release_id passed $target deployment checks."
