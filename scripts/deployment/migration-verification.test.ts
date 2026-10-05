import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  assertExplicitOptIn,
  assertPriorMigrationsPreserved,
  migrationTree,
  parseSafeDatabaseTarget,
  requiresExactDatabaseConfirmation,
} from "./run-local-migration-verification.js";
import {
  compatibilityProbeEnvironmentIsOptedIn,
  formatCompatibilityStageFailure,
  hasSingleNonSkippedCompatibilityTest,
  isCompatibilityDatabaseName,
} from "./run-local-application-compatibility.js";

test("accepts only a loopback PostgreSQL database with a dedicated test name", () => {
  const target = parseSafeDatabaseTarget(
    "postgresql://worker:secret-sentinel@127.0.0.1:5544/awop_deploy_contract_test_attempt7?schema=public",
  );

  assert.deepEqual(target, {
    hostname: "127.0.0.1",
    port: 5544,
    databaseName: "awop_deploy_contract_test_attempt7",
    schema: "public",
  });
  assert.equal(JSON.stringify(target).includes("secret-sentinel"), false);
});

test("rejects remote hosts, other database names, and non-public schemas", () => {
  for (const url of [
    "postgresql://worker:secret-sentinel@example.invalid:5432/awop_deploy_contract_test?schema=public",
    "postgresql://worker:secret-sentinel@127.0.0.1:5432/awop_deploy_contract_test?schema=public",
    "postgresql://worker:secret-sentinel@127.0.0.1:5432/awop_application?schema=public",
    "postgresql://worker:secret-sentinel@127.0.0.1:5432/awop_deploy_contract_test?schema=private",
    "postgresql://worker:secret-sentinel@127.0.0.1:5432/awop_deploy_contract_test?schema=public&sslmode=require",
  ]) {
    assert.throws(() => parseSafeDatabaseTarget(url), (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.message.includes("secret-sentinel"), false);
      assert.equal(error.message.includes(url), false);
      return true;
    });
  }
});

test("requires explicit opt-in and an exact database-name confirmation", () => {
  const databaseName = "awop_deploy_contract_test_attempt7";
  assert.throws(() => assertExplicitOptIn({}), /explicit opt-in/u);
  assert.doesNotThrow(() => assertExplicitOptIn({ AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN: "yes" }));
  assert.equal(requiresExactDatabaseConfirmation(databaseName, databaseName), true);
  assert.equal(requiresExactDatabaseConfirmation(`${databaseName} `, databaseName), false);
  assert.equal(requiresExactDatabaseConfirmation("other_database", databaseName), false);
});

test("the prior-Application probe requires a dedicated database and explicit opt-in", () => {
  assert.equal(compatibilityProbeEnvironmentIsOptedIn({}), false);
  assert.equal(compatibilityProbeEnvironmentIsOptedIn({ AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN: "true" }), false);
  assert.equal(compatibilityProbeEnvironmentIsOptedIn({ AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN: "yes" }), true);
  assert.equal(isCompatibilityDatabaseName("awop_deploy_contract_test_attempt3"), true);
  assert.equal(isCompatibilityDatabaseName("awop_test"), false);
  assert.equal(isCompatibilityDatabaseName("awop_application"), false);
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

  assert.doesNotThrow(() => assertPriorMigrationsPreserved(previous, target));
  assert.throws(() => assertPriorMigrationsPreserved(previous, [initialMigration, targetMigration]), /removed or reordered/u);
  assert.throws(() => assertPriorMigrationsPreserved(previous, [initialMigration, { ...previousMigration, checksum: "changed" }, targetMigration]), /modified/u);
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

    const tree = migrationTree(repositoryRoot, commit, exportRoot);

    assert.equal(tree.schemaDirectory, join(exportRoot, "prisma"));
    assert.equal(readFileSync(join(tree.schemaDirectory, "models", "fixture.prisma"), "utf8"), modelSource);
    assert.equal(existsSync(join(tree.schemaDirectory, "models", "README.md")), false);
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

test("the production Build workflow only compiles the Control Plane production runtime", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-production.yml"), "utf8");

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

test("Control Plane production gates include GitHub OAuth credentials", () => {
  for (const path of [
    "deployment/production/remote-preflight.sh",
    "deployment/production/remote-deploy.sh",
  ]) {
    const script = readFileSync(join(process.cwd(), path), "utf8");
    assert.match(script, /github-oauth-client-id/u);
    assert.match(script, /github-oauth-client-secret/u);
    assert.match(script, /AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL=github-oauth-client-id/u);
    assert.match(script, /AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL=github-oauth-client-secret/u);
  }
});

test("the production workflow separates source identity from artifact identity", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-production.yml"), "utf8");

  assert.match(workflow, /const sourceReleaseId =/u);
  assert.match(workflow, /artifactDigest/u);
  assert.ok(
    workflow.includes(
      'releaseId: `${sourceReleaseId}-${artifactDigest.slice(0, 16)}`',
    ),
  );
});

test("the Control Plane release tree is inspected with privilege before service-user Prisma validation", () => {
  const deploy = readFileSync(join(process.cwd(), "deployment/production/remote-deploy.sh"), "utf8");
  const privilegedTreeCheck = deploy.indexOf('sudo bash -s -- "$release_root" <<\'VERIFY_CONTROL_PLANE_RELEASE\'');
  const serviceUserValidation = deploy.indexOf("sudo -u awop-control-plane sh -c '", privilegedTreeCheck);

  assert.ok(privilegedTreeCheck >= 0);
  assert.ok(serviceUserValidation > privilegedTreeCheck);
  assert.doesNotMatch(
    deploy,
    /if \[\[ ! -f "\$release_root\/prisma\/schema\.prisma" \|\| ! -d "\$release_root\/prisma\/migrations" \]\]/u,
  );
});

test("the production Build workflow validates the Control Plane schema directory", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-production.yml"), "utf8");
  assert.match(workflow, /prisma validate --schema=prisma(?:\s|$)/u);
  assert.doesNotMatch(workflow, /prisma validate --schema=prisma\/schema\.prisma/u);
});

test("the production workflow deploys the verified release directly without a large Artifact round trip", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/deploy-production.yml"), "utf8");
  const packageStep = workflow.indexOf("- name: Package target release");
  const deployStep = workflow.indexOf("- name: Deploy Production release");
  const cleanupStep = workflow.indexOf("- name: Clean build runtime");

  assert.ok(packageStep >= 0);
  assert.ok(deployStep > packageStep);
  assert.ok(cleanupStep > deployStep);
  assert.match(
    workflow,
    /bash deployment\/production\/deploy\.sh "\$RUNNER_TEMP\/awop-release-build-\$DEPLOY_TARGET"/u,
  );
  assert.doesNotMatch(workflow, /release-bundle\.tar\.gz/u);
  assert.doesNotMatch(workflow, /actions\/download-artifact@/u);
  assert.doesNotMatch(workflow, /awop-release-artifact/u);
  assert.doesNotMatch(workflow, /^  deploy:\s*$/mu);
});

test("remote Control Plane validation and status use the multi-file schema directory", () => {
  const remoteDeploy = readFileSync(join(process.cwd(), "deployment/production/remote-deploy.sh"), "utf8");
  assert.match(remoteDeploy, /prisma" validate --schema="\$2\/prisma"/u);
  assert.equal((remoteDeploy.match(/prisma" migrate status --schema="\$2\/prisma"/gu) ?? []).length, 4);
  assert.doesNotMatch(remoteDeploy, /prisma" (?:validate|migrate status) --schema="\$2\/prisma\/schema\.prisma"/u);
});

test("refuses the real Migration entry point until its separate opt-in is set", () => {
  const scriptPath = join(
    process.cwd(),
    "dist/deployment-tests/scripts/deployment/run-local-migration-verification.js",
  );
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
});

test("refuses the prior-Application compatibility probe before reading the checkout or connecting without opt-in", () => {
  const scriptPath = join(
    process.cwd(),
    "dist/deployment-tests/scripts/deployment/run-local-application-compatibility.js",
  );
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
  const scriptPath = join(
    process.cwd(),
    "dist/deployment-tests/scripts/deployment/run-local-migration-verification.js",
  );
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
