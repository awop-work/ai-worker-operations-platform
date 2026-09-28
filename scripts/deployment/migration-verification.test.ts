import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import test from "node:test";
import {
  assertExplicitOptIn,
  assertPriorMigrationsPreserved,
  parseSafeDatabaseTarget,
  requiresExactDatabaseConfirmation,
} from "./run-local-migration-verification.js";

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
