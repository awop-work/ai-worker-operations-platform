import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
const repositoryRoot = resolve(process.cwd());
const deployScript = join(repositoryRoot, "deployment/staging/remote-deploy.sh");
const testRoot = mkdtempSync(join(tmpdir(), "awop-clean-deploy-"));
const fakeBin = join(testRoot, "bin");
const recordsDirectory = join(testRoot, "records");
const callsFile = join(testRoot, "calls.log");
const hostRoot = join(testRoot, "staging-host");
const inaccessibleRecordParent = join(hostRoot, "var/lib/awop");
const preflightScript = join(repositoryRoot, "deployment/staging/preflight.sh");
const sshKeyFile = join(testRoot, "fixture-ssh-key");
const knownHostsFile = join(testRoot, "fixture-known-hosts");
let nextWorkflowRunId = process.pid * 100000 + 10000;

mkdirSync(fakeBin);
mkdirSync(recordsDirectory);
mkdirSync(join(hostRoot, "etc/awop/secrets"), { recursive: true });
writeFileSync(
  join(hostRoot, "etc/awop/secrets/database-url"),
  "postgresql://fixture:fixture@127.0.0.1:5432/fixture?schema=public\n",
  { mode: 0o600 },
);
writeFileSync(sshKeyFile, "fixture key material is not used by the local SSH shim\n", { mode: 0o600 });
writeFileSync(knownHostsFile, "fixture host key is not used by the local SSH shim\n", { mode: 0o600 });

function executable(name: string, contents: string): void {
  const path = join(fakeBin, name);
  writeFileSync(path, contents);
  chmodSync(path, 0o755);
}

type DeploymentArtifact = {
  directory: string;
  sourceReleaseId: string;
  artifactDigest: string;
  releaseId: string;
  sourceDirectory: string;
  workflowRunId: string;
  workflowRunAttempt: string;
};

executable(
  "ssh",
  `#!/usr/bin/env bash
set -euo pipefail
while (($#)); do
  case "$1" in
    -p|-i|-o) shift 2 ;;
    *) shift; break ;;
  esac
done
if (($#)); then
  exec bash -c "$*"
fi
exec bash
`,
);
executable(
  "scp",
  `#!/usr/bin/env bash
set -euo pipefail
while (($#)); do
  case "$1" in
    -P|-i|-o) shift 2 ;;
    *) break ;;
  esac
done
source="$1"
destination="$2"
remote_path="\${destination#*:}"
mkdir -p "$(dirname "$remote_path")"
cp "$source" "$remote_path"
if [[ -n "\${DEPLOY_TEST_CAPTURE_MANIFEST:-}" ]]; then cp "$source" "$DEPLOY_TEST_CAPTURE_MANIFEST"; fi
`,
);
executable(
  "chmod",
  `#!/usr/bin/env bash
set -euo pipefail
arguments=()
for argument in "$@"; do
  [[ "$argument" == "--" ]] || arguments+=("$argument")
done
exec /bin/chmod "\${arguments[@]}"
`,
);
executable(
  "sudo",
  `#!/usr/bin/env bash
set -euo pipefail
printf 'sudo %s\\n' "$*" >> "$DEPLOY_TEST_CALLS"
if [[ "$1" == "-n" && "$2" == "true" ]]; then exit 0; fi
if [[ "$1" == "-n" && "$2" == "cat" ]]; then
  shift 2
  [[ "\${1:-}" == "--" ]] && shift
  record_path="$1"
  if [[ "\${DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE:-false}" == "true" && "$record_path" == */var/lib/awop/deployments/*.json ]]; then
    exec cat "$DEPLOY_TEST_RECORDS/$(basename "$record_path")"
  fi
  exec cat -- "$record_path"
fi
if [[ "$1" == "bash" && "$2" == "-s" ]]; then
  shift
  exec bash "$@"
fi
if [[ "$1" == "node" && "$2" == "--input-type=module" && "$3" == "-" ]]; then
  shift
  exec node "$@"
fi
if [[ "$1" == "-u" && "$3" == "test" && "$4" == "-r" ]]; then
  if [[ "$5" == "$DEPLOY_TEST_MISSING_PATH" || ( "$DEPLOY_TEST_MISSING_PATH" == */database-url && "$5" == */database-url ) ]]; then exit 1; fi
  if [[ "$5" == */etc/awop/web.env || "$5" == */etc/awop/control-plane.env ]]; then
    [[ "$DEPLOY_TEST_CONFIG_PRESENT" == "true" ]]
    exit
  fi
  exit 0
fi
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "grep" && "$4" == "-Fxq" ]]; then
  setting="$5"
  if [[ -n "\${DEPLOY_TEST_MISSING_SAFETY_SETTING:-}" && "$setting" == "$DEPLOY_TEST_MISSING_SAFETY_SETTING" ]]; then
    exit 1
  fi
  exit 0
fi
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "node" ]]; then
  shift 2
  exec "$@"
fi
if [[ "$1" == "systemctl" && "$2" == "restart" ]]; then
  count_file="$DEPLOY_TEST_ROOT/restart-count"
  count=0
  [[ ! -f "$count_file" ]] || count="$(cat "$count_file")"
  count=$((count + 1))
  printf '%s' "$count" > "$count_file"
  if [[ "$DEPLOY_TEST_RESTART_FAIL" == "true" && "$count" -eq 1 ]]; then exit 1; fi
  exit 0
fi
if [[ "$1" == "systemctl" && "$2" == "stop" ]]; then
  [[ "$DEPLOY_TEST_SERVICE_STOP_FAIL" != "true" ]]
  exit
fi
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "sh" && "$4" == "-c" ]]; then
  script="$5"
  if [[ "$script" == *"migrate status"* ]]; then
    status_count_file="$DEPLOY_TEST_ROOT/migration-status-count"
    status_count=0
    [[ ! -f "$status_count_file" ]] || status_count="$(cat "$status_count_file")"
    status_count=$((status_count + 1))
    printf '%s' "$status_count" > "$status_count_file"
    if [[ "$status_count" -eq 1 && "$DEPLOY_TEST_EXPECT_NO_PENDING_MIGRATIONS" != "true" ]]; then
      printf 'The following migration(s) have not yet been applied:\\n  %s\\n' "$DEPLOY_TEST_PENDING_MIGRATION"
    elif [[ "$status_count" -eq 2 && "$DEPLOY_TEST_PREVIOUS_SCHEMA_INCOMPATIBLE" == "true" ]]; then
      printf 'The following migration(s) have not yet been applied:\\n  legacy_migration\\n'
    elif [[ "$DEPLOY_TEST_POST_MIGRATION_STATUS_FAIL" == "true" ]]; then
      exit 1
    else
      printf 'Database schema is up to date!\\n'
    fi
    exit 0
  fi
  if [[ "$script" == *"npm run db:migrate"* ]]; then
    printf 'MIGRATION_APPLY\\n' >> "$DEPLOY_TEST_CALLS"
    [[ "$DEPLOY_TEST_MIGRATION_APPLY_FAIL" != "true" ]]
    exit
  fi
  if [[ "$script" == *"prisma validate"* ]]; then exit 0; fi
fi
if [[ "$1" == "stat" ]]; then
  last=""
  for value in "$@"; do last="$value"; done
  case "$last" in
    */etc/awop/secrets) printf 'awop-control-plane:awop-control-plane:700\\n' ;;
    *) printf 'awop-control-plane:awop-control-plane:600\\n' ;;
  esac
  exit
fi
if [[ "$1" == "install" ]]; then
  last=""
  previous=""
  for value in "$@"; do previous="$last"; last="$value"; done
  if [[ "\${DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE:-false}" == "true" && "$last" == */var/lib/awop/deployments* ]]; then
    if [[ " $* " == *" -d "* ]]; then exit; fi
    cp "$previous" "$DEPLOY_TEST_RECORDS/$(basename "$last")"
    exit
  fi
  if [[ " $* " == *" -d "* ]]; then mkdir -p "$last"; exit; fi
  mkdir -p "$(dirname "$last")"
  cp "$previous" "$last"
  if [[ "$last" == */var/lib/awop/deployments/*.json ]]; then
    cp "$previous" "$DEPLOY_TEST_RECORDS/$(basename "$last")"
  fi
  exit
fi
if [[ "$1" == "tar" ]]; then
  shift
  exec tar "$@"
fi
if [[ "$1" == "rm" || "$1" == "ln" || "$1" == "mv" ]]; then
  command="$1"
  shift
  if [[ "$command" == "mv" && "$1" == "-Tf" ]]; then
    shift
    source="$1"
    destination="$2"
    /bin/rm -f "$destination"
    /bin/mv -f "$source" "$destination"
    exit
  fi
  "/bin/$command" "$@"
  exit
fi
previous=""
last=""
for value in "$@"; do previous="$last"; last="$value"; done
if [[ "$last" == */var/lib/awop/deployments/*.json ]]; then
  cp "$previous" "$DEPLOY_TEST_RECORDS/$(basename "$last")"
fi
exit 0
`,
);
executable(
  "getent",
  `#!/usr/bin/env bash
exit 0
`,
);
executable(
  "psql",
  `#!/usr/bin/env bash
if [[ "$1" == "--version" ]]; then
  printf 'psql (PostgreSQL) 16.0\\n'
  exit
fi
if [[ "$*" == *"to_regclass"* ]]; then
  if [[ "\${DEPLOY_TEST_MIGRATION_TABLE_EXISTS:-false}" == "true" ]]; then
    printf 't\\n'
  else
    printf 'f\\n'
  fi
  exit
fi
if [[ "$*" == *"_prisma_migrations"* ]]; then
  printf '%s' "\${DEPLOY_TEST_MIGRATION_ROWS:-}"
  exit
fi
exit 2
`,
);
executable(
  "caddy",
  `#!/usr/bin/env bash
exit 0
`,
);
executable(
  "curl",
  `#!/usr/bin/env bash
printf 'curl %s\\n' "$*" >> "$DEPLOY_TEST_CALLS"
count_file="$DEPLOY_TEST_ROOT/curl-count"
count=0
[[ ! -f "$count_file" ]] || count="$(cat "$count_file")"
count=$((count + 1))
printf '%s' "$count" > "$count_file"
if [[ "$DEPLOY_TEST_HEALTH_FAIL" == "true" && "$count" -eq 1 ]]; then exit 22; fi
if [[ "$DEPLOY_TEST_ROLLBACK_HEALTH_FAIL" == "true" && "$count" -eq 2 ]]; then exit 22; fi
`,
);
executable(
  "readlink",
  `#!/usr/bin/env bash
last=""
for value in "$@"; do last="$value"; done
if [[ "$last" == */opt/awop/web || "$last" == */opt/awop/control-plane ]]; then
  [[ -z "$DEPLOY_TEST_PREVIOUS_RELEASE" ]] && exit 1
  printf '%s\\n' "$DEPLOY_TEST_ROOT$DEPLOY_TEST_PREVIOUS_RELEASE"
  exit 0
fi
exec /usr/bin/readlink "$@"
`,
);
executable(
  "sha256sum",
  `#!/usr/bin/env bash
if [[ "$1" == "-c" ]]; then shift; exec shasum -a 256 -c "$@"; fi
exec shasum -a 256 "$@"
`,
);

function computeArtifactDigest(directory: string): string {
  const hash = createHash("sha256");
  for (const name of ["application.tar.gz", "service.unit"]) {
    const content = readFileSync(join(directory, name));
    hash.update(name);
    hash.update("\0");
    hash.update(String(content.byteLength));
    hash.update("\0");
    hash.update(content);
    hash.update("\0");
  }
  return hash.digest("hex");
}

function writeArtifactChecksums(directory: string): void {
  const entries = ["application.tar.gz", "service.unit", "release-manifest.json"];
  const checksums = entries
    .map((entry) => {
      const digest = createHash("sha256").update(readFileSync(join(directory, entry))).digest("hex");
      return `${digest}  ${entry}`;
    })
    .join("\n");
  writeFileSync(join(directory, "SHA256SUMS"), `${checksums}\n`);
}

function writeArtifactManifest(
  directory: string,
  target: "web" | "control-plane",
  commit: string,
  workflowRunId: string,
  workflowRunAttempt: string,
): Readonly<{ sourceReleaseId: string; artifactDigest: string; releaseId: string }> {
  const artifactDigest = computeArtifactDigest(directory);
  const sourceReleaseId = `${target}-${commit.slice(0, 12)}`;
  const releaseId = `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`;
  writeFileSync(
    join(directory, "release-manifest.json"),
    `${JSON.stringify(
      {
        schemaVersion: 3,
        environment: "staging",
        target,
        sourceReleaseId,
        artifactDigest,
        releaseId,
        publicBaseUrl: "https://stg.awop.app",
        application: {
          repository: target === "web" ? "awop-work/awop-web" : "awop-work/awop-control-plane",
          branch: "develop",
          commit,
        },
        ...(target === "control-plane" ? { migrationCompatibility: "expand-compatible" } : {}),
        workflowRunId,
        workflowRunAttempt,
      },
      null,
      2,
    )}\n`,
  );
  return { sourceReleaseId, artifactDigest, releaseId };
}

function createArtifact(
  commit: string,
  target: "web" | "control-plane" = "web",
  workflowRunAttempt = "1",
): DeploymentArtifact {
  const directory = mkdtempSync(join(testRoot, "artifact-"));
  const workflowRunId = String(++nextWorkflowRunId);
  const applicationDirectory = join(directory, "application");
  mkdirSync(applicationDirectory);
  writeFileSync(join(applicationDirectory, "index.txt"), "fixture application\n");
  if (target === "control-plane") {
    const migrationsDirectory = join(applicationDirectory, "prisma", "migrations");
    const modelsDirectory = join(applicationDirectory, "prisma", "models");
    mkdirSync(migrationsDirectory, { recursive: true });
    mkdirSync(modelsDirectory, { recursive: true });
    writeFileSync(
      join(applicationDirectory, "prisma", "schema.prisma"),
      'generator client { provider = "prisma-client-js" }\ndatasource db { provider = "postgresql" url = env("DATABASE_URL") }\n',
    );
    writeFileSync(join(modelsDirectory, "fixture.prisma"), "model Fixture { id String @id }\n");
    for (const [name, sql] of [
      ["20260927000000_fixture_initial", "CREATE TABLE fixture (id text PRIMARY KEY);\n"],
      ["20260928000000_fixture_forward", "ALTER TABLE fixture ADD COLUMN label text;\n"],
    ]) {
      const migrationDirectory = join(migrationsDirectory, name);
      mkdirSync(migrationDirectory);
      writeFileSync(join(migrationDirectory, "migration.sql"), sql);
    }
  }
  execFileSync("tar", ["-czf", join(directory, "application.tar.gz"), "-C", applicationDirectory, "."]);
  writeFileSync(join(directory, "service.unit"), "[Service]\nExecStart=/usr/bin/env node\n");
  const identity = writeArtifactManifest(directory, target, commit, workflowRunId, workflowRunAttempt);
  writeArtifactChecksums(directory);
  return {
    directory,
    ...identity,
    sourceDirectory: applicationDirectory,
    workflowRunId,
    workflowRunAttempt,
  };
}

function createRetryArtifact(
  source: DeploymentArtifact,
  workflowRunAttempt: string,
): DeploymentArtifact {
  const directory = mkdtempSync(join(testRoot, "artifact-retry-"));
  copyFileSync(join(source.directory, "application.tar.gz"), join(directory, "application.tar.gz"));
  copyFileSync(join(source.directory, "service.unit"), join(directory, "service.unit"));
  const previous = JSON.parse(readFileSync(join(source.directory, "release-manifest.json"), "utf8")) as {
    target: "web" | "control-plane";
    application: { commit: string };
    workflowRunId: string;
  };
  const identity = writeArtifactManifest(
    directory,
    previous.target,
    previous.application.commit,
    previous.workflowRunId,
    workflowRunAttempt,
  );
  writeArtifactChecksums(directory);
  return {
    directory,
    ...identity,
    sourceDirectory: source.sourceDirectory,
    workflowRunId: previous.workflowRunId,
    workflowRunAttempt,
  };
}

function refreshArtifact(artifact: DeploymentArtifact): void {
  const archive = join(artifact.directory, "application.tar.gz");
  rmSync(archive, { force: true });
  execFileSync("tar", ["-czf", archive, "-C", artifact.sourceDirectory, "."]);
  const previous = JSON.parse(readFileSync(join(artifact.directory, "release-manifest.json"), "utf8")) as {
    target: "web" | "control-plane";
    application: { commit: string };
  };
  const identity = writeArtifactManifest(
    artifact.directory,
    previous.target,
    previous.application.commit,
    artifact.workflowRunId,
    artifact.workflowRunAttempt,
  );
  artifact.sourceReleaseId = identity.sourceReleaseId;
  artifact.artifactDigest = identity.artifactDigest;
  artifact.releaseId = identity.releaseId;
  writeArtifactChecksums(artifact.directory);
}

function deploymentAttemptRecordName(
  artifact: Pick<DeploymentArtifact, "releaseId" | "workflowRunId" | "workflowRunAttempt">,
): string {
  return `${artifact.releaseId}.attempt-${artifact.workflowRunId}-${artifact.workflowRunAttempt}.json`;
}

function preflightRecordName(
  artifact: Pick<DeploymentArtifact, "sourceReleaseId" | "workflowRunId" | "workflowRunAttempt">,
): string {
  return `${artifact.sourceReleaseId}.attempt-${artifact.workflowRunId}-${artifact.workflowRunAttempt}.json`;
}

function seedSuccessfulPreflight(artifact: DeploymentArtifact, pendingMigrations?: string[]): void {
  const recordPath = join(hostRoot, "var/lib/awop/deployments", preflightRecordName(artifact));
  if (existsSync(recordPath)) return;
  const release = JSON.parse(readFileSync(join(artifact.directory, "release-manifest.json"), "utf8")) as {
    target: "web" | "control-plane";
    application: Record<string, unknown>;
    migrationCompatibility?: string;
    workflowRunId?: string;
    workflowRunAttempt?: string;
  };
  const migrations = pendingMigrations ?? (release.target === "control-plane"
    ? ["20260928000000_fixture_forward"]
    : []);
  mkdirSync(join(hostRoot, "var/lib/awop/deployments"), { recursive: true });
  writeFileSync(
    recordPath,
    `${JSON.stringify({
      schemaVersion: 1,
      environment: "staging",
      status: "preflight-succeeded",
      currentStage: "preflight-complete",
      sourceReleaseId: artifact.sourceReleaseId,
      target: release.target,
      application: release.application,
      workflowRunId: release.workflowRunId,
      workflowRunAttempt: release.workflowRunAttempt,
      build: { status: "not-started", workflowRunId: null },
      migration: {
        compatibility: {
          declaration: release.migrationCompatibility ?? "not-applicable",
          verification: {
            status: release.target === "control-plane" ? "unverified" : "not-applicable",
            evidence: [],
          },
        },
        preMigrationStatus: release.target === "control-plane"
          ? (migrations.length === 0 ? "up-to-date" : "pending-forward-migrations")
          : "not-applicable",
        postMigrationStatus: "not-checked",
        pendingMigrations: migrations,
        appliedMigrations: { status: "unknown", names: [] },
        ...(release.target === "control-plane" ? { priorAndTargetReleaseCompatible: null } : {}),
      },
      stages: {
        "release-identity": "succeeded",
        build: "not-started",
        configuration: "succeeded",
        "migration-preflight": release.target === "control-plane" ? "succeeded" : "not-applicable",
      },
      recordedAt: new Date().toISOString(),
    }, null, 2)}\n`,
  );
}

function seedVerifiedPreviousRelease(target: "web" | "control-plane", releaseId: string): void {
  const releaseDirectory = join(hostRoot, "opt/awop/releases", releaseId);
  const recordDirectory = join(hostRoot, "var/lib/awop/deployments");
  const identity = /^(?:web|control-plane)-([a-f0-9]{12})-([a-f0-9]{16})$/u.exec(releaseId);
  assert.ok(identity, `invalid fixture release id: ${releaseId}`);
  const [, commitPrefix, digestPrefix] = identity;
  const commit = `${commitPrefix}${"a".repeat(28)}`;
  const artifactDigest = `${digestPrefix}${"b".repeat(48)}`;
  const sourceReleaseId = `${target}-${commitPrefix}`;
  mkdirSync(releaseDirectory, { recursive: true });
  mkdirSync(recordDirectory, { recursive: true });
  writeFileSync(
    join(recordDirectory, `${releaseId}.json`),
    `${JSON.stringify({
      schemaVersion: 1,
      environment: "staging",
      status: "succeeded",
      currentStage: "release-success",
      releaseId,
      sourceReleaseId,
      artifactDigest,
      target,
      application: { commit },
      stages: { "release-success": "succeeded" },
      migration: target === "control-plane"
        ? { postMigrationStatus: "up-to-date", appliedMigrations: { status: "none", names: [] } }
        : { postMigrationStatus: "not-applicable" },
    }, null, 2)}\n`,
  );
}

function runPreflight(
  artifact: DeploymentArtifact,
  options: {
    configPresent?: boolean;
    migrationTableExists?: boolean;
    migrationRows?: string;
    previousRelease?: string;
    missingPath?: string;
    missingSafetySetting?: string;
  } = {},
) {
  const release = JSON.parse(readFileSync(join(artifact.directory, "release-manifest.json"), "utf8")) as {
    target: "web" | "control-plane";
    application: { repository: string; branch: string; commit: string };
    migrationCompatibility?: string;
    publicBaseUrl: string;
    workflowRunId: string;
    workflowRunAttempt: string;
 };
 writeFileSync(callsFile, "");
  const capturedManifestPath = join(
    testRoot,
    artifact.releaseId + "-attempt-" + artifact.workflowRunAttempt + "-manifest.json",
  );
 const result = spawnSync(
    "bash",
    [
      preflightScript,
      release.target,
      artifact.sourceDirectory,
      release.application.commit,
      release.application.repository,
      release.application.branch,
      release.migrationCompatibility ?? "",
      release.publicBaseUrl,
      release.workflowRunId,
      release.workflowRunAttempt,
    ],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        DEPLOY_TEST_CALLS: callsFile,
        DEPLOY_TEST_CONFIG_PRESENT: String(options.configPresent ?? true),
        DEPLOY_TEST_MISSING_PATH: options.missingPath ?? "",
        DEPLOY_TEST_MISSING_SAFETY_SETTING: options.missingSafetySetting ?? "",
        DEPLOY_TEST_MIGRATION_TABLE_EXISTS: String(options.migrationTableExists ?? false),
        DEPLOY_TEST_MIGRATION_ROWS: options.migrationRows ?? "",
       DEPLOY_TEST_PREVIOUS_RELEASE: options.previousRelease ?? "",
       DEPLOY_TEST_RECORDS: recordsDirectory,
       DEPLOY_TEST_ROOT: hostRoot,
        DEPLOY_TEST_CAPTURE_MANIFEST: capturedManifestPath,
        AWOP_DEPLOY_TEST_MODE: "true",
        AWOP_STAGING_HOST: "fixture.invalid",
        AWOP_STAGING_SSH_KEY_FILE: sshKeyFile,
        AWOP_STAGING_KNOWN_HOSTS_FILE: knownHostsFile,
      },
    },
  );
  const recordPath = join(recordsDirectory, preflightRecordName(artifact));
  return {
    status: result.status,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
   calls: readFileSync(callsFile, "utf8"),
   record: existsSync(recordPath) ? JSON.parse(readFileSync(recordPath, "utf8")) as Record<string, unknown> : undefined,
    manifest: existsSync(capturedManifestPath)
      ? JSON.parse(readFileSync(capturedManifestPath, "utf8")) as Record<string, unknown>
      : undefined,
 };
}

function runDeploy(
  artifact: DeploymentArtifact,
  options: {
    configPresent?: boolean;
    missingPath?: string;
    previousRelease?: string;
    healthFails?: boolean;
    restartFails?: boolean;
    rollbackHealthFails?: boolean;
    pendingMigrations?: string[];
    previousSchemaIncompatible?: boolean;
    migrationApplyFails?: boolean;
    serviceStopFails?: boolean;
    seedPreflight?: boolean;
    postMigrationStatusFails?: boolean;
    recordParentInaccessible?: boolean;
  } = {},
) {
  if (options.seedPreflight !== false) seedSuccessfulPreflight(artifact, options.pendingMigrations);
  if (options.recordParentInaccessible) {
    const recordName = preflightRecordName(artifact);
    const recordPath = join(hostRoot, "var/lib/awop/deployments", recordName);
    copyFileSync(recordPath, join(recordsDirectory, recordName));
    rmSync(recordPath);
    chmodSync(inaccessibleRecordParent, 0);
  }
  rmSync(join(hostRoot, "migration-status-count"), { force: true });
  rmSync(join(hostRoot, "curl-count"), { force: true });
  rmSync(join(hostRoot, "restart-count"), { force: true });
  writeFileSync(callsFile, "");
  const result = spawnSync(
    "bash",
    [deployScript, artifact.directory, artifact.releaseId, "https://stg.awop.app"],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        DEPLOY_TEST_CALLS: callsFile,
        DEPLOY_TEST_CONFIG_PRESENT: String(options.configPresent ?? true),
        DEPLOY_TEST_MISSING_PATH: options.missingPath ?? "",
        DEPLOY_TEST_PREVIOUS_RELEASE: options.previousRelease ?? "",
        DEPLOY_TEST_HEALTH_FAIL: String(options.healthFails ?? false),
        DEPLOY_TEST_RESTART_FAIL: String(options.restartFails ?? false),
        DEPLOY_TEST_ROLLBACK_HEALTH_FAIL: String(options.rollbackHealthFails ?? false),
        DEPLOY_TEST_PREVIOUS_SCHEMA_INCOMPATIBLE: String(options.previousSchemaIncompatible ?? false),
        DEPLOY_TEST_EXPECT_NO_PENDING_MIGRATIONS: String(options.pendingMigrations?.length === 0),
        DEPLOY_TEST_POST_MIGRATION_STATUS_FAIL: String(options.postMigrationStatusFails ?? false),
        DEPLOY_TEST_RECORDS: recordsDirectory,
        DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE: String(options.recordParentInaccessible ?? false),
        DEPLOY_TEST_ROOT: hostRoot,
        AWOP_DEPLOY_TEST_MODE: "true",
        DEPLOY_TEST_PENDING_MIGRATION: "20260928000000_fixture_forward",
        DEPLOY_TEST_MIGRATION_APPLY_FAIL: String(options.migrationApplyFails ?? false),
        DEPLOY_TEST_SERVICE_STOP_FAIL: String(options.serviceStopFails ?? false),
      },
    },
  );
  const recordPath = join(recordsDirectory, `${artifact.releaseId}.json`);
  const attemptRecordPath = join(recordsDirectory, deploymentAttemptRecordName(artifact));
  return {
    status: result.status,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
    calls: readFileSync(callsFile, "utf8"),
    record: existsSync(recordPath) ? JSON.parse(readFileSync(recordPath, "utf8")) as Record<string, unknown> : undefined,
    attemptRecord: existsSync(attemptRecordPath) ? JSON.parse(readFileSync(attemptRecordPath, "utf8")) as Record<string, unknown> : undefined,
  };
}

test.after(() => {
  if (existsSync(inaccessibleRecordParent)) chmodSync(inaccessibleRecordParent, 0o750);
  if (existsSync(testRoot)) rmSync(testRoot, { recursive: true, force: true });
});

test.afterEach(() => {
  if (existsSync(inaccessibleRecordParent) && (statSync(inaccessibleRecordParent).mode & 0o777) === 0) {
    chmodSync(inaccessibleRecordParent, 0o750);
  }
});

test("Deploy reads a matching preflight record when its parent is inaccessible", () => {
  const artifact = createArtifact("1212121212121212121212121212121212121212");
  const result = runDeploy(artifact, { recordParentInaccessible: true });

  assert.equal(result.status, 0, result.output);
  assert.equal(result.record?.status, "succeeded");
  assert.match(result.calls, new RegExp(`^sudo -n cat -- .*\\/var\\/lib\\/awop\\/deployments\\/web-121212121212\\.attempt-${artifact.workflowRunId}-1\\.jsonimport assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
const repositoryRoot = resolve(process.cwd());
const deployScript = join(repositoryRoot, "deployment/staging/remote-deploy.sh");
const testRoot = mkdtempSync(join(tmpdir(), "awop-clean-deploy-"));
const fakeBin = join(testRoot, "bin");
const recordsDirectory = join(testRoot, "records");
const callsFile = join(testRoot, "calls.log");
const hostRoot = join(testRoot, "staging-host");
const inaccessibleRecordParent = join(hostRoot, "var/lib/awop");
const preflightScript = join(repositoryRoot, "deployment/staging/preflight.sh");
const sshKeyFile = join(testRoot, "fixture-ssh-key");
const knownHostsFile = join(testRoot, "fixture-known-hosts");
let nextWorkflowRunId = process.pid * 100000 + 10000;

mkdirSync(fakeBin);
mkdirSync(recordsDirectory);
mkdirSync(join(hostRoot, "etc/awop/secrets"), { recursive: true });
writeFileSync(
  join(hostRoot, "etc/awop/secrets/database-url"),
  "postgresql://fixture:fixture@127.0.0.1:5432/fixture?schema=public\n",
  { mode: 0o600 },
);
writeFileSync(sshKeyFile, "fixture key material is not used by the local SSH shim\n", { mode: 0o600 });
writeFileSync(knownHostsFile, "fixture host key is not used by the local SSH shim\n", { mode: 0o600 });

function executable(name: string, contents: string): void {
  const path = join(fakeBin, name);
  writeFileSync(path, contents);
  chmodSync(path, 0o755);
}

type DeploymentArtifact = {
  directory: string;
  sourceReleaseId: string;
  artifactDigest: string;
  releaseId: string;
  sourceDirectory: string;
  workflowRunId: string;
  workflowRunAttempt: string;
};

executable(
  "ssh",
  `#!/usr/bin/env bash
set -euo pipefail
while (($#)); do
  case "$1" in
    -p|-i|-o) shift 2 ;;
    *) shift; break ;;
  esac
done
if (($#)); then
  exec bash -c "$*"
fi
exec bash
`,
);
executable(
  "scp",
  `#!/usr/bin/env bash
set -euo pipefail
while (($#)); do
  case "$1" in
    -P|-i|-o) shift 2 ;;
    *) break ;;
  esac
done
source="$1"
destination="$2"
remote_path="\${destination#*:}"
mkdir -p "$(dirname "$remote_path")"
cp "$source" "$remote_path"
if [[ -n "\${DEPLOY_TEST_CAPTURE_MANIFEST:-}" ]]; then cp "$source" "$DEPLOY_TEST_CAPTURE_MANIFEST"; fi
`,
);
executable(
  "chmod",
  `#!/usr/bin/env bash
set -euo pipefail
arguments=()
for argument in "$@"; do
  [[ "$argument" == "--" ]] || arguments+=("$argument")
done
exec /bin/chmod "\${arguments[@]}"
`,
);
executable(
  "sudo",
  `#!/usr/bin/env bash
set -euo pipefail
printf 'sudo %s\\n' "$*" >> "$DEPLOY_TEST_CALLS"
if [[ "$1" == "-n" && "$2" == "true" ]]; then exit 0; fi
if [[ "$1" == "-n" && "$2" == "cat" ]]; then
  shift 2
  [[ "\${1:-}" == "--" ]] && shift
  record_path="$1"
  if [[ "\${DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE:-false}" == "true" && "$record_path" == */var/lib/awop/deployments/*.json ]]; then
    exec cat "$DEPLOY_TEST_RECORDS/$(basename "$record_path")"
  fi
  exec cat -- "$record_path"
fi
if [[ "$1" == "bash" && "$2" == "-s" ]]; then
  shift
  exec bash "$@"
fi
if [[ "$1" == "node" && "$2" == "--input-type=module" && "$3" == "-" ]]; then
  shift
  exec node "$@"
fi
if [[ "$1" == "-u" && "$3" == "test" && "$4" == "-r" ]]; then
  if [[ "$5" == "$DEPLOY_TEST_MISSING_PATH" || ( "$DEPLOY_TEST_MISSING_PATH" == */database-url && "$5" == */database-url ) ]]; then exit 1; fi
  if [[ "$5" == */etc/awop/web.env || "$5" == */etc/awop/control-plane.env ]]; then
    [[ "$DEPLOY_TEST_CONFIG_PRESENT" == "true" ]]
    exit
  fi
  exit 0
fi
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "grep" && "$4" == "-Fxq" ]]; then
  setting="$5"
  if [[ -n "\${DEPLOY_TEST_MISSING_SAFETY_SETTING:-}" && "$setting" == "$DEPLOY_TEST_MISSING_SAFETY_SETTING" ]]; then
    exit 1
  fi
  exit 0
fi
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "node" ]]; then
  shift 2
  exec "$@"
fi
if [[ "$1" == "systemctl" && "$2" == "restart" ]]; then
  count_file="$DEPLOY_TEST_ROOT/restart-count"
  count=0
  [[ ! -f "$count_file" ]] || count="$(cat "$count_file")"
  count=$((count + 1))
  printf '%s' "$count" > "$count_file"
  if [[ "$DEPLOY_TEST_RESTART_FAIL" == "true" && "$count" -eq 1 ]]; then exit 1; fi
  exit 0
fi
if [[ "$1" == "systemctl" && "$2" == "stop" ]]; then
  [[ "$DEPLOY_TEST_SERVICE_STOP_FAIL" != "true" ]]
  exit
fi
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "sh" && "$4" == "-c" ]]; then
  script="$5"
  if [[ "$script" == *"migrate status"* ]]; then
    status_count_file="$DEPLOY_TEST_ROOT/migration-status-count"
    status_count=0
    [[ ! -f "$status_count_file" ]] || status_count="$(cat "$status_count_file")"
    status_count=$((status_count + 1))
    printf '%s' "$status_count" > "$status_count_file"
    if [[ "$status_count" -eq 1 && "$DEPLOY_TEST_EXPECT_NO_PENDING_MIGRATIONS" != "true" ]]; then
      printf 'The following migration(s) have not yet been applied:\\n  %s\\n' "$DEPLOY_TEST_PENDING_MIGRATION"
    elif [[ "$status_count" -eq 2 && "$DEPLOY_TEST_PREVIOUS_SCHEMA_INCOMPATIBLE" == "true" ]]; then
      printf 'The following migration(s) have not yet been applied:\\n  legacy_migration\\n'
    elif [[ "$DEPLOY_TEST_POST_MIGRATION_STATUS_FAIL" == "true" ]]; then
      exit 1
    else
      printf 'Database schema is up to date!\\n'
    fi
    exit 0
  fi
  if [[ "$script" == *"npm run db:migrate"* ]]; then
    printf 'MIGRATION_APPLY\\n' >> "$DEPLOY_TEST_CALLS"
    [[ "$DEPLOY_TEST_MIGRATION_APPLY_FAIL" != "true" ]]
    exit
  fi
  if [[ "$script" == *"prisma validate"* ]]; then exit 0; fi
fi
if [[ "$1" == "stat" ]]; then
  last=""
  for value in "$@"; do last="$value"; done
  case "$last" in
    */etc/awop/secrets) printf 'awop-control-plane:awop-control-plane:700\\n' ;;
    *) printf 'awop-control-plane:awop-control-plane:600\\n' ;;
  esac
  exit
fi
if [[ "$1" == "install" ]]; then
  last=""
  previous=""
  for value in "$@"; do previous="$last"; last="$value"; done
  if [[ "\${DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE:-false}" == "true" && "$last" == */var/lib/awop/deployments* ]]; then
    if [[ " $* " == *" -d "* ]]; then exit; fi
    cp "$previous" "$DEPLOY_TEST_RECORDS/$(basename "$last")"
    exit
  fi
  if [[ " $* " == *" -d "* ]]; then mkdir -p "$last"; exit; fi
  mkdir -p "$(dirname "$last")"
  cp "$previous" "$last"
  if [[ "$last" == */var/lib/awop/deployments/*.json ]]; then
    cp "$previous" "$DEPLOY_TEST_RECORDS/$(basename "$last")"
  fi
  exit
fi
if [[ "$1" == "tar" ]]; then
  shift
  exec tar "$@"
fi
if [[ "$1" == "rm" || "$1" == "ln" || "$1" == "mv" ]]; then
  command="$1"
  shift
  if [[ "$command" == "mv" && "$1" == "-Tf" ]]; then
    shift
    source="$1"
    destination="$2"
    /bin/rm -f "$destination"
    /bin/mv -f "$source" "$destination"
    exit
  fi
  "/bin/$command" "$@"
  exit
fi
previous=""
last=""
for value in "$@"; do previous="$last"; last="$value"; done
if [[ "$last" == */var/lib/awop/deployments/*.json ]]; then
  cp "$previous" "$DEPLOY_TEST_RECORDS/$(basename "$last")"
fi
exit 0
`,
);
executable(
  "getent",
  `#!/usr/bin/env bash
exit 0
`,
);
executable(
  "psql",
  `#!/usr/bin/env bash
if [[ "$1" == "--version" ]]; then
  printf 'psql (PostgreSQL) 16.0\\n'
  exit
fi
if [[ "$*" == *"to_regclass"* ]]; then
  if [[ "\${DEPLOY_TEST_MIGRATION_TABLE_EXISTS:-false}" == "true" ]]; then
    printf 't\\n'
  else
    printf 'f\\n'
  fi
  exit
fi
if [[ "$*" == *"_prisma_migrations"* ]]; then
  printf '%s' "\${DEPLOY_TEST_MIGRATION_ROWS:-}"
  exit
fi
exit 2
`,
);
executable(
  "caddy",
  `#!/usr/bin/env bash
exit 0
`,
);
executable(
  "curl",
  `#!/usr/bin/env bash
printf 'curl %s\\n' "$*" >> "$DEPLOY_TEST_CALLS"
count_file="$DEPLOY_TEST_ROOT/curl-count"
count=0
[[ ! -f "$count_file" ]] || count="$(cat "$count_file")"
count=$((count + 1))
printf '%s' "$count" > "$count_file"
if [[ "$DEPLOY_TEST_HEALTH_FAIL" == "true" && "$count" -eq 1 ]]; then exit 22; fi
if [[ "$DEPLOY_TEST_ROLLBACK_HEALTH_FAIL" == "true" && "$count" -eq 2 ]]; then exit 22; fi
`,
);
executable(
  "readlink",
  `#!/usr/bin/env bash
last=""
for value in "$@"; do last="$value"; done
if [[ "$last" == */opt/awop/web || "$last" == */opt/awop/control-plane ]]; then
  [[ -z "$DEPLOY_TEST_PREVIOUS_RELEASE" ]] && exit 1
  printf '%s\\n' "$DEPLOY_TEST_ROOT$DEPLOY_TEST_PREVIOUS_RELEASE"
  exit 0
fi
exec /usr/bin/readlink "$@"
`,
);
executable(
  "sha256sum",
  `#!/usr/bin/env bash
if [[ "$1" == "-c" ]]; then shift; exec shasum -a 256 -c "$@"; fi
exec shasum -a 256 "$@"
`,
);

function computeArtifactDigest(directory: string): string {
  const hash = createHash("sha256");
  for (const name of ["application.tar.gz", "service.unit"]) {
    const content = readFileSync(join(directory, name));
    hash.update(name);
    hash.update("\0");
    hash.update(String(content.byteLength));
    hash.update("\0");
    hash.update(content);
    hash.update("\0");
  }
  return hash.digest("hex");
}

function writeArtifactChecksums(directory: string): void {
  const entries = ["application.tar.gz", "service.unit", "release-manifest.json"];
  const checksums = entries
    .map((entry) => {
      const digest = createHash("sha256").update(readFileSync(join(directory, entry))).digest("hex");
      return `${digest}  ${entry}`;
    })
    .join("\n");
  writeFileSync(join(directory, "SHA256SUMS"), `${checksums}\n`);
}

function writeArtifactManifest(
  directory: string,
  target: "web" | "control-plane",
  commit: string,
  workflowRunId: string,
  workflowRunAttempt: string,
): Readonly<{ sourceReleaseId: string; artifactDigest: string; releaseId: string }> {
  const artifactDigest = computeArtifactDigest(directory);
  const sourceReleaseId = `${target}-${commit.slice(0, 12)}`;
  const releaseId = `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`;
  writeFileSync(
    join(directory, "release-manifest.json"),
    `${JSON.stringify(
      {
        schemaVersion: 3,
        environment: "staging",
        target,
        sourceReleaseId,
        artifactDigest,
        releaseId,
        publicBaseUrl: "https://stg.awop.app",
        application: {
          repository: target === "web" ? "awop-work/awop-web" : "awop-work/awop-control-plane",
          branch: "develop",
          commit,
        },
        ...(target === "control-plane" ? { migrationCompatibility: "expand-compatible" } : {}),
        workflowRunId,
        workflowRunAttempt,
      },
      null,
      2,
    )}\n`,
  );
  return { sourceReleaseId, artifactDigest, releaseId };
}

function createArtifact(
  commit: string,
  target: "web" | "control-plane" = "web",
  workflowRunAttempt = "1",
): DeploymentArtifact {
  const directory = mkdtempSync(join(testRoot, "artifact-"));
  const workflowRunId = String(++nextWorkflowRunId);
  const applicationDirectory = join(directory, "application");
  mkdirSync(applicationDirectory);
  writeFileSync(join(applicationDirectory, "index.txt"), "fixture application\n");
  if (target === "control-plane") {
    const migrationsDirectory = join(applicationDirectory, "prisma", "migrations");
    const modelsDirectory = join(applicationDirectory, "prisma", "models");
    mkdirSync(migrationsDirectory, { recursive: true });
    mkdirSync(modelsDirectory, { recursive: true });
    writeFileSync(
      join(applicationDirectory, "prisma", "schema.prisma"),
      'generator client { provider = "prisma-client-js" }\ndatasource db { provider = "postgresql" url = env("DATABASE_URL") }\n',
    );
    writeFileSync(join(modelsDirectory, "fixture.prisma"), "model Fixture { id String @id }\n");
    for (const [name, sql] of [
      ["20260927000000_fixture_initial", "CREATE TABLE fixture (id text PRIMARY KEY);\n"],
      ["20260928000000_fixture_forward", "ALTER TABLE fixture ADD COLUMN label text;\n"],
    ]) {
      const migrationDirectory = join(migrationsDirectory, name);
      mkdirSync(migrationDirectory);
      writeFileSync(join(migrationDirectory, "migration.sql"), sql);
    }
  }
  execFileSync("tar", ["-czf", join(directory, "application.tar.gz"), "-C", applicationDirectory, "."]);
  writeFileSync(join(directory, "service.unit"), "[Service]\nExecStart=/usr/bin/env node\n");
  const identity = writeArtifactManifest(directory, target, commit, workflowRunId, workflowRunAttempt);
  writeArtifactChecksums(directory);
  return {
    directory,
    ...identity,
    sourceDirectory: applicationDirectory,
    workflowRunId,
    workflowRunAttempt,
  };
}

function createRetryArtifact(
  source: DeploymentArtifact,
  workflowRunAttempt: string,
): DeploymentArtifact {
  const directory = mkdtempSync(join(testRoot, "artifact-retry-"));
  copyFileSync(join(source.directory, "application.tar.gz"), join(directory, "application.tar.gz"));
  copyFileSync(join(source.directory, "service.unit"), join(directory, "service.unit"));
  const previous = JSON.parse(readFileSync(join(source.directory, "release-manifest.json"), "utf8")) as {
    target: "web" | "control-plane";
    application: { commit: string };
    workflowRunId: string;
  };
  const identity = writeArtifactManifest(
    directory,
    previous.target,
    previous.application.commit,
    previous.workflowRunId,
    workflowRunAttempt,
  );
  writeArtifactChecksums(directory);
  return {
    directory,
    ...identity,
    sourceDirectory: source.sourceDirectory,
    workflowRunId: previous.workflowRunId,
    workflowRunAttempt,
  };
}

function refreshArtifact(artifact: DeploymentArtifact): void {
  const archive = join(artifact.directory, "application.tar.gz");
  rmSync(archive, { force: true });
  execFileSync("tar", ["-czf", archive, "-C", artifact.sourceDirectory, "."]);
  const previous = JSON.parse(readFileSync(join(artifact.directory, "release-manifest.json"), "utf8")) as {
    target: "web" | "control-plane";
    application: { commit: string };
  };
  const identity = writeArtifactManifest(
    artifact.directory,
    previous.target,
    previous.application.commit,
    artifact.workflowRunId,
    artifact.workflowRunAttempt,
  );
  artifact.sourceReleaseId = identity.sourceReleaseId;
  artifact.artifactDigest = identity.artifactDigest;
  artifact.releaseId = identity.releaseId;
  writeArtifactChecksums(artifact.directory);
}

function deploymentAttemptRecordName(
  artifact: Pick<DeploymentArtifact, "releaseId" | "workflowRunId" | "workflowRunAttempt">,
): string {
  return `${artifact.releaseId}.attempt-${artifact.workflowRunId}-${artifact.workflowRunAttempt}.json`;
}

function preflightRecordName(
  artifact: Pick<DeploymentArtifact, "sourceReleaseId" | "workflowRunId" | "workflowRunAttempt">,
): string {
  return `${artifact.sourceReleaseId}.attempt-${artifact.workflowRunId}-${artifact.workflowRunAttempt}.json`;
}

function seedSuccessfulPreflight(artifact: DeploymentArtifact, pendingMigrations?: string[]): void {
  const recordPath = join(hostRoot, "var/lib/awop/deployments", preflightRecordName(artifact));
  if (existsSync(recordPath)) return;
  const release = JSON.parse(readFileSync(join(artifact.directory, "release-manifest.json"), "utf8")) as {
    target: "web" | "control-plane";
    application: Record<string, unknown>;
    migrationCompatibility?: string;
    workflowRunId?: string;
    workflowRunAttempt?: string;
  };
  const migrations = pendingMigrations ?? (release.target === "control-plane"
    ? ["20260928000000_fixture_forward"]
    : []);
  mkdirSync(join(hostRoot, "var/lib/awop/deployments"), { recursive: true });
  writeFileSync(
    recordPath,
    `${JSON.stringify({
      schemaVersion: 1,
      environment: "staging",
      status: "preflight-succeeded",
      currentStage: "preflight-complete",
      sourceReleaseId: artifact.sourceReleaseId,
      target: release.target,
      application: release.application,
      workflowRunId: release.workflowRunId,
      workflowRunAttempt: release.workflowRunAttempt,
      build: { status: "not-started", workflowRunId: null },
      migration: {
        compatibility: {
          declaration: release.migrationCompatibility ?? "not-applicable",
          verification: {
            status: release.target === "control-plane" ? "unverified" : "not-applicable",
            evidence: [],
          },
        },
        preMigrationStatus: release.target === "control-plane"
          ? (migrations.length === 0 ? "up-to-date" : "pending-forward-migrations")
          : "not-applicable",
        postMigrationStatus: "not-checked",
        pendingMigrations: migrations,
        appliedMigrations: { status: "unknown", names: [] },
        ...(release.target === "control-plane" ? { priorAndTargetReleaseCompatible: null } : {}),
      },
      stages: {
        "release-identity": "succeeded",
        build: "not-started",
        configuration: "succeeded",
        "migration-preflight": release.target === "control-plane" ? "succeeded" : "not-applicable",
      },
      recordedAt: new Date().toISOString(),
    }, null, 2)}\n`,
  );
}

function seedVerifiedPreviousRelease(target: "web" | "control-plane", releaseId: string): void {
  const releaseDirectory = join(hostRoot, "opt/awop/releases", releaseId);
  const recordDirectory = join(hostRoot, "var/lib/awop/deployments");
  const identity = /^(?:web|control-plane)-([a-f0-9]{12})-([a-f0-9]{16})$/u.exec(releaseId);
  assert.ok(identity, `invalid fixture release id: ${releaseId}`);
  const [, commitPrefix, digestPrefix] = identity;
  const commit = `${commitPrefix}${"a".repeat(28)}`;
  const artifactDigest = `${digestPrefix}${"b".repeat(48)}`;
  const sourceReleaseId = `${target}-${commitPrefix}`;
  mkdirSync(releaseDirectory, { recursive: true });
  mkdirSync(recordDirectory, { recursive: true });
  writeFileSync(
    join(recordDirectory, `${releaseId}.json`),
    `${JSON.stringify({
      schemaVersion: 1,
      environment: "staging",
      status: "succeeded",
      currentStage: "release-success",
      releaseId,
      sourceReleaseId,
      artifactDigest,
      target,
      application: { commit },
      stages: { "release-success": "succeeded" },
      migration: target === "control-plane"
        ? { postMigrationStatus: "up-to-date", appliedMigrations: { status: "none", names: [] } }
        : { postMigrationStatus: "not-applicable" },
    }, null, 2)}\n`,
  );
}

function runPreflight(
  artifact: DeploymentArtifact,
  options: {
    configPresent?: boolean;
    migrationTableExists?: boolean;
    migrationRows?: string;
    previousRelease?: string;
    missingPath?: string;
    missingSafetySetting?: string;
  } = {},
) {
  const release = JSON.parse(readFileSync(join(artifact.directory, "release-manifest.json"), "utf8")) as {
    target: "web" | "control-plane";
    application: { repository: string; branch: string; commit: string };
    migrationCompatibility?: string;
    publicBaseUrl: string;
    workflowRunId: string;
    workflowRunAttempt: string;
 };
 writeFileSync(callsFile, "");
  const capturedManifestPath = join(
    testRoot,
    artifact.releaseId + "-attempt-" + artifact.workflowRunAttempt + "-manifest.json",
  );
 const result = spawnSync(
    "bash",
    [
      preflightScript,
      release.target,
      artifact.sourceDirectory,
      release.application.commit,
      release.application.repository,
      release.application.branch,
      release.migrationCompatibility ?? "",
      release.publicBaseUrl,
      release.workflowRunId,
      release.workflowRunAttempt,
    ],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        DEPLOY_TEST_CALLS: callsFile,
        DEPLOY_TEST_CONFIG_PRESENT: String(options.configPresent ?? true),
        DEPLOY_TEST_MISSING_PATH: options.missingPath ?? "",
        DEPLOY_TEST_MISSING_SAFETY_SETTING: options.missingSafetySetting ?? "",
        DEPLOY_TEST_MIGRATION_TABLE_EXISTS: String(options.migrationTableExists ?? false),
        DEPLOY_TEST_MIGRATION_ROWS: options.migrationRows ?? "",
       DEPLOY_TEST_PREVIOUS_RELEASE: options.previousRelease ?? "",
       DEPLOY_TEST_RECORDS: recordsDirectory,
       DEPLOY_TEST_ROOT: hostRoot,
        DEPLOY_TEST_CAPTURE_MANIFEST: capturedManifestPath,
        AWOP_DEPLOY_TEST_MODE: "true",
        AWOP_STAGING_HOST: "fixture.invalid",
        AWOP_STAGING_SSH_KEY_FILE: sshKeyFile,
        AWOP_STAGING_KNOWN_HOSTS_FILE: knownHostsFile,
      },
    },
  );
  const recordPath = join(recordsDirectory, preflightRecordName(artifact));
  return {
    status: result.status,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
   calls: readFileSync(callsFile, "utf8"),
   record: existsSync(recordPath) ? JSON.parse(readFileSync(recordPath, "utf8")) as Record<string, unknown> : undefined,
    manifest: existsSync(capturedManifestPath)
      ? JSON.parse(readFileSync(capturedManifestPath, "utf8")) as Record<string, unknown>
      : undefined,
 };
}

function runDeploy(
  artifact: DeploymentArtifact,
  options: {
    configPresent?: boolean;
    missingPath?: string;
    previousRelease?: string;
    healthFails?: boolean;
    restartFails?: boolean;
    rollbackHealthFails?: boolean;
    pendingMigrations?: string[];
    previousSchemaIncompatible?: boolean;
    migrationApplyFails?: boolean;
    serviceStopFails?: boolean;
    seedPreflight?: boolean;
    postMigrationStatusFails?: boolean;
    recordParentInaccessible?: boolean;
  } = {},
) {
  if (options.seedPreflight !== false) seedSuccessfulPreflight(artifact, options.pendingMigrations);
  if (options.recordParentInaccessible) {
    const recordName = preflightRecordName(artifact);
    const recordPath = join(hostRoot, "var/lib/awop/deployments", recordName);
    copyFileSync(recordPath, join(recordsDirectory, recordName));
    rmSync(recordPath);
    chmodSync(inaccessibleRecordParent, 0);
  }
  rmSync(join(hostRoot, "migration-status-count"), { force: true });
  rmSync(join(hostRoot, "curl-count"), { force: true });
  rmSync(join(hostRoot, "restart-count"), { force: true });
  writeFileSync(callsFile, "");
  const result = spawnSync(
    "bash",
    [deployScript, artifact.directory, artifact.releaseId, "https://stg.awop.app"],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        DEPLOY_TEST_CALLS: callsFile,
        DEPLOY_TEST_CONFIG_PRESENT: String(options.configPresent ?? true),
        DEPLOY_TEST_MISSING_PATH: options.missingPath ?? "",
        DEPLOY_TEST_PREVIOUS_RELEASE: options.previousRelease ?? "",
        DEPLOY_TEST_HEALTH_FAIL: String(options.healthFails ?? false),
        DEPLOY_TEST_RESTART_FAIL: String(options.restartFails ?? false),
        DEPLOY_TEST_ROLLBACK_HEALTH_FAIL: String(options.rollbackHealthFails ?? false),
        DEPLOY_TEST_PREVIOUS_SCHEMA_INCOMPATIBLE: String(options.previousSchemaIncompatible ?? false),
        DEPLOY_TEST_EXPECT_NO_PENDING_MIGRATIONS: String(options.pendingMigrations?.length === 0),
        DEPLOY_TEST_POST_MIGRATION_STATUS_FAIL: String(options.postMigrationStatusFails ?? false),
        DEPLOY_TEST_RECORDS: recordsDirectory,
        DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE: String(options.recordParentInaccessible ?? false),
        DEPLOY_TEST_ROOT: hostRoot,
        AWOP_DEPLOY_TEST_MODE: "true",
        DEPLOY_TEST_PENDING_MIGRATION: "20260928000000_fixture_forward",
        DEPLOY_TEST_MIGRATION_APPLY_FAIL: String(options.migrationApplyFails ?? false),
        DEPLOY_TEST_SERVICE_STOP_FAIL: String(options.serviceStopFails ?? false),
      },
    },
  );
  const recordPath = join(recordsDirectory, `${artifact.releaseId}.json`);
  const attemptRecordPath = join(recordsDirectory, deploymentAttemptRecordName(artifact));
  return {
    status: result.status,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
    calls: readFileSync(callsFile, "utf8"),
    record: existsSync(recordPath) ? JSON.parse(readFileSync(recordPath, "utf8")) as Record<string, unknown> : undefined,
    attemptRecord: existsSync(attemptRecordPath) ? JSON.parse(readFileSync(attemptRecordPath, "utf8")) as Record<string, unknown> : undefined,
  };
}

test.after(() => {
  if (existsSync(inaccessibleRecordParent)) chmodSync(inaccessibleRecordParent, 0o750);
  if (existsSync(testRoot)) rmSync(testRoot, { recursive: true, force: true });
});

test.afterEach(() => {
  if (existsSync(inaccessibleRecordParent) && (statSync(inaccessibleRecordParent).mode & 0o777) === 0) {
    chmodSync(inaccessibleRecordParent, 0o750);
  }
});

test("Deploy reads a matching preflight record when its parent is inaccessible", () => {
  const artifact = createArtifact("1212121212121212121212121212121212121212");
  const result = runDeploy(artifact, { recordParentInaccessible: true });

  assert.equal(result.status, 0, result.output);
  assert.equal(result.record?.status, "succeeded");
  , "m"));
  assert.equal(statSync(inaccessibleRecordParent).mode & 0o777, 0);
});

test("a clean Staging host deploys with the same gates and records its release", () => {
  const artifact = createArtifact("1111111111111111111111111111111111111111");
  const result = runDeploy(artifact);

  assert.equal(result.status, 0, result.output);
  assert.match(result.calls, /sudo ln -s .*\/opt\/awop\/releases\/web-111111111111/);
  assert.match(result.calls, /sudo systemctl restart awop-web\.service/);
  assert.equal((result.calls.match(/^curl /gm) ?? []).length, 2);
  const configuration = result.calls.indexOf("sudo -u awop-web test -r ");
  const releasePreparation = result.calls.indexOf("sudo tar --no-same-owner");
  const applicationSwitch = result.calls.indexOf("sudo ln -s ");
  const restart = result.calls.indexOf("sudo systemctl restart awop-web.service");
  const localHealth = result.calls.indexOf("curl --fail");
  const publicHealth = result.calls.lastIndexOf("curl --fail");
  const successRecord = result.calls.lastIndexOf("/var/lib/awop/deployments/web-");
  assert.ok(configuration < releasePreparation);
  assert.ok(releasePreparation < applicationSwitch);
  assert.ok(applicationSwitch < restart);
  assert.ok(restart < localHealth);
  assert.ok(localHealth < publicHealth);
  assert.ok(publicHealth < successRecord);
  assert.equal(result.record?.status, "succeeded");
  assert.deepEqual(result.record?.stages, {
    "release-identity": "succeeded",
    build: "succeeded",
    configuration: "succeeded",
    "migration-preflight": "not-applicable",
    "release-preparation": "succeeded",
    migration: "not-applicable",
    "application-switch": "succeeded",
    "application-start": "succeeded",
    "local-health": "succeeded",
    "public-health": "succeeded",
    "release-success": "succeeded",
  });
});

test("a previous Staging release uses the same deploy sequence", () => {
  const artifact = createArtifact("2222222222222222222222222222222222222222");
  const result = runDeploy(artifact, {
    previousRelease: "/opt/awop/releases/web-111111111111",
  });

  assert.equal(result.status, 0, result.output);
  assert.match(result.calls, /sudo ln -s .*\/opt\/awop\/releases\/web-222222222222/);
  assert.match(result.calls, /sudo systemctl restart awop-web\.service/);
  assert.equal((result.calls.match(/^curl /gm) ?? []).length, 2);
  assert.equal(result.record?.status, "succeeded");
});

test("a same-artifact retry reuses the verified release without deleting or extracting it", () => {
  const commit = "abababababababababababababababababababab";
  const firstAttempt = createArtifact(commit);
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);

  const retryAttempt = createRetryArtifact(firstAttempt, "2");
  const retryResult = runDeploy(retryAttempt);

  assert.equal(retryResult.status, 0, retryResult.output);
  assert.match(retryResult.calls, /sudo ln -s .*\/opt\/awop\/releases\/web-abababababab/);
  assert.doesNotMatch(retryResult.calls, /sudo rm -rf .*\/opt\/awop\/releases\//);
  assert.doesNotMatch(retryResult.calls, /sudo tar --no-same-owner/);
  assert.equal(
    readFileSync(join(hostRoot, "opt/awop/releases", firstAttempt.releaseId, "index.txt"), "utf8"),
    "fixture application\n",
  );
});

test("the same source commit with a different Artifact gets a different release id", () => {
  const commit = "bcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbc";
  const first = createArtifact(commit);
  const second = createArtifact(commit, "web", "2");
  writeFileSync(join(second.sourceDirectory, "index.txt"), "different build output\n");
  refreshArtifact(second);

  assert.equal(first.sourceReleaseId, second.sourceReleaseId);
  assert.notEqual(first.artifactDigest, second.artifactDigest);
  assert.notEqual(first.releaseId, second.releaseId);

  const firstResult = runDeploy(first);
  const secondResult = runDeploy(second);
  assert.equal(firstResult.status, 0, firstResult.output);
  assert.equal(secondResult.status, 0, secondResult.output);
});

test("a release with different contents is retained and rejected before switching, whether active or not", () => {
  const commit = "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd";
  const firstAttempt = createArtifact(commit);
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);

  const releasePath = join(hostRoot, "opt/awop/releases", firstAttempt.releaseId);
  const releaseEntry = join(releasePath, "index.txt");
  writeFileSync(releaseEntry, "modified application\n");

  const inactiveRetry = createRetryArtifact(firstAttempt, "2");
  const inactiveResult = runDeploy(inactiveRetry);
  assert.notEqual(inactiveResult.status, 0);
  assert.match(inactiveResult.output, /existing release does not match the input artifact/i);
  assert.equal(inactiveResult.record?.status, "succeeded");
  assert.equal(inactiveResult.attemptRecord?.status, "failed");
  assert.equal(inactiveResult.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(inactiveResult.calls, /sudo rm -rf .*\/opt\/awop\/releases\/|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(readFileSync(releaseEntry, "utf8"), "modified application\n");

  const activeRetry = createRetryArtifact(firstAttempt, "3");
  const activeResult = runDeploy(activeRetry, {
    previousRelease: `/opt/awop/releases/${firstAttempt.releaseId}`,
  });
  assert.notEqual(activeResult.status, 0);
  assert.match(activeResult.output, /existing release does not match the input artifact/i);
  assert.equal(activeResult.record?.status, "succeeded");
  assert.equal(activeResult.attemptRecord?.status, "failed");
  assert.equal(activeResult.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(activeResult.calls, /sudo rm -rf .*\/opt\/awop\/releases\/|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(readFileSync(releaseEntry, "utf8"), "modified application\n");
});

test("a release with extra files fails the complete tree check", () => {
  const commit = "efefefefefefefefefefefefefefefefefefefef";
  const firstAttempt = createArtifact(commit);
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);

  const releasePath = join(hostRoot, "opt/awop/releases", firstAttempt.releaseId);
  const unexpectedEntry = join(releasePath, "unexpected.txt");
  writeFileSync(unexpectedEntry, "not present in the input artifact\n");
  const retryAttempt = createRetryArtifact(firstAttempt, "2");
  const retryResult = runDeploy(retryAttempt);

  assert.notEqual(retryResult.status, 0);
  assert.match(retryResult.output, /existing release does not match the input artifact/i);
  assert.equal(retryResult.attemptRecord?.status, "failed");
  assert.equal(retryResult.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(retryResult.calls, /sudo rm -rf .*\/opt\/awop\/releases\/|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(readFileSync(unexpectedEntry, "utf8"), "not present in the input artifact\n");
});

test("a release with a changed symlink target is retained and rejected before switching", () => {
  const commit = "ababcdababcdababcdababcdababcdababcdabcd";
  const firstAttempt = createArtifact(commit);
  symlinkSync("index.txt", join(firstAttempt.sourceDirectory, "index-link.txt"));
  refreshArtifact(firstAttempt);
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);

  const retryAttempt = createRetryArtifact(firstAttempt, "2");
  const releaseSymlink = join(hostRoot, "opt/awop/releases", firstAttempt.releaseId, "index-link.txt");
  rmSync(releaseSymlink);
  symlinkSync("missing-target.txt", releaseSymlink);
  const retryResult = runDeploy(retryAttempt);

  assert.notEqual(retryResult.status, 0);
  assert.match(retryResult.output, /existing release does not match the input artifact/i);
  assert.equal(retryResult.attemptRecord?.status, "failed");
  assert.equal(retryResult.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(retryResult.calls, /sudo rm -rf .*\/opt\/awop\/releases\/|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(readlinkSync(releaseSymlink), "missing-target.txt");
});

test("missing configuration stops before switching, restart, or health checks", () => {
  const artifact = createArtifact("3333333333333333333333333333333333333333");
  const result = runDeploy(artifact, { configPresent: false });

  assert.notEqual(result.status, 0);
  assert.doesNotMatch(result.calls, /sudo tar --no-same-owner/);
  assert.doesNotMatch(result.calls, /sudo ln -s/);
  assert.doesNotMatch(result.calls, /sudo systemctl restart/);
  assert.doesNotMatch(result.calls, /^curl /m);
  assert.equal(result.record?.status, "failed");
  assert.deepEqual(result.record?.stages, {
    "release-identity": "succeeded",
    build: "succeeded",
    configuration: "failed",
    "migration-preflight": "not-applicable",
  });
});

test("Control Plane preflight names a missing Safety Worker setting", () => {
  const artifact = createArtifact(
    "3434343434343434343434343434343434343434",
    "control-plane",
  );
  const result = runPreflight(artifact, {
    missingSafetySetting: "AWOP_CANCEL_BATCH_SIZE=10",
  });

  assert.notEqual(result.status, 0);
  assert.match(
    result.output,
    /Staging Safety Worker configuration is missing or drifted: AWOP_CANCEL_BATCH_SIZE\./u,
  );
  assert.equal(result.record?.status, "failed");
  assert.equal(result.record?.currentStage, "configuration");
});

test("a missing Control Plane database secret stops before migration and switching", () => {
  const artifact = createArtifact("4444444444444444444444444444444444444444", "control-plane");
  const result = runDeploy(artifact, { missingPath: "/etc/awop/secrets/database-url" });
  const migration = result.record?.migration as Record<string, unknown> | undefined;

  assert.notEqual(result.status, 0);
  assert.doesNotMatch(result.calls, /db:migrate|prisma migrate status/);
  assert.doesNotMatch(result.calls, /sudo ln -s/);
  assert.doesNotMatch(result.calls, /sudo systemctl restart/);
  assert.equal(result.record?.status, "failed");
  assert.deepEqual(migration?.compatibility, {
    declaration: "expand-compatible",
    verification: { status: "unverified", evidence: [] },
  });
  assert.equal(migration?.priorAndTargetReleaseCompatible, null);
  assert.deepEqual(result.record?.stages, {
    "release-identity": "succeeded",
    build: "succeeded",
    configuration: "failed",
    "migration-preflight": "succeeded",
  });
});

test("a Health failure records failure without recording release success", () => {
  const artifact = createArtifact("5555555555555555555555555555555555555555");
  const result = runDeploy(artifact, { healthFails: true });
  const stages = result.record?.stages as Record<string, string> | undefined;

  assert.notEqual(result.status, 0);
  assert.equal(result.record?.status, "failed");
  assert.equal(result.record?.currentStage, "local-health");
  assert.equal(stages?.["local-health"], "failed");
  assert.equal(stages?.["release-success"], undefined);
  assert.equal((result.calls.match(/^curl /gm) ?? []).length, 1);
  assert.match(result.calls, /sudo systemctl stop awop-web\.service/);
  assert.equal((result.attemptRecord?.rollback as Record<string, unknown>)?.status, "skipped");
});

test("a Health failure restores only a recorded prior Web release and audits the recovery checks", () => {
  const artifact = createArtifact("5757575757575757575757575757575757575757");
  const previousRelease = "/opt/awop/releases/web-444444444444-abcdef0123456789";
  seedVerifiedPreviousRelease("web", "web-444444444444-abcdef0123456789");
  const result = runDeploy(artifact, { healthFails: true, previousRelease });
  const rollback = result.attemptRecord?.rollback as Record<string, unknown> | undefined;

  assert.notEqual(result.status, 0);
  assert.equal(readlinkSync(join(hostRoot, "opt/awop/web")), join(hostRoot, previousRelease));
  assert.equal(rollback?.status, "succeeded");
  assert.equal(rollback?.healthStatus, "passed");
  assert.equal(rollback?.schemaStatus, "not-applicable");
  assert.equal((result.attemptRecord?.stages as Record<string, string>)?.["application-rollback"], "succeeded");
  assert.equal((result.calls.match(/^curl /gm) ?? []).length, 3);
});

test("an application start failure restores a verified prior release", () => {
  const artifact = createArtifact("5657575757575757575757575757575757575757");
  const previousRelease = "/opt/awop/releases/web-444444444444-abcdef0123456789";
  seedVerifiedPreviousRelease("web", "web-444444444444-abcdef0123456789");
  const result = runDeploy(artifact, { restartFails: true, previousRelease });
  const rollback = result.attemptRecord?.rollback as Record<string, unknown> | undefined;

  assert.notEqual(result.status, 0);
  assert.equal(readlinkSync(join(hostRoot, "opt/awop/web")), join(hostRoot, previousRelease));
  assert.equal(result.attemptRecord?.currentStage, "application-start");
  assert.equal(rollback?.status, "succeeded");
  assert.equal(rollback?.healthStatus, "passed");
});

test("Control Plane Health failure rolls back only after current Schema compatibility is verified", () => {
  const artifact = createArtifact("5858585858585858585858585858585858585858", "control-plane");
  const previousRelease = "/opt/awop/releases/control-plane-444444444444-abcdef0123456789";
  seedVerifiedPreviousRelease("control-plane", "control-plane-444444444444-abcdef0123456789");
  const result = runDeploy(artifact, { healthFails: true, previousRelease, pendingMigrations: [] });
  const rollback = result.attemptRecord?.rollback as Record<string, unknown> | undefined;

  assert.notEqual(result.status, 0);
  assert.equal(readlinkSync(join(hostRoot, "opt/awop/control-plane")), join(hostRoot, previousRelease));
  assert.equal(rollback?.status, "succeeded");
  assert.equal(rollback?.healthStatus, "passed");
  assert.equal(rollback?.schemaStatus, "passed");
  assert.equal((result.attemptRecord?.stages as Record<string, string>)?.["application-rollback"], "succeeded");
  assert.doesNotMatch(result.calls, /migrate reset|migrate resolve/i);
});

test("Control Plane Health failure with pending migrations keeps the Service stopped", () => {
  const artifact = createArtifact("5959595959595959595959595959595959595959", "control-plane");
  const previousRelease = "/opt/awop/releases/control-plane-444444444444-abcdef0123456789";
  seedVerifiedPreviousRelease("control-plane", "control-plane-444444444444-abcdef0123456789");
  const result = runDeploy(artifact, { healthFails: true, previousRelease });
  const rollback = result.attemptRecord?.rollback as Record<string, unknown> | undefined;

  assert.notEqual(result.status, 0);
  assert.equal(readlinkSync(join(hostRoot, "opt/awop/control-plane")), join(hostRoot, "opt/awop/releases", artifact.releaseId));
  assert.equal(rollback?.status, "skipped");
  assert.equal(rollback?.reason, "schema-compatibility-unverified");
  assert.equal(rollback?.schemaStatus, "not-confirmed");
  assert.match(result.calls, /sudo systemctl stop awop-control-plane\.service/);
  assert.doesNotMatch(result.calls, /sudo mv -Tf .*control-plane\.rollback/);
  assert.doesNotMatch(result.calls, /migrate reset|migrate resolve/i);
});

test("an unverifiable prior Control Plane Schema blocks automatic Rollback", () => {
  const artifact = createArtifact("5958585858585858585858585858585858585858", "control-plane");
  const previousRelease = "/opt/awop/releases/control-plane-444444444444-abcdef0123456789";
  seedVerifiedPreviousRelease("control-plane", "control-plane-444444444444-abcdef0123456789");
  const result = runDeploy(artifact, {
    healthFails: true,
    previousRelease,
    pendingMigrations: [],
    previousSchemaIncompatible: true,
  });
  const rollback = result.attemptRecord?.rollback as Record<string, unknown> | undefined;

  assert.notEqual(result.status, 0);
  assert.equal(readlinkSync(join(hostRoot, "opt/awop/control-plane")), join(hostRoot, "opt/awop/releases", artifact.releaseId));
  assert.equal(rollback?.status, "skipped");
  assert.equal(rollback?.reason, "schema-compatibility-unverified");
  assert.equal(rollback?.schemaStatus, "not-confirmed");
  assert.equal((result.attemptRecord?.migration as Record<string, unknown>)?.priorAndTargetReleaseCompatible, false);
  assert.match(result.calls, /sudo systemctl stop awop-control-plane\.service/);
});

test("Control Plane applies a forward Migration and rechecks status after switching", () => {
  const artifact = createArtifact("7777777777777777777777777777777777777777", "control-plane");
  const migrationsDirectory = join(artifact.sourceDirectory, "prisma/migrations");
  const initialMigration = "20260927000000_fixture_initial";
  const initialPath = join(migrationsDirectory, initialMigration, "migration.sql");
  const initialChecksum = createHash("sha256").update(readFileSync(initialPath)).digest("hex");
  const previousRelease = "/opt/awop/releases/control-plane-666666666666";
  const preflight = runPreflight(artifact, {
    migrationTableExists: true,
    migrationRows: `${initialMigration}|${initialChecksum}|applied\n`,
    previousRelease,
  });

  assert.equal(preflight.status, 0, preflight.output);
  assert.equal(preflight.record?.status, "preflight-succeeded");
  assert.equal(preflight.record?.previousReleaseId, "control-plane-666666666666");
  assert.equal((preflight.record?.migration as Record<string, unknown>)?.preMigrationStatus, "pending-forward-migrations");
  assert.deepEqual((preflight.record?.migration as Record<string, unknown>)?.pendingMigrations, [
    "20260928000000_fixture_forward",
  ]);

  const result = runDeploy(artifact, { previousRelease });
  const migration = result.record?.migration as Record<string, unknown> | undefined;
  const stages = result.record?.stages as Record<string, string> | undefined;
  const migrationApply = result.calls.indexOf("MIGRATION_APPLY");
  const priorServiceStop = result.calls.indexOf("sudo systemctl stop awop-control-plane.service");
  const applicationSwitch = result.calls.indexOf("sudo ln -s ");
  const localHealth = result.calls.indexOf("curl --fail");
  const migrationStatusCalls = [...result.calls.matchAll(/migrate status/g)].map((match) => match.index ?? -1);
  const publicHealth = result.calls.lastIndexOf("--resolve stg.awop.app:443:127.0.0.1");

  assert.equal(result.status, 0, result.output);
  assert.ok(migrationStatusCalls.length >= 2, `${result.output}\n${result.calls}`);
  assert.ok(migrationStatusCalls[0] < migrationApply);
  assert.ok(priorServiceStop >= 0 && priorServiceStop < migrationApply);
  assert.ok(migrationApply < applicationSwitch);
  assert.ok(applicationSwitch < localHealth);
  assert.ok(localHealth < migrationStatusCalls[1]);
  assert.ok(migrationStatusCalls[1] < publicHealth);
  assert.equal(result.record?.status, "succeeded");
  assert.equal(migration?.preMigrationStatus, "pending-forward-migrations");
  assert.equal(migration?.postMigrationStatus, "up-to-date");
  assert.deepEqual(migration?.appliedMigrations, {
    status: "applied",
    names: ["20260928000000_fixture_forward"],
  });
  assert.deepEqual(migration?.compatibility, {
    declaration: "expand-compatible",
    verification: { status: "unverified", evidence: [] },
  });
  assert.equal(migration?.priorAndTargetReleaseCompatible, null);
  assert.equal(migration?.priorServiceStopStatus, "succeeded");
  assert.match(migration?.compatibilityWindow as string, /prior service stops first to prevent old writes receiving the new PENDING default before switch/u);
  assert.match(migration?.compatibilityWindow as string, /initializes existing bindings as ACCEPTED/u);
  assert.equal(migration?.previousReleaseId, "control-plane-666666666666");
  assert.deepEqual(migration?.pendingMigrations, ["20260928000000_fixture_forward"]);
  assert.equal(stages?.["migration-apply"], "succeeded");
  assert.equal(stages?.["prior-service-stop"], "succeeded");
  assert.equal(stages?.["migration-recheck"], "succeeded");
});

test("a failed forward Migration stops before switching and records unknown partial state", () => {
  const artifact = createArtifact("8888888888888888888888888888888888888888", "control-plane");
  const previousRelease = "/opt/awop/releases/control-plane-666666666666";
  const preflight = runPreflight(artifact, {
    migrationTableExists: true,
    migrationRows: "20260927000000_fixture_initial|" +
      createHash("sha256")
        .update(readFileSync(join(artifact.sourceDirectory, "prisma/migrations/20260927000000_fixture_initial/migration.sql")))
        .digest("hex") +
      "|applied\n",
    previousRelease,
  });
  assert.equal(preflight.status, 0, preflight.output);

  const result = runDeploy(artifact, { previousRelease, migrationApplyFails: true });
  const migration = result.record?.migration as Record<string, unknown> | undefined;
  const stages = result.record?.stages as Record<string, string> | undefined;

  assert.notEqual(result.status, 0);
  assert.match(result.output, /forward Migration failed; deployment stopped/u);
  assert.match(result.calls, /MIGRATION_APPLY/u);
  assert.doesNotMatch(result.calls, /sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(result.record?.status, "failed");
  assert.equal(result.record?.currentStage, "migration-apply");
  assert.equal(result.record?.previousReleaseId, "control-plane-666666666666");
  assert.equal(migration?.preMigrationStatus, "pending-forward-migrations");
  assert.equal(migration?.postMigrationStatus, "not-checked");
  assert.deepEqual(migration?.appliedMigrations, { status: "unknown", names: [] });
  assert.equal(migration?.priorServiceStopStatus, "succeeded");
  assert.equal(stages?.["prior-service-stop"], "succeeded");
  assert.equal(stages?.["migration-apply"], "failed");
  assert.equal(stages?.["application-switch"], undefined);
  assert.equal(stages?.["release-success"], undefined);
});

test("failure to stop the prior Control Plane service stops before Migration", () => {
  const artifact = createArtifact("abababababababababababababababababababab", "control-plane");
  const result = runDeploy(artifact, {
    previousRelease: "/opt/awop/releases/control-plane-666666666666",
    serviceStopFails: true,
  });
  const migration = result.record?.migration as Record<string, unknown> | undefined;
  const stages = result.record?.stages as Record<string, string> | undefined;

  assert.notEqual(result.status, 0);
  assert.match(result.output, /Could not stop the prior Control Plane service before Migration/u);
  assert.match(result.calls, /sudo systemctl stop awop-control-plane\.service/u);
  assert.doesNotMatch(result.calls, /MIGRATION_APPLY|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(result.record?.status, "failed");
  assert.equal(result.record?.currentStage, "prior-service-stop");
  assert.equal(migration?.preMigrationStatus, "pending-forward-migrations");
  assert.equal(migration?.postMigrationStatus, "not-checked");
  assert.equal(migration?.priorServiceStopStatus, "failed");
  assert.deepEqual(migration?.appliedMigrations, { status: "not-attempted", names: [] });
  assert.equal(stages?.["prior-service-stop"], "failed");
  assert.equal(stages?.["migration-apply"], undefined);
  assert.equal(stages?.["release-success"], undefined);
});

test("a failed post-Migration check records verified partial deployment state", () => {
  const artifact = createArtifact("9999999999999999999999999999999999999999", "control-plane");
  const result = runDeploy(artifact, { postMigrationStatusFails: true });
  const migration = result.record?.migration as Record<string, unknown> | undefined;
  const stages = result.record?.stages as Record<string, string> | undefined;

  assert.notEqual(result.status, 0);
  assert.equal(result.record?.status, "failed");
  assert.equal(result.record?.currentStage, "migration-recheck");
  assert.equal(migration?.postMigrationStatus, "failed");
  assert.deepEqual(migration?.pendingMigrations, ["20260928000000_fixture_forward"]);
  assert.deepEqual(migration?.appliedMigrations, { status: "unknown", names: [] });
  assert.equal(stages?.["migration-apply"], "succeeded");
  assert.match(result.calls, /sudo systemctl stop awop-control-plane\.service/u);
  assert.equal((result.attemptRecord?.rollback as Record<string, unknown>)?.reason, "migration-state-unknown");
  assert.equal(migration?.priorServiceStopStatus, "not-required");
  assert.equal(stages?.["migration-recheck"], "failed");
  assert.equal(stages?.["release-success"], undefined);
});

test("same-release retries preserve successful provenance and reject stale preflight", () => {
  const commit = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const firstAttempt = createArtifact(commit);
  const firstResult = runDeploy(firstAttempt);
  const stableRecordPath = join(recordsDirectory, `${firstAttempt.releaseId}.json`);
  const successfulRecord = readFileSync(stableRecordPath, "utf8");

  assert.equal(firstResult.status, 0, firstResult.output);
  assert.equal(firstResult.record?.status, "succeeded");

  const retryAttempt = createRetryArtifact(firstAttempt, "2");
  const preflight = runPreflight(retryAttempt);
  assert.equal(preflight.status, 0, preflight.output);
  assert.equal(preflight.record?.status, "preflight-succeeded");
  assert.equal(readFileSync(stableRecordPath, "utf8"), successfulRecord);

  const failedRetry = runDeploy(retryAttempt, { healthFails: true, seedPreflight: false });
  assert.notEqual(failedRetry.status, 0);
  assert.equal(failedRetry.record?.status, "succeeded");
  assert.equal(failedRetry.attemptRecord?.status, "failed");
  assert.equal(failedRetry.attemptRecord?.workflowRunAttempt, "2");
  assert.equal(readFileSync(stableRecordPath, "utf8"), successfulRecord);

  const staleAttempt = createRetryArtifact(firstAttempt, "3");
  const staleDeploy = runDeploy(staleAttempt, { seedPreflight: false });
  assert.notEqual(staleDeploy.status, 0);
  assert.match(staleDeploy.output, /matching successful Staging preflight record/);
  assert.doesNotMatch(staleDeploy.calls, /sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(readFileSync(stableRecordPath, "utf8"), successfulRecord);
});

test("preflight rejects unreadable GitHub OAuth credentials before Build", () => {
  const artifact = createArtifact("abababababababababababababababababababab", "control-plane");
  const result = runPreflight(artifact, {
    missingPath: join(hostRoot, "etc/awop/secrets/github-oauth-client-id"),
  });

  assert.notEqual(result.status, 0);
  assert.match(result.output, /Missing or unreadable Staging secret/);
  assert.doesNotMatch(result.calls, /psql .*_prisma_migrations|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(result.record?.status, "failed");
  assert.equal(result.record?.currentStage, "configuration");
});

test("preflight configuration failure prevents Build and public switching", () => {
  const artifact = createArtifact("6666666666666666666666666666666666666666");
  const releaseId = artifact.releaseId;
  const workflow = readFileSync(join(repositoryRoot, ".github/workflows/deploy-staging.yml"), "utf8");
  const preflightStep = workflow.indexOf("Preflight Staging configuration and Migration status before Build");
  const buildStep = workflow.indexOf("Build target for Linux amd64");
  assert.ok(preflightStep >= 0 && preflightStep < buildStep);

  writeFileSync(callsFile, "");
  const result = spawnSync(
    "bash",
    [
      "-e",
      "-c",
      `bash "${preflightScript}" "web" "${artifact.sourceDirectory}" "6666666666666666666666666666666666666666" "awop-work/awop-web" "develop" "" "https://stg.awop.app" "${artifact.workflowRunId}" "${artifact.workflowRunAttempt}"; printf 'BUILD_STARTED\\n' >> "${callsFile}"; bash "${deployScript}" "${artifact.directory}" "${artifact.releaseId}" "https://stg.awop.app"`,
    ],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        DEPLOY_TEST_CALLS: callsFile,
        DEPLOY_TEST_CONFIG_PRESENT: "false",
        DEPLOY_TEST_MISSING_PATH: "",
        DEPLOY_TEST_PREVIOUS_RELEASE: "/opt/awop/releases/web-111111111111",
        DEPLOY_TEST_RECORDS: recordsDirectory,
        DEPLOY_TEST_ROOT: hostRoot,
        AWOP_DEPLOY_TEST_MODE: "true",
        AWOP_STAGING_HOST: "fixture.invalid",
        AWOP_STAGING_SSH_KEY_FILE: sshKeyFile,
        AWOP_STAGING_KNOWN_HOSTS_FILE: knownHostsFile,
      },
    },
  );
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  assert.notEqual(result.status, 0);
  assert.match(output, /Missing or unreadable staging configuration/);
  assert.doesNotMatch(readFileSync(callsFile, "utf8"), /BUILD_STARTED|sudo ln -s|^curl /m);
  const preflightRecord = JSON.parse(readFileSync(join(recordsDirectory, preflightRecordName(artifact)), "utf8")) as Record<string, unknown>;
  assert.equal(preflightRecord.status, "failed");
  assert.equal(preflightRecord.currentStage, "configuration");
  assert.equal(preflightRecord.previousReleaseId, "web-111111111111");
});

test("preflight Migration status failure prevents Build and public switching", () => {
  const artifact = createArtifact("8888888888888888888888888888888888888888", "control-plane");
  const releaseId = artifact.releaseId;
  const workflow = readFileSync(join(repositoryRoot, ".github/workflows/deploy-staging.yml"), "utf8");
  const preflightStep = workflow.indexOf("Preflight Staging configuration and Migration status before Build");
  const buildStep = workflow.indexOf("Build target for Linux amd64");
  assert.ok(preflightStep >= 0 && preflightStep < buildStep);

  writeFileSync(callsFile, "");
  const result = spawnSync(
    "bash",
    [
      "-e",
      "-c",
      `bash "${preflightScript}" "control-plane" "${artifact.sourceDirectory}" "8888888888888888888888888888888888888888" "awop-work/awop-control-plane" "develop" "expand-compatible" "https://stg.awop.app" "${artifact.workflowRunId}" "${artifact.workflowRunAttempt}"; printf 'BUILD_STARTED\\n' >> "${callsFile}"; bash "${deployScript}" "${artifact.directory}" "${releaseId}" "https://stg.awop.app"`,
    ],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        DEPLOY_TEST_CALLS: callsFile,
        DEPLOY_TEST_CONFIG_PRESENT: "true",
        DEPLOY_TEST_MISSING_PATH: "",
        DEPLOY_TEST_MIGRATION_TABLE_EXISTS: "true",
        DEPLOY_TEST_MIGRATION_ROWS: `unrecognized_migration|${"a".repeat(64)}|applied`,
        DEPLOY_TEST_PREVIOUS_RELEASE: "/opt/awop/releases/control-plane-111111111111",
        DEPLOY_TEST_RECORDS: recordsDirectory,
        DEPLOY_TEST_ROOT: hostRoot,
        AWOP_DEPLOY_TEST_MODE: "true",
        AWOP_STAGING_HOST: "fixture.invalid",
        AWOP_STAGING_SSH_KEY_FILE: sshKeyFile,
        AWOP_STAGING_KNOWN_HOSTS_FILE: knownHostsFile,
      },
    },
  );
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  assert.notEqual(result.status, 0);
  assert.match(output, /Migration status does not match the target tree/);
  assert.doesNotMatch(readFileSync(callsFile, "utf8"), /BUILD_STARTED|sudo ln -s|^curl /m);
  const preflightRecord = JSON.parse(readFileSync(join(recordsDirectory, preflightRecordName(artifact)), "utf8")) as Record<string, unknown>;
  assert.equal(preflightRecord.status, "failed");
  assert.equal(preflightRecord.currentStage, "migration-preflight");
  assert.equal(preflightRecord.previousReleaseId, "control-plane-111111111111");
});

test("Control Plane preflight schema checksum includes model files", () => {
  const artifact = createArtifact("abcdabcdabcdabcdabcdabcdabcdabcdabcdabcd", "control-plane");
  const modelPath = join(artifact.sourceDirectory, "prisma/models/fixture.prisma");
  const firstPreflight = runPreflight(artifact);

  assert.equal(firstPreflight.status, 0, firstPreflight.output);
  const firstChecksum = firstPreflight.manifest?.schemaChecksum;
  assert.equal(typeof firstChecksum, "string");

  writeFileSync(modelPath, "model Fixture { id String @id label String? }\n");
  const secondPreflight = runPreflight(artifact);

  assert.equal(secondPreflight.status, 0, secondPreflight.output);
  const changedChecksum = secondPreflight.manifest?.schemaChecksum;
  assert.notEqual(changedChecksum, firstChecksum);

  rmSync(modelPath);
  const deletedFilePreflight = runPreflight(artifact);
  assert.equal(deletedFilePreflight.status, 0, deletedFilePreflight.output);
  assert.notEqual(deletedFilePreflight.manifest?.schemaChecksum, changedChecksum);
});
