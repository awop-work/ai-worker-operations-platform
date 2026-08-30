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
const schemaPath = join(projectRoot, "prisma");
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

type TableShape = {
  columns: Map<string, string>;
  constraints: Set<string>;
};

function parseCreateTableBody(body: string): TableShape {
  const columns = new Map<string, string>();
  const constraints = new Set<string>();

  for (const rawLine of body.split("\n")) {
    const line = normalizeSql(rawLine).replace(/,$/, "");
    if (line.length === 0) continue;

    if (line.startsWith("CONSTRAINT ")) {
      constraints.add(line);
      continue;
    }

    const columnMatch = line.match(/^"([^"]+)"\s+(.+)$/);
    assert.ok(columnMatch, `unable to parse CREATE TABLE item: ${line}`);
    const [, columnName, definition] = columnMatch;
    assert.equal(
      columns.has(columnName),
      false,
      `duplicate CREATE TABLE column: ${columnName}`,
    );
    columns.set(columnName, definition);
  }

  return { columns, constraints };
}

function extractCreateTableStatements(sql: string): Map<string, TableShape> {
  return new Map(
    [...sql.matchAll(/CREATE TABLE "([^"]+)" \(([\s\S]*?)\n\);/g)].map(
      ([, tableName, body]) => [tableName, parseCreateTableBody(body)],
    ),
  );
}

function extractAddedColumnStatements(
  sql: string,
): Map<string, Map<string, string>> {
  const additions = new Map<string, Map<string, string>>();

  for (const [, tableName, columnName, definition] of sql.matchAll(
    /ALTER TABLE\s+"([^"]+)"\s+ADD COLUMN(?:\s+IF NOT EXISTS)?\s+"([^"]+)"\s+([^;]+);/gi,
  )) {
    const tableColumns = additions.get(tableName) ?? new Map<string, string>();
    assert.equal(
      tableColumns.has(columnName),
      false,
      `duplicate forward ADD COLUMN: ${tableName}.${columnName}`,
    );
    tableColumns.set(columnName, normalizeSql(definition));
    additions.set(tableName, tableColumns);
  }

  return additions;
}

function applyAddedColumns(
  tables: Map<string, TableShape>,
  additions: ReadonlyMap<string, ReadonlyMap<string, string>>,
): void {
  for (const [tableName, columns] of additions) {
    const table = tables.get(tableName);
    assert.ok(table, `ADD COLUMN targets an unknown table: ${tableName}`);

    for (const [columnName, definition] of columns) {
      assert.equal(
        table.columns.has(columnName),
        false,
        `forward ADD COLUMN duplicates an existing column: ${tableName}.${columnName}`,
      );
      table.columns.set(columnName, definition);
    }
  }
}

function sortedEntries(values: ReadonlyMap<string, string>): Array<[string, string]> {
  return [...values.entries()].sort(([left], [right]) => left.localeCompare(right));
}

function sortedValues(values: ReadonlySet<string>): string[] {
  return [...values].sort((left, right) => left.localeCompare(right));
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
    [...sql.matchAll(/^ALTER TABLE "[^"]+"\s+ADD CONSTRAINT[^;]+FOREIGN KEY[^;]+;/gm)].map(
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
    applyAddedColumns(forwardTables, extractAddedColumnStatements(forwardMigration));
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
      const forwardTable = forwardTables.get(tableName);
      assert.ok(forwardTable, `forward migration table is missing: ${tableName}`);
      assert.deepEqual(
        sortedEntries(forwardTable.columns),
        sortedEntries(tableBody.columns),
        `forward migration columns must match current schema: ${tableName}`,
      );
      assert.deepEqual(
        sortedValues(forwardTable.constraints),
        sortedValues(tableBody.constraints),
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
