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
if [[ "$1" == "-n" && "$2" == "-u" && "$3" == "awop-control-plane" && "$4" == "bash" && "$5" == "-c" ]]; then
  shift 5
  exec bash -c "$@"
fi
if [[ "$1" == "-n" && "$2" == "test" ]]; then
  shift 2
  last=""
  for value in "$@"; do last="$value"; done
  if [[ "\${DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE:-false}" == "true" && "$last" == */var/lib/awop/deployments/*.json ]]; then
    test -e "\$DEPLOY_TEST_RECORDS/$(basename "$last")"
    exit
  fi
  exec test "$@"
fi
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
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "node" ]]; then
  shift 2
  exec "$@"
fi
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "sh" && "$4" == "-c" ]]; then
  script="$5"
  if [[ "$script" == *"migrate status"* ]]; then
    status_count_file="$DEPLOY_TEST_ROOT/migration-status-count"
    status_count=0
    [[ ! -f "$status_count_file" ]] || status_count="$(cat "$status_count_file")"
    status_count=$((status_count + 1))
    printf '%s' "$status_count" > "$status_count_file"
    if [[ "$status_count" -eq 1 ]]; then
      printf 'The following migration(s) have not yet been applied:\\n  %s\\n' "$DEPLOY_TEST_PENDING_MIGRATION"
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
if [[ "$1" == "chmod" && "$2" == "-R" && "$3" == "o-rwx" ]]; then
  chmod -R o-rwx "$4"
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
  "stat",
  `#!/usr/bin/env bash
set -euo pipefail
last=""
for argument in "$@"; do last="$argument"; done
case "$last" in
  */var/lib/awop/deployments/attestations) printf 'directory:root:root:755\\n' ;;
  */var/lib/awop/deployments/attestations/*.json) printf '%s\\n' "\${DEPLOY_TEST_ATTESTATION_FILE_STAT:-regular file:root:root:644}" ;;
  *) exit 1 ;;
esac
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
if [[ "$DEPLOY_TEST_HEALTH_FAIL" == "true" ]]; then exit 22; fi
`,
);
executable(
  "readlink",
  `#!/usr/bin/env bash
last=""
for value in "$@"; do last="$value"; done
if [[ "$last" == */opt/awop/web || "$last" == */opt/awop/control-plane ]]; then
  [[ -z "$DEPLOY_TEST_PREVIOUS_RELEASE" ]] && exit 1
  printf '%s\\n' "$DEPLOY_TEST_PREVIOUS_RELEASE"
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

function createArtifact(
  commit: string,
  target: "web" | "control-plane" = "web",
  workflowRunAttempt = "1",
): DeploymentArtifact {
  const directory = mkdtempSync(join(testRoot, "artifact-"));
  const releaseId = `${target}-${commit.slice(0, 12)}`;
  const workflowRunId = "10001";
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
  writeFileSync(
    join(directory, "release-manifest.json"),
    `${JSON.stringify(
      {
        schemaVersion: 2,
        environment: "staging",
        target,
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
  const entries = ["application.tar.gz", "service.unit", "release-manifest.json"];
  const checksums = entries
    .map((entry) => {
      const digest = createHash("sha256").update(readFileSync(join(directory, entry))).digest("hex");
      return `${digest}  ${entry}`;
    })
    .join("\n");
  writeFileSync(join(directory, "SHA256SUMS"), `${checksums}\n`);
  return { directory, releaseId, sourceDirectory: applicationDirectory, workflowRunId, workflowRunAttempt };
}

function refreshArtifact(artifact: DeploymentArtifact): void {
  const archive = join(artifact.directory, "application.tar.gz");
  rmSync(archive, { force: true });
  execFileSync("tar", ["-czf", archive, "-C", artifact.sourceDirectory, "."]);

  refreshArtifactChecksums(artifact);
}

function refreshArtifactChecksums(artifact: DeploymentArtifact): void {
  const entries = ["application.tar.gz", "service.unit", "release-manifest.json"];
  const checksums = entries
    .map((entry) => {
      const digest = createHash("sha256").update(readFileSync(join(artifact.directory, entry))).digest("hex");
      return `${digest}  ${entry}`;
    })
    .join("\n");
  writeFileSync(join(artifact.directory, "SHA256SUMS"), `${checksums}\n`);
}

function includeNextBuildId(artifact: DeploymentArtifact, buildId: string): void {
  const buildDirectory = join(artifact.sourceDirectory, ".next");
  mkdirSync(buildDirectory, { recursive: true });
  writeFileSync(join(buildDirectory, "BUILD_ID"), `${buildId}\n`);
  refreshArtifact(artifact);
}

function attemptRecordName(artifact: Pick<DeploymentArtifact, "releaseId" | "workflowRunId" | "workflowRunAttempt">): string {
  return `${artifact.releaseId}.attempt-${artifact.workflowRunId}-${artifact.workflowRunAttempt}.json`;
}

function removeIntegrityEvidenceFromSuccessfulRecords(artifact: DeploymentArtifact): {
  attemptContents: string;
  attemptPath: string;
  canonicalContents: string;
  canonicalPath: string;
} {
  const recordNames = [`${artifact.releaseId}.json`, attemptRecordName(artifact)];
  let canonicalContents = "";
  let attemptContents = "";

  for (const name of recordNames) {
    const hostRecordPath = join(hostRoot, "var/lib/awop/deployments", name);
    const record = JSON.parse(readFileSync(hostRecordPath, "utf8")) as Record<string, unknown>;
    delete record.applicationArtifactSha256;
    delete record.releaseTreeSha256;
    const legacyContents = `${JSON.stringify(record, null, 2)}\n`;
    writeFileSync(hostRecordPath, legacyContents);
    writeFileSync(join(recordsDirectory, name), legacyContents);
    if (name === recordNames[0]) canonicalContents = legacyContents;
    else attemptContents = legacyContents;
  }

  return {
    attemptContents,
    attemptPath: join(recordsDirectory, recordNames[1]),
    canonicalContents,
    canonicalPath: join(recordsDirectory, recordNames[0]),
  };
}

function writeLegacyReleaseAttestation(
  artifact: DeploymentArtifact,
  releaseTreeSha256: string,
): { contents: string; path: string } {
  const oldArtifactSha256 = createHash("sha256")
    .update(readFileSync(join(artifact.directory, "application.tar.gz")))
    .digest("hex");
  const manifest = JSON.parse(readFileSync(join(artifact.directory, "release-manifest.json"), "utf8")) as {
    application: { commit: string };
  };
  const attestation = {
    schemaVersion: 1,
    kind: "legacy-release-attestation",
    releaseId: artifact.releaseId,
    target: "control-plane",
    commit: manifest.application.commit,
    oldArtifactSha256,
    releaseTreeSha256,
    provenance: {
      provider: "github-actions",
      runId: artifact.workflowRunId,
      runAttempt: artifact.workflowRunAttempt,
      artifactId: "20002",
      bundleSha256: "b".repeat(64),
    },
  };
  const path = join(hostRoot, "var/lib/awop/deployments/attestations", `${artifact.releaseId}.json`);
  const contents = `${JSON.stringify(attestation, null, 2)}\n`;
  mkdirSync(join(hostRoot, "var/lib/awop/deployments/attestations"), { recursive: true });
  writeFileSync(path, contents, { mode: 0o644 });
  return { contents, path };
}

function prepareLegacyReleaseWithAttestation(
  artifact: DeploymentArtifact,
  options: { includeSymlink?: boolean } = {},
): {
  attemptRecordContents: string;
  attemptRecordPath: string;
  attestationContents: string;
  attestationPath: string;
  canonicalRecordContents: string;
  canonicalRecordPath: string;
  releasePath: string;
} {
  if (options.includeSymlink) {
    symlinkSync("index.txt", join(artifact.sourceDirectory, "index-link.txt"));
    refreshArtifact(artifact);
  }
  const deployResult = runDeploy(artifact);
  assert.equal(deployResult.status, 0, deployResult.output);
  const treeFingerprint = String(deployResult.attemptRecord?.releaseTreeSha256);
  assert.match(treeFingerprint, /^[0-9a-f]{64}$/u);
  const records = removeIntegrityEvidenceFromSuccessfulRecords(artifact);
  const attestation = writeLegacyReleaseAttestation(artifact, treeFingerprint);

  return {
    attemptRecordContents: records.attemptContents,
    attemptRecordPath: records.attemptPath,
    attestationContents: attestation.contents,
    attestationPath: attestation.path,
    canonicalRecordContents: records.canonicalContents,
    canonicalRecordPath: records.canonicalPath,
    releasePath: join(hostRoot, "opt/awop/releases", artifact.releaseId),
  };
}

function seedSuccessfulPreflight(artifact: DeploymentArtifact): void {
  const recordPath = join(hostRoot, "var/lib/awop/deployments", attemptRecordName(artifact));
  if (existsSync(recordPath)) return;
  const release = JSON.parse(readFileSync(join(artifact.directory, "release-manifest.json"), "utf8")) as {
    target: "web" | "control-plane";
    application: Record<string, unknown>;
    migrationCompatibility?: string;
    workflowRunId?: string;
    workflowRunAttempt?: string;
  };
  const pendingMigrations = release.target === "control-plane"
    ? ["20260928000000_fixture_forward"]
    : [];
  mkdirSync(join(hostRoot, "var/lib/awop/deployments"), { recursive: true });
  writeFileSync(
    recordPath,
    `${JSON.stringify({
      schemaVersion: 1,
      environment: "staging",
      status: "preflight-succeeded",
      currentStage: "preflight-complete",
      releaseId: artifact.releaseId,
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
        preMigrationStatus: release.target === "control-plane" ? "pending-forward-migrations" : "not-applicable",
        postMigrationStatus: "not-checked",
        pendingMigrations,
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

function runPreflight(
  artifact: DeploymentArtifact,
  options: {
    configPresent?: boolean;
    migrationTableExists?: boolean;
    migrationRows?: string;
    previousRelease?: string;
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
        DEPLOY_TEST_MISSING_PATH: "",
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
  const recordPath = join(recordsDirectory, attemptRecordName(artifact));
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
    seedPreflight?: boolean;
    postMigrationStatusFails?: boolean;
    recordParentInaccessible?: boolean;
    attestationFileStat?: string;
  } = {},
) {
  if (options.seedPreflight !== false) seedSuccessfulPreflight(artifact);
  if (options.recordParentInaccessible) {
    const recordName = attemptRecordName(artifact);
    const recordPath = join(hostRoot, "var/lib/awop/deployments", recordName);
    copyFileSync(recordPath, join(recordsDirectory, recordName));
    rmSync(recordPath);
    chmodSync(inaccessibleRecordParent, 0);
  }
  rmSync(join(hostRoot, "migration-status-count"), { force: true });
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
        DEPLOY_TEST_POST_MIGRATION_STATUS_FAIL: String(options.postMigrationStatusFails ?? false),
        DEPLOY_TEST_RECORDS: recordsDirectory,
        DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE: String(options.recordParentInaccessible ?? false),
        DEPLOY_TEST_ATTESTATION_FILE_STAT: options.attestationFileStat ?? "regular file:root:root:644",
        DEPLOY_TEST_ROOT: hostRoot,
        AWOP_DEPLOY_TEST_MODE: "true",
        DEPLOY_TEST_PENDING_MIGRATION: "20260928000000_fixture_forward",
        DEPLOY_TEST_MIGRATION_APPLY_FAIL: "false",
      },
    },
  );
  const recordPath = join(recordsDirectory, `${artifact.releaseId}.json`);
  const attemptRecordPath = join(recordsDirectory, attemptRecordName(artifact));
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
  assert.match(result.calls, /^sudo -n cat -- .*\/var\/lib\/awop\/deployments\/web-121212121212\.attempt-10001-1\.json$/m);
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

  const retryAttempt = createArtifact(commit, "web", "2");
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

test("a Control Plane rebuild with a different Next Build ID uses a separate immutable release", () => {
  const commit = "bcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbcbc";
  const firstAttempt = createArtifact(commit, "control-plane");
  includeNextBuildId(firstAttempt, "first-build-id");
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);

  const baseReleasePath = join(hostRoot, "opt/awop/releases", firstAttempt.releaseId);
  const firstAttemptRecordPath = join(recordsDirectory, attemptRecordName(firstAttempt));
  const canonicalSuccessPath = join(recordsDirectory, `${firstAttempt.releaseId}.json`);
  const previousSuccessRecord = readFileSync(canonicalSuccessPath, "utf8");
  const firstArtifactDigest = createHash("sha256")
    .update(readFileSync(join(firstAttempt.directory, "application.tar.gz")))
    .digest("hex");
  assert.equal(firstResult.attemptRecord?.applicationArtifactSha256, firstArtifactDigest);
  assert.match(String(firstResult.attemptRecord?.releaseTreeSha256), /^[0-9a-f]{64}$/u);
  const rebuiltArtifact = createArtifact(commit, "control-plane", "2");
  includeNextBuildId(rebuiltArtifact, "second-build-id");
  const artifactDigest = createHash("sha256")
    .update(readFileSync(join(rebuiltArtifact.directory, "application.tar.gz")))
    .digest("hex");
  const artifactReleaseId = `${firstAttempt.releaseId}-artifact-${artifactDigest}`;
  const artifactReleasePath = join(hostRoot, "opt/awop/releases", artifactReleaseId);
  const retryResult = runDeploy(rebuiltArtifact, {
    previousRelease: `/opt/awop/releases/${firstAttempt.releaseId}`,
  });

  assert.equal(retryResult.status, 0, retryResult.output);
  assert.equal(retryResult.record?.releaseDirectoryId, firstAttempt.releaseId);
  assert.ok(retryResult.calls.includes(`sudo ln -s ${artifactReleasePath} `));
  assert.equal(readFileSync(join(baseReleasePath, ".next/BUILD_ID"), "utf8"), "first-build-id\n");
  assert.equal(readFileSync(join(artifactReleasePath, ".next/BUILD_ID"), "utf8"), "second-build-id\n");
  assert.equal(JSON.parse(readFileSync(firstAttemptRecordPath, "utf8")).status, "succeeded");
  assert.equal(JSON.parse(readFileSync(firstAttemptRecordPath, "utf8")).releaseDirectoryId, firstAttempt.releaseId);
  assert.equal(readFileSync(canonicalSuccessPath, "utf8"), previousSuccessRecord);
  assert.equal(retryResult.attemptRecord?.releaseDirectoryId, artifactReleaseId);
  assert.equal(retryResult.attemptRecord?.status, "succeeded");
  assert.equal(retryResult.attemptRecord?.applicationArtifactSha256, artifactDigest);
  assert.match(String(retryResult.attemptRecord?.releaseTreeSha256), /^[0-9a-f]{64}$/u);

  const repeatedArtifact = createArtifact(commit, "control-plane", "3");
  includeNextBuildId(repeatedArtifact, "second-build-id");
  copyFileSync(
    join(rebuiltArtifact.directory, "application.tar.gz"),
    join(repeatedArtifact.directory, "application.tar.gz"),
  );
  refreshArtifactChecksums(repeatedArtifact);
  const repeatedResult = runDeploy(repeatedArtifact, {
    previousRelease: `/opt/awop/releases/${artifactReleaseId}`,
  });

  assert.equal(repeatedResult.status, 0, repeatedResult.output);
  assert.equal(repeatedResult.record?.releaseDirectoryId, firstAttempt.releaseId);
  assert.equal(repeatedResult.attemptRecord?.releaseDirectoryId, artifactReleaseId);
  assert.equal(readFileSync(canonicalSuccessPath, "utf8"), previousSuccessRecord);
  assert.doesNotMatch(repeatedResult.calls, /sudo tar --no-same-owner/);
  assert.equal(readFileSync(join(baseReleasePath, ".next/BUILD_ID"), "utf8"), "first-build-id\n");
  assert.equal(readFileSync(join(artifactReleasePath, ".next/BUILD_ID"), "utf8"), "second-build-id\n");
});

test("a conflicting Artifact-specific release is preserved and rejected before switching", () => {
  const commit = "cdcdababcdcdababcdcdababcdcdababcdcdabab";
  const firstAttempt = createArtifact(commit, "control-plane");
  includeNextBuildId(firstAttempt, "first-build-id");
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);

  const previousRecordPath = join(recordsDirectory, `${firstAttempt.releaseId}.json`);
  const previousRecord = readFileSync(previousRecordPath, "utf8");
  const rebuiltArtifact = createArtifact(commit, "control-plane", "2");
  includeNextBuildId(rebuiltArtifact, "second-build-id");
  const artifactDigest = createHash("sha256")
    .update(readFileSync(join(rebuiltArtifact.directory, "application.tar.gz")))
    .digest("hex");
  const artifactReleaseId = `${firstAttempt.releaseId}-artifact-${artifactDigest}`;
  const artifactReleasePath = join(hostRoot, "opt/awop/releases", artifactReleaseId);
  mkdirSync(join(artifactReleasePath, ".next"), { recursive: true });
  writeFileSync(join(artifactReleasePath, ".next/BUILD_ID"), "unexpected-build-id\n");

  const retryResult = runDeploy(rebuiltArtifact, {
    previousRelease: `/opt/awop/releases/${firstAttempt.releaseId}`,
  });

  assert.notEqual(retryResult.status, 0);
  assert.match(retryResult.output, /Artifact-specific release does not match the input Artifact/i);
  assert.equal(retryResult.record?.status, "succeeded");
  assert.equal(retryResult.attemptRecord?.status, "failed");
  assert.equal(retryResult.attemptRecord?.currentStage, "release-preparation");
  assert.equal(readFileSync(previousRecordPath, "utf8"), previousRecord);
  assert.equal(readFileSync(join(hostRoot, "opt/awop/releases", firstAttempt.releaseId, ".next/BUILD_ID"), "utf8"), "first-build-id\n");
  assert.equal(readFileSync(join(artifactReleasePath, ".next/BUILD_ID"), "utf8"), "unexpected-build-id\n");
  assert.doesNotMatch(retryResult.calls, /sudo tar --no-same-owner|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.doesNotMatch(retryResult.calls, /sudo rm -rf .*\/opt\/awop\/releases\//);
});

test("a rebuild refuses a modified existing release before preparing another Artifact", () => {
  const commit = "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd";
  const firstAttempt = createArtifact(commit);
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);

  const releasePath = join(hostRoot, "opt/awop/releases", firstAttempt.releaseId);
  const releaseEntry = join(releasePath, "index.txt");
  const canonicalSuccessPath = join(recordsDirectory, `${firstAttempt.releaseId}.json`);
  const canonicalSuccessRecord = readFileSync(canonicalSuccessPath, "utf8");
  writeFileSync(releaseEntry, "modified application\n");

  const inactiveRetry = createArtifact(commit, "web", "2");
  includeNextBuildId(inactiveRetry, "second-build-id");
  const inactiveArtifactDigest = createHash("sha256")
    .update(readFileSync(join(inactiveRetry.directory, "application.tar.gz")))
    .digest("hex");
  const artifactReleaseId = `${firstAttempt.releaseId}-artifact-${inactiveArtifactDigest}`;
  const artifactReleasePath = join(hostRoot, "opt/awop/releases", artifactReleaseId);
  const inactiveResult = runDeploy(inactiveRetry);
  assert.notEqual(inactiveResult.status, 0, inactiveResult.output);
  assert.match(inactiveResult.output, /integrity evidence|cannot be verified/i);
  assert.equal(inactiveResult.record?.status, "succeeded");
  assert.equal(inactiveResult.attemptRecord?.status, "failed");
  assert.equal(inactiveResult.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(inactiveResult.calls, /sudo tar --no-same-owner|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.doesNotMatch(inactiveResult.calls, /sudo rm -rf .*\/opt\/awop\/releases\//);
  assert.equal(readFileSync(releaseEntry, "utf8"), "modified application\n");
  assert.equal(existsSync(artifactReleasePath), false);
  assert.equal(readFileSync(canonicalSuccessPath, "utf8"), canonicalSuccessRecord);
});

test("a rebuild refuses an existing release with extra files", () => {
  const commit = "efefefefefefefefefefefefefefefefefefefef";
  const firstAttempt = createArtifact(commit);
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);

  const releasePath = join(hostRoot, "opt/awop/releases", firstAttempt.releaseId);
  const unexpectedEntry = join(releasePath, "unexpected.txt");
  const canonicalSuccessPath = join(recordsDirectory, `${firstAttempt.releaseId}.json`);
  const canonicalSuccessRecord = readFileSync(canonicalSuccessPath, "utf8");
  writeFileSync(unexpectedEntry, "not present in the input artifact\n");
  const retryAttempt = createArtifact(commit, "web", "2");
  includeNextBuildId(retryAttempt, "second-build-id");
  const artifactDigest = createHash("sha256")
    .update(readFileSync(join(retryAttempt.directory, "application.tar.gz")))
    .digest("hex");
  const artifactReleaseId = `${firstAttempt.releaseId}-artifact-${artifactDigest}`;
  const artifactReleasePath = join(hostRoot, "opt/awop/releases", artifactReleaseId);
  const retryResult = runDeploy(retryAttempt);

  assert.notEqual(retryResult.status, 0, retryResult.output);
  assert.match(retryResult.output, /integrity evidence|cannot be verified/i);
  assert.equal(retryResult.attemptRecord?.status, "failed");
  assert.equal(retryResult.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(retryResult.calls, /sudo tar --no-same-owner|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.doesNotMatch(retryResult.calls, /sudo rm -rf .*\/opt\/awop\/releases\//);
  assert.equal(readFileSync(unexpectedEntry, "utf8"), "not present in the input artifact\n");
  assert.equal(existsSync(artifactReleasePath), false);
  assert.equal(readFileSync(canonicalSuccessPath, "utf8"), canonicalSuccessRecord);
});

test("a rebuild refuses an existing release with a changed symlink target", () => {
  const commit = "ababcdababcdababcdababcdababcdababcdabcd";
  const firstAttempt = createArtifact(commit);
  symlinkSync("index.txt", join(firstAttempt.sourceDirectory, "index-link.txt"));
  refreshArtifact(firstAttempt);
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);
  const canonicalSuccessPath = join(recordsDirectory, `${firstAttempt.releaseId}.json`);
  const canonicalSuccessRecord = readFileSync(canonicalSuccessPath, "utf8");

  const retryAttempt = createArtifact(commit, "web", "2");
  symlinkSync("index.txt", join(retryAttempt.sourceDirectory, "index-link.txt"));
  includeNextBuildId(retryAttempt, "second-build-id");
  const releaseSymlink = join(hostRoot, "opt/awop/releases", firstAttempt.releaseId, "index-link.txt");
  rmSync(releaseSymlink);
  symlinkSync("missing-target.txt", releaseSymlink);
  const artifactDigest = createHash("sha256")
    .update(readFileSync(join(retryAttempt.directory, "application.tar.gz")))
    .digest("hex");
  const artifactReleaseId = `${firstAttempt.releaseId}-artifact-${artifactDigest}`;
  const artifactReleasePath = join(hostRoot, "opt/awop/releases", artifactReleaseId);
  const retryResult = runDeploy(retryAttempt);

  assert.notEqual(retryResult.status, 0, retryResult.output);
  assert.match(retryResult.output, /integrity evidence|cannot be verified/i);
  assert.equal(retryResult.attemptRecord?.status, "failed");
  assert.equal(retryResult.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(retryResult.calls, /sudo tar --no-same-owner|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.doesNotMatch(retryResult.calls, /sudo rm -rf .*\/opt\/awop\/releases\//);
  assert.equal(readlinkSync(releaseSymlink), "missing-target.txt");
  assert.equal(existsSync(artifactReleasePath), false);
  assert.equal(readFileSync(canonicalSuccessPath, "utf8"), canonicalSuccessRecord);
});

test("a different Artifact cannot replace an existing release without durable integrity evidence", () => {
  const commit = "dcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdc";
  const firstAttempt = createArtifact(commit, "control-plane");
  includeNextBuildId(firstAttempt, "first-build-id");
  const firstResult = runDeploy(firstAttempt);
  assert.equal(firstResult.status, 0, firstResult.output);

  const canonicalPath = join(hostRoot, "var/lib/awop/deployments", `${firstAttempt.releaseId}.json`);
  for (const name of [`${firstAttempt.releaseId}.json`, attemptRecordName(firstAttempt)]) {
    const recordPath = join(hostRoot, "var/lib/awop/deployments", name);
    const priorRecord = JSON.parse(readFileSync(recordPath, "utf8")) as Record<string, unknown>;
    delete priorRecord.applicationArtifactSha256;
    delete priorRecord.releaseTreeSha256;
    const legacyRecord = `${JSON.stringify(priorRecord, null, 2)}\n`;
    writeFileSync(recordPath, legacyRecord);
    writeFileSync(join(recordsDirectory, name), legacyRecord);
  }
  const rebuiltArtifact = createArtifact(commit, "control-plane", "2");
  includeNextBuildId(rebuiltArtifact, "second-build-id");
  const retryResult = runDeploy(rebuiltArtifact);

  assert.notEqual(retryResult.status, 0, retryResult.output);
  assert.match(retryResult.output, /integrity evidence|cannot be verified/i);
  assert.equal(retryResult.attemptRecord?.status, "failed");
  assert.equal(retryResult.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(retryResult.calls, /sudo tar --no-same-owner|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(JSON.parse(readFileSync(canonicalPath, "utf8")).status, "succeeded");
});

test("a matching legacy attestation permits a different immutable build and preserves old records", () => {
  const commit = "ababababcdcdabcdababababcdcdabcdabababcd";
  const firstAttempt = createArtifact(commit, "control-plane");
  includeNextBuildId(firstAttempt, "previous-build-id");
  const legacyRelease = prepareLegacyReleaseWithAttestation(firstAttempt);

  const rebuiltArtifact = createArtifact(commit, "control-plane", "2");
  includeNextBuildId(rebuiltArtifact, "new-build-id");
  const rebuiltArtifactSha256 = createHash("sha256")
    .update(readFileSync(join(rebuiltArtifact.directory, "application.tar.gz")))
    .digest("hex");
  const rebuiltReleasePath = join(
    hostRoot,
    "opt/awop/releases",
    `${firstAttempt.releaseId}-artifact-${rebuiltArtifactSha256}`,
  );
  const result = runDeploy(rebuiltArtifact, {
    previousRelease: `/opt/awop/releases/${firstAttempt.releaseId}`,
  });

  assert.equal(result.status, 0, result.output);
  assert.match(result.calls, /\/var\/lib\/awop\/deployments\/attestations\/control-plane-/);
  assert.equal(result.record?.status, "succeeded");
  assert.equal(result.attemptRecord?.releaseDirectoryId, `${firstAttempt.releaseId}-artifact-${rebuiltArtifactSha256}`);
  assert.equal(readFileSync(join(legacyRelease.releasePath, ".next/BUILD_ID"), "utf8"), "previous-build-id\n");
  assert.equal(readFileSync(join(rebuiltReleasePath, ".next/BUILD_ID"), "utf8"), "new-build-id\n");
  assert.equal(readFileSync(legacyRelease.canonicalRecordPath, "utf8"), legacyRelease.canonicalRecordContents);
  assert.equal(readFileSync(legacyRelease.attemptRecordPath, "utf8"), legacyRelease.attemptRecordContents);
  assert.equal(readFileSync(legacyRelease.attestationPath, "utf8"), legacyRelease.attestationContents);
  assert.doesNotMatch(result.calls, /sudo rm -rf .*\/opt\/awop\/releases\//);
});

test("a legacy attestation with mismatched release evidence cannot authorize a rebuild", () => {
  const commit = "cdcdcdcdababababcdcdcdcdababababcdcdcdcd";
  const firstAttempt = createArtifact(commit, "control-plane");
  includeNextBuildId(firstAttempt, "previous-build-id");
  const legacyRelease = prepareLegacyReleaseWithAttestation(firstAttempt);
  const tamperedAttestation = JSON.parse(legacyRelease.attestationContents) as Record<string, unknown>;
  tamperedAttestation.releaseTreeSha256 = "e".repeat(64);
  writeFileSync(legacyRelease.attestationPath, `${JSON.stringify(tamperedAttestation, null, 2)}\n`);

  const rebuiltArtifact = createArtifact(commit, "control-plane", "2");
  includeNextBuildId(rebuiltArtifact, "new-build-id");
  const result = runDeploy(rebuiltArtifact);

  assert.notEqual(result.status, 0, result.output);
  assert.match(result.output, /integrity evidence|cannot be verified/i);
  assert.equal(result.attemptRecord?.status, "failed");
  assert.equal(result.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(result.calls, /sudo tar --no-same-owner|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(readFileSync(join(legacyRelease.releasePath, ".next/BUILD_ID"), "utf8"), "previous-build-id\n");
  assert.equal(readFileSync(legacyRelease.canonicalRecordPath, "utf8"), legacyRelease.canonicalRecordContents);
});

test("a deployer-writable legacy attestation is not trusted", () => {
  const commit = "efefababefefababefefababefefababefefabab";
  const firstAttempt = createArtifact(commit, "control-plane");
  includeNextBuildId(firstAttempt, "previous-build-id");
  const legacyRelease = prepareLegacyReleaseWithAttestation(firstAttempt);

  const rebuiltArtifact = createArtifact(commit, "control-plane", "2");
  includeNextBuildId(rebuiltArtifact, "new-build-id");
  const result = runDeploy(rebuiltArtifact, {
    attestationFileStat: "regular file:awop-control-plane:awop-control-plane:664",
  });

  assert.notEqual(result.status, 0, result.output);
  assert.match(result.output, /integrity evidence|cannot be verified/i);
  assert.equal(result.attemptRecord?.status, "failed");
  assert.equal(result.attemptRecord?.currentStage, "release-preparation");
  assert.doesNotMatch(result.calls, /sudo tar --no-same-owner|sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(readFileSync(join(legacyRelease.releasePath, ".next/BUILD_ID"), "utf8"), "previous-build-id\n");
  assert.equal(readFileSync(legacyRelease.canonicalRecordPath, "utf8"), legacyRelease.canonicalRecordContents);
});

test("a valid legacy attestation does not authorize a changed existing release tree", async (context) => {
  for (const change of ["modified file", "extra file", "changed symlink target"] as const) {
    await context.test(change, () => {
      const commit = change === "modified file"
        ? "d".repeat(40)
        : change === "extra file"
          ? "e".repeat(40)
          : "ababcdababcdababcdababcdababcdababcdabcd";
      const firstAttempt = createArtifact(commit, "control-plane");
      includeNextBuildId(firstAttempt, "previous-build-id");
      const legacyRelease = prepareLegacyReleaseWithAttestation(firstAttempt, {
        includeSymlink: change === "changed symlink target",
      });
      const releaseEntry = join(legacyRelease.releasePath, "index.txt");
      const symlinkPath = join(legacyRelease.releasePath, "index-link.txt");
      if (change === "modified file") {
        writeFileSync(releaseEntry, "modified after attestation\n");
      } else if (change === "extra file") {
        writeFileSync(join(legacyRelease.releasePath, "unexpected.txt"), "not in the attested tree\n");
      } else {
        rmSync(symlinkPath);
        symlinkSync("missing-target.txt", symlinkPath);
      }

      const rebuiltArtifact = createArtifact(commit, "control-plane", "2");
      includeNextBuildId(rebuiltArtifact, "new-build-id");
      const rebuiltArtifactSha256 = createHash("sha256")
        .update(readFileSync(join(rebuiltArtifact.directory, "application.tar.gz")))
        .digest("hex");
      const rebuiltReleasePath = join(
        hostRoot,
        "opt/awop/releases",
        `${firstAttempt.releaseId}-artifact-${rebuiltArtifactSha256}`,
      );
      const result = runDeploy(rebuiltArtifact);

      assert.notEqual(result.status, 0, result.output);
      assert.match(result.output, /integrity evidence|cannot be verified/i);
      assert.equal(result.attemptRecord?.status, "failed");
      assert.equal(result.attemptRecord?.currentStage, "release-preparation");
      assert.doesNotMatch(result.calls, /sudo tar --no-same-owner|sudo ln -s|sudo systemctl restart|^curl /m);
      assert.doesNotMatch(result.calls, /sudo rm -rf .*\/opt\/awop\/releases\//);
      assert.equal(existsSync(rebuiltReleasePath), false);
      assert.equal(readFileSync(legacyRelease.canonicalRecordPath, "utf8"), legacyRelease.canonicalRecordContents);
      assert.equal(readFileSync(legacyRelease.attestationPath, "utf8"), legacyRelease.attestationContents);
      if (change === "modified file") assert.equal(readFileSync(releaseEntry, "utf8"), "modified after attestation\n");
      if (change === "extra file") assert.equal(readFileSync(join(legacyRelease.releasePath, "unexpected.txt"), "utf8"), "not in the attested tree\n");
      if (change === "changed symlink target") assert.equal(readlinkSync(symlinkPath), "missing-target.txt");
    });
  }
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
  const applicationSwitch = result.calls.indexOf("sudo ln -s ");
  const localHealth = result.calls.indexOf("curl --fail");
 const migrationStatusCalls = [...result.calls.matchAll(/migrate status/g)].map((match) => match.index ?? -1);
 const publicHealth = result.calls.lastIndexOf("--resolve stg.awop.app:443:127.0.0.1");

 assert.equal(result.status, 0, result.output);
 assert.ok(migrationStatusCalls.length >= 2, `${result.output}\n${result.calls}`);
  const releaseRoot = join(hostRoot, "opt/awop/releases", artifact.releaseId);
  assert.equal(statSync(join(releaseRoot, "prisma")).mode & 0o777, 0o750);
  assert.equal(statSync(join(releaseRoot, "prisma/schema.prisma")).mode & 0o777, 0o640);
  assert.equal(statSync(join(releaseRoot, "prisma/migrations")).mode & 0o777, 0o750);
  const migrationTreeValidation = result.calls.indexOf("sudo -n -u awop-control-plane bash -c");
  const prismaValidation = result.calls.indexOf('prisma" validate');
  assert.ok(migrationTreeValidation >= 0 && migrationTreeValidation < prismaValidation, result.calls);
  assert.match(result.calls.slice(migrationTreeValidation), /prisma\/migrations/);
  assert.ok(migrationStatusCalls[0] < migrationApply);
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
  assert.equal(migration?.previousReleaseId, "control-plane-666666666666");
  assert.deepEqual(migration?.pendingMigrations, ["20260928000000_fixture_forward"]);
  assert.equal(stages?.["migration-apply"], "succeeded");
  assert.equal(stages?.["migration-recheck"], "succeeded");
});

test("an invalid protected Migration tree stops before Migration or switching", () => {
  const artifact = createArtifact("9898989898989898989898989898989898989898", "control-plane");
  rmSync(join(artifact.sourceDirectory, "prisma/migrations/20260928000000_fixture_forward/migration.sql"));
  refreshArtifact(artifact);

  const result = runDeploy(artifact);
  const releaseRoot = join(hostRoot, "opt/awop/releases", artifact.releaseId);

  assert.notEqual(result.status, 0, result.output);
  assert.match(result.output, /Prisma schema or migration tree cannot be verified/);
  assert.equal(result.attemptRecord?.status, "failed");
  assert.equal(result.attemptRecord?.currentStage, "migration-preflight");
  assert.equal(statSync(join(releaseRoot, "prisma")).mode & 0o777, 0o750);
  assert.equal(statSync(join(releaseRoot, "prisma/schema.prisma")).mode & 0o777, 0o640);
  assert.doesNotMatch(result.calls, /prisma validate|migrate status|MIGRATION_APPLY|sudo ln -s|sudo systemctl restart|^curl /m);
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

  const retryAttempt = createArtifact(commit, "web", "2");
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

  const staleAttempt = createArtifact(commit, "web", "3");
  const staleDeploy = runDeploy(staleAttempt, { seedPreflight: false });
  assert.notEqual(staleDeploy.status, 0);
  assert.match(staleDeploy.output, /matching successful Staging preflight record/);
  assert.doesNotMatch(staleDeploy.calls, /sudo ln -s|sudo systemctl restart|^curl /m);
  assert.equal(readFileSync(stableRecordPath, "utf8"), successfulRecord);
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
  const preflightRecord = JSON.parse(readFileSync(join(recordsDirectory, attemptRecordName(artifact)), "utf8")) as Record<string, unknown>;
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
  const preflightRecord = JSON.parse(readFileSync(join(recordsDirectory, attemptRecordName(artifact)), "utf8")) as Record<string, unknown>;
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
