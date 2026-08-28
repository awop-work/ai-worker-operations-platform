import { PrismaClient } from "@prisma/client";
import { RESTORE_GENERATION, type Barrier, type DatabaseClient, type Row } from "./types.js";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const POSTGRES_PROTOCOLS = new Set(["postgres:", "postgresql:"]);

let fixtureSequence = 0;

export const integrationEnabled = process.env.RUN_DATABASE_INTEGRATION === "1";
export const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();

export function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-1305-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

export function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 100000n +
    BigInt(process.pid % 1000) * 100n +
    BigInt(fixtureSequence)
  );
}

function parseDatabaseIdentity(rawUrl: string | undefined): {
  databaseName: string;
  hostname: string;
  port: string;
} {
  if (!rawUrl) {
    throw new Error("TEST_DATABASE_URL is required for the concurrency identity spike.");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new Error("TEST_DATABASE_URL must be a valid PostgreSQL URL.");
  }

  if (!POSTGRES_PROTOCOLS.has(parsedUrl.protocol.toLowerCase())) {
    throw new Error("TEST_DATABASE_URL must use PostgreSQL.");
  }

  const hostname = parsedUrl.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!LOCAL_HOSTS.has(hostname)) {
    throw new Error("TEST_DATABASE_URL must use a loopback host.");
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsedUrl.pathname.slice(1));
  } catch {
    throw new Error("TEST_DATABASE_URL must include a valid database name.");
  }

  if (databaseName !== "awop_test" || databaseName.includes("/")) {
    throw new Error("TEST_DATABASE_URL must target the dedicated awop_test database.");
  }

  return {
    databaseName,
    hostname,
    port: parsedUrl.port || "5432",
  };
}

export function assertDedicatedTestDatabase(rawUrl: string | undefined = testDatabaseUrl): {
  databaseName: string;
  hostname: string;
  port: string;
} {
  return parseDatabaseIdentity(rawUrl);
}

export function createPrismaClient(rawUrl: string | undefined = testDatabaseUrl): PrismaClient {
  assertDedicatedTestDatabase(rawUrl);
  return new PrismaClient({
    datasources: {
      db: { url: rawUrl },
    },
  });
}

export async function execute(client: DatabaseClient, statement: string, ...values: unknown[]): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

export async function query<T extends Row = Row>(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<T[]> {
  return client.$queryRawUnsafe<T[]>(statement, ...values);
}

export function createBarrier(expectedArrivals: number, timeoutMs = 10_000): Barrier {
  let arrivals = 0;
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });

  return {
    wait(): Promise<void> {
      arrivals += 1;
      if (arrivals === expectedArrivals) {
        release();
      }

      return new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error("concurrency fixture barrier timed out"));
        }, timeoutMs);
        released.then(() => {
          clearTimeout(timeout);
          resolve();
        });
      });
    },
  };
}

export async function setReadCommitted(transaction: DatabaseClient): Promise<void> {
  await execute(transaction, "SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
}

export function json(value: unknown): string {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) throw new Error("synthetic JSON value is not serializable");
  return serialized;
}

export async function assertCurrentRestoreGeneration(client: PrismaClient): Promise<void> {
  const rows = await query<{ generation: string }>(
    client,
    "SELECT generation::text AS generation FROM restore_generations WHERE is_current = TRUE",
  );
  if (rows.length !== 1 || rows[0].generation !== RESTORE_GENERATION.toString()) {
    throw new Error("The dedicated test database must have restore generation 0 as current.");
  }
}

export function isUniqueConstraintError(error: unknown): boolean {
  return uniqueViolation(error);
}

export function uniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const record = error as Record<string, unknown>;
  const meta = record.meta;
  return record.code === "P2002"
    || (typeof meta === "object" && meta !== null && (meta as Record<string, unknown>).code === "23505")
    || record.code === "23505";
}
