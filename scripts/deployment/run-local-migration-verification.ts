import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";

const optInVariable = "AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN";
const databaseUrlVariable = "AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL";
const migrationFilePattern = /^prisma\/migrations\/([0-9]{14}_[A-Za-z0-9_-]+)\/migration\.sql$/u;
const databaseNamePattern = /^awop_deploy_contract_test_[a-z0-9][a-z0-9_]{0,31}$/u;
const databaseSchemaReset = "DROP SCHEMA IF EXISTS public CASCADE;\nCREATE SCHEMA public;\n";
const maxGitOutputBytes = 64 * 1024 * 1024;
const schemaModelFilePattern = /^prisma\/models\/[^/]+\.prisma$/u;

export type SafeDatabaseTarget = {
  hostname: string;
  port: number;
  databaseName: string;
  schema: "public";
};

export type MigrationSnapshot = {
  name: string;
  checksum: string;
};

export type MigrationTree = {
  migrationLockChecksum: string;
  schemaDirectory: string;
  migrations: MigrationSnapshot[];
};

type LocalOptions = {
  sourceRepository: string;
  priorCommit: string;
  targetCommit: string;
};

class SafeVerificationError extends Error {}

function fail(message: string): never {
  throw new SafeVerificationError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseSafeDatabaseTarget(databaseUrl: string): SafeDatabaseTarget {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    fail("The dedicated local PostgreSQL target is not a valid URL.");
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    fail("The dedicated test target must use PostgreSQL.");
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/gu, "").toLowerCase();
  if (hostname !== "localhost" && hostname !== "127.0.0.1" && hostname !== "::1") {
    fail("The dedicated test target must use localhost, 127.0.0.1, or ::1.");
  }

  if (parsed.hash !== "") {
    fail("The dedicated test target cannot include a URL fragment.");
  }

  let databaseName: string;
  try {
    databaseName = decodeURIComponent(parsed.pathname.slice(1));
  } catch {
    fail("The dedicated test database name is invalid.");
  }
  if (!databaseNamePattern.test(databaseName)) {
    fail("The database name must start with awop_deploy_contract_test.");
  }

  const query = [...parsed.searchParams.entries()];
  if (query.length > 1 || query.some(([key, value]) => key !== "schema" || value !== "public")) {
    fail("The dedicated test target may only select the public schema.");
  }

  const port = parsed.port === "" ? 5432 : Number(parsed.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    fail("The dedicated test target has an invalid PostgreSQL port.");
  }

  return { hostname, port, databaseName, schema: "public" };
}

export function assertExplicitOptIn(environment: NodeJS.ProcessEnv): void {
  if (environment[optInVariable] !== "yes") {
    fail(`This check requires an explicit opt-in. Set ${optInVariable}=yes after reviewing the reset scope.`);
  }
}

export function requiresExactDatabaseConfirmation(answer: string, databaseName: string): boolean {
  return answer === databaseName;
}

export function assertPriorMigrationsPreserved(
  previous: readonly MigrationSnapshot[],
  target: readonly MigrationSnapshot[],
): void {
  for (let index = 0; index < previous.length; index += 1) {
    const previousMigration = previous[index];
    const targetMigration = target[index];
    if (previousMigration === undefined || targetMigration === undefined || previousMigration.name !== targetMigration.name) {
      fail("A previous Migration was removed or reordered in the target source.");
    }
    if (previousMigration.checksum !== targetMigration.checksum) {
      fail("A previous Migration was modified in the target source.");
    }
  }
}

function parseOptions(arguments_: readonly string[]): LocalOptions {
  const values = new Map<string, string>();
  const acceptedOptions = new Set(["--source-repository", "--prior-commit", "--target-commit"]);

  for (let index = 0; index < arguments_.length; index += 2) {
    const option = arguments_[index];
    const value = arguments_[index + 1];
    if (option === undefined || value === undefined || !acceptedOptions.has(option) || value.startsWith("--") || values.has(option)) {
      fail("Usage: provide --source-repository, --prior-commit, and --target-commit once each.");
    }
    values.set(option, value);
  }

  const sourceRepository = values.get("--source-repository");
  const priorCommit = values.get("--prior-commit");
  const targetCommit = values.get("--target-commit");
  if (sourceRepository === undefined || priorCommit === undefined || targetCommit === undefined) {
    fail("Usage: provide --source-repository, --prior-commit, and --target-commit once each.");
  }
  if (!/^[a-f0-9]{40}$/iu.test(priorCommit) || !/^[a-f0-9]{40}$/iu.test(targetCommit) || priorCommit === targetCommit) {
    fail("Prior and target commits must be distinct full Git commit SHAs.");
  }

  return { sourceRepository, priorCommit: priorCommit.toLowerCase(), targetCommit: targetCommit.toLowerCase() };
}

function gitOutput(repositoryRoot: string, args: readonly string[]): Buffer {
  const result = spawnSync("git", ["-C", repositoryRoot, ...args], {
    maxBuffer: maxGitOutputBytes,
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.error !== undefined || result.status !== 0) {
    fail("Could not read the requested Control Plane commit from the local Git checkout.");
  }
  return result.stdout ?? Buffer.alloc(0);
}

function verifySourceRepository(sourceRepository: string): string {
  const repositoryRoot = realpathSync(resolve(sourceRepository));
  if (basename(repositoryRoot) !== "awop-control-plane") {
    fail("The source must be a local awop-control-plane checkout.");
  }
  const reportedRoot = gitOutput(repositoryRoot, ["rev-parse", "--show-toplevel"]).toString("utf8").trim();
  if (realpathSync(reportedRoot) !== repositoryRoot) {
    fail("The source path must point to the root of the local Control Plane checkout.");
  }
  return repositoryRoot;
}

function verifyCommitOrder(repositoryRoot: string, priorCommit: string, targetCommit: string): void {
  gitOutput(repositoryRoot, ["cat-file", "-e", `${priorCommit}^{commit}`]);
  gitOutput(repositoryRoot, ["cat-file", "-e", `${targetCommit}^{commit}`]);
  const result = spawnSync("git", ["-C", repositoryRoot, "merge-base", "--is-ancestor", priorCommit, targetCommit], {
    stdio: "ignore",
  });
  if (result.error !== undefined || result.status !== 0) {
    fail("The prior commit must be an ancestor of the target commit in the local checkout.");
  }
}

function commitFile(repositoryRoot: string, commit: string, path: string): Buffer {
  return gitOutput(repositoryRoot, ["show", `${commit}:${path}`]);
}

function readLockVersion(lock: unknown, packageName: string): string | undefined {
  if (!isRecord(lock) || !isRecord(lock.packages)) {
    return undefined;
  }
  const packageRecord = lock.packages[`node_modules/${packageName}`];
  if (!isRecord(packageRecord) || typeof packageRecord.version !== "string") {
    return undefined;
  }
  return packageRecord.version;
}

function packageLockVersions(repositoryRoot: string, commit: string): { prisma: string; engines: string } {
  let lock: unknown;
  try {
    lock = JSON.parse(commitFile(repositoryRoot, commit, "package-lock.json").toString("utf8")) as unknown;
  } catch {
    fail("The selected Control Plane commit has no readable npm lockfile.");
  }
  const prisma = readLockVersion(lock, "prisma");
  const engines = readLockVersion(lock, "@prisma/engines");
  if (prisma === undefined || engines === undefined) {
    fail("The selected Control Plane lockfile does not pin Prisma and its engines.");
  }
  return { prisma, engines };
}

function installedPackageVersion(repositoryRoot: string, packagePath: string): string {
  let packageMetadata: unknown;
  try {
    packageMetadata = JSON.parse(readFileSync(join(repositoryRoot, "node_modules", ...packagePath.split("/"), "package.json"), "utf8")) as unknown;
  } catch {
    fail("Install the lockfile-pinned Control Plane dependencies before running this check.");
  }
  if (!isRecord(packageMetadata) || typeof packageMetadata.version !== "string") {
    fail("The installed Control Plane dependency version could not be verified.");
  }
  return packageMetadata.version;
}

function verifyPrismaRuntime(repositoryRoot: string, priorCommit: string, targetCommit: string): string {
  const priorVersions = packageLockVersions(repositoryRoot, priorCommit);
  const targetVersions = packageLockVersions(repositoryRoot, targetCommit);
  const installedPrisma = installedPackageVersion(repositoryRoot, "prisma");
  const installedEngines = installedPackageVersion(repositoryRoot, "@prisma/engines");
  const prismaCli = join(repositoryRoot, "node_modules", "prisma", "build", "index.js");

  if (
    priorVersions.prisma !== targetVersions.prisma ||
    priorVersions.engines !== targetVersions.engines ||
    installedPrisma !== targetVersions.prisma ||
    installedEngines !== targetVersions.engines ||
    !existsSync(prismaCli)
  ) {
    fail("Both commits must use the same installed, lockfile-pinned Prisma CLI and engine versions.");
  }

  const [nodeMajor, nodeMinor] = process.versions.node.split(".").map(Number);
  if (nodeMajor !== 24 || nodeMinor === undefined || nodeMinor < 14) {
    fail("Run this check with Node.js 24.14 or newer in the 24.x line.");
  }

  return prismaCli;
}

export function migrationTree(repositoryRoot: string, commit: string, exportRoot: string): MigrationTree {
  const entries = gitOutput(repositoryRoot, [
    "ls-tree",
    "-r",
    "-z",
    "--full-tree",
    commit,
    "--",
    "prisma/schema.prisma",
    "prisma/models",
    "prisma/migrations",
  ]).toString("utf8").split("\0").filter(Boolean);
  let hasRootSchema = false;
  let migrationLockChecksum: string | undefined;
  const migrations: MigrationSnapshot[] = [];

  for (const entry of entries) {
    const separator = entry.indexOf("\t");
    if (separator < 0) {
      fail("The selected commit has an invalid Prisma Migration tree.");
    }
    const [mode, type] = entry.slice(0, separator).split(" ");
    const path = entry.slice(separator + 1);
    if (path.startsWith("prisma/models/") && !schemaModelFilePattern.test(path)) {
      if (path.endsWith(".prisma")) {
        fail("The selected commit has an unsupported Prisma schema file.");
      }
      continue;
    }
    if (mode !== "100644" || type !== "blob") {
      fail("The selected Prisma schema and Migration files must be regular tracked files.");
    }

    let name: string | undefined;
    let isMigrationLock = false;
    let isSchemaFile = false;
    if (path === "prisma/schema.prisma") {
      hasRootSchema = true;
      isSchemaFile = true;
    } else if (schemaModelFilePattern.test(path)) {
      isSchemaFile = true;
    } else if (path === "prisma/migrations/migration_lock.toml") {
      isMigrationLock = true;
    } else {
      name = migrationFilePattern.exec(path)?.[1];
      if (name === undefined) {
        fail("The selected commit has an unsupported Prisma Migration file.");
      }
    }

    const destination = join(exportRoot, ...path.split("/"));
    mkdirSync(dirname(destination), { recursive: true });
    const content = commitFile(repositoryRoot, commit, path);
    writeFileSync(destination, content, { mode: 0o600 });
    if (isMigrationLock) {
      migrationLockChecksum = createHash("sha256").update(content).digest("hex");
    } else if (!isSchemaFile && name !== undefined) {
      migrations.push({ name, checksum: createHash("sha256").update(content).digest("hex") });
    }
  }

  if (!hasRootSchema || migrationLockChecksum === undefined || migrations.length === 0) {
    fail("The selected commit must contain a root Prisma schema, migration lock, and at least one Migration.");
  }
  migrations.sort((left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0);
  return { migrationLockChecksum, schemaDirectory: join(exportRoot, "prisma"), migrations };
}

function prismaEnvironment(databaseUrl: string): NodeJS.ProcessEnv {
  return {
    CI: "1",
    DATABASE_URL: databaseUrl,
    HOME: process.env.HOME ?? "",
    PATH: process.env.PATH ?? "",
    TMPDIR: tmpdir(),
  };
}

function runPrismaStage(
  stage: string,
  prismaCli: string,
  schemaDirectory: string,
  databaseUrl: string,
  command: readonly string[],
  input?: string,
): void {
  const result = spawnSync(process.execPath, [prismaCli, ...command, "--schema=" + schemaDirectory], {
    cwd: schemaDirectory,
    env: prismaEnvironment(databaseUrl),
    input,
    maxBuffer: 1024 * 1024,
    stdio: input === undefined ? "ignore" : ["pipe", "ignore", "ignore"],
  });
  if (result.error !== undefined || result.status !== 0) {
    fail(`${stage} failed; Prisma output was suppressed.`);
  }
  console.log(`${stage}: succeeded`);
}

async function askForConfirmation(target: SafeDatabaseTarget): Promise<boolean> {
  console.log("Local PostgreSQL Migration check");
  console.log(`Target: ${target.hostname}:${target.port}/${target.databaseName}, schema public`);
  console.log("Effect: schema public will be dropped and recreated before both paths and after the check.");
  console.log("The check reads the selected Control Plane commits and writes temporary files only under the OS temp directory.");
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    fail("An interactive terminal is required for the database reset confirmation.");
  }
  const readline = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await readline.question(`Type ${target.databaseName} to continue: `);
    return requiresExactDatabaseConfirmation(answer, target.databaseName);
  } finally {
    readline.close();
  }
}

function printUsage(): void {
  console.log("Usage: npm run test:deployment:migrations -- --source-repository <local-awop-control-plane-checkout> --prior-commit <full-sha> --target-commit <full-sha>");
  console.log(`Required local environment: ${optInVariable}=yes and ${databaseUrlVariable}=<dedicated-loopback-postgresql-url>`);
}

async function runLocalMigrationVerification(): Promise<void> {
  const arguments_ = process.argv.slice(2);
  if (arguments_.length === 1 && arguments_[0] === "--help") {
    printUsage();
    return;
  }

  assertExplicitOptIn(process.env);
  const options = parseOptions(arguments_);
  const databaseUrl = process.env[databaseUrlVariable];
  if (databaseUrl === undefined || databaseUrl.length === 0) {
    fail(`Set ${databaseUrlVariable} to a disposable local PostgreSQL database. This check does not use DATABASE_URL.`);
  }
  const databaseTarget = parseSafeDatabaseTarget(databaseUrl);
  const repositoryRoot = verifySourceRepository(options.sourceRepository);
  verifyCommitOrder(repositoryRoot, options.priorCommit, options.targetCommit);
  const prismaCli = verifyPrismaRuntime(repositoryRoot, options.priorCommit, options.targetCommit);

  let scratchDirectory: string | undefined;
  let targetSchemaDirectory: string | undefined;
  let confirmed = false;
  let checkFailed = false;
  let cleanupFailed = false;
  let activeStage = "Control Plane Migration preparation";

  try {
    scratchDirectory = mkdtempSync(join(tmpdir(), "awop-local-migration-verification-"));
    const priorTree = migrationTree(repositoryRoot, options.priorCommit, join(scratchDirectory, "prior"));
    const targetTree = migrationTree(repositoryRoot, options.targetCommit, join(scratchDirectory, "target"));
    targetSchemaDirectory = targetTree.schemaDirectory;
    if (priorTree.migrationLockChecksum !== targetTree.migrationLockChecksum) {
      fail("The Prisma Migration lock changed between the prior and target commits.");
    }
    assertPriorMigrationsPreserved(priorTree.migrations, targetTree.migrations);
    activeStage = "Prior Control Plane schema validation";
    runPrismaStage(activeStage, prismaCli, priorTree.schemaDirectory, databaseUrl, ["validate"]);
    activeStage = "Target Control Plane schema validation";
    runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["validate"]);

    console.log(`Prior commit: ${options.priorCommit}`);
    console.log(`Target commit: ${options.targetCommit}`);
    console.log(`Migration tree: ${priorTree.migrations.length} prior, ${targetTree.migrations.length} target, ${targetTree.migrations.length - priorTree.migrations.length} target-only; prior SQL and lock are unchanged and ordered.`);

    if (!await askForConfirmation(databaseTarget)) {
      console.log("Cancelled. No database connection was made.");
      return;
    }
    confirmed = true;

    activeStage = "Initial test schema cleanup";
    runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["db", "execute", "--stdin"], databaseSchemaReset);
    activeStage = "Clean target Migration deploy";
    runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["migrate", "deploy"]);
    activeStage = "Clean target Migration status";
    runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["migrate", "status"]);

    activeStage = "Upgrade path schema cleanup";
    runPrismaStage(activeStage, prismaCli, priorTree.schemaDirectory, databaseUrl, ["db", "execute", "--stdin"], databaseSchemaReset);
    activeStage = "Prior Migration deploy";
    runPrismaStage(activeStage, prismaCli, priorTree.schemaDirectory, databaseUrl, ["migrate", "deploy"]);
    activeStage = "Prior Migration status";
    runPrismaStage(activeStage, prismaCli, priorTree.schemaDirectory, databaseUrl, ["migrate", "status"]);
    activeStage = "Target Migration upgrade";
    runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["migrate", "deploy"]);
    activeStage = "Target Migration status after upgrade";
    runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["migrate", "status"]);
  } catch (error) {
    checkFailed = true;
    if (error instanceof SafeVerificationError) {
      console.error(`${activeStage}: ${error.message}`);
    } else {
      console.error(`${activeStage} failed; details and connection data were suppressed.`);
    }
  } finally {
    if (confirmed && targetSchemaDirectory !== undefined) {
      try {
        runPrismaStage("Final test schema cleanup", prismaCli, targetSchemaDirectory, databaseUrl, ["db", "execute", "--stdin"], databaseSchemaReset);
      } catch {
        cleanupFailed = true;
        console.error("Final test schema cleanup failed. Do not reuse this database until it is manually inspected and cleaned.");
      }
    }
    if (scratchDirectory !== undefined) {
      try {
        rmSync(scratchDirectory, { force: true, recursive: true });
      } catch {
        cleanupFailed = true;
        console.error("Temporary source cleanup failed; remove only this check's OS temporary directory after inspection.");
      }
    }
  }

  if (!checkFailed && !cleanupFailed && confirmed) {
    console.log("Clean and prior-to-target Migration checks passed; the test schema is empty.");
    return;
  }
  if (checkFailed || cleanupFailed) {
    process.exitCode = 1;
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  void runLocalMigrationVerification().catch((error: unknown) => {
    if (error instanceof SafeVerificationError) {
      console.error(error.message);
    } else {
      console.error("Local Migration verification stopped; details and connection data were suppressed.");
    }
    process.exitCode = 1;
  });
}
