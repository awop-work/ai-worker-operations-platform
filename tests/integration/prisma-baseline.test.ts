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
const operationEventsSchemaPath = join(
  projectRoot,
  "prisma",
  "models",
  "operation-events.prisma",
);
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
const removedWorkAreaTables = [
  "capability_set_work_areas",
  "user_capabilities",
  "capability_sets",
  "work_areas",
] as const;
const operationReplaySnapshotColumns = new Set([
  "expected_task_version",
  "expected_queue_version",
  "result_task_version",
  "result_queue_version",
  "result_lease_expires_at",
]);
const operationReplaySnapshotFieldPatterns = [
  /\bexpectedTaskVersion\s+Int\?\s+@map\("expected_task_version"\)/u,
  /\bexpectedQueueVersion\s+Int\?\s+@map\("expected_queue_version"\)/u,
  /\bresultTaskVersion\s+Int\?\s+@map\("result_task_version"\)/u,
  /\bresultQueueVersion\s+Int\?\s+@map\("result_queue_version"\)/u,
  /\bresultLeaseExpiresAt\s+DateTime\?\s+@map\("result_lease_expires_at"\)\s+@db\.Timestamptz\(3\)/u,
] as const;
const resetScriptPath = join(
  projectRoot,
  "dist",
  "repository-maintenance",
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

function normalizeForwardColumnDefinition(
  tableName: string,
  columnName: string,
  definition: string,
): string {
  const normalized = normalizeSql(definition);
  if (tableName === "backup_generations" && columnName === "artifact_payloads") {
    // Migration 26 needs this default to backfill existing rows, but the current
    // Prisma model does not declare it; compare the model shape separately.
    return normalized.replace(/\s+DEFAULT\s+'\[\]'::jsonb$/iu, "");
  }
  return normalized;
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

type TableMigrationOperation =
  | {
      kind: "create";
      offset: number;
      tableName: string;
      table: TableShape;
    }
  | {
      kind: "addColumn";
      offset: number;
      tableName: string;
      columnName: string;
      definition: string;
    }
  | {
      kind: "setNotNull";
      offset: number;
      tableName: string;
      columnName: string;
    }
  | {
      kind: "drop";
      offset: number;
      tableName: string;
    };

function extractTableMigrationOperations(sql: string): TableMigrationOperation[] {
  const operations: TableMigrationOperation[] = [];

  for (const match of sql.matchAll(
    /CREATE TABLE "([^"]+)" \(([\s\S]*?)\n\);/g,
  )) {
    const [, tableName, body] = match;
    assert.ok(tableName !== undefined && body !== undefined);
    assert.ok(match.index !== undefined);
    operations.push({
      kind: "create",
      offset: match.index,
      tableName,
      table: parseCreateTableBody(body),
    });
  }

  for (const statement of sql.matchAll(
    /ALTER TABLE\s+"([^"]+)"\s+([\s\S]*?);/gi,
  )) {
    const [, tableName, body] = statement;
    assert.ok(tableName !== undefined && body !== undefined);
    assert.ok(statement.index !== undefined);
    const bodyOffset = statement[0].indexOf(body);
    assert.notEqual(bodyOffset, -1);

    for (const columnMatch of body.matchAll(
      /(?:^|,\s*)\s*ADD COLUMN(?:\s+IF NOT EXISTS)?\s+"([^"]+)"\s+([\s\S]*?)(?=,\s*(?:ADD COLUMN|ADD CONSTRAINT|DROP CONSTRAINT|ALTER COLUMN)\b|$)/gi,
    )) {
      const [, columnName, definition] = columnMatch;
      assert.ok(columnName !== undefined && definition !== undefined);
      assert.ok(columnMatch.index !== undefined);
      operations.push({
        kind: "addColumn",
        offset: statement.index + bodyOffset + columnMatch.index,
        tableName,
        columnName,
        definition: normalizeForwardColumnDefinition(tableName, columnName, definition),
      });
    }
  }

  for (const match of sql.matchAll(
    /ALTER TABLE\s+"([^"]+)"\s+ALTER COLUMN\s+"([^"]+)"\s+SET NOT NULL\b/gi,
  )) {
    const [, tableName, columnName] = match;
    assert.ok(
      tableName !== undefined && columnName !== undefined,
    );
    assert.ok(match.index !== undefined);
    operations.push({
      kind: "setNotNull",
      offset: match.index,
      tableName,
      columnName,
    });
  }

  for (const match of sql.matchAll(/DROP TABLE\s+"([^"]+)"\s*;/gi)) {
    const [, tableName] = match;
    assert.ok(tableName !== undefined);
    assert.ok(match.index !== undefined);
    operations.push({
      kind: "drop",
      offset: match.index,
      tableName,
    });
  }

  return operations.sort((left, right) => left.offset - right.offset);
}

function applyTableMigration(
  tables: Map<string, TableShape>,
  sql: string,
): void {
  for (const operation of extractTableMigrationOperations(sql)) {
    if (operation.kind === "create") {
      assert.equal(
        tables.has(operation.tableName),
        false,
        `duplicate forward CREATE TABLE: ${operation.tableName}`,
      );
      tables.set(operation.tableName, operation.table);
      continue;
    }

    if (operation.kind === "setNotNull") {
      const table = tables.get(operation.tableName);
      assert.ok(
        table,
        `ALTER COLUMN targets an unknown table: ${operation.tableName}`,
      );
      const definition = table.columns.get(operation.columnName);
      assert.ok(
        definition,
        `ALTER COLUMN targets an unknown column: ${operation.tableName}.${operation.columnName}`,
      );
      assert.doesNotMatch(
        definition,
        /\bNOT NULL\b/i,
        `forward ALTER COLUMN SET NOT NULL duplicates a NOT NULL column: ${operation.tableName}.${operation.columnName}`,
      );
      table.columns.set(operation.columnName, `${definition} NOT NULL`);
      continue;
    }

    if (operation.kind === "addColumn") {
      const table = tables.get(operation.tableName);
      assert.ok(
        table,
        `ADD COLUMN targets an unknown table: ${operation.tableName}`,
      );
      assert.equal(
        table.columns.has(operation.columnName),
        false,
        `forward ADD COLUMN duplicates an existing column: ${operation.tableName}.${operation.columnName}`,
      );
      table.columns.set(operation.columnName, operation.definition);
      continue;
    }

    assert.equal(
      tables.delete(operation.tableName),
      true,
      `DROP TABLE targets an unknown table: ${operation.tableName}`,
    );
  }
}

function replayForwardTables(
  migrationPaths: readonly string[],
): Map<string, TableShape> {
  const tables = new Map<string, TableShape>();
  for (const migrationPath of migrationPaths) {
    applyTableMigration(tables, readFileSync(migrationPath, "utf8"));
  }
  return tables;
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
  const statements = new Set<string>();

  for (const match of sql.matchAll(
    /ALTER TABLE\s+"([^"]+)"\s+([\s\S]*?);/gi,
  )) {
    const [, tableName, body] = match;
    assert.ok(tableName !== undefined && body !== undefined);

    for (const constraintMatch of body.matchAll(
      /(?:^|,\s*)ADD CONSTRAINT\s+([\s\S]*?\bFOREIGN KEY\b[\s\S]*?)(?=,\s*ADD CONSTRAINT\b|$)/gi,
    )) {
      const [, constraint] = constraintMatch;
      assert.ok(constraint !== undefined);
      statements.add(
        normalizeSql(`ALTER TABLE "${tableName}" ADD CONSTRAINT ${constraint};`),
      );
    }
  }

  return statements;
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

function assertReplaySnapshotFields(source: string, label: string): void {
  for (const pattern of operationReplaySnapshotFieldPatterns) {
    assert.match(source, pattern, `${label} is missing ${pattern}`);
  }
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
    assert.match(
      forwardMigration,
      /IF EXISTS \(SELECT 1 FROM "task_group_assignments" LIMIT 1\)/,
    );
    assert.match(
      forwardMigration,
      /RAISE EXCEPTION '[^']*task_group_assignments[^']*'/,
    );
    assert.match(forwardMigration, /DROP TABLE "task_group_assignments";/);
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
    const forwardTables = replayForwardTables(forwardMigrationPaths);
    const currentIndexes = extractCreateIndexNames(currentSchemaDiff);
    const forwardIndexes = extractCreateIndexNames(forwardMigration);
    const currentForeignKeys = extractForeignKeyStatements(currentSchemaDiff);
    const forwardForeignKeys = extractForeignKeyStatements(forwardMigration);
    const currentCommandOutbox = currentTables.get("command_outbox");
    assert.ok(currentCommandOutbox, "the current schema must include command_outbox");
    assertReplaySnapshotFields(
      readFileSync(operationEventsSchemaPath, "utf8"),
      "prisma/models/operation-events.prisma CommandOutbox replay snapshot declarations",
    );
    assertSetIncludes(
      new Set(currentCommandOutbox.columns.keys()),
      operationReplaySnapshotColumns,
      "command_outbox operation replay snapshot columns",
    );

    assert.ok(currentTables.size > 0, "the current schema must not be empty");
    for (const tableName of removedWorkAreaTables) {
      assert.equal(
        forwardTables.has(tableName),
        false,
        `forward migration must remove obsolete table: ${tableName}`,
      );
    }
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
