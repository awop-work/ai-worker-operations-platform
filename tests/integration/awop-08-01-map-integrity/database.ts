import assert from "node:assert/strict";
import { PrismaClient, type Prisma } from "@prisma/client";

export type DatabaseClient = PrismaClient | Prisma.TransactionClient;
export type QueryRow = Record<string, unknown>;

export const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
export const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
export const mapMigrationName = "00000000000003_awop_08_01_map_schema";
export const safeCommitSha = "0123456789abcdef0123456789abcdef01234567";

export const DATABASE_CONFIGURATION_ERROR_CODE =
  "AWOP_08_01_DATABASE_CONFIGURATION_INVALID" as const;
export const DATABASE_CONFIGURATION_ERROR_MESSAGE =
  "C2 database configuration is invalid.";
export const DATABASE_OPERATION_ERROR_MESSAGE = "C2 database operation failed.";

export type DatabaseConstraintErrorCode =
  | "POSTGRES_23503"
  | "POSTGRES_23514"
  | "PRISMA_P2003"
  | "PRISMA_P2004"
  | "PRISMA_P2014";
export type DatabaseErrorCode =
  | DatabaseConstraintErrorCode
  | "DATABASE_CONNECTION_FAILED"
  | "DATABASE_MIGRATION_MISSING"
  | "DATABASE_SQL_SYNTAX"
  | "DATABASE_UNEXPECTED"
  | "DATABASE_NOT_CONNECTED";

export class SafeConfigurationError extends Error {
  readonly code = DATABASE_CONFIGURATION_ERROR_CODE;

  constructor() {
    super(DATABASE_CONFIGURATION_ERROR_MESSAGE);
    this.name = "SafeConfigurationError";
  }
}

export class SafeDatabaseError extends Error {
  constructor(readonly code: DatabaseErrorCode) {
    super(DATABASE_OPERATION_ERROR_MESSAGE);
    this.name = "SafeDatabaseError";
  }
}

function isDedicatedTestDatabaseUrl(value: string | undefined): value is string {
  if (value === undefined) return false;

  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      decodeURIComponent(parsed.pathname.slice(1)) === "awop_test"
    );
  } catch {
    return false;
  }
}

export function createConfigurationError(
  value: string | undefined,
): SafeConfigurationError | undefined {
  return isDedicatedTestDatabaseUrl(value) ? undefined : new SafeConfigurationError();
}

function readProperty(value: unknown, property: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;

  try {
    return Reflect.get(value, property);
  } catch {
    return undefined;
  }
}

function readStringProperty(value: unknown, property: string): string | undefined {
  const candidate = readProperty(value, property);
  return typeof candidate === "string" ? candidate : undefined;
}

export function classifyDatabaseError(error: unknown): DatabaseErrorCode {
  const prismaCode = readStringProperty(error, "code");
  const metaCode = readStringProperty(readProperty(error, "meta"), "code");

  if (metaCode === "23503") return "POSTGRES_23503";
  if (metaCode === "23514") return "POSTGRES_23514";
  if (metaCode === "42P01") return "DATABASE_MIGRATION_MISSING";
  if (metaCode === "42601") return "DATABASE_SQL_SYNTAX";
  if (prismaCode === "P2003") return "PRISMA_P2003";
  if (prismaCode === "P2004") return "PRISMA_P2004";
  if (prismaCode === "P2014") return "PRISMA_P2014";
  if (["P1001", "P1002", "P1017"].includes(prismaCode ?? "")) {
    return "DATABASE_CONNECTION_FAILED";
  }
  return "DATABASE_UNEXPECTED";
}

export const configurationError = integrationOptIn
  ? createConfigurationError(testDatabaseUrl)
  : undefined;
export const databaseIntegrationAvailable =
  integrationOptIn && configurationError === undefined;

let prisma: PrismaClient | undefined;

export function database(): PrismaClient {
  if (prisma === undefined) {
    throw new SafeDatabaseError("DATABASE_NOT_CONNECTED");
  }
  return prisma;
}

export function json(value: unknown): string {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) {
    throw new Error("synthetic JSON value is not serializable");
  }
  return serialized;
}

export async function execute(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  try {
    return await client.$executeRawUnsafe(statement, ...values);
  } catch (error: unknown) {
    throw new SafeDatabaseError(classifyDatabaseError(error));
  }
}

export async function query<T extends QueryRow = QueryRow>(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<T[]> {
  try {
    return await client.$queryRawUnsafe<T[]>(statement, ...values);
  } catch (error: unknown) {
    throw new SafeDatabaseError(classifyDatabaseError(error));
  }
}

export async function expectDatabaseRejection(
  expectedCodes: readonly DatabaseConstraintErrorCode[],
  operation: () => Promise<unknown>,
): Promise<void> {
  try {
    await operation();
  } catch (error: unknown) {
    assert.ok(error instanceof SafeDatabaseError);
    assert.ok(
      expectedCodes.includes(error.code as DatabaseConstraintErrorCode),
      `unexpected database error code: ${error.code}`,
    );
    return;
  }
  assert.fail("expected a database constraint rejection");
}

export async function connectDatabase(): Promise<void> {
  if (configurationError !== undefined) {
    throw configurationError;
  }
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;
  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  try {
    await prisma.$connect();
  } catch {
    throw new SafeDatabaseError("DATABASE_CONNECTION_FAILED");
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await prisma?.$disconnect();
  } catch {
    throw new SafeDatabaseError("DATABASE_CONNECTION_FAILED");
  }
}
