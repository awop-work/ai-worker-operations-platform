import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  checkPriorMigrationsPreserved,
  migrationTree,
  parseSafeDatabaseTarget,
  requiresExactDatabaseConfirmation,
  runPrismaStage,
  runLocalMigrationVerification,
  verifyCommitOrder,
  verifyPrismaRuntime,
  verifySourceRepository,
} from "./run-local-migration-verification.js";
import {
  compatibilityProbeEnvironmentIsOptedIn,
  configureProbeTest,
  formatCompatibilityStageFailure,
  hasSingleNonSkippedCompatibilityTest,
  parseSourceRepository,
  run as runCompatibilityStage,
} from "./run-local-application-compatibility.js";

test("accepts only a loopback PostgreSQL database with a dedicated test name", () => {
  const target = parseSafeDatabaseTarget(
    "postgresql://worker:secret-sentinel@127.0.0.1:5544/awop_deploy_contract_test_attempt7?schema=public",
  );

  assert.deepEqual(target, {
    ok: true,
    target: { hostname: "127.0.0.1", port: 5544, databaseName: "awop_deploy_contract_test_attempt7", schema: "public" },
  });
  assert.equal(JSON.stringify(target).includes("secret-sentinel"), false);
  assert.equal(parseSafeDatabaseTarget(
    "postgresql://127.0.0.1:5432/awop_deploy_contract_test_attempt3?schema=public",
  ).ok, true);
});

test("rejects remote hosts, other database names, and non-public schemas", () => {
  for (const url of [
    "postgresql://worker:secret-sentinel@example.invalid:5432/awop_deploy_contract_test?schema=public",
    "postgresql://worker:secret-sentinel@127.0.0.1:5432/awop_deploy_contract_test?schema=public",
    "postgresql://worker:secret-sentinel@127.0.0.1:5432/awop_application?schema=public",
    "postgresql://worker:secret-sentinel@127.0.0.1:5432/awop_deploy_contract_test?schema=private",
    "postgresql://worker:secret-sentinel@127.0.0.1:5432/awop_deploy_contract_test?schema=public&sslmode=require",
  ]) {
    const result = parseSafeDatabaseTarget(url);
    assert.equal(result.ok, false);
    assert.equal(JSON.stringify(result).includes("secret-sentinel"), false);
    assert.equal(JSON.stringify(result).includes(url), false);
  }
  assert.deepEqual(parseSafeDatabaseTarget(
    "postgresql://127.0.0.1:5432/awop_test?schema=public",
  ), { ok: false, message: "The database name must start with awop_deploy_contract_test." });
  assert.deepEqual(parseSafeDatabaseTarget(
    "postgresql://127.0.0.1:5432/awop_application?schema=public",
  ), { ok: false, message: "The database name must start with awop_deploy_contract_test." });
});

test("requires an exact database-name confirmation", () => {
  const databaseName = "awop_deploy_contract_test_attempt7";
  assert.equal(requiresExactDatabaseConfirmation(databaseName, databaseName), true);
  assert.equal(requiresExactDatabaseConfirmation(`${databaseName} `, databaseName), false);
  assert.equal(requiresExactDatabaseConfirmation("other_database", databaseName), false);
});

test("a failed Prisma stage returns a sanitized refusal", () => {
  const result = runPrismaStage(
    "Synthetic schema validation", join(fileURLToPath(import.meta.url), "missing-prisma.js"), tmpdir(),
    "postgresql://secret-sentinel@localhost/unused", ["validate"],
  );
  assert.deepEqual(result, { ok: false, message: "Synthetic schema validation failed; Prisma output was suppressed." });
  assert.equal(JSON.stringify(result).includes("secret-sentinel"), false);
});

test("synthetic Migration stages stop on failure and always clean up after confirmation", async () => {
  const stages = [
    "Initial test schema cleanup", "Clean target Migration deploy", "Clean target Migration status",
    "Upgrade path schema cleanup", "Prior Migration deploy", "Prior Migration status",
    "Target Migration upgrade", "Target Migration status after upgrade",
  ];
  const oldArgv = process.argv;
  const oldOptIn = process.env.AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN;
  const oldUrl = process.env.AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL;
  const oldExit = process.exitCode;
  const oldLog = console.log;
  const oldError = console.error;
  try {
    process.argv = ["node", "synthetic", "--source-repository", "unused", "--prior-commit", "a".repeat(40), "--target-commit", "b".repeat(40)];
    process.env.AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN = "yes";
    process.env.AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL = "postgresql://localhost/awop_deploy_contract_test_synthetic";
    for (const failure of [...stages, "final-result", "final-throw", "temporary-throw", "none"]) {
      const calls: string[] = [];
      const errors: string[] = [];
      const logs: string[] = [];
      const finalCleanupCalls: Parameters<typeof runPrismaStage>[] = [];
      const temporaryCleanupCalls: Parameters<typeof rmSync>[] = [];
      process.exitCode = 0;
      console.log = (...args: unknown[]) => { logs.push(args.join(" ")); };
      console.error = (...args: unknown[]) => { errors.push(args.join(" ")); };
      const tree = { migrationLockChecksum: "same", schemaDirectory: "/synthetic/target-schema", migrations: [{ name: "first", checksum: "same" }] };
      const boundaries: NonNullable<Parameters<typeof runLocalMigrationVerification>[0]> = {
        verifySourceRepository: () => ({ ok: true, repositoryRoot: "/synthetic" }),
        verifyCommitOrder: () => ({ ok: true }),
        verifyPrismaRuntime: () => ({ ok: true, prismaCli: "/synthetic/prisma" }),
        migrationTree: (_repository, commit) => ({ ok: true, tree: commit === "a".repeat(40) ? { ...tree, schemaDirectory: "/synthetic/prior-schema" } : tree }),
        askForConfirmation: async () => ({ ok: true, confirmed: true }),
        mkdtempSync: () => "/synthetic/scratch",
        rmSync: (...args) => { temporaryCleanupCalls.push(args); calls.push("temporary cleanup"); if (failure === "temporary-throw") throw new Error("secret-sentinel"); },
        runPrismaStage: (...args) => {
          const [stage] = args;
          calls.push(stage);
          if (stage === "Final test schema cleanup") finalCleanupCalls.push(args);
          if (stage === "Final test schema cleanup" && failure === "final-throw") throw new Error("secret-sentinel");
          if (stage === failure || (stage === "Final test schema cleanup" && failure === "final-result")) {
            return { ok: false, message: `${stage} failed; Prisma output was suppressed.` };
          }
          return { ok: true };
        },
      };
      await runLocalMigrationVerification(boundaries);
      const failedIndex = stages.indexOf(failure);
      assert.deepEqual(calls, [
        "Prior Control Plane schema validation", "Target Control Plane schema validation",
        ...stages.slice(0, failedIndex < 0 ? stages.length : failedIndex + 1),
        "Final test schema cleanup", "temporary cleanup",
      ], failure);
      assert.deepEqual(finalCleanupCalls, [[
        "Final test schema cleanup", "/synthetic/prisma", "/synthetic/target-schema",
        "postgresql://localhost/awop_deploy_contract_test_synthetic", ["db", "execute", "--stdin"],
        "DROP SCHEMA IF EXISTS public CASCADE;\nCREATE SCHEMA public;\n",
      ]], failure);
      assert.deepEqual(temporaryCleanupCalls, [["/synthetic/scratch", { force: true, recursive: true }]], failure);
      assert.equal(process.exitCode, failure === "none" ? 0 : 1, failure);
      assert.equal(logs.some((line) => line.includes("checks passed")), failure === "none", failure);
      if (failure === "final-result" || failure === "final-throw") assert.match(errors.join("\n"), /Final test schema cleanup failed\. Do not reuse/u);
      if (failure === "temporary-throw") assert.match(errors.join("\n"), /Temporary source cleanup failed/u);
      assert.equal(errors.join("\n").includes("secret-sentinel"), false, failure);
    }
  } finally {
    process.argv = oldArgv;
    if (oldOptIn === undefined) delete process.env.AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN; else process.env.AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN = oldOptIn;
    if (oldUrl === undefined) delete process.env.AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL; else process.env.AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL = oldUrl;
    process.exitCode = oldExit;
    console.log = oldLog;
    console.error = oldError;
  }
});

for (const [scriptName, optInVariable, fallback] of [
  ["run-local-migration-verification", "AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN", "Local Migration verification stopped; details and connection data were suppressed."],
  ["run-local-application-compatibility", "AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN", "The compatibility probe failed; details and connection data were suppressed."],
] as const) {
  test(`${scriptName} CLI reports invalid arguments without connecting`, () => {
    const scriptPath = join(dirname(fileURLToPath(import.meta.url)), `${scriptName}.js`);
    const result = spawnSync(process.execPath, [scriptPath], {
      encoding: "utf8",
      env: {
        [optInVariable]: "yes",
        AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL: "postgresql://localhost/awop_deploy_contract_test_example",
      },
    });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Usage:/u);
  });

  test(`${scriptName} CLI reports missing opt-in without connecting`, () => {
    const scriptPath = join(dirname(fileURLToPath(import.meta.url)), `${scriptName}.js`);
    const result = spawnSync(process.execPath, [scriptPath], { encoding: "utf8", env: {} });

    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /explicit opt-in/u);
    assert.match(result.stderr, new RegExp(optInVariable, "u"));
  });

  test(`${scriptName} CLI reports an unsafe database target without connecting`, () => {
    const scriptPath = join(dirname(fileURLToPath(import.meta.url)), `${scriptName}.js`);
    const args = scriptName === "run-local-migration-verification"
      ? ["--source-repository", "unused", "--prior-commit", "a".repeat(40), "--target-commit", "b".repeat(40)]
      : [];
    const result = spawnSync(process.execPath, [scriptPath, ...args], {
      encoding: "utf8",
      env: { [optInVariable]: "yes", AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL: "postgresql://worker:secret-sentinel@example.invalid/awop_deploy_contract_test_example" },
    });

    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, "The dedicated test target must use localhost, 127.0.0.1, or ::1.\n");
  });

  test(`${scriptName} CLI reports a missing dedicated database URL without connecting`, () => {
    const scriptPath = join(dirname(fileURLToPath(import.meta.url)), `${scriptName}.js`);
    const args = scriptName === "run-local-migration-verification"
      ? ["--source-repository", "unused", "--prior-commit", "a".repeat(40), "--target-commit", "b".repeat(40)]
      : [];
    const result = spawnSync(process.execPath, [scriptPath, ...args], { encoding: "utf8", env: { [optInVariable]: "yes" } });

    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Set AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL to a disposable local PostgreSQL database\./u);
  });

  test(`${scriptName} CLI suppresses unowned exceptions before opt-in`, async (t) => {
    const scriptPath = join(dirname(fileURLToPath(import.meta.url)), `${scriptName}.js`);
    for (const exception of [
      'new Error("secret-sentinel")',
      'Object.assign(new Error("secret-sentinel"), { name: "Error" })',
      '({ name: "Error", message: "secret-sentinel" })',
      '({ get message() { throw new Error("secret-sentinel getter"); } })',
      '"secret-sentinel"',
      "null",
      'Symbol("secret-sentinel")',
      'new Proxy(new Error("secret-sentinel"), { getPrototypeOf() { throw new Error("secret-sentinel prototype"); }, get() { throw new Error("secret-sentinel property"); } })',
      '(() => { const { proxy, revoke } = Proxy.revocable(new Error("secret-sentinel"), {}); revoke(); return proxy; })()',
    ]) {
      await t.test(exception, () => {
        const result = spawnSync(process.execPath, ["--input-type=module", "-e", `
        import { pathToFileURL } from "node:url";
        const exception = ${exception};
        process.env = new Proxy({}, {
          get(_target, key) {
            if (key === ${JSON.stringify(optInVariable)}) throw exception;
            return undefined;
          },
        });
        process.argv[1] = ${JSON.stringify(scriptPath)};
        await import(pathToFileURL(process.argv[1]).href);
        `], { encoding: "utf8", env: {} });

        assert.equal(result.status, 1, exception);
        assert.equal(result.stdout, "", exception);
        assert.equal(result.stderr, `${fallback}\n`, exception);
      });
    }
  });
}

test("Migration source and Git failures return sanitized refusals", () => {
  const missing = join(process.cwd(), "missing-checkout", "awop-control-plane");
  assert.deepEqual(verifySourceRepository(missing), { ok: false, message: "The source must be a local awop-control-plane checkout." });
  const gitRefusal = { ok: false, message: "Could not read the requested Control Plane commit from the local Git checkout." };
  assert.deepEqual(verifyCommitOrder(missing, "a".repeat(40), "b".repeat(40)), gitRefusal);
  assert.deepEqual(migrationTree(missing, "a".repeat(40), missing), gitRefusal);
  assert.deepEqual(verifyPrismaRuntime(missing, "a".repeat(40), "b".repeat(40)), {
    ok: false, message: "The selected Control Plane commit has no readable npm lockfile.",
  });
});

test("compatibility source validation reports a sanitized Git refusal", () => {
  const result = parseSourceRepository(["--source-repository", join(process.cwd(), "missing-checkout", "awop-control-plane")]);
  assert.deepEqual(result, {
    ok: false,
    message: "Compatibility probe stage 'validate local source checkout' failed (exit code 128); command output and connection data were suppressed.",
  });
});

test("the prior-Application probe requires a dedicated database and explicit opt-in", () => {
  assert.equal(compatibilityProbeEnvironmentIsOptedIn({}), false);
  assert.equal(compatibilityProbeEnvironmentIsOptedIn({ AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN: "true" }), false);
  assert.equal(compatibilityProbeEnvironmentIsOptedIn({ AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN: "yes" }), true);
  assert.equal(
    hasSingleNonSkippedCompatibilityTest("# tests 1\n# pass 1\n# fail 0\n# skipped 0\n"),
    true,
  );
  assert.equal(
    hasSingleNonSkippedCompatibilityTest("# tests 1\n# pass 0\n# fail 0\n# skipped 1\n"),
    false,
  );
});

test("compatibility probe failures identify a safe stage and exit code", () => {
  const failure = formatCompatibilityStageFailure("compile prior Application test", 2);

  assert.match(failure, /stage 'compile prior Application test' failed \(exit code 2\)/u);
  assert.doesNotMatch(failure, /postgresql:|password|sentinel|\n/u);
  assert.match(formatCompatibilityStageFailure("run prior Application integration test", null), /exit code unavailable/u);
});

test("compatibility stage returns a sanitized failure without command output", () => {
  const result = runCompatibilityStage("synthetic", process.execPath, ["-e", "console.error('secret-sentinel'); process.exit(2)"], {
    cwd: process.cwd(), captureOutput: true,
  });
  assert.deepEqual(result, { ok: false, message: formatCompatibilityStageFailure("synthetic", 2) });
  assert.doesNotMatch(JSON.stringify(result), /secret-sentinel/u);
  assert.deepEqual(runCompatibilityStage("synthetic", process.execPath, ["-e", "process.stdout.write('ok')"], {
    cwd: process.cwd(), captureOutput: true,
  }), { ok: true, output: "ok\n" });
});

test("compatibility fixture refuses changed guards before writing", () => {
  const appRoot = mkdtempSync(join(tmpdir(), "awop-compatibility-fixture-test-"));
  const testPath = join(appRoot, "tests/integration/awop-08-04-baseline-draft-persistence.test.ts");
  mkdirSync(join(appRoot, "tests/integration"), { recursive: true });
  for (const [source, message] of [
    ["changed guard", "The prior integration fixture safety guard changed; inspect before adapting the probe."],
    ['databaseName === "awop_test"', "The prior integration fixture no longer seeds the expected Analysis Binding."],
  ] as const) {
    writeFileSync(testPath, source);
    assert.deepEqual(configureProbeTest(appRoot), { ok: false, message });
    assert.equal(readFileSync(testPath, "utf8"), source);
  }
});

test("the compatibility probe is bound to the fixed prior and target Control Plane commits", () => {
  const probe = readFileSync(join(process.cwd(), "scripts/deployment/run-local-application-compatibility.ts"), "utf8");

  assert.match(probe, /const priorCommit = "372812c43da5d886f453c1e7d065cc2fccbe1742"/u);
  assert.match(probe, /const targetCommit = "826c29822af8426c4cb3954571fe8f37ce43d89d"/u);
  assert.match(probe, /await confirm\(databaseTarget\.databaseName\)/u);
  assert.match(probe, /run\("run prior Application integration test", process\.execPath, \["--test", "--test-reporter=tap", `--test-name-pattern=/u);
  assert.match(probe, /run\("compile prior Application test", process\.execPath/u);
  assert.match(probe, /run\("rewrite compiled import aliases", process\.execPath, \[rewriteTool, "--repository-root", appRoot, "--root-dir", appRoot, "--out-dir"/u);
  assert.match(probe, /run\("generate prior Prisma Client", process\.execPath/u);
  assert.match(probe, /runner_delegation_state[\s\S]*?"PENDING"/u);
  assert.match(probe, /rmSync\(scratchDirectory, \{ recursive: true, force: true \}\)/u);
});

test("allows only append-only Migration trees from previous to target commit", () => {
  const initialMigration = { name: "20260927000000_initial", checksum: "initial-sha256" };
  const previousMigration = { name: "20260928000000_previous", checksum: "previous-sha256" };
  const targetMigration = { name: "20260929000000_target", checksum: "target-sha256" };
  const previous = [initialMigration, previousMigration];
  const target = [initialMigration, previousMigration, targetMigration];

  assert.deepEqual(checkPriorMigrationsPreserved(previous, target), { ok: true });
  assert.deepEqual(checkPriorMigrationsPreserved(previous, [initialMigration, targetMigration]), {
    ok: false, message: "A previous Migration was removed or reordered in the target source.",
  });
  assert.deepEqual(checkPriorMigrationsPreserved(previous, [initialMigration, { ...previousMigration, checksum: "changed" }, targetMigration]), {
    ok: false, message: "A previous Migration was modified in the target source.",
  });
});

test("exports the full fixed-commit Prisma schema directory", () => {
  const scratchDirectory = mkdtempSync(join(tmpdir(), "awop-prisma-schema-export-"));
  const repositoryRoot = join(scratchDirectory, "awop-control-plane");
  const prismaDirectory = join(repositoryRoot, "prisma");
  const migrationDirectory = join(prismaDirectory, "migrations", "20260927000000_initial");
  const modelsDirectory = join(prismaDirectory, "models");
  const exportRoot = join(scratchDirectory, "export");
  const modelSource = "model Fixture { id String @id }\n";

  try {
    mkdirSync(migrationDirectory, { recursive: true });
    mkdirSync(modelsDirectory, { recursive: true });
    writeFileSync(join(prismaDirectory, "schema.prisma"), 'datasource db { provider = "postgresql" url = env("DATABASE_URL") }\n');
    writeFileSync(join(modelsDirectory, "fixture.prisma"), modelSource);
    writeFileSync(join(modelsDirectory, "README.md"), "Only Prisma files are exported.\n");
    writeFileSync(join(prismaDirectory, "migrations", "migration_lock.toml"), 'provider = "postgresql"\n');
    writeFileSync(join(migrationDirectory, "migration.sql"), "CREATE TABLE fixture (id text PRIMARY KEY);\n");
    execFileSync("git", ["init", "-q"], { cwd: repositoryRoot, stdio: "ignore" });
    execFileSync("git", ["config", "user.name", "Deployment Test"], { cwd: repositoryRoot, stdio: "ignore" });
    execFileSync("git", ["config", "user.email", "deployment-test@example.invalid"], { cwd: repositoryRoot, stdio: "ignore" });
    execFileSync("git", ["add", "prisma"], { cwd: repositoryRoot, stdio: "ignore" });
    execFileSync("git", ["commit", "-m", "Prisma schema fixture"], { cwd: repositoryRoot, stdio: "ignore" });
    const commit = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: repositoryRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    const result = migrationTree(repositoryRoot, commit, exportRoot);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    const tree = result.tree;

    assert.equal(tree.schemaDirectory, join(exportRoot, "prisma"));
    assert.equal(readFileSync(join(tree.schemaDirectory, "schema.prisma"), "utf8"), 'datasource db { provider = "postgresql" url = env("DATABASE_URL") }\n');
    assert.equal(readFileSync(join(tree.schemaDirectory, "models", "fixture.prisma"), "utf8"), modelSource);
    assert.equal(existsSync(join(tree.schemaDirectory, "models", "README.md")), false);
    assert.equal(readFileSync(join(tree.schemaDirectory, "migrations", "migration_lock.toml"), "utf8"), 'provider = "postgresql"\n');
    assert.equal(readFileSync(join(tree.schemaDirectory, "migrations", "20260927000000_initial", "migration.sql"), "utf8"), "CREATE TABLE fixture (id text PRIMARY KEY);\n");
    assert.equal(tree.migrationLockChecksum, "1db17a8d051aa136110736752c5e1f8b7ed92b6ea8e803112fbbe2497047c210");
    assert.deepEqual(tree.migrations, [{ name: "20260927000000_initial", checksum: "b530fdec28b95b5e63df1cc1c2c0d4ca20716b0b4834274add6ffbdf9438280b" }]);
    for (const path of ["schema.prisma", "models/fixture.prisma", "migrations/migration_lock.toml", "migrations/20260927000000_initial/migration.sql"]) {
      assert.equal(statSync(join(tree.schemaDirectory, path)).mode & 0o777, 0o600);
    }
  } finally {
    rmSync(scratchDirectory, { recursive: true, force: true });
  }
});

test("the local Migration checker validates both schema directories before reset confirmation", () => {
  const checker = readFileSync(
    join(process.cwd(), "scripts/deployment/run-local-migration-verification.ts"),
    "utf8",
  );
  const priorValidation = checker.indexOf(
    'runPrismaStage(activeStage, prismaCli, priorTree.schemaDirectory, databaseUrl, ["validate"])',
  );
  const targetValidation = checker.indexOf(
    'runPrismaStage(activeStage, prismaCli, targetTree.schemaDirectory, databaseUrl, ["validate"])',
  );
  const resetConfirmation = checker.indexOf("askForConfirmation(databaseTarget)");

  assert.ok(priorValidation >= 0);
  assert.ok(targetValidation > priorValidation);
  assert.ok(resetConfirmation > targetValidation);
});

test("the staging Build workflow only compiles the Control Plane production runtime", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-staging.yml"), "utf8");

  assert.match(
    workflow,
    /if \[ "\$DEPLOY_TARGET" = "control-plane" \]; then\s+npm run build:web\s+else\s+npm run build\s+fi/u,
  );
  assert.doesNotMatch(
    workflow,
    /if \[ "\$DEPLOY_TARGET" = "control-plane" \]; then\s+npm run build(?:\s|$)/u,
  );
  assert.match(
    workflow,
    /- name: Build target for Linux amd64[\s\S]*?--env "DEPLOY_TARGET=\$DEPLOY_TARGET"[\s\S]*?docker run/u,
  );
});

test("Control Plane staging gates include GitHub OAuth credentials", () => {
  for (const path of [
    "deployment/staging/remote-preflight.sh",
    "deployment/staging/remote-deploy.sh",
  ]) {
    const script = readFileSync(join(process.cwd(), path), "utf8");
    assert.match(script, /github-oauth-client-id/u);
    assert.match(script, /github-oauth-client-secret/u);
    assert.match(script, /AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL=github-oauth-client-id/u);
    assert.match(script, /AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL=github-oauth-client-secret/u);
  }
});

test("the staging workflow separates source identity from artifact identity", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-staging.yml"), "utf8");

  assert.match(workflow, /const sourceReleaseId =/u);
  assert.match(workflow, /artifactDigest/u);
  assert.ok(
    workflow.includes(
      'releaseId: `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`',
    ),
  );
});

test("the Control Plane release tree is inspected with privilege before service-user Prisma validation", () => {
  const deploy = readFileSync(join(process.cwd(), "deployment/staging/remote-deploy.sh"), "utf8");
  const privilegedTreeCheck = deploy.indexOf('sudo bash -s -- "$release_root" <<\'VERIFY_CONTROL_PLANE_RELEASE\'');
  const serviceUserValidation = deploy.indexOf("sudo -u awop-control-plane sh -c '", privilegedTreeCheck);

  assert.ok(privilegedTreeCheck >= 0);
  assert.ok(serviceUserValidation > privilegedTreeCheck);
  assert.doesNotMatch(
    deploy,
    /if \[\[ ! -f "\$release_root\/prisma\/schema\.prisma" \|\| ! -d "\$release_root\/prisma\/migrations" \]\]/u,
  );
});

test("the staging Build workflow validates the Control Plane schema directory", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-staging.yml"), "utf8");
  assert.match(workflow, /prisma validate --schema=prisma(?:\s|$)/u);
  assert.doesNotMatch(workflow, /prisma validate --schema=prisma\/schema\.prisma/u);
});

test("the staging workflow deploys the verified release directly without a large Artifact round trip", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-staging.yml"), "utf8");
  const packageStep = workflow.indexOf("- name: Package target release");
  const deployStep = workflow.indexOf("- name: Deploy Staging release");
  const cleanupStep = workflow.indexOf("- name: Clean build runtime");

  assert.ok(packageStep >= 0);
  assert.ok(deployStep > packageStep);
  assert.ok(cleanupStep > deployStep);
  assert.match(
    workflow,
    /bash deployment\/staging\/deploy\.sh "\$RUNNER_TEMP\/awop-release-build-\$DEPLOY_TARGET"/u,
  );
  assert.doesNotMatch(workflow, /release-bundle\.tar\.gz/u);
  assert.doesNotMatch(workflow, /actions\/download-artifact@/u);
  assert.doesNotMatch(workflow, /awop-release-artifact/u);
  assert.doesNotMatch(workflow, /^  deploy:\s*$/mu);
});

test("remote Control Plane validation and status use the multi-file schema directory", () => {
  const remoteDeploy = readFileSync(join(process.cwd(), "deployment/staging/remote-deploy.sh"), "utf8");
  assert.match(remoteDeploy, /prisma" validate --schema="\$2\/prisma"/u);
  assert.equal((remoteDeploy.match(/prisma" migrate status --schema="\$2\/prisma"/gu) ?? []).length, 4);
  assert.doesNotMatch(remoteDeploy, /prisma" (?:validate|migrate status) --schema="\$2\/prisma\/schema\.prisma"/u);
});

test("refuses the real Migration entry point until its separate opt-in is set", () => {
  const scriptPath = join(dirname(fileURLToPath(import.meta.url)), "run-local-migration-verification.js");
  const sentinelUrl = "postgresql://worker:sentinel@127.0.0.1:5432/awop_deploy_contract_test";
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "",
      HOME: process.env.HOME ?? "",
      AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL: sentinelUrl,
    },
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /explicit opt-in/u);
  assert.equal(result.stdout.includes(sentinelUrl), false);
  assert.equal(result.stderr.includes(sentinelUrl), false);
  for (const value of ["", "YES", "true", "yes "]) {
    const refused = spawnSync(process.execPath, [scriptPath], {
      encoding: "utf8",
      env: { AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN: value, AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL: sentinelUrl },
    });
    assert.equal(refused.status, 1, value);
    assert.equal(refused.stdout, "", value);
    assert.equal(refused.stderr, "This check requires an explicit opt-in. Set AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN=yes after reviewing the reset scope.\n", value);
  }
  const optedIn = spawnSync(process.execPath, [scriptPath], {
    encoding: "utf8", env: { AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN: "yes" },
  });
  assert.equal(optedIn.status, 1);
  assert.match(optedIn.stderr, /^Usage:/u);
});

test("refuses the prior-Application compatibility probe before reading the checkout or connecting without opt-in", () => {
  const scriptPath = join(dirname(fileURLToPath(import.meta.url)), "run-local-application-compatibility.js");
  const sentinelUrl = "postgresql://worker:sentinel@127.0.0.1:5432/awop_deploy_contract_test_attempt3";
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "",
      HOME: process.env.HOME ?? "",
      AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL: sentinelUrl,
    },
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /explicit opt-in/u);
  assert.equal(result.stdout.includes(sentinelUrl), false);
  assert.equal(result.stderr.includes(sentinelUrl), false);

  const fallbackResult = spawnSync(process.execPath, [scriptPath], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "",
      HOME: process.env.HOME ?? "",
      DATABASE_URL: sentinelUrl,
      AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN: "yes",
    },
  });
  assert.equal(fallbackResult.status, 1);
  assert.match(fallbackResult.stderr, /Set AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL/u);
  assert.equal(fallbackResult.stdout.includes(sentinelUrl), false);
  assert.equal(fallbackResult.stderr.includes(sentinelUrl), false);
});

test("never falls back to the application's DATABASE_URL", () => {
  const scriptPath = join(dirname(fileURLToPath(import.meta.url)), "run-local-migration-verification.js");
  const applicationUrl = "postgresql://worker:sentinel@127.0.0.1:5432/awop_application";
  const result = spawnSync(process.execPath, [
    scriptPath,
    "--source-repository",
    "../awop-control-plane",
    "--prior-commit",
    "edd9a38e9283d36810595a93b4b6477919388eeb",
    "--target-commit",
    "532983cef9d03add18291bb24748cf6b7aa5107a",
  ], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "",
      HOME: process.env.HOME ?? "",
      DATABASE_URL: applicationUrl,
      AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN: "yes",
    },
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /AWOP_DEPLOYMENT_MIGRATION_TEST_DATABASE_URL/u);
  assert.equal(result.stdout.includes(applicationUrl), false);
  assert.equal(result.stderr.includes(applicationUrl), false);
});
