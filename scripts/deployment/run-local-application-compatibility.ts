import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import { parseSafeDatabaseTarget } from "./run-local-migration-verification.js";

const priorCommit = "372812c43da5d886f453c1e7d065cc2fccbe1742";
const targetCommit = "826c29822af8426c4cb3954571fe8f37ce43d89d";
const optInVariable = "AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN";
const databaseUrlVariable = "AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL";
const probeTestPath = "tests/integration/awop-08-04-baseline-draft-persistence.test.ts";
const probeTestName = "an expired ACTIVE binding cannot claim a new Draft";

export function formatCompatibilityStageFailure(stage: string, exitCode: number | null): string {
  const displayedExitCode = exitCode === null ? "unavailable" : String(exitCode);
  return `Compatibility probe stage '${stage}' failed (exit code ${displayedExitCode}); command output and connection data were suppressed.`;
}

export function run(
  stage: string,
  command: string,
  args: readonly string[],
  options: { cwd: string; env?: NodeJS.ProcessEnv; input?: string; captureOutput?: boolean },
): { ok: true; output: string } | { ok: false; message: string } {
  const result = spawnSync(command, [...args], {
    cwd: options.cwd,
    env: options.env,
    input: options.input,
    maxBuffer: 4 * 1024 * 1024,
    stdio: options.input !== undefined
      ? ["pipe", "ignore", "ignore"]
      : options.captureOutput === true
        ? ["ignore", "pipe", "pipe"]
        : "ignore",
  });
  if (result.error !== undefined || result.status !== 0) {
    return { ok: false, message: formatCompatibilityStageFailure(stage, result.status) };
  }
  return { ok: true, output: options.captureOutput === true
    ? `${result.stdout?.toString("utf8") ?? ""}\n${result.stderr?.toString("utf8") ?? ""}`
    : "" };
}

function git(stage: string, repositoryRoot: string, args: readonly string[]): { ok: true; output: Buffer } | { ok: false; message: string } {
  const result = spawnSync("git", ["-C", repositoryRoot, ...args], {
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.error !== undefined || result.status !== 0) {
    return { ok: false, message: formatCompatibilityStageFailure(stage, result.status) };
  }
  return { ok: true, output: result.stdout ?? Buffer.alloc(0) };
}

function sourceFile(stage: string, repositoryRoot: string, commit: string, path: string): ReturnType<typeof git> {
  return git(stage, repositoryRoot, ["show", `${commit}:${path}`]);
}

function exportPriorApplication(repositoryRoot: string, appRoot: string): { ok: true } | { ok: false; message: string } {
  const listing = git("export prior Application source", repositoryRoot, ["ls-tree", "-r", "-z", "--full-tree", priorCommit, "--", "src", probeTestPath]);
  if (!listing.ok) return listing;
  const entries = listing.output.toString("utf8")
    .split("\0")
    .filter(Boolean);
  for (const entry of entries) {
    const separator = entry.indexOf("\t");
    const [mode, type] = entry.slice(0, separator).split(" ");
    const path = entry.slice(separator + 1);
    if (separator < 0 || mode !== "100644" || type !== "blob" || !(path.startsWith("src/") || path === probeTestPath)) {
      return { ok: false, message: "The prior application source tree contains an unsupported entry." };
    }
    const destination = join(appRoot, ...path.split("/"));
    mkdirSync(dirname(destination), { recursive: true });
    const file = sourceFile("export prior Application source", repositoryRoot, priorCommit, path);
    if (!file.ok) return file;
    writeFileSync(destination, file.output, { mode: 0o600 });
  }
  if (!entries.some((entry) => entry.endsWith(`\t${probeTestPath}`))) {
    return { ok: false, message: "The fixed prior-commit integration test is unavailable." };
  }
  return { ok: true };
}

function linkRuntimeDependencies(sourceRepositoryRoot: string, appRoot: string): string {
  const sourceModules = join(sourceRepositoryRoot, "node_modules");
  const localModules = join(appRoot, "node_modules");
  mkdirSync(localModules, { recursive: true });
  for (const entry of readdirSync(sourceModules)) {
    if (entry === ".prisma" || entry === "@prisma") continue;
    symlinkSync(join(sourceModules, entry), join(localModules, entry), "dir");
  }

  const localPrismaScope = join(localModules, "@prisma");
  mkdirSync(localPrismaScope);
  for (const entry of readdirSync(join(sourceModules, "@prisma"))) {
    const destination = join(localPrismaScope, entry);
    const source = join(sourceModules, "@prisma", entry);
    if (entry === "client") cpSync(source, destination, { recursive: true });
    else symlinkSync(source, destination, "dir");
  }
  mkdirSync(join(localModules, ".prisma"), { recursive: true });
  return localModules;
}

function writeTargetSchema(repositoryRoot: string, appRoot: string): { ok: true } | { ok: false; message: string } {
  const listing = git("export target Migration schema", repositoryRoot, [
    "ls-tree", "-r", "-z", "--full-tree", targetCommit, "--",
    "prisma/schema.prisma", "prisma/models", "prisma/migrations",
  ]);
  if (!listing.ok) return listing;
  const entries = listing.output.toString("utf8").split("\0").filter(Boolean);
  for (const entry of entries) {
    const separator = entry.indexOf("\t");
    const [mode, type] = entry.slice(0, separator).split(" ");
    const path = entry.slice(separator + 1);
    if (separator < 0 || mode !== "100644" || type !== "blob" || !/^prisma\/(?:schema\.prisma|models\/[^/]+\.prisma|migrations\/(?:migration_lock\.toml|[0-9]{14}_[A-Za-z0-9_-]+\/migration\.sql))$/u.test(path)) {
      return { ok: false, message: "The fixed target Migration tree contains an unsupported entry." };
    }
    const destination = join(appRoot, ...path.split("/"));
    mkdirSync(dirname(destination), { recursive: true });
    const file = sourceFile("export target Migration schema", repositoryRoot, targetCommit, path);
    if (!file.ok) return file;
    writeFileSync(destination, file.output, { mode: 0o600 });
  }
  return { ok: true };
}

function preparePriorPrismaClient(repositoryRoot: string, appRoot: string, localModules: string): { ok: true } | { ok: false; message: string } {
  const schemaDirectory = join(appRoot, "prior-schema", "prisma");
  const listing = git("export prior Prisma schema", repositoryRoot, [
    "ls-tree", "-r", "-z", "--full-tree", priorCommit, "--",
    "prisma/schema.prisma", "prisma/models", "prisma/migrations/migration_lock.toml",
  ]);
  if (!listing.ok) return listing;
  const entries = listing.output.toString("utf8").split("\0").filter(Boolean);
  for (const entry of entries) {
    const separator = entry.indexOf("\t");
    const [mode, type] = entry.slice(0, separator).split(" ");
    const path = entry.slice(separator + 1);
    if (separator < 0 || mode !== "100644" || type !== "blob") return { ok: false, message: "The prior Prisma tree contains an unsupported entry." };
    const destination = join(appRoot, "prior-schema", ...path.split("/"));
    mkdirSync(dirname(destination), { recursive: true });
    const file = sourceFile("export prior Prisma schema", repositoryRoot, priorCommit, path);
    if (!file.ok) return file;
    writeFileSync(destination, file.output, { mode: 0o600 });
  }
  return run("generate prior Prisma Client", process.execPath, [join(localModules, "prisma", "build", "index.js"), "generate", `--schema=${schemaDirectory}`], {
    cwd: appRoot,
    env: {
      PATH: process.env.PATH ?? "",
      HOME: process.env.HOME ?? "",
      TMPDIR: tmpdir(),
      DATABASE_URL: "postgresql://localhost:5432/awop_deploy_contract_test_generate?schema=public",
    },
  });
}

export function configureProbeTest(appRoot: string): { ok: true } | { ok: false; message: string } {
  const testPath = join(appRoot, ...probeTestPath.split("/"));
  const original = readFileSync(testPath, "utf8");
  const guard = "databaseName === \"awop_test\"";
  const expectedGuard = "databaseNamePattern.test(databaseName)";
  if (!original.includes(guard)) return { ok: false, message: "The prior integration fixture safety guard changed; inspect before adapting the probe." };
  const withDatabaseGuard = original.replace(guard, expectedGuard);
  const seedMarker = "  return { context, analysisBindingId: analysisBinding.analysisBindingId, taskId };";
  if (!withDatabaseGuard.includes(seedMarker)) return { ok: false, message: "The prior integration fixture no longer seeds the expected Analysis Binding." };
  const seededCheck = `  const delegationRows = await database().$queryRaw<Array<{ runner_delegation_state: string }>>\`SELECT runner_delegation_state FROM analysis_bindings WHERE analysis_binding_id = \${analysisBinding.analysisBindingId}\`;
  assert.equal(delegationRows[0]?.runner_delegation_state, "PENDING");
${seedMarker}`;
  const configured = withDatabaseGuard.replace(seedMarker, seededCheck);
  writeFileSync(testPath, `const databaseNamePattern = /^awop_deploy_contract_test_[a-z0-9][a-z0-9_]{0,31}$/u;\n${configured}`, { mode: 0o600 });
  return { ok: true };
}

async function confirm(databaseName: string): Promise<{ ok: true; confirmed: boolean } | { ok: false; message: string }> {
  console.log("Fixed-commit local Application compatibility probe");
  console.log(`Target: loopback PostgreSQL database ${databaseName}; one random test schema will be created and removed.`);
  console.log(`Source: prior ${priorCommit.slice(0, 12)} Application and target ${targetCommit.slice(0, 12)} Prisma schema.`);
  console.log("The probe compiles and runs one prior-release integration case; it does not modify the Control Plane checkout.");
  if (!process.stdin.isTTY || !process.stdout.isTTY) return { ok: false, message: "An interactive terminal is required for compatibility probe confirmation." };
  const readline = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return { ok: true, confirmed: (await readline.question(`Type ${databaseName} to continue: `)) === databaseName };
  } finally {
    readline.close();
  }
}

export function parseSourceRepository(arguments_: readonly string[]): { ok: true; repositoryRoot: string } | { ok: false; message: string } {
  if (arguments_.length !== 2 || arguments_[0] !== "--source-repository" || arguments_[1] === undefined) {
    return { ok: false, message: "Usage: npm run test:deployment:compatibility -- --source-repository <local-awop-control-plane-checkout>" };
  }
  const repositoryRoot = resolve(arguments_[1]);
  if (basename(repositoryRoot) !== "awop-control-plane") return { ok: false, message: "The source must be a local awop-control-plane checkout." };
  const root = git("validate local source checkout", repositoryRoot, ["rev-parse", "--show-toplevel"]);
  if (!root.ok) return root;
  if (resolve(root.output.toString("utf8").trim()) !== repositoryRoot) return { ok: false, message: "The source path must point to the Control Plane checkout root." };
  const prior = git("verify fixed prior commit", repositoryRoot, ["cat-file", "-e", `${priorCommit}^{commit}`]);
  if (!prior.ok) return prior;
  const target = git("verify fixed target commit", repositoryRoot, ["cat-file", "-e", `${targetCommit}^{commit}`]);
  if (!target.ok) return target;
  return { ok: true, repositoryRoot };
}

export function compatibilityProbeEnvironmentIsOptedIn(environment: NodeJS.ProcessEnv): boolean {
  return environment[optInVariable] === "yes";
}

export function hasSingleNonSkippedCompatibilityTest(output: string): boolean {
  return /^# tests 1$/mu.test(output) && /^# pass 1$/mu.test(output) && /^# fail 0$/mu.test(output) && /^# skipped 0$/mu.test(output);
}

async function runCompatibilityProbe(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    console.log("Usage: npm run test:deployment:compatibility -- --source-repository <local-awop-control-plane-checkout>");
    console.log(`Required local environment: ${optInVariable}=yes and ${databaseUrlVariable}=<dedicated-loopback-postgresql-url>`);
    return;
  }
  if (!compatibilityProbeEnvironmentIsOptedIn(process.env)) {
    console.error(`This check requires explicit opt-in via ${optInVariable}=yes.`);
    process.exitCode = 1;
    return;
  }
  const databaseUrl = process.env[databaseUrlVariable];
  if (databaseUrl === undefined || databaseUrl.length === 0) {
    console.error(`Set ${databaseUrlVariable} to a disposable local PostgreSQL database.`);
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
  const sourceResult = parseSourceRepository(args);
  if (!sourceResult.ok) {
    console.error(sourceResult.message);
    process.exitCode = 1;
    return;
  }
  const repositoryRoot = sourceResult.repositoryRoot;
  const confirmation = await confirm(databaseTarget.databaseName);
  if (!confirmation.ok) {
    console.error(confirmation.message);
    process.exitCode = 1;
    return;
  }
  if (!confirmation.confirmed) {
    console.log("Cancelled. No database connection was made.");
    return;
  }

  let scratchDirectory: string | undefined;
  let probeFailed = false;
  let cleanupFailed = false;
  try {
    scratchDirectory = mkdtempSync(join(tmpdir(), "awop-local-application-compatibility-"));
    const appRoot = join(scratchDirectory, "prior-application");
    mkdirSync(appRoot);
    const priorExport = exportPriorApplication(repositoryRoot, appRoot);
    if (!priorExport.ok) {
      console.error(priorExport.message);
      process.exitCode = 1;
      return;
    }
    const targetExport = writeTargetSchema(repositoryRoot, appRoot);
    if (!targetExport.ok) {
      console.error(targetExport.message);
      process.exitCode = 1;
      return;
    }
    const localModules = linkRuntimeDependencies(repositoryRoot, appRoot);
    const fixtureResult = configureProbeTest(appRoot);
    if (!fixtureResult.ok) {
      console.error(fixtureResult.message);
      process.exitCode = 1;
      return;
    }
    const generation = preparePriorPrismaClient(repositoryRoot, appRoot, localModules);
    if (!generation.ok) {
      console.error(generation.message);
      process.exitCode = 1;
      return;
    }

    const configFile = sourceFile("read prior test configuration", repositoryRoot, priorCommit, "tsconfig.control-plane-tests.json");
    if (!configFile.ok) {
      console.error(configFile.message);
      process.exitCode = 1;
      return;
    }
    const priorTestConfig = JSON.parse(configFile.output.toString("utf8")) as Record<string, unknown>;
    if (typeof priorTestConfig.compilerOptions !== "object" || priorTestConfig.compilerOptions === null) {
      console.error("The prior Control Plane test compiler configuration is invalid.");
      process.exitCode = 1;
      return;
    }
    const compilerOptions = priorTestConfig.compilerOptions as Record<string, unknown>;
    priorTestConfig.compilerOptions = { ...compilerOptions, rootDir: appRoot, outDir: join(appRoot, "dist"), incremental: false };
    priorTestConfig.include = [probeTestPath];
    priorTestConfig.exclude = ["node_modules", "dist"];
    const configPath = join(appRoot, "tsconfig.compatibility-probe.json");
    writeFileSync(configPath, JSON.stringify(priorTestConfig), { mode: 0o600 });
    writeFileSync(join(appRoot, "package.json"), '{"private":true,"type":"module"}\n', { mode: 0o600 });

    const compilation = run("compile prior Application test", process.execPath, [join(localModules, "typescript", "bin", "tsc"), "-p", configPath], {
      cwd: appRoot,
    env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", TMPDIR: tmpdir() },
    });
    if (!compilation.ok) {
      console.error(compilation.message);
      process.exitCode = 1;
      return;
    }
    const rewriteTool = join(repositoryRoot, "dist/import-alias-tool/scripts/quality/rewrite-import-aliases.js");
    const rewrite = run("rewrite compiled import aliases", process.execPath, [rewriteTool, "--repository-root", appRoot, "--root-dir", appRoot, "--out-dir", join(appRoot, "dist")], {
      cwd: appRoot,
      env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", TMPDIR: tmpdir() },
    });
    if (!rewrite.ok) {
      console.error(rewrite.message);
      process.exitCode = 1;
      return;
    }
    const compiledTest = join(appRoot, "dist", probeTestPath.replace(/\.ts$/u, ".js"));
    const testOutput = run("run prior Application integration test", process.execPath, ["--test", "--test-reporter=tap", `--test-name-pattern=${probeTestName}`, compiledTest], {
      cwd: appRoot,
      env: {
        CI: "1",
        PATH: process.env.PATH ?? "",
        HOME: process.env.HOME ?? "",
        TMPDIR: tmpdir(),
        RUN_DATABASE_INTEGRATION: "1",
        TEST_DATABASE_URL: databaseUrl,
      },
      captureOutput: true,
    });
    if (!testOutput.ok) {
      console.error(testOutput.message);
      process.exitCode = 1;
      return;
    }
    if (!hasSingleNonSkippedCompatibilityTest(testOutput.output)) {
      console.error("The prior Application compatibility test was skipped or did not report exactly one passing test.");
      process.exitCode = 1;
      return;
    }
    console.log("One prior Application Analysis Binding write passed against the target Migration schema; zero compatibility tests were skipped, and the generated PENDING default was observed.");
  } catch {
    probeFailed = true;
    console.error("The compatibility probe failed; details and connection data were suppressed.");
  } finally {
    if (scratchDirectory !== undefined) {
      try {
        rmSync(scratchDirectory, { recursive: true, force: true });
      } catch {
        cleanupFailed = true;
        console.error("Temporary Application source cleanup failed; inspect only the probe's OS temporary directory before reuse.");
      }
    }
  }
  if (probeFailed || cleanupFailed) process.exitCode = 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  void runCompatibilityProbe().catch(() => {
    console.error("The compatibility probe failed; details and connection data were suppressed.");
    process.exitCode = 1;
  });
}
