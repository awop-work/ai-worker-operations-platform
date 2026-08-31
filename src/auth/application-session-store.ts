import {
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
  type KeyObject,
} from "node:crypto";
import type {
  ApplicationSession as PrismaApplicationSession,
  Prisma,
  PrismaClient,
} from "@prisma/client";
import {
  ApplicationSessionConfigurationError,
  assertEnvironment,
  assertIdentifier,
  assertTimestamp,
} from "./auth-input-validation";

export { ApplicationSessionConfigurationError } from "./auth-input-validation";

export const APPLICATION_SESSION_HMAC_PURPOSE = "application-session" as const;
export const HMAC_DIGEST_ALGORITHM = "sha256" as const;
export const HMAC_DIGEST_VERSION = 1 as const;
export const APPLICATION_SESSION_ABSOLUTE_TTL_MS = 24 * 60 * 60 * 1000;
export const APPLICATION_SESSION_IDLE_MINUTES = [30, 60, 120] as const;

export type HmacPurpose =
  | typeof APPLICATION_SESSION_HMAC_PURPOSE
  | "oauth-state"
  | "confirmation-code";
export type IdleExpiryMinutes = (typeof APPLICATION_SESSION_IDLE_MINUTES)[number];
export type HmacKeyMaterial = KeyObject | Uint8Array;

export type HmacKeyNamespace = Readonly<{
  environment: string;
  purpose: HmacPurpose;
}>;

export type HmacKeyDescriptor = HmacKeyNamespace & Readonly<{
  version: number;
}>;

/**
 * The caller supplies a server-side resolver. Key values are deliberately not
 * represented in this repository; the resolver may obtain them from a secret
 * manager or process configuration at runtime.
 */
export interface HmacKeyResolver {
  currentVersion(namespace: HmacKeyNamespace): number;
  versions(namespace: HmacKeyNamespace): readonly number[];
  resolve(descriptor: HmacKeyDescriptor): HmacKeyMaterial | undefined;
}

export const AUTHENTICATION_FAILURE_CODE = "AUTHENTICATION_FAILED" as const;

export class AuthenticationFailure extends Error {
  readonly code = AUTHENTICATION_FAILURE_CODE;

  constructor() {
    super("Authentication failed.");
    this.name = "AuthenticationFailure";
  }
}

export class AuthKeyUnavailableError extends Error {
  readonly code = "AUTH_KEY_UNAVAILABLE" as const;

  constructor() {
    super("Authentication key is unavailable.");
    this.name = "AuthKeyUnavailableError";
  }
}

export class ApplicationSessionStoreError extends Error {
  readonly code = "AUTH_SESSION_STORE_UNAVAILABLE" as const;

  constructor() {
    super("Application Session store is unavailable.");
    this.name = "ApplicationSessionStoreError";
  }
}

export const APPLICATION_SESSION_STATUSES = [
  "ACTIVE",
  "EXPIRED",
  "REVOKED",
  "ROTATED",
] as const;

export type ApplicationSessionStatus =
  (typeof APPLICATION_SESSION_STATUSES)[number];

export type ApplicationSessionRecord = Readonly<{
  applicationSessionId: string;
  materialDigest: string;
  hmacEnvironment: string;
  hmacPurpose: typeof APPLICATION_SESSION_HMAC_PURPOSE;
  digestVersion: number;
  userId: string;
  restoreGeneration: bigint;
  status: ApplicationSessionStatus;
  issuedAt: Date;
  lastActivityAt: Date;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
  revokedAt: Date | null;
  rotatedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type ApplicationSessionCreateInput = Readonly<{
  applicationSessionId: string;
  materialDigest: string;
  hmacEnvironment: string;
  hmacPurpose: typeof APPLICATION_SESSION_HMAC_PURPOSE;
  digestVersion: number;
  userId: string;
  restoreGeneration: bigint;
  status: "ACTIVE";
  issuedAt: Date;
  lastActivityAt: Date;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
  version: number;
}>;

export type ApplicationSessionDigestLookup = Readonly<{
  materialDigest: string;
  hmacEnvironment: string;
  digestVersion: number;
}>;

export type ApplicationSessionStoreRotation = Readonly<{
  previous: Readonly<Pick<
    ApplicationSessionRecord,
    "applicationSessionId" | "restoreGeneration" | "status" | "version"
  >>;
  replacement: ApplicationSessionCreateInput;
  now: Date;
}>;

export type ApplicationSessionStore = Readonly<{
  getCurrentRestoreGeneration(): Promise<bigint>;
  create(input: ApplicationSessionCreateInput): Promise<ApplicationSessionRecord>;
  findByDigest(
    input: ApplicationSessionDigestLookup,
  ): Promise<ApplicationSessionRecord | null>;
  expire(input: Readonly<{
    applicationSessionId: string;
    expectedVersion: number;
  }>): Promise<boolean>;
  revoke(input: Readonly<{
    applicationSessionId: string;
    expectedVersion: number;
    now: Date;
  }>): Promise<boolean>;
  touchIdle(input: Readonly<{
    applicationSessionId: string;
    expectedVersion: number;
    now: Date;
    idleExpiresAt: Date;
  }>): Promise<ApplicationSessionRecord | null>;
  rotate(input: ApplicationSessionStoreRotation): Promise<ApplicationSessionRecord | null>;
}>;

export function createOpaqueMaterial(): string {
  return randomBytes(32).toString("base64url");
}

export function createOpaqueRecordId(): string {
  return randomUUID();
}

function assertVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 2_147_483_647
  ) {
    throw new ApplicationSessionConfigurationError();
  }

  return value;
}

function assertKeyMaterial(value: HmacKeyMaterial | undefined): HmacKeyMaterial {
  if (value === undefined) {
    throw new AuthKeyUnavailableError();
  }

  if (value instanceof Uint8Array && value.byteLength === 0) {
    throw new AuthKeyUnavailableError();
  }

  return value;
}

function assertHmacNamespace(namespace: HmacKeyNamespace): HmacKeyNamespace {
  const environment = assertEnvironment(namespace.environment);
  if (
    namespace.purpose !== APPLICATION_SESSION_HMAC_PURPOSE &&
    namespace.purpose !== "oauth-state" &&
    namespace.purpose !== "confirmation-code"
  ) {
    throw new ApplicationSessionConfigurationError();
  }

  return { environment, purpose: namespace.purpose };
}

export function resolveDigestVersions(
  resolver: HmacKeyResolver,
  namespace: HmacKeyNamespace,
): readonly number[] {
  const validNamespace = assertHmacNamespace(namespace);
  let currentVersion: number;
  let configuredVersions: readonly number[];
  try {
    currentVersion = assertVersion(resolver.currentVersion(validNamespace));
    configuredVersions = resolver.versions(validNamespace);
  } catch {
    throw new ApplicationSessionConfigurationError();
  }

  if (!Array.isArray(configuredVersions)) {
    throw new ApplicationSessionConfigurationError();
  }

  const versions = new Set<number>([currentVersion]);
  for (const configuredVersion of configuredVersions) {
    versions.add(assertVersion(configuredVersion));
  }

  const olderVersions = [...versions]
    .filter((version) => version !== currentVersion)
    .sort((left, right) => right - left);
  return Object.freeze([currentVersion, ...olderVersions]);
}

export function deriveHmacDigest(input: Readonly<{
  material: string;
  environment: string;
  purpose: HmacPurpose;
  version: number;
  keyResolver: HmacKeyResolver;
}>): string {
  const material = assertIdentifier(input.material);
  const namespace = assertHmacNamespace({
    environment: input.environment,
    purpose: input.purpose,
  });
  const version = assertVersion(input.version);
  let key: HmacKeyMaterial;
  try {
    key = assertKeyMaterial(
      input.keyResolver.resolve({ ...namespace, version }),
    );
  } catch (error: unknown) {
    if (
      error instanceof AuthKeyUnavailableError ||
      error instanceof ApplicationSessionConfigurationError
    ) {
      throw error;
    }

    throw new AuthKeyUnavailableError();
  }

  try {
    return createHmac(HMAC_DIGEST_ALGORITHM, key)
      .update(
        `awop-auth-digest\u0000${namespace.environment}\u0000${namespace.purpose}\u0000${version}\u0000`,
        "utf8",
      )
      .update(material, "utf8")
      .digest("hex");
  } catch {
    throw new AuthKeyUnavailableError();
  }
}

export function digestsEqual(left: string, right: string): boolean {
  if (!/^[0-9a-f]{64}$/u.test(left) || !/^[0-9a-f]{64}$/u.test(right)) {
    return false;
  }

  const leftBuffer = Buffer.from(left, "ascii");
  const rightBuffer = Buffer.from(right, "ascii");
  return timingSafeEqual(leftBuffer, rightBuffer);
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function toApplicationSessionRecord(
  row: PrismaApplicationSession,
): ApplicationSessionRecord {
  if (
    row.hmacPurpose !== APPLICATION_SESSION_HMAC_PURPOSE ||
    !APPLICATION_SESSION_STATUSES.includes(
      row.status as ApplicationSessionStatus,
    )
  ) {
    throw new ApplicationSessionStoreError();
  }

  return {
    applicationSessionId: row.applicationSessionId,
    materialDigest: row.materialDigest,
    hmacEnvironment: row.hmacEnvironment,
    hmacPurpose: APPLICATION_SESSION_HMAC_PURPOSE,
    digestVersion: row.digestVersion,
    userId: row.userId,
    restoreGeneration: row.restoreGeneration,
    status: row.status as ApplicationSessionStatus,
    issuedAt: cloneDate(row.issuedAt),
    lastActivityAt: cloneDate(row.lastActivityAt),
    idleExpiresAt: cloneDate(row.idleExpiresAt),
    absoluteExpiresAt: cloneDate(row.absoluteExpiresAt),
    revokedAt: row.revokedAt === null ? null : cloneDate(row.revokedAt),
    rotatedAt: row.rotatedAt === null ? null : cloneDate(row.rotatedAt),
    version: row.version,
    createdAt: cloneDate(row.createdAt),
    updatedAt: cloneDate(row.updatedAt),
  };
}

function toCreateData(
  input: ApplicationSessionCreateInput,
): Prisma.ApplicationSessionUncheckedCreateInput {
  return {
    applicationSessionId: input.applicationSessionId,
    materialDigest: input.materialDigest,
    hmacEnvironment: input.hmacEnvironment,
    hmacPurpose: input.hmacPurpose,
    digestVersion: input.digestVersion,
    userId: input.userId,
    restoreGeneration: input.restoreGeneration,
    status: input.status,
    issuedAt: assertTimestamp(input.issuedAt),
    lastActivityAt: assertTimestamp(input.lastActivityAt),
    idleExpiresAt: assertTimestamp(input.idleExpiresAt),
    absoluteExpiresAt: assertTimestamp(input.absoluteExpiresAt),
    version: input.version,
  };
}

/** Prisma-backed server-side Application Session persistence. */
export class PrismaApplicationSessionStore implements ApplicationSessionStore {
  constructor(private readonly client: PrismaClient) {}

  async getCurrentRestoreGeneration(): Promise<bigint> {
    const current = await this.client.restoreGeneration.findFirst({
      where: { isCurrent: true },
      select: { generation: true },
    });

    if (current === null || typeof current.generation !== "bigint") {
      throw new ApplicationSessionStoreError();
    }

    return current.generation;
  }

  async create(
    input: ApplicationSessionCreateInput,
  ): Promise<ApplicationSessionRecord> {
    const row = await this.client.applicationSession.create({
      data: toCreateData(input),
    });
    return toApplicationSessionRecord(row);
  }

  async findByDigest(
    input: ApplicationSessionDigestLookup,
  ): Promise<ApplicationSessionRecord | null> {
    const row = await this.client.applicationSession.findFirst({
      where: {
        materialDigest: input.materialDigest,
        hmacEnvironment: input.hmacEnvironment,
        hmacPurpose: APPLICATION_SESSION_HMAC_PURPOSE,
        digestVersion: input.digestVersion,
      },
    });

    return row === null ? null : toApplicationSessionRecord(row);
  }

  async expire(input: Readonly<{
    applicationSessionId: string;
    expectedVersion: number;
  }>): Promise<boolean> {
    const result = await this.client.applicationSession.updateMany({
      where: {
        applicationSessionId: input.applicationSessionId,
        status: "ACTIVE",
        version: input.expectedVersion,
      },
      data: {
        status: "EXPIRED",
        version: { increment: 1 },
      },
    });

    return result.count === 1;
  }

  async revoke(input: Readonly<{
    applicationSessionId: string;
    expectedVersion: number;
    now: Date;
  }>): Promise<boolean> {
    const result = await this.client.applicationSession.updateMany({
      where: {
        applicationSessionId: input.applicationSessionId,
        status: "ACTIVE",
        version: input.expectedVersion,
      },
      data: {
        status: "REVOKED",
        revokedAt: assertTimestamp(input.now),
        version: { increment: 1 },
      },
    });

    return result.count === 1;
  }

  async touchIdle(input: Readonly<{
    applicationSessionId: string;
    expectedVersion: number;
    now: Date;
    idleExpiresAt: Date;
  }>): Promise<ApplicationSessionRecord | null> {
    const now = assertTimestamp(input.now);
    const idleExpiresAt = assertTimestamp(input.idleExpiresAt);
    const result = await this.client.applicationSession.updateMany({
      where: {
        applicationSessionId: input.applicationSessionId,
        status: "ACTIVE",
        version: input.expectedVersion,
        idleExpiresAt: { gt: now },
        absoluteExpiresAt: { gt: now },
      },
      data: {
        lastActivityAt: now,
        idleExpiresAt,
        version: { increment: 1 },
      },
    });

    if (result.count !== 1) {
      return null;
    }

    const row = await this.client.applicationSession.findUnique({
      where: { applicationSessionId: input.applicationSessionId },
    });
    if (row === null) {
      return null;
    }

    const record = toApplicationSessionRecord(row);
    return record.status === "ACTIVE" ? record : null;
  }

  async rotate(
    input: ApplicationSessionStoreRotation,
  ): Promise<ApplicationSessionRecord | null> {
    const now = assertTimestamp(input.now);
    const previous = input.previous;
    if (input.replacement.restoreGeneration !== previous.restoreGeneration) {
      throw new ApplicationSessionConfigurationError();
    }

    return this.client.$transaction(async (transaction: Prisma.TransactionClient) => {
      const current = await transaction.restoreGeneration.findFirst({
        where: { isCurrent: true },
        select: { generation: true },
      });
      if (
        current === null ||
        current.generation !== previous.restoreGeneration
      ) {
        return null;
      }

      const invalidated = await transaction.applicationSession.updateMany({
        where: {
          applicationSessionId: previous.applicationSessionId,
          status: "ACTIVE",
          version: previous.version,
        },
        data: {
          status: "ROTATED",
          rotatedAt: now,
          version: { increment: 1 },
        },
      });
      if (invalidated.count !== 1) {
        return null;
      }

      const row = await transaction.applicationSession.create({
        data: toCreateData(input.replacement),
      });
      return toApplicationSessionRecord(row);
    });
  }
}
