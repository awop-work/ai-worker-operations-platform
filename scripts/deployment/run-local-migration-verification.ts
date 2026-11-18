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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseSafeDatabaseTarget(databaseUrl: string): { ok: true; target: SafeDatabaseTarget } | { ok: false; message: string } {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    return { ok: false, message: "The dedicated local PostgreSQL target is not a valid URL." };
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    return { ok: false, message: "The dedicated test target must use PostgreSQL." };
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/gu, "").toLowerCase();
  if (hostname !== "localhost" && hostname !== "127.0.0.1" && hostname !== "::1") {
    return { ok: false, message: "The dedicated test target must use localhost, 127.0.0.1, or ::1." };
  }

  if (parsed.hash !== "") {
    return { ok: false, message: "The dedicated test target cannot include a URL fragment." };
  }

  let databaseName: string;
  try {
    databaseName = decodeURIComponent(parsed.pathname.slice(1));
  } catch {
    return { ok: false, message: "The dedicated test database name is invalid." };
  }
  if (!databaseNamePattern.test(databaseName)) {
    return { ok: false, message: "The database name must start with awop_deploy_contract_test." };
  }

  const query = [...parsed.searchParams.entries()];
  if (query.length > 1 || query.some(([key, value]) => key !== "schema" || value !== "public")) {
    return { ok: false, message: "The dedicated test target may only select the public schema." };
  }

  const port = parsed.port === "" ? 5432 : Number(parsed.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { ok: false, message: "The dedicated test target has an invalid PostgreSQL port." };
  }

  return { ok: true, target: { hostname, port, databaseName, schema: "public" } };
}

export function requiresExactDatabaseConfirmation(answer: string, databaseName: string): boolean {
  return answer === databaseName;
}

export function checkPriorMigrationsPreserved(
  previous: readonly MigrationSnapshot[],
  target: readonly MigrationSnapshot[],
): { ok: true } | { ok: false; message: string } {
  for (let index = 0; index < previous.length; index += 1) {
    const previousMigration = previous[index];
    const targetMigration = target[index];
    if (previousMigration === undefined || targetMigration === undefined || previousMigration.name !== targetMigration.name) {
      return { ok: false, message: "A previous Migration was removed or reordered in the target source." };
    }
    if (previousMigration.checksum !== targetMigration.checksum) {
      return { ok: false, message: "A previous Migration was modified in the target source." };
    }
  }
  return { ok: true };
}

function parseOptions(arguments_: readonly string[]): { ok: true; options: LocalOptions } | { ok: false; message: string } {
  const values = new Map<string, string>();
  const acceptedOptions = new Set(["--source-repository", "--prior-commit", "--target-commit"]);

  for (let index = 0; index < arguments_.length; index += 2) {
    const option = arguments_[index];
    const value = arguments_[index + 1];
    if (option === undefined || value === undefined || !acceptedOptions.has(option) || value.startsWith("--") || values.has(option)) {
      return { ok: false, message: "Usage: provide --source-repository, --prior-commit, and --target-commit once each." };
    }
    values.set(option, value);
  }

  const sourceRepository = values.get("--source-repository");
  const priorCommit = values.get("--prior-commit");
  const targetCommit = values.get("--target-commit");
  if (sourceRepository === undefined || priorCommit === undefined || targetCommit === undefined) {
    return { ok: false, message: "Usage: provide --source-repository, --prior-commit, and --target-commit once each." };
  }
  if (!/^[a-f0-9]{40}$/iu.test(priorCommit) || !/^[a-f0-9]{40}$/iu.test(targetCommit) || priorCommit === targetCommit) {
    return { ok: false, message: "Prior and target commits must be distinct full Git commit SHAs." };
  }

  return { ok: true, options: { sourceRepository, priorCommit: priorCommit.toLowerCase(), targetCommit: targetCommit.toLowerCase() } };
}

function gitOutput(repositoryRoot: string, args: readonly string[]): { ok: true; output: Buffer } | { ok: false; message: string } {
  const result = spawnSync("git", ["-C", repositoryRoot, ...args], {
    maxBuffer: maxGitOutputBytes,
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.error !== undefined || result.status !== 0) {
    return { ok: false, message: "Could not read the requested Control Plane commit from the local Git checkout." };
  }
  return { ok: true, output: result.stdout ?? Buffer.alloc(0) };
}

export function verifySourceRepository(sourceRepository: string): { ok: true; repositoryRoot: string } | { ok: false; message: string } {
  let repositoryRoot: string;
  try {
    repositoryRoot = realpathSync(resolve(sourceRepository));
  } catch {
    return { ok: false, message: "The source must be a local awop-control-plane checkout." };
  }
  if (basename(repositoryRoot) !== "awop-control-plane") {
    return { ok: false, message: "The source must be a local awop-control-plane checkout." };
  }
  const root = gitOutput(repositoryRoot, ["rev-parse", "--show-toplevel"]);
  if (!root.ok) return root;
  const reportedRoot = root.output.toString("utf8").trim();
  if (realpathSync(reportedRoot) !== repositoryRoot) {
    return { ok: false, message: "The source path must point to the root of the local Control Plane checkout." };
  }
  return { ok: true, repositoryRoot };
}

export function verifyCommitOrder(repositoryRoot: string, priorCommit: string, targetCommit: string): { ok: true } | { ok: false; message: string } {
  const prior = gitOutput(repositoryRoot, ["cat-file", "-e", `${priorCommit}^{commit}`]);
  if (!prior.ok) return prior;
  const target = gitOutput(repositoryRoot, ["cat-file", "-e", `${targetCommit}^{commit}`]);
  if (!target.ok) return target;
  const result = spawnSync("git", ["-C", repositoryRoot, "merge-base", "--is-ancestor", priorCommit, targetCommit], {
    stdio: "ignore",
  });
  if (result.error !== undefined || result.status !== 0) {
    return { ok: false, message: "The prior commit must be an ancestor of the target commit in the local checkout." };
  }
  return { ok: true };
}

function commitFile(repositoryRoot: string, commit: string, path: string): ReturnType<typeof gitOutput> {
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

function packageLockVersions(repositoryRoot: string, commit: string): { ok: true; prisma: string; engines: string } | { ok: false; message: string } {
  const file = commitFile(repositoryRoot, commit, "package-lock.json");
  if (!file.ok) return { ok: false, message: "The selected Control Plane commit has no readable npm lockfile." };
  let lock: unknown;
  try {
    lock = JSON.parse(file.output.toString("utf8")) as unknown;
  } catch {
    return { ok: false, message: "The selected Control Plane commit has no readable npm lockfile." };
  }
  const prisma = readLockVersion(lock, "prisma");
  const engines = readLockVersion(lock, "@prisma/engines");
  if (prisma === undefined || engines === undefined) {
    return { ok: false, message: "The selected Control Plane lockfile does not pin Prisma and its engines." };
  }
  return { ok: true, prisma, engines };
}

function installedPackageVersion(repositoryRoot: string, packagePath: string): { ok: true; version: string } | { ok: false; message: string } {
  let packageMetadata: unknown;
  try {
    packageMetadata = JSON.parse(readFileSync(join(repositoryRoot, "node_modules", ...packagePath.split("/"), "package.json"), "utf8")) as unknown;
  } catch {
    return { ok: false, message: "Install the lockfile-pinned Control Plane dependencies before running this check." };
  }
  if (!isRecord(packageMetadata) || typeof packageMetadata.version !== "string") {
    return { ok: false, message: "The installed Control Plane dependency version could not be verified." };
  }
  return { ok: true, version: packageMetadata.version };
}

export function verifyPrismaRuntime(repositoryRoot: string, priorCommit: string, targetCommit: string): { ok: true; prismaCli: string } | { ok: false; message: string } {
  const priorVersions = packageLockVersions(repositoryRoot, priorCommit);
  if (!priorVersions.ok) return priorVersions;
  const targetVersions = packageLockVersions(repositoryRoot, targetCommit);
  if (!targetVersions.ok) return targetVersions;
  const installedPrisma = installedPackageVersion(repositoryRoot, "prisma");
  if (!installedPrisma.ok) return installedPrisma;
  const installedEngines = installedPackageVersion(repositoryRoot, "@prisma/engines");
  if (!installedEngines.ok) return installedEngines;
  const prismaCli = join(repositoryRoot, "node_modules", "prisma", "build", "index.js");

  if (
    priorVersions.prisma !== targetVersions.prisma ||
    priorVersions.engines !== targetVersions.engines ||
    installedPrisma.version !== targetVersions.prisma ||
    installedEngines.version !== targetVersions.engines ||
    !existsSync(prismaCli)
  ) {
    return { ok: false, message: "Both commits must use the same installed, lockfile-pinned Prisma CLI and engine versions." };
  }

  const [nodeMajor, nodeMinor] = process.versions.node.split(".").map(Number);
  if (nodeMajor !== 24 || nodeMinor === undefined || nodeMinor < 14) {
    return { ok: false, message: "Run this check with Node.js 24.14 or newer in the 24.x line." };
  }
  return { ok: true, prismaCli };
}

export function migrationTree(repositoryRoot: string, commit: string, exportRoot: string): { ok: true; tree: MigrationTree } | { ok: false; message: string } {
  const listing = gitOutput(repositoryRoot, [
    "ls-tree",
    "-r",
    "-z",
    "--full-tree",
    commit,
    "--",
    "prisma/schema.prisma",
    "prisma/models",
    "prisma/migrations",
  ]);
  if (!listing.ok) return listing;
  const entries = listing.output.toString("utf8").split("\0").filter(Boolean);
  let hasRootSchema = false;
  let migrationLockChecksum: string | undefined;
  const migrations: MigrationSnapshot[] = [];

  for (const entry of entries) {
    const separator = entry.indexOf("\t");
    if (separator < 0) {
      return { ok: false, message: "The selected commit has an invalid Prisma Migration tree." };
    }
    const [mode, type] = entry.slice(0, separator).split(" ");
    const path = entry.slice(separator + 1);
    if (path.startsWith("prisma/models/") && !schemaModelFilePattern.test(path)) {
      if (path.endsWith(".prisma")) {
        return { ok: false, message: "The selected commit has an unsupported Prisma schema file." };
      }
      continue;
    }
    if (mode !== "100644" || type !== "blob") {
      return { ok: false, message: "The selected Prisma schema and Migration files must be regular tracked files." };
    }

    let file: { kind: "schema" } | { kind: "lock" } | { kind: "migration"; name: string };
    if (path === "prisma/schema.prisma") {
      hasRootSchema = true;
      file = { kind: "schema" };
    } else if (schemaModelFilePattern.test(path)) {
      file = { kind: "schema" };
    } else if (path === "prisma/migrations/migration_lock.toml") {
      file = { kind: "lock" };
    } else {
      const name = migrationFilePattern.exec(path)?.[1];
      if (name === undefined) {
        return { ok: false, message: "The selected commit has an unsupported Prisma Migration file." };
      }
      file = { kind: "migration", name };
    }

    const destination = join(exportRoot, ...path.split("/"));
    mkdirSync(dirname(destination), { recursive: true });
    const fileResult = commitFile(repositoryRoot, commit, path);
    if (!fileResult.ok) return fileResult;
    const content = fileResult.output;
    writeFileSync(destination, content, { mode: 0o600 });
    if (file.kind === "lock") {
      migrationLockChecksum = createHash("sha256").update(content).digest("hex");
    } else if (file.kind === "migration") {
      migrations.push({ name: file.name, checksum: createHash("sha256").update(content).digest("hex") });
    }
  }

  if (!hasRootSchema || migrationLockChecksum === undefined || migrations.length === 0) {
    return { ok: false, message: "The selected commit must contain a root Prisma schema, migration lock, and at least one Migration." };
  }
  migrations.sort((left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0);
  return { ok: true, tree: { migrationLockChecksum, schemaDirectory: join(exportRoot, "prisma"), migrations } };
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

export function runPrismaStage(
  stage: string,
  prismaCli: string,
  schemaDirectory: string,
  databaseUrl: string,
  command: readonly string[],
  input?: string,
): { ok: true } | { ok: false; message: string } {
  const result = spawnSync(process.execPath, [prismaCli, ...command, "--schema=" + schemaDirectory], {
    cwd: schemaDirectory,
    env: prismaEnvironment(databaseUrl),
    input,
    maxBuffer: 1024 * 1024,
    stdio: input === undefined ? "ignore" : ["pipe", "ignore", "ignore"],
  });
  if (result.error !== undefined || result.status !== 0) {
    return { ok: false, message: `${stage} failed; Prisma output was suppressed.` };
  }
  console.log(`${stage}: succeeded`);
  return { ok: true };
}

async function askForConfirmation(target: SafeDatabaseTarget): Promise<{ ok: true; confirmed: boolean } | { ok: false; message: string }> {
  console.log("Local PostgreSQL Migration check");
  console.log(`Target: ${target.hostname}:${target.port}/${target.databaseName}, schema public`);
  console.log("Effect: schema public will be dropped and recreated before both paths and after the check.");
  console.log("The check reads the selected Control Plane commits and writes temporary files only under the OS temp directory.");
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return { ok: false, message: "An interactive terminal is required for the database reset confirmation." };
  }
  const readline = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await readline.question(`Type ${target.databaseName} to continue: `);
    return { ok: true, confirmed: requiresExactDatabaseConfirmation(answer, target.databaseName) };
  } finally {
    readline.close();
  }
}

function printUsage(): void {
  console.log("Usage: npm run test:deployment:migrations -- --source-repository <local-awop-control-plane-checkout> --prior-commit <full-sha> --target-commit <full-sha>");
  console.log(`Required local environment: ${optInVariable}=yes and ${databaseUrlVariable}=<dedicated-loopback-postgresql-url>`);
}

const localBoundaries = {
  verifySourceRepository, verifyCommitOrder, verifyPrismaRuntime, migrationTree,
  runPrismaStage, askForConfirmation, mkdtempSync: (prefix: string) => mkdtempSync(prefix), rmSync,
};

export async function runLocalMigrationVerification(boundaries: typeof localBoundaries = localBoundaries): Promise<void> {
  const { verifySourceRepository, verifyCommitOrder, verifyPrismaRuntime, migrationTree,
    runPrismaStage, askForConfirmation, mkdtempSync, rmSync } = boundaries;
  const arguments_ = process.argv.slice(2);
  if (arguments_.length === 1 && arguments_[0] === "--help") {
    printUsage();
    return;
  }

  if (process.env[optInVariable] !== "yes") {
    console.error(`This check requires an explicit opt-in. Set ${optInVariable}=yes after reviewing the reset scope.`);
    process.exitCode = 1;
    return;
  }
  const optionsResult = parseOptions(arguments_);
  if (!optionsResult.ok) {
    console.error(optionsResult.message);
    process.exitCode = 1;
    return;
  }
  const options = optionsResult.options;
  const databaseUrl = process.env[databaseUrlVariable];
  if (databaseUrl === undefined || databaseUrl.length === 0) {
    console.error(`Set ${databaseUrlVariable} to a disposable local PostgreSQL database. This check does not use DATABASE_URL.`);
    process.exitCode = 1;
    return;
  }
  const targetResult = parseSafeDatabaseTarget(databaseUrl);
  if (!targetResult.ok) {
    console.error(targetResult.message);
    process.exitCode = 1;
    return;
  }
  const databaseTarget = targetResult.target;
  const source = verifySourceRepository(options.sourceRepository);
  if (!source.ok) { console.error(source.message); process.exitCode = 1; return; }
  const repositoryRoot = source.repositoryRoot;
  const order = verifyCommitOrder(repositoryRoot, options.priorCommit, options.targetCommit);
  if (!order.ok) { console.error(order.message); process.exitCode = 1; return; }
  const runtime = verifyPrismaRuntime(repositoryRoot, options.priorCommit, options.targetCommit);
  if (!runtime.ok) { console.error(runtime.message); process.exitCode = 1; return; }
  const prismaCli = runtime.prismaCli;

  let scratchDirectory: string | undefined;
  let targetSchemaDirectory: string | undefined;
  let confirmed = false;
  let checkFailed = false;
  let cleanupFailed = false;
  let activeStage = "Control Plane Migration preparation";

  try {
    scratchDirectory = mkdtempSync(join(tmpdir(), "awop-local-migration-verification-"));
    const priorResult = migrationTree(repositoryRoot, options.priorCommit, join(scratchDirectory, "prior"));
    if (!priorResult.ok) {
      console.error(priorResult.message);
      process.exitCode = 1;
      return;
    }
    const targetResult = migrationTree(repositoryRoot, options.targetCommit, join(scratchDirectory, "target"));
    if (!targetResult.ok) {
      console.error(targetResult.message);
      process.exitCode = 1;
      return;
    }
    const priorTree = priorResult.tree;
    const targetTree = targetResult.tree;
    targetSchemaDirectory = targetTree.schemaDirectory;
    if (priorTree.migrationLockChecksum !== targetTree.migrationLockChecksum) {
      console.error("The Prisma Migration lock changed between the prior and target commits.");
      process.exitCode = 1;
      return;
    }
    const preservation = checkPriorMigrationsPreserved(priorTree.migrations, targetTree.migrations);
    if (!preservation.ok) {
      console.error(preservation.message);
      process.exitCode = 1;
      return;
    }
    activeStage = "Prior Control Plane schema validation";
    {
      const result = runPrismaStage(activeStage, prismaCli, priorTree.schemaDirectory, databaseUrl, ["validate"]);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }
    activeStage = "Target Control Plane schema validation";
    {
      const result = runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["validate"]);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }

    console.log(`Prior commit: ${options.priorCommit}`);
    console.log(`Target commit: ${options.targetCommit}`);
    console.log(`Migration tree: ${priorTree.migrations.length} prior, ${targetTree.migrations.length} target, ${targetTree.migrations.length - priorTree.migrations.length} target-only; prior SQL and lock are unchanged and ordered.`);

    const confirmation = await askForConfirmation(databaseTarget);
    if (!confirmation.ok) {
      console.error(confirmation.message);
      process.exitCode = 1;
      return;
    }
    if (!confirmation.confirmed) {
      console.log("Cancelled. No database connection was made.");
      return;
    }
    confirmed = true;

    activeStage = "Initial test schema cleanup";
    {
      const result = runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["db", "execute", "--stdin"], databaseSchemaReset);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }
    activeStage = "Clean target Migration deploy";
    {
      const result = runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["migrate", "deploy"]);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }
    activeStage = "Clean target Migration status";
    {
      const result = runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["migrate", "status"]);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }

    activeStage = "Upgrade path schema cleanup";
    {
      const result = runPrismaStage(activeStage, prismaCli, priorTree.schemaDirectory, databaseUrl, ["db", "execute", "--stdin"], databaseSchemaReset);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }
    activeStage = "Prior Migration deploy";
    {
      const result = runPrismaStage(activeStage, prismaCli, priorTree.schemaDirectory, databaseUrl, ["migrate", "deploy"]);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }
    activeStage = "Prior Migration status";
    {
      const result = runPrismaStage(activeStage, prismaCli, priorTree.schemaDirectory, databaseUrl, ["migrate", "status"]);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }
    activeStage = "Target Migration upgrade";
    {
      const result = runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["migrate", "deploy"]);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }
    activeStage = "Target Migration status after upgrade";
    {
      const result = runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["migrate", "status"]);
      if (!result.ok) {
        console.error(result.message);
        process.exitCode = 1;
        return;
      }
    }
  } catch {
    checkFailed = true;
    console.error(`${activeStage} failed; details and connection data were suppressed.`);
  } finally {
    if (confirmed && targetSchemaDirectory !== undefined) {
      try {
        const result = runPrismaStage("Final test schema cleanup", prismaCli, targetSchemaDirectory, databaseUrl, ["db", "execute", "--stdin"], databaseSchemaReset);
        if (!result.ok) {
          cleanupFailed = true;
          console.error("Final test schema cleanup failed. Do not reuse this database until it is manually inspected and cleaned.");
          process.exitCode = 1;
        }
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
  void runLocalMigrationVerification().catch(() => {
    console.error("Local Migration verification stopped; details and connection data were suppressed.");
    process.exitCode = 1;
  });
}
