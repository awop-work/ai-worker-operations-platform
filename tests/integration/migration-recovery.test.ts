import assert from "node:assert/strict";
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

function findRepositoryRoot(startDirectory: string): string {
  let candidate = resolve(startDirectory);
  while (true) {
    if (existsSync(join(candidate, "package.json")) && existsSync(join(candidate, "requirements"))) {
      return candidate;
    }
    const parent = dirname(candidate);
    if (parent === candidate) break;
    candidate = parent;
  }
  throw new Error("unable to determine the repository root");
}

function readPrismaSources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
    .flatMap((entry) => {
      const entryPath = join(directory, entry.name);
      if (entry.isDirectory()) {
        return readPrismaSources(entryPath);
      }
      return entry.isFile() && entry.name.endsWith(".prisma")
        ? [readFileSync(entryPath, "utf8")]
        : [];
    });
}

const projectRoot = findRepositoryRoot(dirname(fileURLToPath(import.meta.url)));
const schemaDirectory = join(projectRoot, "prisma");
const migrationsRoot = join(projectRoot, "prisma", "migrations");
const policyPath = join(projectRoot, "docs", "dev", "migration-recovery.md");
const baselineMigration = "00000000000000_baseline";
const firstForwardMigration = "00000000000001_awop_table_definitions";

function sortPaths(paths: readonly string[]): string[] {
  return [...paths].sort((left, right) => {
    if (left === right) return 0;
    return left < right ? -1 : 1;
  });
}

function migrationNames() {
  return sortPaths(
    readdirSync(migrationsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name),
  );
}

test("the migration tree keeps the empty baseline and allows forward migrations", () => {
  const names = migrationNames();
  assert.ok(names.length > 0);
  assert.deepEqual(names, sortPaths(names));
  assert.equal(names[0], baselineMigration);
  assert.ok(names.includes(firstForwardMigration));

  for (const name of names) {
    assert.match(name, /^\d{14}_[a-z0-9][a-z0-9_-]*$/);
    const migrationPath = join(migrationsRoot, name, "migration.sql");
    assert.equal(lstatSync(migrationPath).isFile(), true);
    assert.notEqual(readFileSync(migrationPath, "utf8").trim(), "");
  }

  const schema = readPrismaSources(schemaDirectory).join("\n");
  assert.match(schema, /provider\s*=\s*"postgresql"/);
  assert.match(schema, /url\s*=\s*env\("DATABASE_URL"\)/);
  assert.match(schema, /^\s*model\s+\w+/m);
  assert.match(
    readFileSync(join(migrationsRoot, baselineMigration, "migration.sql"), "utf8"),
    /empty migration/i,
  );
  assert.doesNotMatch(
    readFileSync(join(migrationsRoot, baselineMigration, "migration.sql"), "utf8"),
    /CREATE TABLE|CREATE INDEX|ALTER TABLE/i,
  );
});

test("migration recovery procedure records inspection, compatibility, and safe recovery gates", () => {
  const policy = readFileSync(policyPath, "utf8");
  for (const marker of [
    "npm run db:validate",
    "prisma migrate status",
    "prisma migrate diff",
    "npm run db:migrate",
    "互換期間",
    "Migration Operator",
    "prisma migrate resolve --rolled-back",
    "TEST_DATABASE_URL",
    "部分Unique Index",
  ]) {
    assert.ok(policy.includes(marker), `migration policy is missing: ${marker}`);
  }

  assert.doesNotMatch(policy, /(?:postgres|postgresql):\/\/[^\s`]+/i);
  assert.doesNotMatch(policy, /(?:password|secret|token)\s*=/i);
});
