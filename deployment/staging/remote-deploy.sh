#!/usr/bin/env bash
set -euo pipefail

incoming_directory="${1:?incoming directory is required}"
release_id="${2:?release id is required}"
public_base_url="${3:?public base URL is required}"
manifest="$incoming_directory/release-manifest.json"

cd "$incoming_directory"
sha256sum -c SHA256SUMS

manifest_values=()
while IFS= read -r value; do manifest_values+=("$value"); done < <(node --input-type=module - "$incoming_directory/release-manifest.json" <<'NODE'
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
if (!/^[1-9][0-9]*$/u.test(manifest.workflowRunId ?? "") ||
    !/^[1-9][0-9]*$/u.test(manifest.workflowRunAttempt ?? "")) {
  throw new Error("Invalid deployment attempt identity");
}
console.log(manifest.target);
console.log(manifest.application.commit);
console.log(manifest.migrationCompatibility ?? "not-applicable");
console.log(manifest.workflowRunId);
console.log(manifest.workflowRunAttempt);
NODE
)

target="${manifest_values[0]}"
application_commit="${manifest_values[1]}"
migration_compatibility="${manifest_values[2]}"
workflow_run_id="${manifest_values[3]}"
workflow_run_attempt="${manifest_values[4]}"

path_prefix=""
if [[ "${AWOP_DEPLOY_TEST_MODE:-}" == "true" ]]; then
  path_prefix="${DEPLOY_TEST_ROOT:?}"
fi
host_path() {
  printf '%s%s' "$path_prefix" "$1"
}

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

release_directory_id="$release_id"
release_root="$(host_path "/opt/awop/releases/$release_directory_id")"
current_release="$(readlink -f "$link_path" 2>/dev/null || true)"
previous_release_id="${current_release##*/}"
release_record_file="$(host_path "/var/lib/awop/deployments/$release_id.json")"
record_file="$(host_path "/var/lib/awop/deployments/$release_id.attempt-$workflow_run_id-$workflow_run_attempt.json")"
# Operator-provisioned evidence for a legacy Release stays outside the success-record namespace.
legacy_attestation_file="$(host_path "/var/lib/awop/deployments/attestations/$release_id.json")"
artifact_checksum_line="$(sha256sum application.tar.gz)"
application_artifact_sha256="${artifact_checksum_line%% *}"
if [[ ! "$application_artifact_sha256" =~ ^[0-9a-f]{64}$ ]]; then
  echo "Could not identify the input Artifact contents." >&2
  exit 1
fi
if ! preflight_metadata_json="$(
  sudo -n cat -- "$record_file" 2>/dev/null |
    node --input-type=module -e '
import { readFileSync } from "node:fs";

const [manifestPath] = process.argv.slice(1);
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const preflight = JSON.parse(readFileSync(0, "utf8"));
const pendingMigrations = preflight.migration?.pendingMigrations;
if (preflight.status !== "preflight-succeeded" ||
    preflight.releaseId !== manifest.releaseId ||
    preflight.target !== manifest.target ||
    preflight.application?.commit !== manifest.application?.commit ||
    preflight.workflowRunId !== manifest.workflowRunId ||
    preflight.workflowRunAttempt !== manifest.workflowRunAttempt ||
    !Array.isArray(pendingMigrations) ||
    pendingMigrations.some((name) => typeof name !== "string" || !/^[A-Za-z0-9_-]+$/u.test(name)) ||
    new Set(pendingMigrations).size !== pendingMigrations.length) {
  throw new Error("No matching successful Staging preflight record.");
}
process.stdout.write(JSON.stringify({
  preMigrationStatus: preflight.migration.preMigrationStatus,
  pendingMigrations,
  stages: preflight.stages,
}));
    ' "$manifest" 2>/dev/null
)"; then
  echo "A matching successful Staging preflight record is required before deployment." >&2
  exit 1
fi
preflight_migration_status="$(node --input-type=module -e 'process.stdout.write(JSON.parse(process.argv[1]).preMigrationStatus ?? "not-checked")' "$preflight_metadata_json")"
pending_migrations_json="$(node --input-type=module -e 'process.stdout.write(JSON.stringify(JSON.parse(process.argv[1]).pendingMigrations))' "$preflight_metadata_json")"

record_temp="$(mktemp)"
deployment_status="in_progress"
current_stage="configuration"
pre_migration_status="not-checked"
post_migration_status="not-checked"
applied_migrations_json='{"status":"not-attempted","names":[]}'
release_tree_sha256=""
stage_results=()
while IFS= read -r stage_result; do
  [[ -n "$stage_result" ]] && stage_results+=("$stage_result")
done < <(node --input-type=module -e '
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
    PREFLIGHT_MIGRATION_STATUS="$preflight_migration_status" \
    PENDING_MIGRATIONS_JSON="$pending_migrations_json" \
    MIGRATION_COMPATIBILITY="$migration_compatibility" \
    PREVIOUS_RELEASE_ID="$previous_release_id" \
    RELEASE_DIRECTORY_ID="$release_directory_id" \
    APPLICATION_ARTIFACT_SHA256="$application_artifact_sha256" \
    RELEASE_TREE_SHA256="$release_tree_sha256" \
    STAGE_RESULTS="$stages" \
    node --input-type=module - "$manifest" <<'NODE' > "$record_temp"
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
  environment: "staging",
  status: process.env.DEPLOYMENT_STATUS,
  currentStage: process.env.CURRENT_STAGE,
  releaseId: manifest.releaseId,
  target,
  application: manifest.application,
  workflowRunId: manifest.workflowRunId,
  workflowRunAttempt: manifest.workflowRunAttempt,
  releaseDirectoryId: process.env.RELEASE_DIRECTORY_ID ?? manifest.releaseId,
  applicationArtifactSha256: process.env.APPLICATION_ARTIFACT_SHA256,
  releaseTreeSha256: process.env.RELEASE_TREE_SHA256 || null,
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
          priorAndTargetReleaseCompatible: null,
          newSchemaDependencySwitch: "after the target application is switched",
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

record_status() {
  node --input-type=module -e '
const record = JSON.parse(process.argv[1]);
if (typeof record.status !== "string") process.exit(1);
process.stdout.write(record.status);
' "$1"
}

publish_release_record() {
  if sudo -n test -e "$release_record_file"; then
    local existing_record
    local existing_status
    existing_record="$(sudo -n cat -- "$release_record_file")" || return 1
    existing_status="$(record_status "$existing_record")" || return 1
    if [[ "$existing_status" == "succeeded" ]]; then
      return 0
    fi
  fi
  sudo install -o root -g root -m 0644 "$record_temp" "$release_record_file"
}

record_stage() {
  stage_results+=("$1:$2")
  record_release
}

finish_record() {
  local exit_status=$?
  trap - EXIT
  if [[ "$exit_status" -ne 0 || "$deployment_status" != "succeeded" ]]; then
    deployment_status="failed"
    if [[ "$exit_status" -eq 0 ]]; then exit_status=1; fi
    stage_results+=("$current_stage:failed")
    if ! record_release >/dev/null 2>&1; then
      echo "Failed to update the staging release record." >&2
    elif ! publish_release_record >/dev/null 2>&1; then
      echo "Failed to preserve the Staging release record." >&2
    fi
  elif ! publish_release_record >/dev/null 2>&1; then
    deployment_status="failed"
    current_stage="release-record"
    stage_results+=("release-record:failed")
    record_release >/dev/null 2>&1 || true
    echo "Failed to publish the successful Staging release record." >&2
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
  echo "Missing or unreadable staging configuration: $env_file" >&2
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

  if [[ "$(sudo stat -c '%U:%G:%a' "$secrets_directory")" != "awop-control-plane:awop-control-plane:700" ]]; then
    echo "/etc/awop/secrets ownership or mode is invalid." >&2
    exit 1
  fi

  sudo -u awop-control-plane grep -Fxq 'APP_BASE_URL=https://stg.awop.app' "$env_file"
  sudo -u awop-control-plane grep -Fxq 'AWOP_AUTH_HMAC_ENVIRONMENT=staging' "$env_file"
  sudo -u awop-control-plane grep -Fxq "CREDENTIALS_DIRECTORY=$secrets_directory" "$env_file"

fi

release_matches_input() {
  local existing_release="$1"
  sudo bash -s -- "$incoming_directory/application.tar.gz" "$existing_release" >/dev/null 2>&1 <<'VERIFY_RELEASE'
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
}

compute_release_tree_sha256() {
  local existing_release="$1"
  sudo bash -s -- "$existing_release" <<'HASH_RELEASE'
set -euo pipefail

existing_release="${1:?existing release is required}"
[[ -d "$existing_release" && ! -L "$existing_release" ]]
node --input-type=module - "$existing_release" <<'HASH_TREE'
import { createHash } from "node:crypto";
import { createReadStream, lstatSync, readdirSync, readlinkSync } from "node:fs";
import { join } from "node:path";

const [root] = process.argv.slice(2);
const treeHash = createHash("sha256");
const addField = (value) => {
  treeHash.update(value);
  treeHash.update("\0");
};

async function fileHash(filePath) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(filePath)) hash.update(chunk);
  return hash.digest("hex");
}

async function addDirectory(directory, parent = "") {
  for (const entry of readdirSync(directory).sort()) {
    const entryPath = join(directory, entry);
    const relativePath = parent ? `${parent}/${entry}` : entry;
    const stat = lstatSync(entryPath);
    addField(relativePath);
    if (stat.isSymbolicLink()) {
      addField("symlink");
      addField(readlinkSync(entryPath));
    } else if (stat.isDirectory()) {
      addField("directory");
      addField(String(stat.mode & 0o777));
      await addDirectory(entryPath, relativePath);
    } else if (stat.isFile()) {
      addField("file");
      addField(String(stat.mode & 0o777));
      addField(await fileHash(entryPath));
    } else {
      throw new Error("Unsupported entry in release tree.");
    }
  }
}

await addDirectory(root);
process.stdout.write(treeHash.digest("hex"));
HASH_TREE
HASH_RELEASE
}

release_has_durable_integrity_evidence() {
  local expected_directory_id="$1"
  local actual_tree_sha256="$2"
  local attestation_path=""
  if [[ "$expected_directory_id" == "$release_id" ]]; then
    attestation_path="$legacy_attestation_file"
  fi
  sudo bash -s -- \
    "$(host_path /var/lib/awop/deployments)" \
    "$attestation_path" \
    "$release_id" \
    "$target" \
    "$application_commit" \
    "$expected_directory_id" \
    "$actual_tree_sha256" <<'CHECK_RELEASE_EVIDENCE'
set -euo pipefail

records_directory="${1:?deployment records directory is required}"
attestation_path="${2:-}"
release_id="${3:?release id is required}"
target="${4:?target is required}"
application_commit="${5:?commit is required}"
expected_directory_id="${6:?release directory id is required}"
actual_tree_sha256="${7:?release tree digest is required}"
attestation_state="missing"
if [[ -n "$attestation_path" && ( -e "$attestation_path" || -L "$attestation_path" ) ]]; then
  attestation_directory="${attestation_path%/*}"
  if [[ -L "$attestation_directory" || ! -d "$attestation_directory" || \
    "$(stat -c '%F:%U:%G:%a' "$attestation_directory")" != "directory:root:root:755" || \
    -L "$attestation_path" || ! -f "$attestation_path" || \
    "$(stat -c '%F:%U:%G:%a' "$attestation_path")" != "regular file:root:root:644" ]]; then
    attestation_state="invalid"
  else
    attestation_state="present"
  fi
fi
node --input-type=module - "$records_directory" "$release_id" "$target" "$application_commit" "$expected_directory_id" "$actual_tree_sha256" "$attestation_path" "$attestation_state" <<'CHECK_RELEASE_EVIDENCE_NODE'
import { existsSync, readFileSync, readdirSync } from "node:fs";

const [
  directory,
  releaseId,
  targetName,
  commit,
  expectedDirectoryId,
  actualTreeSha256,
  attestationPath,
  attestationState,
] = process.argv.slice(2);
const names = existsSync(directory)
  ? readdirSync(directory).filter((name) =>
      name === `${releaseId}.json` ||
      name.startsWith(`${releaseId}.attempt-`))
  : [];
let hasDigestEvidence = false;
let hasConflictingRecordEvidence = false;
let hasMatchingRecordEvidence = false;

for (const name of names) {
  let record;
  try {
    record = JSON.parse(readFileSync(`${directory}/${name}`, "utf8"));
  } catch {
    continue;
  }
  if (record.status !== "succeeded" ||
      record.releaseId !== releaseId ||
      record.target !== targetName ||
      record.application?.commit !== commit ||
      record.releaseDirectoryId !== expectedDirectoryId ||
      !/^[0-9a-f]{64}$/u.test(record.applicationArtifactSha256 ?? "") ||
      !/^[0-9a-f]{64}$/u.test(record.releaseTreeSha256 ?? "")) {
    continue;
  }
  hasDigestEvidence = true;
  if (record.releaseTreeSha256 === actualTreeSha256) {
    hasMatchingRecordEvidence = true;
  } else {
    hasConflictingRecordEvidence = true;
  }
}

let hasMatchingLegacyAttestation = false;
if (attestationState === "present") {
  try {
    const attestation = JSON.parse(readFileSync(attestationPath, "utf8"));
    const provenance = attestation.provenance;
    const isSha256 = (value) => typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);
    const isPositiveInteger = (value) => typeof value === "string" && /^[1-9][0-9]*$/u.test(value);
    hasMatchingLegacyAttestation =
      attestation.schemaVersion === 1 &&
      attestation.kind === "legacy-release-attestation" &&
      attestation.releaseId === releaseId &&
      targetName === "control-plane" &&
      attestation.target === targetName &&
      attestation.commit === commit &&
      isSha256(attestation.oldArtifactSha256) &&
      isSha256(attestation.releaseTreeSha256) &&
      attestation.releaseTreeSha256 === actualTreeSha256 &&
      provenance?.provider === "github-actions" &&
      isPositiveInteger(provenance.runId) &&
      isPositiveInteger(provenance.runAttempt) &&
      isPositiveInteger(provenance.artifactId) &&
      isSha256(provenance.bundleSha256);
  } catch {
    hasMatchingLegacyAttestation = false;
  }
}

if (hasConflictingRecordEvidence || attestationState === "invalid" ||
    (attestationState === "present" && !hasMatchingLegacyAttestation)) {
  process.stdout.write("mismatch");
} else if (hasMatchingRecordEvidence || hasMatchingLegacyAttestation) {
  process.stdout.write("verified");
} else {
  process.stdout.write(hasDigestEvidence || attestationState !== "missing" ? "mismatch" : "missing");
}
CHECK_RELEASE_EVIDENCE_NODE
CHECK_RELEASE_EVIDENCE
}

install_release() {
  local destination="$1"
  sudo install -d -o root -g root -m 0755 "$(host_path /opt/awop/releases)"
  sudo install -d -o root -g "$service_group" -m 0750 "$destination"
  sudo tar --no-same-owner -xzf application.tar.gz -C "$destination"
  sudo chown -R root:"$service_group" "$destination"
  sudo chmod -R o-rwx "$destination"
}

current_stage="release-preparation"
if [[ -e "$release_root" || -L "$release_root" ]]; then
  if [[ ! -d "$release_root" || -L "$release_root" ]]; then
    echo "Existing release path is not a directory; refusing to reuse it." >&2
    exit 1
  fi
  existing_release_tree_sha256="$(compute_release_tree_sha256 "$release_root")" || {
    echo "Existing release tree cannot be fingerprinted safely; refusing to use it." >&2
    exit 1
  }
  if [[ ! "$existing_release_tree_sha256" =~ ^[0-9a-f]{64}$ ]]; then
    echo "Existing release tree fingerprint is invalid; refusing to use it." >&2
    exit 1
  fi
  integrity_evidence="$(release_has_durable_integrity_evidence "$release_directory_id" "$existing_release_tree_sha256")" || {
    echo "Existing release integrity evidence could not be read; refusing to use it." >&2
    exit 1
  }
  case "$integrity_evidence" in
    verified|missing|mismatch) ;;
    *)
      echo "Existing release integrity evidence could not be classified; refusing to use it." >&2
      exit 1
      ;;
  esac
  if [[ "$integrity_evidence" == "mismatch" ]]; then
    echo "Existing release no longer matches its durable integrity evidence; refusing to use it." >&2
    exit 1
  fi
  if ! release_matches_input "$release_root"; then
    if [[ "$integrity_evidence" != "verified" ]]; then
      echo "Existing release differs from the input Artifact and has no matching durable integrity evidence; refusing to reuse or replace it." >&2
      exit 1
    fi
    release_directory_id="${release_id}-artifact-${application_artifact_sha256}"
    release_root="$(host_path "/opt/awop/releases/$release_directory_id")"
    echo "Existing release matches its durable integrity evidence; preserving it and selecting an Artifact-specific release."

    if [[ -e "$release_root" || -L "$release_root" ]]; then
      if [[ ! -d "$release_root" || -L "$release_root" ]]; then
        echo "Artifact-specific release path is not a directory; refusing to reuse it." >&2
        exit 1
      fi
      artifact_release_tree_sha256="$(compute_release_tree_sha256 "$release_root")" || {
        echo "Artifact-specific release tree cannot be fingerprinted safely; refusing to reuse it." >&2
        exit 1
      }
      if [[ ! "$artifact_release_tree_sha256" =~ ^[0-9a-f]{64}$ ]]; then
        echo "Artifact-specific release tree fingerprint is invalid; refusing to reuse it." >&2
        exit 1
      fi
      artifact_integrity_evidence="$(release_has_durable_integrity_evidence "$release_directory_id" "$artifact_release_tree_sha256")" || {
        echo "Artifact-specific release integrity evidence could not be read; refusing to reuse it." >&2
        exit 1
      }
      case "$artifact_integrity_evidence" in
        verified|missing|mismatch) ;;
        *)
          echo "Artifact-specific release integrity evidence could not be classified; refusing to reuse it." >&2
          exit 1
          ;;
      esac
      if [[ "$artifact_integrity_evidence" == "mismatch" ]]; then
        echo "Artifact-specific release no longer matches its successful integrity evidence; refusing to reuse it." >&2
        exit 1
      fi
      if ! release_matches_input "$release_root"; then
        echo "Artifact-specific release does not match the input Artifact; refusing to reuse or replace it." >&2
        exit 1
      fi
    else
      install_release "$release_root"
    fi
  fi
else
  install_release "$release_root"
fi
release_tree_sha256="$(compute_release_tree_sha256 "$release_root")" || {
  echo "Prepared release tree cannot be fingerprinted safely; refusing to continue." >&2
  exit 1
}
if [[ ! "$release_tree_sha256" =~ ^[0-9a-f]{64}$ ]]; then
  echo "Prepared release tree fingerprint is invalid; refusing to continue." >&2
  exit 1
fi
record_stage "release-preparation" "succeeded"

if [[ "$target" == "control-plane" ]]; then
  current_stage="migration-preflight"
  if [[ ! -f "$release_root/prisma/schema.prisma" || ! -d "$release_root/prisma/migrations" ]]; then
    echo "Control Plane release has no Prisma schema or migration tree." >&2
    exit 1
  fi
  migration_directories=()
  while IFS= read -r directory; do migration_directories+=("$directory"); done < <(find "$release_root/prisma/migrations" -mindepth 1 -maxdepth 1 -type d -print | sort)
  if [[ "${#migration_directories[@]}" -eq 0 ]]; then
    echo "Control Plane release migration tree is empty." >&2
    exit 1
  fi
  for migration_directory in "${migration_directories[@]}"; do
    migration_name="${migration_directory##*/}"
    if [[ ! "$migration_name" =~ ^[A-Za-z0-9_-]+$ || ! -f "$migration_directory/migration.sql" ]]; then
      echo "Control Plane release has an invalid Prisma migration tree." >&2
      exit 1
    fi
  done
  if ! sudo -u awop-control-plane sh -c '
    set -eu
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
  set +e
  pre_status_output="$(sudo -u awop-control-plane sh -c '
    set -eu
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
  record_stage "migration-preflight" "succeeded"

  current_stage="migration-apply"
  applied_migrations_json='{"status":"unknown","names":[]}'
  if ! sudo -u awop-control-plane sh -c '
    set -eu
    export DATABASE_URL="$(cat "$1")"
    cd "$2"
    exec /usr/local/bin/npm run db:migrate
  ' sh "$database_url_file" "$release_root" >/dev/null 2>&1; then
    echo "Control Plane forward Migration failed; deployment stopped." >&2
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
sudo systemctl enable "$service_name" >/dev/null
sudo systemctl restart "$service_name"
record_stage "application-start" "succeeded"

current_stage="local-health"
curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  "$local_health" >/dev/null
record_stage "local-health" "succeeded"

if [[ "$target" == "control-plane" ]]; then
  current_stage="migration-recheck"
  post_status_output=""
  if ! post_status_output="$(sudo -u awop-control-plane sh -c '
    set -eu
    export DATABASE_URL="$(cat "$1")"
    exec "$2/node_modules/.bin/prisma" migrate status --schema="$2/prisma"
  ' sh "$database_url_file" "$release_root" 2>&1)"; then
    post_migration_status="failed"
    echo "Control Plane migration status did not pass after deployment." >&2
    exit 1
  fi
  if grep -Eqi 'not yet been applied:|failed migration|P100[0-9]|P101[0-9]|P30[0-9][0-9]|diverg|modified migration|missing from.*directory|^Error:' <<< "$post_status_output"; then
    post_migration_status="failed"
    echo "Control Plane migration status did not pass after deployment." >&2
    exit 1
  fi
  applied_migrations_json="$(node --input-type=module - "$pending_migrations_json" <<'NODE'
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
curl --fail --silent --show-error \
  --retry 15 --retry-all-errors --retry-delay 2 \
  --resolve stg.awop.app:443:127.0.0.1 \
  "$public_health" >/dev/null
record_stage "public-health" "succeeded"

deployment_status="succeeded"
current_stage="release-success"
record_stage "release-success" "succeeded"
echo "Release $release_id passed $target deployment checks."
