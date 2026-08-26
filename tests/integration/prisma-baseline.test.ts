import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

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

const testDirectory = dirname(fileURLToPath(import.meta.url));
const projectRoot = findRepositoryRoot(testDirectory);
const schemaPath = join(projectRoot, "prisma", "schema.prisma");
const migrationsRoot = join(projectRoot, "prisma", "migrations");
const baselineMigrationName = "00000000000000_baseline";
const baselineMigrationPath = join(
  migrationsRoot,
  baselineMigrationName,
  "migration.sql",
);
const migrationLockPath = join(
  migrationsRoot,
  "migration_lock.toml",
);
const resetScriptPath = join(
  testDirectory,
  "..",
  "..",
  "scripts",
  "database",
  "reset-test-database.js",
);
const prismaCommand = join(
  projectRoot,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma",
);
const testEnvironment = {
  ...process.env,
  DATABASE_URL:
    process.env.DATABASE_URL ??
    "postgresql://localhost:5432/awop_test?schema=public",
};

function runPrisma(args: readonly string[]): string {
  return execFileSync(prismaCommand, args, {
    cwd: projectRoot,
    encoding: "utf8",
    env: testEnvironment,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function normalizeSql(sql: string): string {
  return sql.replace(/\s+/g, " ").trim();
}

function extractCreateTableStatements(sql: string): Map<string, string> {
  return new Map(
    [...sql.matchAll(/CREATE TABLE "([^"]+)" \(([\s\S]*?)\n\);/g)].map(
      ([, tableName, body]) => [tableName, normalizeSql(body)],
    ),
  );
}

function extractCreateIndexNames(sql: string): Set<string> {
  return new Set(
    [...sql.matchAll(/^CREATE (?:UNIQUE )?INDEX "([^"]+)"/gm)].map(
      ([, indexName]) => indexName,
    ),
  );
}

function extractForeignKeyStatements(sql: string): Set<string> {
  return new Set(
    [...sql.matchAll(/^ALTER TABLE "[^"]+" ADD CONSTRAINT[^;]+FOREIGN KEY[^;]+;/gm)].map(
      ([statement]) => normalizeSql(statement),
    ),
  );
}

function findForwardMigrationPaths(): string[] {
  return readdirSync(migrationsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== baselineMigrationName)
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((entry) => join(migrationsRoot, entry.name, "migration.sql"));
}

function assertSetIncludes(
  actual: ReadonlySet<string>,
  expected: ReadonlySet<string>,
  label: string,
): void {
  const missing = [...expected].filter((value) => !actual.has(value));
  assert.deepEqual(missing, [], `${label} missing: ${missing.join(", ")}`);
}

test("Prisma schema validates without a database connection", () => {
  assert.doesNotThrow(() => {
    runPrisma(["validate", `--schema=${schemaPath}`]);
  });
});

test(
  "the checked-in baseline stays empty while the forward migration tracks the current schema",
  () => {
    const baselineMigration = readFileSync(baselineMigrationPath, "utf8");
    const forwardMigrationPaths = findForwardMigrationPaths();
    assert.ok(forwardMigrationPaths.length > 0);
    const forwardMigration = forwardMigrationPaths
      .map((migrationPath) => readFileSync(migrationPath, "utf8"))
      .join("\n");

    assert.match(baselineMigration, /This is an empty migration/);
    assert.doesNotMatch(baselineMigration, /CREATE TABLE|CREATE INDEX|ALTER TABLE/i);
    assert.match(forwardMigration, /CREATE TABLE/);
    assert.match(readFileSync(migrationLockPath, "utf8"), /provider = "postgresql"/);

    const currentSchemaDiff = runPrisma([
      "migrate",
      "diff",
      "--from-empty",
      "--to-schema-datamodel",
      schemaPath,
      "--script",
    ]);
    const currentTables = extractCreateTableStatements(currentSchemaDiff);
    const forwardTables = extractCreateTableStatements(forwardMigration);
    const currentIndexes = extractCreateIndexNames(currentSchemaDiff);
    const forwardIndexes = extractCreateIndexNames(forwardMigration);
    const currentForeignKeys = extractForeignKeyStatements(currentSchemaDiff);
    const forwardForeignKeys = extractForeignKeyStatements(forwardMigration);

    assert.ok(currentTables.size > 0, "the current schema must not be empty");
    assert.deepEqual(
      [...forwardTables.keys()].sort(),
      [...currentTables.keys()].sort(),
      "forward migration tables must match the current schema tables",
    );
    for (const [tableName, tableBody] of currentTables) {
      assert.equal(
        forwardTables.get(tableName),
        tableBody,
        `forward migration table must match current schema: ${tableName}`,
      );
    }
    assertSetIncludes(
      forwardIndexes,
      currentIndexes,
      "forward migration indexes",
    );
    assertSetIncludes(
      forwardForeignKeys,
      currentForeignKeys,
      "forward migration foreign keys",
    );
  },
);

test(
  "Prisma Client generation succeeds when explicitly requested",
  { skip: process.env.RUN_PRISMA_GENERATE !== "1" },
  () => {
    assert.doesNotThrow(() => {
      runPrisma(["generate", `--schema=${schemaPath}`]);
    });
  },
);

test(
  "the local test database can be reset and migrated when explicitly requested",
  { skip: process.env.RUN_DATABASE_INTEGRATION !== "1" },
  () => {
    execFileSync(process.execPath, ["--env-file-if-exists=.env", resetScriptPath], {
      cwd: projectRoot,
      env: process.env,
      stdio: "inherit",
    });
  },
);
