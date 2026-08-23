import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const resetScriptPath = join(
  projectRoot,
  "scripts",
  "database",
  "reset-test-database.js",
);

interface DatabaseUrlOptions {
  databaseName: string;
  host?: string;
  port?: number;
  protocol?: string;
  schema?: string;
}

function databaseUrl({
  databaseName,
  host = "127.0.0.1",
  port,
  protocol = "postgresql:",
  schema = "public",
}: DatabaseUrlOptions): string {
  const authorityHost = host.includes(":") ? `[${host}]` : host;
  const url = new URL(`${protocol}//${authorityHost}`);
  if (port !== undefined) url.port = String(port);
  url.pathname = `/${databaseName}`;
  url.searchParams.set("schema", schema);
  return url.toString();
}

interface ResetOptions {
  databaseUrl?: string;
  testDatabaseUrl?: string;
}

interface ResetOutcome {
  invokedPrisma: boolean;
  result: {
    status: number | null;
    stdout: string;
    stderr: string;
  };
}

function runReset({ databaseUrl: developmentUrl, testDatabaseUrl }: ResetOptions): ResetOutcome {
  const temporaryRoot = mkdtempSync(join(tmpdir(), "awop-reset-test-"));
  const prismaBinDirectory = join(temporaryRoot, "node_modules", ".bin");
  const prismaCommand = join(
    prismaBinDirectory,
    process.platform === "win32" ? "prisma.cmd" : "prisma",
  );
  const markerPath = join(temporaryRoot, "prisma-invoked");

  mkdirSync(prismaBinDirectory, { recursive: true });
  writeFileSync(
    prismaCommand,
    [
      "#!/usr/bin/env node",
      "const { writeFileSync } = require(\"node:fs\");",
      "writeFileSync(process.env.RESET_TEST_MARKER, \"invoked\");",
    ].join("\n"),
  );
  chmodSync(prismaCommand, 0o755);

  const env = {
    PATH: process.env.PATH,
    RESET_TEST_MARKER: markerPath,
    ...(developmentUrl ? { DATABASE_URL: developmentUrl } : {}),
    ...(testDatabaseUrl ? { TEST_DATABASE_URL: testDatabaseUrl } : {}),
  };

  try {
    const result = spawnSync(process.execPath, [resetScriptPath], {
      cwd: temporaryRoot,
      encoding: "utf8",
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    return {
      invokedPrisma: existsSync(markerPath),
      result,
    };
  } finally {
    rmSync(temporaryRoot, { force: true, recursive: true });
  }
}

test("rejects the same database when URL query, host alias, and default port differ", () => {
  const outcome = runReset({
    databaseUrl: databaseUrl({
      databaseName: "awop_test",
      host: "localhost",
      schema: "public",
    }),
    testDatabaseUrl: databaseUrl({
      databaseName: "awop_test",
      host: "127.0.0.1",
      port: 5432,
      schema: "alternate",
    }),
  });

  assert.equal(outcome.result.status, 1);
  assert.equal(outcome.invokedPrisma, false);
});

test("rejects a non-dedicated test database before invoking Prisma", () => {
  const outcome = runReset({
    databaseUrl: databaseUrl({ databaseName: "awop_dev" }),
    testDatabaseUrl: databaseUrl({ databaseName: "awop_other" }),
  });

  assert.equal(outcome.result.status, 1);
  assert.equal(outcome.invokedPrisma, false);
});

test("allows only the dedicated test database to reach the Prisma command", () => {
  const outcome = runReset({
    databaseUrl: databaseUrl({ databaseName: "awop_dev" }),
    testDatabaseUrl: databaseUrl({ databaseName: "awop_test" }),
  });

  assert.equal(outcome.result.status, 0);
  assert.equal(outcome.invokedPrisma, true);
});

test("rejects a non-loopback test database before invoking Prisma", () => {
  const outcome = runReset({
    databaseUrl: databaseUrl({ databaseName: "awop_dev" }),
    testDatabaseUrl: databaseUrl({ databaseName: "awop_test", host: "db.example" }),
  });

  assert.equal(outcome.result.status, 1);
  assert.equal(outcome.invokedPrisma, false);
});
