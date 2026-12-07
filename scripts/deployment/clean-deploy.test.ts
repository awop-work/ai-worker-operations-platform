import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  lstatSync,
  readdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
type RustReleaseInput = {
  environment: "staging" | "production";
  archive: string;
  output: string;
  bootstrap: string;
  source: string;
  commit: string;
  workflowRunId: string;
  workflowRunAttempt: string;
  stagingDirectory?: string;
};

function packageRustRelease(input: RustReleaseInput): void {
  const args = [
    "control-plane-rust-release",
    input.environment,
    input.archive,
    input.output,
    input.bootstrap,
    input.source,
    input.commit,
    input.workflowRunId,
    input.workflowRunAttempt,
  ];
  if (input.stagingDirectory) args.push(input.stagingDirectory);
  execFileSync("scripts/awop-ops", args, { stdio: "pipe" });
}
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
const remoteRoot = join(testRoot, "remote");
const hostBin = join(testRoot, "old-host-bin");
const noLocalNodeBin = join(testRoot, "no-local-node-bin");
const runtimeScript = `#!/bin/sh\nexec '${process.execPath}' "$@"\n`;
let nextWorkflowRunId = process.pid * 100000 + 10000;

mkdirSync(fakeBin);
mkdirSync(hostBin);
mkdirSync(noLocalNodeBin);
writeFileSync(join(noLocalNodeBin, "node"), "#!/bin/sh\necho 'unexpected local Node invocation' >&2\nexit 90\n", { mode: 0o755 });
writeFileSync(join(hostBin, "node"), '#!/bin/sh\nif [ "$1" = --version ]; then echo v22.0.0; else echo "host Node.js was used" >&2; exit 125; fi\n');
chmodSync(join(hostBin, "node"), 0o755);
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
  environment: "staging" | "production";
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
printf 'ssh %s\\n' "$*" >> "$DEPLOY_TEST_CALLS"
while (($#)); do
  case "$1" in
    -p|-i|-o) shift 2 ;;
    *) shift; break ;;
  esac
done
if (($#)); then
  command="$*"
  remote_prefix="/tmp/awop-"
  [[ "$command" == *"'$remote_prefix"* && "$command" != *..* ]] || exit 97
  command="\${command//$remote_prefix/$DEPLOY_TEST_REMOTE_ROOT/awop-}"
  case "$command" in
    "mkdir -p "*)
      bash -c "$command"
      if [[ "\${DEPLOY_TEST_TRANSFER_FAILURE:-}" == "mkdir" ]]; then exit 61; fi
      exit 0 ;;
    "rm -rf "*)
      if [[ "\${DEPLOY_TEST_CLEANUP_FAIL:-false}" == "true" ]]; then exit 79; fi
      exec bash -c "$command" ;;
    "bash -s -- "*)
      if [[ -n "\${DEPLOY_TEST_TRANSFER_FAILURE:-}" ]]; then exit 98; fi
      if [[ "\${DEPLOY_TEST_DROP_BINDING:-false}" == "true" ]]; then command="\${command% *}"; fi
      if [[ "\${DEPLOY_TEST_OLD_HOST_NODE:-false}" == "true" ]]; then export PATH="$DEPLOY_TEST_HOST_BIN:$PATH"; fi
      exec bash -c "$command" ;;
    *) exit 97 ;;
  esac
fi
exit 97
`,
);
executable(
  "scp",
  `#!/usr/bin/env bash
set -euo pipefail
printf 'scp %s\\n' "$*" >> "$DEPLOY_TEST_CALLS"
while (($#)); do
  case "$1" in
    -P|-i|-o) shift 2 ;;
    *) break ;;
  esac
done
destination="\${!#}"
remote_path="\${destination#*:}"
remote_prefix="/tmp/awop-"
remote_path="\${remote_path//$remote_prefix/$DEPLOY_TEST_REMOTE_ROOT/awop-}"
[[ "$remote_path" == "$DEPLOY_TEST_REMOTE_ROOT/awop-"* && "$remote_path" != *..* ]] || exit 97
mkdir -p "$remote_path"
while (($# > 1)); do
  source="$1"
  cp "$source" "$remote_path"
  if [[ "\${DEPLOY_TEST_DROP_DB:-false}" == "true" && "$(basename "$source")" == "awop-db" ]]; then rm "$remote_path/awop-db"; fi
  if [[ "\${DEPLOY_TEST_TAMPER_DB:-false}" == "true" && "$(basename "$source")" == "awop-db" ]]; then
    printf '# tampered\\n' >> "$remote_path/awop-db"
  fi
  if [[ "\${DEPLOY_TEST_TAMPER_RUNTIME:-false}" == "true" && "$(basename "$source")" =~ ^awop-(node|ops)$ ]]; then
    printf '# tampered\\n' >> "$remote_path/$(basename "$source")"
  fi
  if [[ -n "\${DEPLOY_TEST_CAPTURE_MANIFEST:-}" && "$(basename "$source")" == "preflight-manifest.json" ]]; then cp "$source" "$DEPLOY_TEST_CAPTURE_MANIFEST"; fi
  if [[ "$(basename "$source")" == "preflight-manifest.json" ]]; then
    if [[ "\${DEPLOY_TEST_TAMPER_MANIFEST:-false}" == "true" ]]; then printf ' ' >> "$remote_path/preflight-manifest.json"; fi
    if [[ -n "\${DEPLOY_TEST_SWAP_MANIFEST:-}" ]]; then cp "$DEPLOY_TEST_SWAP_MANIFEST" "$remote_path/preflight-manifest.json"; fi
    if [[ "\${DEPLOY_TEST_LINK_MANIFEST:-false}" == "true" ]]; then mv "$remote_path/preflight-manifest.json" "$remote_path/other.json"; ln -s other.json "$remote_path/preflight-manifest.json"; fi
  fi
  shift
done
if [[ "\${DEPLOY_TEST_TRANSFER_FAILURE:-}" == "scp" ]]; then
  printf 'partial archive\\n' > "$remote_path/application.tar.gz"
  exit 73
fi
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
if [[ "$1" == "-n" && "$2" == "sh" && "$3" == "-ec" && "$6" == "$DEPLOY_TEST_ROOT/etc/awop/hold-new-executions.deploy" ]]; then
  shift
  exec "$@"
fi
if [[ "$1" == "-n" && "$2" == "sh" && "$3" == "-ec" && "$5" == "awop-read-release-record" ]]; then
  record_path="$6"
  if [[ "\${DEPLOY_TEST_PRIOR_RECORD_FAILURE:-}" == "privilege" ]]; then exit 77; fi
  if [[ "\${DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE:-false}" == "true" ]]; then
    record_path="$DEPLOY_TEST_RECORDS/$(basename "$record_path")"
  fi
  if [[ "\${DEPLOY_TEST_PRIOR_RECORD_FAILURE:-}" == "read" ]]; then record_path="$DEPLOY_TEST_RECORDS"; fi
  if [[ "\${DEPLOY_TEST_PRIOR_RECORD_FAILURE:-}" == "parse" ]]; then
    record_path="$DEPLOY_TEST_ROOT/malformed-record.json"
    printf '{' > "$record_path"
  fi
  exec sh -ec "$4" "$5" "$record_path"
fi
if [[ "$1" == "-n" && ( "$2" == "node" || "$2" == */awop-node ) && "$3" == "--input-type=module" && "$4" == "-" ]]; then
  runtime="$2"
  if [[ "\${DEPLOY_TEST_PRIOR_RECORD_FAILURE:-}" == "privilege" ]]; then exit 77; fi
  record_path="$5"
  if [[ "\${DEPLOY_TEST_RECORD_PARENT_INACCESSIBLE:-false}" == "true" ]]; then
    record_path="$DEPLOY_TEST_RECORDS/$(basename "$record_path")"
  fi
  if [[ "\${DEPLOY_TEST_PRIOR_RECORD_FAILURE:-}" == "read" ]]; then record_path="$DEPLOY_TEST_RECORDS"; fi
  if [[ "\${DEPLOY_TEST_PRIOR_RECORD_FAILURE:-}" == "parse" ]]; then
    record_path="$DEPLOY_TEST_ROOT/malformed-record.json"
    printf '{' > "$record_path"
  fi
  exec "$runtime" --input-type=module - "$record_path"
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
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "test" && "$4" == "-f" ]]; then
  test -f "$5"
  exit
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
if [[ "$1" == "-u" && ( "$3" == "node" || "$3" == */awop-node || "$3" == */.awop-runtime/bin/node ) ]]; then
  shift 2
  exec "$@"
fi
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == */awop-ops && "$4" == "verify-control-plane-files" ]]; then
  shift 2
  exec "$@"
fi
if [[ "$1" == "chgrp" ]]; then exit 0; fi
if [[ "$1" == "-u" && "$2" == "awop-control-plane" && "$3" == "env" && "$6" == */awop-db ]]; then
  shift 2
  exec "$@"
fi
if [[ "$1" == "sha256sum" ]]; then exec "$@"; fi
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
  if [[ "$script" == *'/bin/awop-db'* ]]; then
    case "\${9}" in
      plan-local) printf '%s\\n' "\${DEPLOY_TEST_RUST_PLAN:?}" ;;
      apply-planned-local)
        [[ "$(cat "\${11}")" == "$DEPLOY_TEST_RUST_PLAN" ]] || exit 1
        [[ "$DEPLOY_TEST_MIGRATION_APPLY_FAIL" != "true" ]] || exit 1 ;;
      check-drain-local) [[ "$DEPLOY_TEST_DRAIN_BLOCKED" != "true" ]] || exit 1 ;;
      check-local)
        [[ "$DEPLOY_TEST_POST_MIGRATION_STATUS_FAIL" != "true" ]] || exit 1
        if [[ "$7" == "$DEPLOY_TEST_ROOT$DEPLOY_TEST_PREVIOUS_RELEASE" && "$DEPLOY_TEST_PREVIOUS_SCHEMA_INCOMPATIBLE" == "true" ]]; then exit 1; fi ;;
      *) exit 93 ;;
    esac
    exit 0
  fi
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
  if [[ "$script" == *"run db:migrate"* ]]; then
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
if [[ "$*" == *"--dump-header -"* ]]; then
  printf 'HTTP/1.1 200 OK\\r\\n'
  if [[ "$DEPLOY_TEST_ADMISSION_OPEN" != "true" || -f "$DEPLOY_TEST_ROOT/etc/awop/hold-new-executions.deploy" ]]; then printf 'X-AWOP-Admission: held\\r\\n'; fi
  exit 0
fi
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
  environment: DeploymentArtifact["environment"] = "staging",
): Readonly<{ sourceReleaseId: string; artifactDigest: string; releaseId: string }> {
  const artifactDigest = computeArtifactDigest(directory);
  const sourceReleaseId = `${target}-${commit.slice(0, 12)}`;
  const releaseId = `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`;
  writeFileSync(
    join(directory, "release-manifest.json"),
    `${JSON.stringify(
      {
        schemaVersion: 3,
        environment,
        target,
        sourceReleaseId,
        artifactDigest,
        releaseId,
        publicBaseUrl: environment === "production" ? "https://awop.app" : "https://stg.awop.app",
        application: {
          repository: target === "web" ? "awop-work/awop-web" : "awop-work/awop-control-plane",
          branch: environment === "production" ? "main" : "develop",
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
  environment: DeploymentArtifact["environment"] = "staging",
): DeploymentArtifact {
  const directory = mkdtempSync(join(testRoot, "artifact-"));
  const workflowRunId = String(++nextWorkflowRunId);
  const applicationDirectory = join(directory, "application");
  mkdirSync(applicationDirectory);
  writeFileSync(join(applicationDirectory, "index.txt"), "fixture application\n");
  const runtimeBin = join(applicationDirectory, ".awop-runtime/bin");
  mkdirSync(runtimeBin, { recursive: true });
  writeFileSync(join(runtimeBin, "node"), runtimeScript, { mode: 0o755 });
  writeFileSync(join(runtimeBin, "npm"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
  writeFileSync(join(applicationDirectory, ".awop-runtime-version"), `${process.versions.node}\n`);
  writeFileSync(join(directory, "awop-node"), runtimeScript, { mode: 0o755 });
  if (target === "control-plane") {
    writeFileSync(join(directory, "awop-db"), `#!/bin/sh
exec '${process.execPath}' -e '
const fs = require("fs");
const path = require("path");
if (process.argv[1] !== "plan-preflight-local" || process.argv.length !== 3 ||
    process.env.AWOP_DATABASE_URL_CREDENTIAL !== "database-url" ||
    process.env.CREDENTIALS_DIRECTORY !== process.env.DEPLOY_TEST_ROOT + "/etc/awop/secrets" ||
    fs.readFileSync(0, "utf8") !== "") process.exit(1);
const manifestPath = process.argv[2];
const binaryPath = path.join(path.dirname(manifestPath), "awop-db");
if ((fs.statSync(manifestPath).mode & 0o777) !== 0o640 ||
    (fs.statSync(binaryPath).mode & 0o777) !== 0o750) process.exit(1);
if (process.env.DEPLOY_TEST_BAD_PLAN === "true") { process.stdout.write(JSON.stringify({version: 1, pending: [{name:"wrong", checksum:"bad"}]})); process.exit(0); }
const source = JSON.parse(fs.readFileSync(manifestPath, "utf8")).migrations;
const rows = (process.env.DEPLOY_TEST_MIGRATION_ROWS || "").split("\\n").filter(Boolean);
const applied = new Set();
for (const row of rows) {
  const [name, checksum, status] = row.split("|");
  if (status === "rolled-back") continue;
  if (status !== "applied" || !source.some(m => m.name === name && m.checksum === checksum) || applied.has(name)) process.exit(1);
  applied.add(name);
}
const pending = source.filter(m => !applied.has(m.name));
process.stdout.write(JSON.stringify({ version: 1, pending }));
' "$@"
`, { mode: 0o755 });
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
  const identity = writeArtifactManifest(directory, target, commit, workflowRunId, workflowRunAttempt, environment);
  writeArtifactChecksums(directory);
  return {
    environment,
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
  copyFileSync(join(source.directory, "awop-node"), join(directory, "awop-node"));
  if (existsSync(join(source.directory, "awop-db"))) copyFileSync(join(source.directory, "awop-db"), join(directory, "awop-db"));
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
    source.environment,
  );
  writeArtifactChecksums(directory);
  return {
    environment: source.environment,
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
    artifact.environment,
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
      environment: artifact.environment,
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

let preflightOpsPath: string | undefined;

function preflightOpsExecutable(): string {
  if (preflightOpsPath) return preflightOpsPath;
  const cargo = join(repositoryRoot, "tools/awop-ops/cargo");
  execFileSync(cargo, ["build", "--offline"], { cwd: repositoryRoot });
  const { target_directory } = JSON.parse(execFileSync(
    cargo,
    ["metadata", "--offline", "--no-deps", "--format-version", "1"],
    { cwd: repositoryRoot, encoding: "utf8" },
  )) as { target_directory: string };
  preflightOpsPath = join(target_directory, "debug", "awop-ops");
  return preflightOpsPath;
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
    scriptRoot?: string;
    oldHostNode?: boolean;
    noLocalNode?: boolean;
    tamperRuntime?: boolean;
    tamperDb?: boolean;
    dropDb?: boolean;
    badPlan?: boolean;
    tamperManifest?: boolean;
    dropBinding?: boolean;
    swapManifest?: string;
    linkManifest?: boolean;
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
      join(options.scriptRoot ?? repositoryRoot, `deployment/${artifact.environment}/preflight.sh`),
      release.target,
      artifact.sourceDirectory,
      release.application.commit,
      release.application.repository,
      release.application.branch,
      release.migrationCompatibility ?? "",
      release.publicBaseUrl,
      release.workflowRunId,
      release.workflowRunAttempt,
      release.target === "control-plane" ? preflightOpsExecutable() : join(artifact.directory, "awop-node"),
      join(artifact.directory, "awop-db"),
    ],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: [fakeBin, ...(options.noLocalNode ? [noLocalNodeBin] : []), process.env.PATH ?? ""].join(":"),
        DEPLOY_TEST_CALLS: callsFile,
        DEPLOY_TEST_REMOTE_ROOT: remoteRoot,
        DEPLOY_TEST_CONFIG_PRESENT: String(options.configPresent ?? true),
        DEPLOY_TEST_MISSING_PATH: options.missingPath ?? "",
        DEPLOY_TEST_MISSING_SAFETY_SETTING: options.missingSafetySetting ?? "",
        DEPLOY_TEST_MIGRATION_TABLE_EXISTS: String(options.migrationTableExists ?? false),
        DEPLOY_TEST_MIGRATION_ROWS: options.migrationRows ?? "",
       DEPLOY_TEST_PREVIOUS_RELEASE: options.previousRelease ?? "",
       DEPLOY_TEST_RECORDS: recordsDirectory,
       DEPLOY_TEST_ROOT: hostRoot,
        DEPLOY_TEST_CAPTURE_MANIFEST: capturedManifestPath,
        DEPLOY_TEST_HOST_BIN: hostBin,
        DEPLOY_TEST_OLD_HOST_NODE: String(options.oldHostNode ?? false),
        DEPLOY_TEST_TAMPER_RUNTIME: String(options.tamperRuntime ?? false),
        DEPLOY_TEST_TAMPER_DB: String(options.tamperDb ?? false),
        DEPLOY_TEST_DROP_DB: String(options.dropDb ?? false),
        DEPLOY_TEST_BAD_PLAN: String(options.badPlan ?? false),
        DEPLOY_TEST_TAMPER_MANIFEST: String(options.tamperManifest ?? false),
        DEPLOY_TEST_DROP_BINDING: String(options.dropBinding ?? false),
        DEPLOY_TEST_SWAP_MANIFEST: options.swapManifest ?? "",
        DEPLOY_TEST_LINK_MANIFEST: String(options.linkManifest ?? false),
        AWOP_DEPLOY_TEST_MODE: "true",
        AWOP_STAGING_HOST: "fixture.invalid",
        AWOP_STAGING_SSH_KEY_FILE: sshKeyFile,
        AWOP_STAGING_KNOWN_HOSTS_FILE: knownHostsFile,
        AWOP_PRODUCTION_HOST: "fixture.invalid",
        AWOP_PRODUCTION_SSH_KEY_FILE: sshKeyFile,
        AWOP_PRODUCTION_KNOWN_HOSTS_FILE: knownHostsFile,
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
    priorRecordFailure?: "read" | "privilege" | "parse";
    requiredNodeVersion?: string;
    oldHostNode?: boolean;
    rustPlan?: unknown;
    drainBlocked?: boolean;
    g1Bootstrap?: boolean;
    admissionOpen?: boolean;
    useWrapper?: boolean;
    tamperDeployOps?: boolean;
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
  const publicBaseUrl = artifact.environment === "production" ? "https://awop.app" : "https://stg.awop.app";
  const isRust = JSON.parse(readFileSync(join(artifact.directory, "release-manifest.json"), "utf8")).runtime === "rust";
  const ops = isRust ? preflightOpsExecutable() : "";
  const opsArguments: string[] = [];
  if (isRust && !options.useWrapper) {
    const transferred = join(artifact.directory, "awop-ops");
    copyFileSync(ops, transferred);
    const checksum = createHash("sha256").update(readFileSync(ops)).digest("hex");
    if (options.tamperDeployOps) writeFileSync(transferred, "altered verifier");
    if (artifact.environment === "staging") opsArguments.push(options.g1Bootstrap ? "g1-a" : "");
    opsArguments.push(checksum);
  }
  const result = spawnSync(
    "bash",
    options.useWrapper
      ? [join(repositoryRoot, `deployment/${artifact.environment}/deploy.sh`), artifact.directory]
      : [join(repositoryRoot, `deployment/${artifact.environment}/remote-deploy.sh`), artifact.directory, artifact.releaseId, publicBaseUrl,
        options.requiredNodeVersion ?? readFileSync(join(repositoryRoot, ".nvmrc"), "utf8").trim(),
        createHash("sha256").update(readFileSync(join(artifact.directory, "awop-node"))).digest("hex"), ...opsArguments],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        DEPLOY_TARGET: isRust ? "control-plane" : "",
        AWOP_RUST_DEPLOY_OPS: ops,
        PATH: `${options.oldHostNode ? `${hostBin}:` : ""}${fakeBin}:${process.env.PATH ?? ""}`,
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
        DEPLOY_TEST_PRIOR_RECORD_FAILURE: options.priorRecordFailure ?? "",
        DEPLOY_TEST_ROOT: hostRoot,
        AWOP_DEPLOY_TEST_MODE: "true",
        DEPLOY_TEST_PENDING_MIGRATION: "20260928000000_fixture_forward",
        DEPLOY_TEST_MIGRATION_APPLY_FAIL: String(options.migrationApplyFails ?? false),
        DEPLOY_TEST_SERVICE_STOP_FAIL: String(options.serviceStopFails ?? false),
        DEPLOY_TEST_ADMISSION_OPEN: String(options.admissionOpen ?? false),
        DEPLOY_TEST_DRAIN_BLOCKED: String(options.drainBlocked ?? false),
        AWOP_STAGING_G1_BOOTSTRAP: String(options.g1Bootstrap ?? false),
        DEPLOY_TEST_RUST_PLAN: options.rustPlan === undefined ? "" : JSON.stringify(options.rustPlan),
        DEPLOY_TEST_REMOTE_ROOT: remoteRoot,
        GITHUB_RUN_ID: artifact.workflowRunId,
        GITHUB_RUN_ATTEMPT: artifact.workflowRunAttempt,
        AWOP_STAGING_HOST: "fixture.invalid",
        AWOP_STAGING_SSH_KEY_FILE: sshKeyFile,
        AWOP_STAGING_KNOWN_HOSTS_FILE: knownHostsFile,
        AWOP_PRODUCTION_HOST: "fixture.invalid",
        AWOP_PRODUCTION_SSH_KEY_FILE: sshKeyFile,
        AWOP_PRODUCTION_KNOWN_HOSTS_FILE: knownHostsFile,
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

function createPreflightScriptRoot(environment: DeploymentArtifact["environment"], nodeVersion: string): string {
  const scriptRoot = mkdtempSync(join(testRoot, `preflight-version-${environment}-`));
  const directory = join(scriptRoot, "deployment", environment);
  mkdirSync(directory, { recursive: true });
  for (const name of ["preflight.sh", "remote-preflight.sh"]) {
    copyFileSync(join(repositoryRoot, "deployment", environment, name), join(directory, name));
  }
  writeFileSync(join(scriptRoot, ".nvmrc"), `${nodeVersion}\n`);
  return scriptRoot;
}

function runDeployWrapper(artifact: DeploymentArtifact, nodeVersion: string, controlPlane = false) {
  const scriptRoot = mkdtempSync(join(testRoot, `deploy-version-${artifact.environment}-`));
  const directory = join(scriptRoot, "deployment", artifact.environment);
  const bin = join(scriptRoot, "bin");
  const calls = join(scriptRoot, "ssh-calls.log");
  mkdirSync(directory, { recursive: true });
  mkdirSync(bin);
  for (const name of ["deploy.sh", "remote-deploy.sh"]) {
    copyFileSync(join(repositoryRoot, "deployment", artifact.environment, name), join(directory, name));
  }
  writeFileSync(join(scriptRoot, ".nvmrc"), `${nodeVersion}\n`);
  writeFileSync(join(bin, "ssh"), '#!/bin/sh\nprintf "%s\\n" "$*" >> "$DEPLOY_TEST_CALLS"\n');
  writeFileSync(join(bin, "scp"), "#!/bin/sh\nexit 0\n");
  chmodSync(join(bin, "ssh"), 0o755);
  chmodSync(join(bin, "scp"), 0o755);
  if (controlPlane) {
    writeFileSync(join(bin, "node"), "#!/bin/sh\necho 'unexpected local Node invocation' >&2\nexit 90\n", { mode: 0o755 });
    const scripts = join(scriptRoot, "scripts");
    mkdirSync(scripts);
    writeFileSync(join(scripts, "awop-ops"), `#!/bin/sh
case "$1" in
  validate-control-plane-deploy)
    printf '%s\\n' "$1 $2" >> "$DEPLOY_TEST_CALLS"
    printf 'control-plane\\t%s\\t%s\\t%s\\trust\\t%s\\n' "$AWOP_TEST_RELEASE" "$AWOP_TEST_SOURCE" "$AWOP_TEST_URL" "$AWOP_TEST_RUNTIME_SHA"
    ;;
  accept-staging-receipt) cat >/dev/null ;;
  *) exit 91 ;;
esac
`, { mode: 0o755 });
  }
  const prefix = `AWOP_${artifact.environment.toUpperCase()}`;
  const result = spawnSync("bash", [join(directory, "deploy.sh"), artifact.directory], {
    cwd: repositoryRoot,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${bin}:${process.env.PATH ?? ""}`,
      DEPLOY_TEST_CALLS: calls,
      DEPLOY_TARGET: controlPlane ? "control-plane" : "",
      AWOP_RUST_DEPLOY_OPS: controlPlane ? preflightOpsExecutable() : "",
      AWOP_TEST_RELEASE: artifact.releaseId,
      AWOP_TEST_SOURCE: artifact.sourceReleaseId,
      AWOP_TEST_URL: artifact.environment === "production" ? "https://awop.app" : "https://stg.awop.app",
      AWOP_TEST_RUNTIME_SHA: createHash("sha256").update(runtimeScript).digest("hex"),
      GITHUB_RUN_ID: artifact.workflowRunId,
      GITHUB_RUN_ATTEMPT: artifact.workflowRunAttempt,
      [`${prefix}_HOST`]: "fixture.invalid",
      [`${prefix}_SSH_KEY_FILE`]: sshKeyFile,
      [`${prefix}_KNOWN_HOSTS_FILE`]: knownHostsFile,
    },
  });
  return {
    status: result.status,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
    calls: existsSync(calls) ? readFileSync(calls, "utf8") : "",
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

test("Rust Control Plane reruns the migration plan and promotes the checked Staging bytes", () => {
  const source = createArtifact("d1".repeat(20), "control-plane");
  const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid",
    "-c", "commit.gpgsign=false", "-C", source.sourceDirectory, ...args], { encoding: "utf8" }).trim();
  git("init", "-q");
  git("add", ".");
  git("commit", "-qm", "staged fixture");
  const commit = git("rev-parse", "HEAD");
  // A squash or merge can retain the full staged tree under a new commit ID.
  const mergedCommit = git("commit-tree", git("rev-parse", "HEAD^{tree}"), "-m", "squashed fixture");
  const payload = mkdtempSync(join(testRoot, "rust-payload-"));
  chmodSync(payload, 0o755);
  mkdirSync(join(payload, "bin"));
  const binary = Buffer.alloc(64);
  Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1]).copy(binary);
  binary.writeUInt16LE(62, 18);
  const migrations = ["20260927000000_fixture_initial", "20260928000000_fixture_forward"];
  const files: Record<string, string> = {};
  const write = (path: string, content: string | Buffer, mode = 0o644) => {
    writeFileSync(join(payload, path), content, { mode });
    files[path] = createHash("sha256").update(content).digest("hex");
  };
  write("bin/awop-control-plane", binary, 0o755);
  write("bin/awop-db", binary, 0o755);
  write("README.md", "Control Plane fixture\n");
  write("operations.json", "{}\n");
  mkdirSync(join(payload, "prisma/migrations"), { recursive: true });
  write("prisma/migrations/migration_lock.toml", 'provider = "postgresql"\n');
  const pending = migrations.map((name) => {
    mkdirSync(join(payload, "prisma/migrations", name));
    const path = `prisma/migrations/${name}/migration.sql`;
    write(path, readFileSync(join(source.sourceDirectory, path)));
    return { name, checksum: files[path] };
  });
  writeFileSync(join(payload, "RELEASE-MANIFEST.json"), JSON.stringify({
    version: 1, artifact: "control-plane-release", target: "x86_64-unknown-linux-gnu",
    protocolRevision: "a".repeat(40), cargoLockSha256: "b".repeat(64), files,
  }));
  const archive = join(source.directory, "rust.tar.gz");
  execFileSync("tar", ["--format=ustar", "-czf", archive, "-C", payload, "."]);

  const input = {
    archive,
    bootstrap: join(source.directory, "awop-node"),
    source: source.sourceDirectory,
    commit,
    workflowRunAttempt: "1",
  };
  const stageInput = {
    ...input, environment: "staging" as const, output: join(source.directory, "staging"),
    workflowRunId: String(++nextWorkflowRunId),
  };
  packageRustRelease(stageInput);
  const artifact = (env: typeof stageInput.environment | "production", directory: string, workflowRunId: string): DeploymentArtifact => {
    const { sourceReleaseId, artifactDigest, releaseId } = JSON.parse(readFileSync(join(directory, "release-manifest.json"), "utf8"));
    copyFileSync(join(source.directory, "awop-db"), join(directory, "awop-db"));
    return { ...source, directory, workflowRunId, environment: env, sourceReleaseId, artifactDigest, releaseId };
  };
  const stage = artifact("staging", stageInput.output, stageInput.workflowRunId);
  const stagePreflight = runPreflight(stage);
  assert.equal(stagePreflight.status, 0, stagePreflight.output);
  const stalePlan = runDeploy(stage, { seedPreflight: false, rustPlan: { version: 1, pending: [] } });
  assert.notEqual(stalePlan.status, 0, stalePlan.output);
  assert.match(stalePlan.output, /migration plan does not match/);
  assert.doesNotMatch(stalePlan.calls, /apply-planned-local|systemctl restart/);
  const accepting = runDeploy(stage, {
    seedPreflight: false,
    previousRelease: "/opt/awop/releases/control-plane-123456789abc-0123456789abcdef",
    admissionOpen: true,
    rustPlan: { version: 1, pending },
  });
  assert.equal(accepting.attemptRecord?.currentStage, "prior-drain");
  assert.notEqual(accepting.status, 0);
  assert.doesNotMatch(accepting.calls, /check-drain-local|apply-planned-local|sudo systemctl (stop|restart)/);
  const busyPrior = runDeploy(stage, {
    seedPreflight: false,
    previousRelease: "/opt/awop/releases/control-plane-123456789abc-0123456789abcdef",
    drainBlocked: true,
    rustPlan: { version: 1, pending },
  });
  assert.notEqual(busyPrior.status, 0);
  assert.equal(busyPrior.attemptRecord?.currentStage, "prior-drain");
  assert.match(busyPrior.calls, /check-drain-local/);
  assert.doesNotMatch(busyPrior.calls, /apply-planned-local|sudo systemctl (stop|restart)|sudo ln -s/);
  const failedStop = runDeploy(stage, {
    seedPreflight: false,
    previousRelease: "/opt/awop/releases/control-plane-123456789abc-0123456789abcdef",
    serviceStopFails: true,
    rustPlan: { version: 1, pending },
  });
  const stopMigration = failedStop.record?.migration as Record<string, unknown> | undefined;
  const stopStages = failedStop.record?.stages as Record<string, string> | undefined;
  assert.notEqual(failedStop.status, 0);
  assert.match(failedStop.output, /Could not stop the prior Control Plane service before Migration/);
  assert.match(failedStop.calls, /plan-local[\s\S]*sudo systemctl stop awop-control-plane\.service/);
  assert.doesNotMatch(failedStop.calls, /apply-planned-local|sudo ln -s|systemctl restart/);
  assert.equal(failedStop.record?.status, "failed");
  assert.equal(failedStop.record?.currentStage, "prior-service-stop");
  assert.equal(stopMigration?.priorServiceStopStatus, "failed");
  assert.deepEqual(stopMigration?.appliedMigrations, { status: "not-attempted", names: [] });
  assert.equal(stopStages?.["prior-service-stop"], "failed");
  assert.equal(stopStages?.["migration-apply"], undefined);
  assert.equal(stopStages?.["release-success"], undefined);
  assert.equal(existsSync(join(stage.directory, "accepted-release.json")), false);
  const failedMigration = runDeploy(stage, {
    seedPreflight: false, useWrapper: true, migrationApplyFails: true, rustPlan: { version: 1, pending },
  });
  assert.notEqual(failedMigration.status, 0, failedMigration.output);
  assert.match(failedMigration.output, /forward Migration failed/);
  assert.match(failedMigration.calls, /apply-planned-local[\s\S]*systemctl stop/);
  assert.doesNotMatch(failedMigration.calls, /systemctl restart/);
  assert.equal(existsSync(join(stage.directory, "accepted-release.json")), false);
  const busyAtRollback = runDeploy(stage, {
    seedPreflight: false,
    healthFails: true,
    drainBlocked: true,
    rustPlan: { version: 1, pending },
  });
  assert.notEqual(busyAtRollback.status, 0);
  assert.match(busyAtRollback.output, /Rollback deferred/);
  assert.match(busyAtRollback.calls, /systemctl restart[\s\S]*check-drain-local/);
  assert.doesNotMatch(busyAtRollback.calls, /systemctl stop|sudo ln -s .*\.rollback/);
  assert.equal((busyAtRollback.attemptRecord?.rollback as Record<string, unknown> | undefined)?.reason, "drain-incomplete-or-unavailable");
  const failedRecheck = runDeploy(stage, {
    seedPreflight: false,
    previousRelease: "/opt/awop/releases/control-plane-123456789abc-0123456789abcdef",
    postMigrationStatusFails: true,
    rustPlan: { version: 1, pending },
  });
  const recheckMigration = failedRecheck.record?.migration as Record<string, unknown> | undefined;
  const recheckStages = failedRecheck.record?.stages as Record<string, string> | undefined;
  assert.notEqual(failedRecheck.status, 0);
  assert.match(failedRecheck.output, /migration status did not pass after deployment/);
  assert.match(failedRecheck.calls, /apply-planned-local[\s\S]*sudo ln -s[\s\S]*systemctl restart[\s\S]*check-local[\s\S]*systemctl stop/);
  assert.equal(failedRecheck.record?.status, "failed");
  assert.equal(failedRecheck.record?.currentStage, "migration-recheck");
  assert.equal(recheckMigration?.postMigrationStatus, "failed");
  assert.deepEqual(recheckMigration?.appliedMigrations, { status: "unknown", names: [] });
  assert.equal(recheckStages?.["migration-apply"], "succeeded");
  assert.equal(recheckStages?.["migration-recheck"], "failed");
  assert.equal(recheckStages?.["release-success"], undefined);
  assert.equal(existsSync(join(stage.directory, "accepted-release.json")), false);
  const staged = runDeploy(stage, {
    seedPreflight: false, useWrapper: true, rustPlan: { version: 1, pending },
    previousRelease: "/opt/awop/releases/control-plane-123456789abc-0123456789abcdef",
  });
  assert.equal(staged.status, 0, staged.output);
  assert.match(staged.calls, /scp .*awop-ops/u);
  assert.doesNotMatch(staged.calls, /scp .*awop-node/u);
  assert.match(staged.calls, /sudo -u awop-control-plane .*\/awop-ops verify-control-plane-files/);
  assert.match(staged.calls, /plan-local[\s\S]*apply-planned-local[\s\S]*systemctl restart[\s\S]*check-local/);
  assert.doesNotMatch(staged.calls, /prisma.*migrate status|run db:migrate/);

  const accepted = join(stage.directory, "accepted-release.json");
  const stageRecord = readFileSync(accepted, "utf8");
  const productionInput = {
    ...input, environment: "production" as const, output: join(source.directory, "production"),
    workflowRunId: String(++nextWorkflowRunId), stagingDirectory: stage.directory,
  };
  writeFileSync(accepted, JSON.stringify({ ...JSON.parse(stageRecord), status: "failed" }));
  assert.throws(() => packageRustRelease(productionInput), /Staging acceptance does not match/);
  assert.equal(existsSync(productionInput.output), false);
  writeFileSync(accepted, stageRecord);
  packageRustRelease(productionInput);
  const production = artifact("production", productionInput.output, productionInput.workflowRunId);
  assert.equal(production.releaseId, stage.releaseId);
  assert.deepEqual(readFileSync(join(production.directory, "application.tar.gz")), readFileSync(join(stage.directory, "application.tar.gz")));

  for (const candidate of [stage, production]) {
    const tampered = runDeploy(candidate, { seedPreflight: false, tamperDeployOps: true });
    assert.notEqual(tampered.status, 0, tampered.output);
    assert.match(tampered.output, /deploy verifier checksum mismatch/);
    assert.doesNotMatch(tampered.calls, /apply-planned-local|sudo systemctl|sudo ln -s/);
    const path = join(candidate.directory, "release-manifest.json");
    const original = readFileSync(path, "utf8");
    for (const [field, value] of [
      ["schemaVersion", 2], ["target", "web"], ["artifactDigest", "bad"],
      ["sourceReleaseId", "bad"], ["releaseId", "bad"], ["publicBaseUrl", "https://invalid.example"],
      ["application", { commit: "A".repeat(40) }],
    ] as const) {
      writeFileSync(path, JSON.stringify({ ...JSON.parse(original), [field]: value }));
      const rejected = runDeploy(candidate, { seedPreflight: false, useWrapper: true });
      assert.notEqual(rejected.status, 0, `${field}: ${rejected.output}`);
      assert.equal(rejected.calls, "", field);
    }
    writeFileSync(path, original);
  }

  for (const failure of ["stop", "recheck"] as const) {
    const failureInput = {
      ...productionInput, output: join(source.directory, `production-${failure}`),
      workflowRunId: String(++nextWorkflowRunId),
    };
    packageRustRelease(failureInput);
    const candidate = artifact("production", failureInput.output, failureInput.workflowRunId);
    const preflight = runPreflight(candidate, { migrationTableExists: true });
    assert.equal(preflight.status, 0, preflight.output);
    const result = runDeploy(candidate, {
      seedPreflight: false,
      previousRelease: "/opt/awop/releases/control-plane-123456789abc-0123456789abcdef",
      serviceStopFails: failure === "stop",
      postMigrationStatusFails: failure === "recheck",
      rustPlan: { version: 1, pending },
    });
    const migration = result.attemptRecord?.migration as Record<string, unknown> | undefined;
    const stages = result.attemptRecord?.stages as Record<string, string> | undefined;
    assert.notEqual(result.status, 0, result.output);
    assert.equal(result.attemptRecord?.environment, "production");
    assert.equal(result.attemptRecord?.status, "failed");
    assert.equal(stages?.["admission-resume"], undefined);
    assert.equal(stages?.["release-success"], undefined);
    if (failure === "stop") {
      assert.match(result.output, /Could not stop the prior Control Plane service before Migration/);
      assert.match(result.calls, /plan-local[\s\S]*sudo systemctl stop awop-control-plane\.service/);
      assert.doesNotMatch(result.calls, /apply-planned-local|sudo ln -s|systemctl restart/);
      assert.equal(result.attemptRecord?.currentStage, "prior-service-stop");
      assert.equal(migration?.priorServiceStopStatus, "failed");
      assert.deepEqual(migration?.appliedMigrations, { status: "not-attempted", names: [] });
      assert.equal(stages?.["prior-service-stop"], "failed");
      assert.equal(stages?.["migration-apply"], undefined);
    } else {
      assert.match(result.output, /migration status did not pass after deployment/);
      assert.match(result.calls, /apply-planned-local[\s\S]*sudo ln -s[\s\S]*systemctl restart[\s\S]*check-local[\s\S]*systemctl stop/);
      assert.equal(result.attemptRecord?.currentStage, "migration-recheck");
      assert.equal(migration?.postMigrationStatus, "failed");
      assert.deepEqual(migration?.appliedMigrations, { status: "unknown", names: [] });
      assert.equal(stages?.["migration-apply"], "succeeded");
      assert.equal(stages?.["migration-recheck"], "failed");
      assert.equal(stages?.["application-stop"], "succeeded");
    }
  }

  const productionPreflight = runPreflight(production, {
    migrationTableExists: true,
    migrationRows: pending.map(({ name, checksum }) => `${name}|${checksum}|applied`).join("\n"),
  });
  assert.equal(productionPreflight.status, 0, productionPreflight.output);
  for (const environment of ["staging", "production"] as const) {
    const priorId = "control-plane-444444444444-abcdef0123456789";
    const priorPath = `/opt/awop/releases/${priorId}`;
    const priorRoot = join(hostRoot, priorPath);
    const priorRecordPath = join(hostRoot, "var/lib/awop/deployments", `${priorId}.json`);
    seedVerifiedPreviousRelease("control-plane", priorId);
    const priorRecord = JSON.parse(readFileSync(priorRecordPath, "utf8")) as Record<string, unknown>;
    priorRecord.environment = environment;
    priorRecord.runtime = "rust";
    mkdirSync(join(priorRoot, "bin"), { recursive: true });
    writeFileSync(join(priorRoot, "bin/awop-db"), binary, { mode: 0o755 });

    for (const failure of ["none", "identity", "evidence", "schema"] as const) {
      const record = structuredClone(priorRecord);
      if (failure === "identity") record.artifactDigest = "c".repeat(64);
      if (failure === "evidence") record.migration = { postMigrationStatus: "up-to-date", appliedMigrations: { status: "unknown", names: [] } };
      writeFileSync(priorRecordPath, JSON.stringify(record));
      const base = environment === "staging" ? stage : production;
      const directory = mkdtempSync(join(testRoot, "rust-recovery-"));
      for (const name of ["application.tar.gz", "service.unit", "release-manifest.json", "awop-node", "awop-db"]) {
        copyFileSync(join(base.directory, name), join(directory, name));
      }
      const candidate = { ...base, directory, workflowRunId: String(++nextWorkflowRunId) };
      const manifestPath = join(directory, "release-manifest.json");
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
      manifest.workflowRunId = candidate.workflowRunId;
      writeFileSync(manifestPath, JSON.stringify(manifest));
      writeArtifactChecksums(directory);
      const preflight = runPreflight(candidate, {
        migrationTableExists: true,
        migrationRows: pending.map(({ name, checksum }) => `${name}|${checksum}|applied`).join("\n"),
      });
      assert.equal(preflight.status, 0, preflight.output);
      const result = runDeploy(candidate, {
        seedPreflight: false, previousRelease: priorPath, healthFails: true,
        previousSchemaIncompatible: failure === "schema", rustPlan: { version: 1, pending: [] },
      });
      const attempt = result.attemptRecord;
      const stages = attempt?.stages as Record<string, string> | undefined;
      const rollback = attempt?.rollback as Record<string, unknown> | undefined;
      assert.notEqual(result.status, 0, result.output);
      assert.ok(attempt, result.output);
      assert.equal(attempt?.environment, environment);
      assert.equal(attempt?.releaseId, candidate.releaseId);
      assert.equal(attempt?.workflowRunId, candidate.workflowRunId);
      assert.equal(attempt?.previousReleaseId, priorId);
      assert.equal(attempt?.status, "failed");
      assert.equal(stages?.["local-health"], "failed");
      assert.equal(stages?.["release-success"], undefined);
      assert.equal(stages?.["admission-resume"], undefined);
      assert.doesNotMatch(result.calls, /apply-planned-local/);
      const priorCheck = `sh ${priorRoot} ${join(hostRoot, "etc/awop/secrets")} check-local ${priorRoot}/prisma/migrations`;
      const switchCall = `sudo ln -s ${priorRoot} ${join(hostRoot, "opt/awop/control-plane")}.rollback`;
      if (failure === "none") {
        const checkIndex = result.calls.indexOf(priorCheck);
        const switchIndex = result.calls.indexOf(switchCall);
        const secondCheck = result.calls.indexOf(priorCheck, checkIndex + 1);
        assert.ok(checkIndex >= 0 && switchIndex > checkIndex && secondCheck > switchIndex, result.calls);
        assert.match(result.calls.slice(switchIndex, secondCheck), /systemctl restart[\s\S]*curl .*--retry 15/);
        assert.match(result.calls.slice(secondCheck), /curl .*--resolve/);
        assert.equal(rollback?.status, "succeeded");
        assert.equal(rollback?.reason, "prior-release-restored");
        assert.equal(rollback?.healthStatus, "passed");
        assert.equal(rollback?.schemaStatus, "passed");
      } else {
        assert.equal(rollback?.status, "skipped");
        assert.equal(rollback?.reason, failure === "schema" ? "schema-compatibility-unverified" : "previous-release-unverified");
        assert.equal(stages?.["application-stop"], "succeeded");
        assert.equal(result.calls.includes(priorCheck), failure === "schema");
        assert.equal(result.calls.includes(switchCall), false);
        assert.match(result.calls, /sudo systemctl stop awop-control-plane\.service/);
      }
    }
  }
  const busyProduction = runDeploy(production, {
    seedPreflight: false,
    previousRelease: "/opt/awop/releases/control-plane-123456789abc-0123456789abcdef",
    drainBlocked: true,
    rustPlan: { version: 1, pending: [] },
  });
  assert.equal(busyProduction.attemptRecord?.currentStage, "prior-drain");
  assert.notEqual(busyProduction.status, 0);
  assert.doesNotMatch(busyProduction.calls, /apply-planned-local|sudo systemctl (stop|restart)|sudo ln -s/);
  const promoted = runDeploy(production, {
    seedPreflight: false, useWrapper: true, rustPlan: { version: 1, pending: [] },
    previousRelease: "/opt/awop/releases/control-plane-123456789abc-0123456789abcdef",
  });
  assert.equal(promoted.status, 0, promoted.output);
  assert.match(promoted.calls, /scp .*awop-ops/u);
  assert.doesNotMatch(promoted.calls, /scp .*awop-node/u);
  assert.doesNotMatch(promoted.calls, /apply-planned-local/);
  assert.deepEqual(promoted.record?.stagingRelease, {
    releaseId: stage.releaseId, workflowRunId: stage.workflowRunId, workflowRunAttempt: stage.workflowRunAttempt,
  });

  const mergedInput = { ...productionInput, commit: mergedCommit, output: join(source.directory, "merged-production") };
  packageRustRelease(mergedInput);
  const merged = artifact("production", mergedInput.output, mergedInput.workflowRunId);
  assert.deepEqual(readFileSync(join(merged.directory, "application.tar.gz")), readFileSync(join(stage.directory, "application.tar.gz")));
  const mergedPreflight = runPreflight(merged, {
    migrationTableExists: true,
    migrationRows: pending.map(({ name, checksum }) => `${name}|${checksum}|applied`).join("\n"),
  });
  assert.equal(mergedPreflight.status, 0, mergedPreflight.output);
  const deployMarker = join(hostRoot, "etc/awop/hold-new-executions.deploy");
  writeFileSync(deployMarker, "prior-attempt");
  const staleHold = runDeploy(merged, { seedPreflight: false, previousRelease: `/opt/awop/releases/${production.releaseId}`,
    rustPlan: { version: 1, pending: [] } });
  assert.notEqual(staleHold.status, 0);
  assert.match(staleHold.output, /earlier deployment hold/);
  assert.equal(readFileSync(deployMarker, "utf8"), "prior-attempt");
  assert.doesNotMatch(staleHold.calls, /sudo systemctl (stop|restart)|sudo ln -s/);
  rmSync(deployMarker);

  const upgraded = runDeploy(merged, { seedPreflight: false, previousRelease: `/opt/awop/releases/${production.releaseId}`,
    admissionOpen: true, pendingMigrations: [], rustPlan: { version: 1, pending: [] } });
  assert.equal(upgraded.status, 0, upgraded.output);
  assert.equal((upgraded.record?.application as { commit: string }).commit, mergedCommit);
  assert.deepEqual(upgraded.record?.stagingRelease, { commit, releaseId: stage.releaseId,
    workflowRunId: stage.workflowRunId, workflowRunAttempt: stage.workflowRunAttempt });
  assert.equal((upgraded.record?.stages as Record<string, string>)["admission-resume"], "succeeded");
  assert.equal(existsSync(deployMarker), false);
  writeFileSync(join(source.sourceDirectory, "unverified.txt"), "not staged");
  git("add", "unverified.txt");
  git("commit", "-qm", "different tree");
  assert.throws(() => packageRustRelease({ ...mergedInput, output: join(source.directory, "wrong-tree"),
    commit: git("rev-parse", "HEAD") }), /source trees differ/);

  // This main commit has no matching Staging release.
  const directInput = { ...input, environment: "production" as const, commit: git("rev-parse", "HEAD"),
    output: join(source.directory, "main-build"), workflowRunId: String(++nextWorkflowRunId) };
  assert.throws(() => packageRustRelease({ ...directInput, commit: mergedCommit }), /checkout does not match/);
  packageRustRelease(directInput);
  const direct = artifact("production", directInput.output, directInput.workflowRunId);
  const directPreflight = runPreflight(direct, {
    migrationTableExists: true, migrationRows: pending.map(({ name, checksum }) => `${name}|${checksum}|applied`).join("\n"),
  });
  assert.equal(directPreflight.status, 0, directPreflight.output);
  const directDeploy = runDeploy(direct, {
    seedPreflight: false, previousRelease: `/opt/awop/releases/${merged.releaseId}`,
    rustPlan: { version: 1, pending: [] },
  });
  assert.equal(directDeploy.status, 0, directDeploy.output);
  assert.equal(directDeploy.record?.builtFromCommit, directInput.commit);
  assert.equal(directDeploy.record?.stagingRelease, undefined);

  const manifestPath = join(direct.directory, "release-manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  delete manifest.builtFromCommit;
  writeFileSync(manifestPath, JSON.stringify(manifest));
  writeArtifactChecksums(direct.directory);
  const noProvenance = runDeploy(direct, { seedPreflight: false });
  assert.notEqual(noProvenance.status, 0);
  assert.match(noProvenance.output, /Missing Rust Production build provenance/);
  assert.doesNotMatch(noProvenance.calls, /sudo systemctl (stop|restart)|sudo ln -s/);

  const legacy = createArtifact("5a".repeat(20), "control-plane");
  const previousRelease = `/opt/awop/releases/${stage.releaseId}`;
  const repeatedBootstrap = runDeploy(createRetryArtifact(legacy, "4"), { previousRelease, pendingMigrations: [], g1Bootstrap: true, useWrapper: true });
  assert.notEqual(repeatedBootstrap.status, 0);
  assert.match(repeatedBootstrap.output, /Rust Control Plane is already active/);
  assert.doesNotMatch(repeatedBootstrap.calls, /MIGRATION_APPLY|sudo systemctl (stop|restart)|sudo ln -s/);
  const pendingCutback = runDeploy(legacy, { previousRelease });
  assert.notEqual(pendingCutback.status, 0);
  assert.match(pendingCutback.output, /cutback deferred/);
  assert.doesNotMatch(pendingCutback.calls, /MIGRATION_APPLY|sudo systemctl (stop|restart)|sudo ln -s/);
  const busyCutback = runDeploy(createRetryArtifact(legacy, "2"), { previousRelease, pendingMigrations: [], drainBlocked: true });
  assert.notEqual(busyCutback.status, 0);
  assert.match(busyCutback.calls, /check-local[\s\S]*check-drain-local/);
  assert.doesNotMatch(busyCutback.calls, /MIGRATION_APPLY|sudo systemctl (stop|restart)|sudo ln -s/);
  const cutback = runDeploy(createRetryArtifact(legacy, "3"), { previousRelease, pendingMigrations: [] });
  assert.equal(cutback.status, 0, cutback.output);
  assert.match(cutback.calls, /check-drain-local[\s\S]*systemctl restart/);
  assert.doesNotMatch(cutback.calls, /MIGRATION_APPLY/);
});

for (const environment of ["staging", "production"] as const) {
  test(`${environment} Control Plane preflight succeeds without Node on either host`, () => {
    const artifact = createArtifact("30".repeat(20), "control-plane", "1", environment);
    const result = runPreflight(artifact, { noLocalNode: true });
    assert.equal(result.status, 0, result.output);
    assert.match(result.calls, /scp .*awop-ops/u);
    assert.doesNotMatch(result.calls, /scp .*awop-node/u);
    assert.match(result.calls, /sudo chgrp awop-control-plane .*preflight-manifest.json .*awop-db/u);
    assert.match(result.calls, /sudo -u awop-control-plane env .*awop-db plan-preflight-local .*preflight-manifest.json/u);
    assert.equal(result.record?.status, "preflight-succeeded");
  });

  test(`${environment} Control Plane rejects missing or altered awop-db and a mismatched plan`, () => {
    for (const options of [{ tamperRuntime: true }, { tamperDb: true }, { dropDb: true }, { badPlan: true }]) {
      const artifact = createArtifact("be".repeat(20), "control-plane", "1", environment);
      const result = runPreflight(artifact, { ...options, noLocalNode: true });
      assert.notEqual(result.status, 0, result.output);
      assert.doesNotMatch(result.calls, /sudo systemctl (stop|restart)|sudo ln -s|MIGRATION_APPLY/u);
      if (!("badPlan" in options)) assert.doesNotMatch(result.calls, /plan-preflight-local/u);
    }
    const workflow = readFileSync(join(repositoryRoot, `.github/workflows/deploy-${environment}.yml`), "utf8");
    const binaryBuild = workflow.indexOf("Build Rust Control Plane preflight binary");
    const preflight = workflow.indexOf(`Preflight ${environment === "staging" ? "Staging" : "Production"} configuration`);
    const releaseBuild = workflow.indexOf("Build Rust Control Plane release");
    const deploy = workflow.indexOf(`Deploy ${environment === "staging" ? "Staging" : "Production"} release`);
    assert.ok(binaryBuild >= 0 && binaryBuild < preflight && preflight < releaseBuild && releaseBuild < deploy);
  });

  test(`${environment} preflight rejects a changed runtime before executing it`, () => {
    const artifact = createArtifact("31".repeat(20), "web", "1", environment);
    const result = runPreflight(artifact, { tamperRuntime: true });
    assert.notEqual(result.status, 0, result.output);
    assert.match(result.output, /runtime.*checksum/i);
    assert.doesNotMatch(result.calls, /sudo /u);
  });

  test(`${environment} deploy uses the bundled runtime on an older host`, () => {
    const artifact = createArtifact("32".repeat(20), "control-plane", "1", environment);
    const result = runDeploy(artifact, { oldHostNode: true });
    assert.equal(result.status, 0, result.output);
    assert.match(result.calls, /\.awop-runtime\/bin\/node --version/u);
    assert.match(result.calls, /\.awop-runtime\/bin\/npm" run db:migrate/u);
    const deployedRuntime = join(hostRoot, "opt/awop/releases", artifact.releaseId, ".awop-runtime/bin/node");
    assert.equal(readFileSync(deployedRuntime, "utf8"), runtimeScript);
  });

  test(`${environment} rejects an archive with a different runtime before switching`, () => {
    const artifact = createArtifact("33".repeat(20), "web", "1", environment);
    writeFileSync(join(artifact.directory, "awop-node"), `${runtimeScript}# different runtime\n`, { mode: 0o755 });
    const result = runDeploy(artifact);
    assert.notEqual(result.status, 0, result.output);
    assert.match(result.output, /runtime.*(match|checksum)/i);
    assert.doesNotMatch(result.calls, /sudo systemctl (enable|restart)/u);
  });

  test(`${environment} Control Plane preflight rejects altered manifests and missing binding before host actions`, () => {
    const original = createArtifact("ab".repeat(20), "control-plane", "1", environment);
    const originalResult = runPreflight(original);
    assert.equal(originalResult.status, 0, originalResult.output);
    const otherManifest = join(testRoot, `${original.releaseId}-attempt-${original.workflowRunAttempt}-manifest.json`);
    for (const options of [{ tamperManifest: true }, { dropBinding: true }, { swapManifest: otherManifest }, { linkManifest: true }]) {
      const artifact = createArtifact("ad".repeat(20), "control-plane", "1", environment);
      const result = runPreflight(artifact, options);
      assert.notEqual(result.status, 0, result.output);
      assert.doesNotMatch(result.calls, /^sudo /mu);
      assert.equal(result.record, undefined);
    }
  });

  test(`${environment} preflight forwards the version from .nvmrc`, () => {
    const scriptRoot = createPreflightScriptRoot(environment, process.versions.node);
    const artifact = createArtifact("17".repeat(20), "web", "1", environment);
    const result = runPreflight(artifact, { scriptRoot });
    assert.equal(result.status, 0, result.output);
    assert.ok(result.calls.includes(`'${process.versions.node}'`));
  });

  test(`${environment} Control Plane preflight binds the transferred bootstrap without local Node`, () => {
    const artifact = createArtifact("2d".repeat(20), "control-plane", "1", environment);
    const result = runPreflight(artifact, { noLocalNode: true });
    assert.equal(result.status, 0, result.output);
    assert.ok(result.calls.includes(
      createHash("sha256").update(readFileSync(preflightOpsExecutable())).digest("hex"),
    ));
  });

  test(`${environment} preflight rejects a local Node version mismatch before SSH`, () => {
    const scriptRoot = createPreflightScriptRoot(environment, "99.88.77");
    const artifact = createArtifact("1a".repeat(20), "web", "1", environment);
    const result = runPreflight(artifact, { scriptRoot });
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /Expected local Node\.js v99\.88\.77/u);
    assert.doesNotMatch(result.calls, /^ssh /mu);
  });

  test(`${environment} preflight rejects an unsafe .nvmrc before SSH`, () => {
    const scriptRoot = createPreflightScriptRoot(environment, "24.22.3'; echo unsafe");
    const artifact = createArtifact("1e".repeat(20), "web", "1", environment);
    const result = runPreflight(artifact, { scriptRoot });
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /Invalid required Node\.js version in \.nvmrc/u);
    assert.doesNotMatch(result.calls, /^ssh /mu);
  });

  test(`${environment} remote preflight rejects an unsafe Node version`, () => {
    const result = spawnSync("bash", [join(repositoryRoot, "deployment", environment, "remote-preflight.sh"),
      testRoot, "ignored", "https://example.invalid", "24.22.3'; echo unsafe"], { encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Invalid required Node\.js version/u);
  });

  test(`${environment} deploy forwards .nvmrc to the remote script`, () => {
    const artifact = createArtifact("1b".repeat(20), "web", "1", environment);
    const result = runDeployWrapper(artifact, process.versions.node);
    assert.equal(result.status, 0, result.output);
    assert.match(result.calls, /bash -s --/u);
    assert.ok(result.calls.includes(`'${process.versions.node}'`));
  });

  test(`${environment} deploy rejects a local Node mismatch before SSH`, () => {
    const artifact = createArtifact("1c".repeat(20), "web", "1", environment);
    const result = runDeployWrapper(artifact, "99.88.77");
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /Expected local Node\.js v99\.88\.77/u);
    assert.equal(result.calls, "");
  });

  test(`${environment} explicit Rust Control Plane deploy uses the validator without local Node`, () => {
    const artifact = createArtifact("2c".repeat(20), "control-plane", "1", environment);
    const version = "99.88.77";
    const result = runDeployWrapper(artifact, version, true);
    assert.equal(result.status, 0, result.output);
    assert.match(result.calls, new RegExp(`^validate-control-plane-deploy ${environment}\\n`));
    assert.match(result.calls, /bash -s --/u);
    assert.ok(result.calls.includes(`'${version}'`));
  });

  test(`${environment} deploy rejects an unsafe .nvmrc before SSH`, () => {
    const artifact = createArtifact("1d".repeat(20), "web", "1", environment);
    const result = runDeployWrapper(artifact, "24.22.3'; echo unsafe");
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /Invalid required Node\.js version in \.nvmrc/u);
    assert.equal(result.calls, "");
  });

  test(`${environment} deploy checks the supplied Node version before host changes`, () => {
    const artifact = createArtifact("18".repeat(20), "web", "1", environment);
    const result = runDeploy(artifact, { requiredNodeVersion: "99.88.77" });
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /Expected Node\.js v99\.88\.77/u);
    assert.doesNotMatch(result.calls, /sudo systemctl/u);
  });

  test(`${environment} rejects an unsafe Node version before host operations`, () => {
    const artifact = createArtifact("19".repeat(20), "web", "1", environment);
    const result = runDeploy(artifact, { requiredNodeVersion: "24.22.3'; echo unsafe" });
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /Invalid required Node\.js version/u);
    assert.doesNotMatch(result.calls, /sudo /u);
  });

  test(`${environment} failed retry preserves successful bytes behind an inaccessible parent`, () => {
    const first = createArtifact("1313".repeat(10), "web", "1", environment);
    const success = runDeploy(first);
    assert.equal(success.status, 0, success.output);
    const stablePath = join(recordsDirectory, `${first.releaseId}.json`);
    const stableBytes = readFileSync(stablePath);
    const retry = createRetryArtifact(first, "2");
    const failure = runDeploy(retry, { healthFails: true, recordParentInaccessible: true });

    assert.equal(failure.status, 1, failure.output);
    assert.equal(failure.record?.status, "succeeded");
    assert.deepEqual(readFileSync(stablePath), stableBytes);
    assert.equal(failure.attemptRecord?.status, "failed");
    assert.equal(failure.attemptRecord?.currentStage, "local-health");
    assert.equal(failure.attemptRecord?.workflowRunAttempt, "2");
    assert.equal(failure.attemptRecord?.environment, environment);
    assert.equal(statSync(inaccessibleRecordParent).mode & 0o777, 0);
    assert.equal(spawnSync("bash", ["-c", '[[ -f "$1" ]]', "fixture", join(hostRoot, "var/lib/awop/deployments", `${first.releaseId}.json`)]).status, 1);
  });

  for (const priorRecordFailure of ["read", "parse", "privilege"] as const) {
    test(`${environment} preserves stable bytes on prior record ${priorRecordFailure} failure`, () => {
      const first = createArtifact("1414".repeat(10), "web", "1", environment);
      const success = runDeploy(first);
      assert.equal(success.status, 0, success.output);
      const stablePath = join(hostRoot, "var/lib/awop/deployments", `${first.releaseId}.json`);
      const stableBytes = readFileSync(stablePath);
      const failure = runDeploy(createRetryArtifact(first, "2"), { healthFails: true, priorRecordFailure });

      assert.equal(failure.status, 1, failure.output);
      assert.equal(failure.attemptRecord?.status, "failed");
      assert.equal(failure.attemptRecord?.currentStage, "local-health");
      assert.match(failure.output, /Failed to preserve the .* release record/u);
      assert.deepEqual(readFileSync(stablePath), stableBytes);
      assert.deepEqual(readFileSync(join(recordsDirectory, `${first.releaseId}.json`)), stableBytes);
    });
  }

  test(`${environment} preflight and deploy describe the observed Migration switch order`, () => {
    const artifact = createArtifact("1515".repeat(10), "control-plane", "1", environment);
    const preflight = runPreflight(artifact);
    assert.equal(preflight.status, 0, preflight.output);
    const deploy = runDeploy(artifact, { seedPreflight: false });
    assert.equal(deploy.status, 0, deploy.output);
    const preflightMigration = preflight.record?.migration as Record<string, unknown>;
    const deploymentMigration = deploy.record?.migration as Record<string, unknown>;
    assert.equal(preflightMigration.newSchemaDependencySwitch,
      "when a pending forward Migration is applied, before the target application is switched");
    assert.equal(preflightMigration.newSchemaDependencySwitch, deploymentMigration.newSchemaDependencySwitch);
    const apply = deploy.calls.indexOf("MIGRATION_APPLY");
    assert.ok(apply >= 0 && apply < deploy.calls.indexOf("sudo ln -s "));
  });

  for (const transferFailure of ["mkdir", "scp"] as const) {
    for (const cleanupFails of [false, true]) {
      test(`${environment} ${transferFailure} failure attempts cleanup (cleanup failure: ${cleanupFails})`, () => {
        const artifact = createArtifact("1616".repeat(10), "web", "1", environment);
        const incomingName = `awop-deploy-${artifact.releaseId}-${artifact.workflowRunId}-1`;
        const incomingPath = join(remoteRoot, incomingName);
        const unrelatedPath = join(remoteRoot, "unrelated");
        mkdirSync(unrelatedPath, { recursive: true });
        writeFileSync(join(unrelatedPath, "keep"), "unrelated data\n");
        writeFileSync(callsFile, "");
        const prefix = `AWOP_${environment.toUpperCase()}`;
        const result = spawnSync("bash", [join(repositoryRoot, `deployment/${environment}/deploy.sh`), artifact.directory], {
          encoding: "utf8",
          env: {
            PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
            DEPLOY_TEST_CALLS: callsFile,
            DEPLOY_TEST_REMOTE_ROOT: remoteRoot,
            DEPLOY_TEST_TRANSFER_FAILURE: transferFailure,
            DEPLOY_TEST_CLEANUP_FAIL: String(cleanupFails),
            GITHUB_RUN_ID: artifact.workflowRunId,
            GITHUB_RUN_ATTEMPT: "1",
            [`${prefix}_HOST`]: "fixture.invalid",
            [`${prefix}_SSH_USER`]: "fixture-user",
            [`${prefix}_SSH_PORT`]: "2222",
            [`${prefix}_SSH_KEY_FILE`]: sshKeyFile,
            [`${prefix}_KNOWN_HOSTS_FILE`]: knownHostsFile,
          },
        });
        const calls = readFileSync(callsFile, "utf8");
        assert.equal(result.status, transferFailure === "scp" ? 73 : 61);
        assert.match(calls, new RegExp(`rm -rf '/tmp/${incomingName}'`));
        assert.doesNotMatch(calls, /bash -s --/u);
        assert.doesNotMatch(`${result.stdout}${result.stderr}`, /deployed successfully/u);
        assert.equal(existsSync(incomingPath), cleanupFails);
        assert.equal(readFileSync(join(unrelatedPath, "keep"), "utf8"), "unrelated data\n");
        assert.match(calls, /ssh -p 2222 /u);
        assert.ok(calls.includes(`-i ${sshKeyFile} -o IdentitiesOnly=yes -o UserKnownHostsFile=${knownHostsFile} -o StrictHostKeyChecking=yes -o BatchMode=yes fixture-user@fixture.invalid`));
        if (transferFailure === "scp") {
          assert.match(calls, /scp -P 2222 /u);
          if (cleanupFails) assert.equal(readFileSync(join(incomingPath, "application.tar.gz"), "utf8"), "partial archive\n");
        } else {
          assert.doesNotMatch(calls, /^scp /mu);
        }
      });
    }
  }
}

test("Deploy reads a matching preflight record when its parent is inaccessible", () => {
  const artifact = createArtifact("1212121212121212121212121212121212121212");
  const result = runDeploy(artifact, { recordParentInaccessible: true });

  assert.equal(result.status, 0, result.output);
  assert.equal(result.record?.status, "succeeded");
  assert.match(result.calls, new RegExp(`^sudo -n cat -- .*\\/var\\/lib\\/awop\\/deployments\\/web-121212121212\\.attempt-${artifact.workflowRunId}-1\\.json$`, "m"));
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

test("a failed deployment restores the prior application's bundled runtime", () => {
  const first = createArtifact("71".repeat(20));
  const firstRuntime = `${runtimeScript}# prior release runtime\n`;
  writeFileSync(join(first.sourceDirectory, ".awop-runtime/bin/node"), firstRuntime, { mode: 0o755 });
  writeFileSync(join(first.directory, "awop-node"), firstRuntime, { mode: 0o755 });
  refreshArtifact(first);
  const initial = runDeploy(first);
  assert.equal(initial.status, 0, initial.output);

  const next = createArtifact("72".repeat(20));
  const failed = runDeploy(next, { healthFails: true, previousRelease: `/opt/awop/releases/${first.releaseId}` });
  assert.notEqual(failed.status, 0);
  assert.equal((failed.attemptRecord?.rollback as Record<string, unknown>)?.status, "succeeded");
  const link = join(hostRoot, "opt/awop/web");
  assert.equal(readlinkSync(link), join(hostRoot, "opt/awop/releases", first.releaseId));
  assert.equal(readFileSync(join(link, ".awop-runtime/bin/node"), "utf8"), firstRuntime);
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
      `bash "${preflightScript}" "web" "${artifact.sourceDirectory}" "6666666666666666666666666666666666666666" "awop-work/awop-web" "develop" "" "https://stg.awop.app" "${artifact.workflowRunId}" "${artifact.workflowRunAttempt}" "${artifact.directory}/awop-node"; printf 'BUILD_STARTED\\n' >> "${callsFile}"; bash "${deployScript}" "${artifact.directory}" "${artifact.releaseId}" "https://stg.awop.app" "${process.versions.node}"`,
    ],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        DEPLOY_TEST_CALLS: callsFile,
        DEPLOY_TEST_CONFIG_PRESENT: "false",
        DEPLOY_TEST_REMOTE_ROOT: remoteRoot,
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
      `bash "${preflightScript}" "control-plane" "${artifact.sourceDirectory}" "8888888888888888888888888888888888888888" "awop-work/awop-control-plane" "develop" "expand-compatible" "https://stg.awop.app" "${artifact.workflowRunId}" "${artifact.workflowRunAttempt}" "${preflightOpsExecutable()}" "${artifact.directory}/awop-db"; printf 'BUILD_STARTED\\n' >> "${callsFile}"; bash "${deployScript}" "${artifact.directory}" "${releaseId}" "https://stg.awop.app" "${process.versions.node}"`,
    ],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        DEPLOY_TEST_CALLS: callsFile,
        DEPLOY_TEST_CONFIG_PRESENT: "true",
        DEPLOY_TEST_REMOTE_ROOT: remoteRoot,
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


test("Control Plane preflight schema checksum matches Node source baseline", () => {
  const baseline = (source: string) => {
    const root = join(source, "prisma");
    const paths: string[] = [];
    const visit = (directory: string, prefix = "") => {
      for (const name of readdirSync(directory).sort()) {
        const relative = prefix ? `${prefix}/${name}` : name;
        if (relative === "migrations" || relative.startsWith("migrations/")) continue;
        const path = join(directory, name);
        const stat = lstatSync(path);
        if (stat.isSymbolicLink()) throw new Error("symlink");
        if (stat.isDirectory()) visit(path, relative);
        else if (name.endsWith(".prisma")) { assert.ok(stat.isFile()); paths.push(relative); }
      }
    };
    visit(root);
    paths.sort();
    const hash = createHash("sha256");
    for (const path of paths) {
      const data = readFileSync(join(root, path));
      hash.update(path).update("\0").update(String(data.length)).update("\0").update(data).update("\0");
    }
    const migrations = readdirSync(join(root, "migrations"))
      .filter((name) => statSync(join(root, "migrations", name)).isDirectory()).sort()
      .map((name) => ({ name, checksum: createHash("sha256").update(readFileSync(join(root, "migrations", name, "migration.sql"))).digest("hex") }));
    return { schemaChecksum: hash.digest("hex"), migrations };
  };
  const source = process.env.AWOP_TEST_CONTROL_PLANE_SOURCE
    ?? createArtifact("cd".repeat(20), "control-plane").sourceDirectory;
  const output = join(testRoot, "source-preflight.json");
  execFileSync("scripts/awop-ops", ["control-plane-preflight", "staging", source, "a".repeat(40), "awop-work/awop-control-plane", "develop", "expand-compatible", "https://stg.awop.app", "1", "1", output, process.execPath]);
  const manifest = JSON.parse(readFileSync(output, "utf8")) as Record<string, unknown>;
  const expected = baseline(source);
  assert.ok(expected.migrations.length > 0);
  assert.equal(manifest.schemaChecksum, expected.schemaChecksum);
  assert.deepEqual(manifest.migrations, expected.migrations);
  assert.equal(statSync(output).mode & 0o777, 0o600);

  for (const environment of ["staging", "production"] as const) {
    const artifact = createArtifact("ab".repeat(20), "control-plane", "1", environment);
    const root = join(artifact.sourceDirectory, "prisma");
    mkdirSync(join(root, "models", "nested"));
    writeFileSync(join(root, "models", "nested", "𐀀.prisma"), "supplementary");
    writeFileSync(join(root, "models", "nested", ".prisma"), "bmp");
    mkdirSync(join(root, "migrations", "excluded-descendant"));
    writeFileSync(join(root, "migrations", "excluded-descendant", "ignored.prisma"), "excluded");
    writeFileSync(join(root, "migrations", "excluded-descendant", "migration.sql"), "fixture");
    execFileSync("mkfifo", [join(root, "ignored-special")]);
    const result = runPreflight(artifact);
    assert.equal(result.status, 0, result.output);
    assert.equal(result.manifest?.schemaChecksum, baseline(artifact.sourceDirectory).schemaChecksum);
    assert.deepEqual(result.manifest?.migrations, baseline(artifact.sourceDirectory).migrations);
    execFileSync("mkfifo", [join(root, "unsafe.prisma")]);
    const special = runPreflight(artifact);
    assert.notEqual(special.status, 0);
    assert.doesNotMatch(special.calls, /ssh /);
    rmSync(join(root, "unsafe.prisma"));
    symlinkSync("fixture.prisma", join(root, "models", "unsafe"));
    const unsafe = runPreflight(artifact);
    assert.notEqual(unsafe.status, 0);
    assert.doesNotMatch(unsafe.calls, /ssh /);
    rmSync(join(root, "models", "unsafe"));
    renameSync(root, `${root}-actual`);
    symlinkSync(`${root}-actual`, root);
    const linkedRoot = runPreflight(artifact);
    assert.notEqual(linkedRoot.status, 0);
    assert.doesNotMatch(linkedRoot.calls, /ssh /);
    rmSync(root);
    renameSync(`${root}-actual`, root);
    renameSync(join(root, "migrations"), join(root, "migrations-saved"));
    const missingMigrations = runPreflight(artifact);
    assert.notEqual(missingMigrations.status, 0);
    assert.doesNotMatch(missingMigrations.calls, /ssh /);
    renameSync(join(root, "migrations-saved"), join(root, "migrations"));
    rmSync(join(root, "schema.prisma"));
    const missing = runPreflight(artifact);
    assert.notEqual(missing.status, 0);
    assert.doesNotMatch(missing.calls, /ssh /);
  }
});
