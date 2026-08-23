import { spawnSync } from "node:child_process";
import { join } from "node:path";
import process from "node:process";

const DEFAULT_POSTGRES_PORT = "5432";
const POSTGRES_PROTOCOLS = new Set(["postgres:", "postgresql:"]);
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

interface DatabaseIdentity {
  protocol: "postgresql:";
  host: string;
  port: string;
  databaseName: string;
}

function normalizeLocalHost(hostname: string): string {
  const normalized = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  return LOCAL_HOSTS.has(normalized) ? "loopback" : normalized;
}

function parseLocalPostgresIdentity(
  rawUrl: string | undefined,
  variableName: string,
): DatabaseIdentity {
  if (!rawUrl) {
    throw new Error(`${variableName} is required to reset the test database.`);
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error(`${variableName} must be a valid PostgreSQL URL.`);
  }

  const protocol = parsedUrl.protocol.toLowerCase();
  const host = normalizeLocalHost(parsedUrl.hostname);
  if (!POSTGRES_PROTOCOLS.has(protocol) || host !== "loopback") {
    throw new Error(
      `${variableName} must point to a local PostgreSQL database (localhost, 127.0.0.1, or ::1).`,
    );
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsedUrl.pathname.slice(1));
  } catch {
    throw new Error(`${variableName} must include a valid database name.`);
  }

  if (!databaseName || databaseName.includes("/")) {
    throw new Error(`${variableName} must include a valid database name.`);
  }

  return {
    protocol: "postgresql:",
    host,
    port: parsedUrl.port || DEFAULT_POSTGRES_PORT,
    databaseName,
  };
}

function sameDatabaseIdentity(left: DatabaseIdentity, right: DatabaseIdentity): boolean {
  return (
    left.protocol === right.protocol &&
    left.host === right.host &&
    left.port === right.port &&
    left.databaseName === right.databaseName
  );
}

function validateResetTarget(
  testDatabaseUrl: string | undefined,
  databaseUrl: string | undefined,
): void {
  const testIdentity = parseLocalPostgresIdentity(
    testDatabaseUrl,
    "TEST_DATABASE_URL",
  );
  const databaseIdentity = databaseUrl
    ? parseLocalPostgresIdentity(databaseUrl, "DATABASE_URL")
    : null;

  if (databaseIdentity && sameDatabaseIdentity(databaseIdentity, testIdentity)) {
    throw new Error("TEST_DATABASE_URL must be different from DATABASE_URL.");
  }

  if (testIdentity.databaseName !== "awop_test") {
    throw new Error("TEST_DATABASE_URL must target the dedicated awop_test database.");
  }
}

const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const databaseUrl = process.env.DATABASE_URL?.trim();
try {
  validateResetTarget(testDatabaseUrl, databaseUrl);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Invalid database reset target.");
  process.exit(1);
}

const prismaCommand = join(
  process.cwd(),
  "node_modules",
  ".bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma",
);
const result = spawnSync(
  prismaCommand,
  [
    "migrate",
    "reset",
    "--force",
    "--skip-seed",
    "--schema=prisma/schema.prisma",
  ],
  {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "inherit",
  },
);

if (result.error) {
  console.error("Unable to start Prisma test database reset.");
  process.exit(1);
}

process.exit(result.status ?? 1);
