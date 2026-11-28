import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const sha = /^[0-9a-f]{40}$/u;
const digestPattern = /^[0-9a-f]{64}$/u;
const runNumber = /^[1-9][0-9]*$/u;
const repository = "awop-work/awop-control-plane";
const target = "control-plane";
const payloadFiles = ["README.md", "operations.json", "bin/awop-control-plane", "bin/awop-db", "prisma/migrations/migration_lock.toml"];
const migrationPath = /^prisma\/migrations\/([A-Za-z0-9_-]+)\/migration\.sql$/u;
const releaseInputs = ["application.tar.gz", "service.unit"];

function digest(content: Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("Invalid release metadata");
  return Object.fromEntries(Object.entries(value));
}

function json(path: string): Record<string, unknown> {
  return record(JSON.parse(readFileSync(path, "utf8")));
}

function releaseDigest(directory: string): string {
  const hash = createHash("sha256");
  for (const name of releaseInputs) {
    const content = readFileSync(join(directory, name));
    hash.update(name).update("\0").update(String(content.length)).update("\0").update(content).update("\0");
  }
  return hash.digest("hex");
}

export function inspectRustArchive(archive: string): { name: string; checksum: string }[] {
  const tarOptions = { encoding: "utf8" as const, env: { ...process.env, LC_ALL: "C", TAR_OPTIONS: "", GZIP: "" } };
  const list = execFileSync("tar", ["-tvzf", archive], tarOptions).trimEnd().split("\n");
  const members = new Set<string>();
  const files = new Set<string>();
  let hasMigrations = false;
  for (const entry of list) {
    const member = / (\.\/[A-Za-z0-9_./-]*)$/u.exec(entry)?.[1];
    if (member === undefined || members.has(member)) throw new Error("Invalid or duplicate Rust archive member");
    members.add(member);
    const path = member.slice(2);
    if (entry.startsWith("drwxr-xr-x") && (path === "" || ["bin/", "prisma/", "prisma/migrations/"].includes(path) || /^prisma\/migrations\/[A-Za-z0-9_-]+\/$/u.test(path))) continue;
    const isMigration = migrationPath.test(path);
    const mode = path.startsWith("bin/") ? "-rwxr-xr-x" : "-rw-r--r--";
    if (!entry.startsWith(mode) || (path !== "RELEASE-MANIFEST.json" && !payloadFiles.includes(path) && !isMigration)) {
      throw new Error("Unexpected Rust archive member or type");
    }
    hasMigrations ||= isMigration;
    files.add(path);
  }
  if (!hasMigrations || !["RELEASE-MANIFEST.json", ...payloadFiles].every((path) => files.has(path))) {
    throw new Error("Incomplete Rust archive");
  }

  const directory = mkdtempSync(join(tmpdir(), "awop-rust-release-"));
  try {
    execFileSync("tar", ["--no-same-owner", "-xzf", archive, "-C", directory], tarOptions);
    const manifest = json(join(directory, "RELEASE-MANIFEST.json"));
    if (manifest.version !== 1 || manifest.artifact !== "control-plane-release" || manifest.target !== "x86_64-unknown-linux-gnu" ||
        typeof manifest.protocolRevision !== "string" || !sha.test(manifest.protocolRevision) ||
        typeof manifest.cargoLockSha256 !== "string" || !digestPattern.test(manifest.cargoLockSha256)) {
      throw new Error("Invalid Rust payload manifest");
    }
    const checksums = record(manifest.files);
    files.delete("RELEASE-MANIFEST.json");
    if (files.size !== Object.keys(checksums).length) throw new Error("Incomplete Rust payload checksums");
    const migrations: { name: string; checksum: string }[] = [];
    for (const path of files) {
      const filename = join(directory, path);
      const content = readFileSync(filename);
      const checksum = digest(content);
      if (checksums[path] !== checksum) throw new Error(`Rust payload checksum mismatch for ${path}`);
      if (path.startsWith("bin/") && ((lstatSync(filename).mode & 0o111) !== 0o111 ||
          !content.subarray(0, 6).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1])) ||
          content.length < 64 || content.readUInt16LE(18) !== 62)) {
        throw new Error(`Rust binary is not an executable Linux amd64 ELF: ${path}`);
      }
      const migration = migrationPath.exec(path);
      if (migration !== null) migrations.push({ name: migration[1], checksum });
    }
    return migrations.sort((a, b) => a.name < b.name ? -1 : a.name === b.name ? 0 : 1);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export function packageRustRelease(options: {
  environment: "staging" | "production";
  archive: string;
  output: string;
  bootstrap: string;
  source: string;
  commit: string;
  workflowRunId: string;
  workflowRunAttempt: string;
  stagingDirectory?: string;
}): void {
  const { environment, output, workflowRunId, workflowRunAttempt, commit } = options;
  if (!sha.test(commit) || !runNumber.test(workflowRunId) || !runNumber.test(workflowRunAttempt)) throw new Error("Invalid deployment identity");
  const branch = environment === "staging" ? "develop" : "main";
  const publicBaseUrl = environment === "staging" ? "https://stg.awop.app" : "https://awop.app";
  if ((environment === "production") !== (options.stagingDirectory !== undefined)) throw new Error("Production requires an accepted Staging release");
  const unit = readFileSync(`deployment/${environment}/systemd/awop-control-plane.service`);
  const migrations = inspectRustArchive(options.archive);
  const migrationDirectory = join(options.source, "prisma/migrations");
  const sourceMigrations = readdirSync(migrationDirectory, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  if (sourceMigrations.length !== migrations.length || migrations.some(({ name, checksum }) =>
    digest(readFileSync(join(migrationDirectory, name, "migration.sql"))) !== checksum)) {
    throw new Error("Source migrations do not match the Rust archive");
  }
  const sourceReleaseId = `${target}-${commit.slice(0, 12)}`;
  const stagingDirectory = options.stagingDirectory;
  const archive = readFileSync(options.archive);
  let stagingRelease: { releaseId: string; workflowRunId: string; workflowRunAttempt: string } | undefined;
  if (stagingDirectory !== undefined) {
    const staged = json(join(stagingDirectory, "release-manifest.json"));
    const accepted = json(join(stagingDirectory, "accepted-release.json"));
    const digest = releaseDigest(stagingDirectory);
    const releaseId = `${sourceReleaseId}-${digest.slice(0, 16)}`;
    const stages = record(accepted.stages);
    const verified = ["migration-recheck", "local-health", "public-health", "release-success"];
    if (staged.schemaVersion !== 3 || staged.environment !== "staging" || staged.target !== target || staged.runtime !== "rust" ||
        staged.migrationCompatibility !== "expand-compatible" || staged.artifactDigest !== digest || staged.releaseId !== releaseId ||
        record(staged.application).repository !== repository || record(staged.application).commit !== commit ||
        accepted.schemaVersion !== 1 || accepted.environment !== "staging" || accepted.target !== target || accepted.runtime !== "rust" ||
        accepted.releaseId !== releaseId || accepted.artifactDigest !== digest || accepted.status !== "succeeded" ||
        accepted.currentStage !== "release-success" || !verified.every((stage) => stages[stage] === "succeeded") ||
        record(accepted.migration).postMigrationStatus !== "up-to-date" ||
        record(accepted.application).repository !== repository || record(accepted.application).commit !== commit ||
        typeof staged.workflowRunId !== "string" || !runNumber.test(staged.workflowRunId) ||
        typeof staged.workflowRunAttempt !== "string" || !runNumber.test(staged.workflowRunAttempt) ||
        accepted.workflowRunId !== staged.workflowRunId || accepted.workflowRunAttempt !== staged.workflowRunAttempt ||
        !archive.equals(readFileSync(join(stagingDirectory, "application.tar.gz"))) ||
        !unit.equals(readFileSync(join(stagingDirectory, "service.unit")))) {
      throw new Error("Staging acceptance does not match the Production artifact");
    }
    stagingRelease = { releaseId, workflowRunId: staged.workflowRunId, workflowRunAttempt: staged.workflowRunAttempt };
  }

  mkdirSync(output);
  writeFileSync(join(output, "application.tar.gz"), archive);
  writeFileSync(join(output, "service.unit"), unit);
  copyFileSync(options.bootstrap, join(output, "awop-node"));
  const artifactDigest = releaseDigest(output);
  const manifest = {
    schemaVersion: 3, environment, target, runtime: "rust", sourceReleaseId, artifactDigest,
    releaseId: `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`, publicBaseUrl,
    application: { repository, branch, commit }, migrationCompatibility: "expand-compatible",
    migrations, workflowRunId, workflowRunAttempt,
    ...(stagingRelease === undefined ? {} : { stagingRelease }),
  };
  writeFileSync(join(output, "release-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  const sums = [...releaseInputs, "release-manifest.json"].map((name) => `${digest(readFileSync(join(output, name)))}  ${name}`);
  writeFileSync(join(output, "SHA256SUMS"), `${sums.join("\n")}\n`);
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [environment, archive, output, bootstrap, source, commit, workflowRunId, workflowRunAttempt, stagingDirectory] = process.argv.slice(2);
  if ((environment !== "staging" && environment !== "production") || !archive || !output || !bootstrap || !source || !commit || !workflowRunId || !workflowRunAttempt || process.argv.length > 11) {
    throw new Error("Usage: control-plane-rust-release <staging|production> <archive> <new-output> <bootstrap-node> <source> <commit> <run> <attempt> [accepted-staging-directory]");
  }
  packageRustRelease({ environment, archive, output, bootstrap, source, commit, workflowRunId, workflowRunAttempt, stagingDirectory });
}
