import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type {
  PairingCode as PrismaPairingCode,
  Prisma,
  PrismaClient,
} from "@prisma/client";

import {
  parseCanonicalControlServerOrigin,
  parsePairingCode,
} from "@/src/local-runner/pairing-client.js";

export const PAIRING_CODE_DIGEST_PURPOSE = "pairing-code" as const;
export const PAIRING_CODE_DIGEST_VERSION = 1 as const;
export const PAIRING_CODE_TTL_MS = 10 * 60 * 1000;

export const PAIRING_CODE_STATUSES = [
  "PENDING",
  "CONSUMED",
  "EXPIRED",
  "REVOKED",
] as const;

export type PairingCodeStatus = (typeof PAIRING_CODE_STATUSES)[number];

export const PAIRING_CODE_CONFIGURATION_INVALID_CODE =
  "PAIRING_CODE_CONFIGURATION_INVALID" as const;
export const PAIRING_CODE_STORE_UNAVAILABLE_CODE =
  "PAIRING_CODE_STORE_UNAVAILABLE" as const;
export const PAIRING_CODE_INVARIANT_VIOLATION_CODE =
  "PAIRING_CODE_INVARIANT_VIOLATION" as const;

export type PairingCodeStoreErrorCode =
  | typeof PAIRING_CODE_CONFIGURATION_INVALID_CODE
  | typeof PAIRING_CODE_STORE_UNAVAILABLE_CODE
  | typeof PAIRING_CODE_INVARIANT_VIOLATION_CODE;

const ERROR_MESSAGES: Readonly<Record<PairingCodeStoreErrorCode, string>> = {
  [PAIRING_CODE_CONFIGURATION_INVALID_CODE]:
    "Pairing Code configuration is invalid.",
  [PAIRING_CODE_STORE_UNAVAILABLE_CODE]:
    "Pairing Code store is unavailable.",
  [PAIRING_CODE_INVARIANT_VIOLATION_CODE]:
    "Pairing Code persistence invariant violated.",
};

/** Errors never contain a Pairing Code, digest, URL, or database detail. */
export class PairingCodeStoreError extends Error {
  constructor(
    readonly code: PairingCodeStoreErrorCode,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "PairingCodeStoreError";
  }
}

export type PairingCodeRecord = Readonly<{
  pairingCodeId: string;
  materialDigest: string;
  digestPurpose: typeof PAIRING_CODE_DIGEST_PURPOSE;
  digestVersion: typeof PAIRING_CODE_DIGEST_VERSION;
  ownerUserId: string;
  canonicalOrigin: string;
  restoreGeneration: bigint;
  status: PairingCodeStatus;
  issuedAt: Date;
  expiresAt: Date;
  consumedAt: Date | null;
  registeredRunnerId: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type IssuedPairingCode = Readonly<{
  /** The bearer is returned only to the issuing server-side caller. */
  code: string;
  record: PairingCodeRecord;
}>;

export type PairingCodeIssueInput = Readonly<{
  ownerUserId: unknown;
  canonicalOrigin: unknown;
}>;

export type PairingCodeConsumeInput = Readonly<{
  code: unknown;
  canonicalOrigin: unknown;
}>;

export type PairingCodeRegistrationHandler = (
  transaction: Prisma.TransactionClient,
  record: PairingCodeRecord,
  existingRunnerId: string | null,
) => Promise<string>;

export type PairingCodeRegistrationResult = Readonly<{
  record: PairingCodeRecord;
  runnerId: string;
  replayed: boolean;
}>;

export type PairingCodeStore = Readonly<{
  issue(input: PairingCodeIssueInput): Promise<IssuedPairingCode>;
  consume(input: PairingCodeConsumeInput): Promise<PairingCodeRecord | null>;
  consumeAndRegister(
    input: PairingCodeConsumeInput,
    handler: PairingCodeRegistrationHandler,
  ): Promise<PairingCodeRegistrationResult | null>;
}>;

export type PairingCodeStoreOptions = Readonly<{
  now?: () => Date;
}>;

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

class PairingCodeRegistrationRejected extends Error {
  constructor() {
    super("Pairing Code registration was rejected.");
    this.name = "PairingCodeRegistrationRejected";
  }
}

function isSerializableTransactionConflict(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  try {
    return Reflect.get(error, "code") === "P2034";
  } catch {
    return false;
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function readInput(
  value: unknown,
  fields: readonly string[],
): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
  }

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
  }

  if (
    ownKeys.length !== fields.length ||
    ownKeys.some(
      (key) => typeof key !== "string" || !fields.includes(key),
    )
  ) {
    throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
  }

  for (const field of fields) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      throw new PairingCodeStoreError(
        PAIRING_CODE_CONFIGURATION_INVALID_CODE,
      );
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      throw new PairingCodeStoreError(
        PAIRING_CODE_CONFIGURATION_INVALID_CODE,
      );
    }
  }

  return value;
}

function readRequired(
  input: Record<string, unknown>,
  field: string,
): unknown {
  if (!Object.prototype.hasOwnProperty.call(input, field)) {
    throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
  }

  const value = input[field];
  if (value === undefined) {
    throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
  }
  return value;
}

function isSafeOpaqueIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

function parseOwnerUserId(value: unknown): string {
  if (!isSafeOpaqueIdentifier(value)) {
    throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
  }
  return value;
}

function parseOrigin(value: unknown): string {
  try {
    return parseCanonicalControlServerOrigin(value);
  } catch {
    throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
  }
}

function parseTimestamp(value: unknown): Date {
  if (!(value instanceof Date)) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }

  let timestamp: number;
  try {
    timestamp = value.getTime();
  } catch {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }
  if (!Number.isFinite(timestamp)) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }
  return new Date(timestamp);
}

function readClock(now: () => Date): Date {
  try {
    return parseTimestamp(now());
  } catch (error: unknown) {
    if (error instanceof PairingCodeStoreError) {
      throw error.code === PAIRING_CODE_INVARIANT_VIOLATION_CODE
        ? new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE)
        : error;
    }
    throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
  }
}

function addTtl(issuedAt: Date): Date {
  const expiresAt = new Date(issuedAt.getTime() + PAIRING_CODE_TTL_MS);
  if (!Number.isFinite(expiresAt.getTime())) {
    throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
  }
  return expiresAt;
}

function parseGeneration(value: unknown): bigint {
  if (typeof value !== "bigint" || value < 0n) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }
  return value;
}

function parseRecordVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }
  return value;
}

function isDigest(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);
}

function isConstantTimeDigestEqual(left: string, right: string): boolean {
  if (!isDigest(left) || !isDigest(right)) {
    return false;
  }
  return timingSafeEqual(Buffer.from(left, "ascii"), Buffer.from(right, "ascii"));
}

function derivePairingDigest(code: string): string {
  return createHash("sha256")
    .update(
      `awop-pairing-digest\u0000${PAIRING_CODE_DIGEST_PURPOSE}\u0000${PAIRING_CODE_DIGEST_VERSION}\u0000`,
      "utf8",
    )
    .update(code, "utf8")
    .digest("hex");
}

function createPairingMaterial(): string {
  return randomBytes(32).toString("base64url");
}

function createPairingCodeId(): string {
  return randomUUID();
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function toPairingCodeRecord(row: PrismaPairingCode): PairingCodeRecord {
  if (
    !isSafeOpaqueIdentifier(row.pairingCodeId) ||
    !isDigest(row.materialDigest) ||
    row.digestPurpose !== PAIRING_CODE_DIGEST_PURPOSE ||
    row.digestVersion !== PAIRING_CODE_DIGEST_VERSION ||
    !isSafeOpaqueIdentifier(row.ownerUserId) ||
    typeof row.canonicalOrigin !== "string" ||
    row.canonicalOrigin.length === 0 ||
    row.canonicalOrigin.length > 512
  ) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }

  let canonicalOrigin: string;
  try {
    canonicalOrigin = parseCanonicalControlServerOrigin(row.canonicalOrigin);
  } catch {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }
  if (canonicalOrigin !== row.canonicalOrigin) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }

  if (!PAIRING_CODE_STATUSES.includes(row.status as PairingCodeStatus)) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }

  const issuedAt = parseTimestamp(row.issuedAt);
  const expiresAt = parseTimestamp(row.expiresAt);
  if (expiresAt.getTime() <= issuedAt.getTime()) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }

  const consumedAt =
    row.consumedAt === null ? null : parseTimestamp(row.consumedAt);
  const status = row.status as PairingCodeStatus;
  if ((status === "CONSUMED") !== (consumedAt !== null)) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }
  if (
    row.registeredRunnerId !== null &&
    (!isSafeOpaqueIdentifier(row.registeredRunnerId) ||
      status !== "CONSUMED")
  ) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }

  return Object.freeze({
    pairingCodeId: row.pairingCodeId,
    materialDigest: row.materialDigest,
    digestPurpose: PAIRING_CODE_DIGEST_PURPOSE,
    digestVersion: PAIRING_CODE_DIGEST_VERSION,
    ownerUserId: row.ownerUserId,
    canonicalOrigin,
    restoreGeneration: parseGeneration(row.restoreGeneration),
    status,
    issuedAt: cloneDate(issuedAt),
    expiresAt: cloneDate(expiresAt),
    consumedAt: consumedAt === null ? null : cloneDate(consumedAt),
    registeredRunnerId: row.registeredRunnerId,
    version: parseRecordVersion(row.version),
    createdAt: cloneDate(parseTimestamp(row.createdAt)),
    updatedAt: cloneDate(parseTimestamp(row.updatedAt)),
  });
}

function toCreateData(input: Readonly<{
  pairingCodeId: string;
  materialDigest: string;
  ownerUserId: string;
  canonicalOrigin: string;
  restoreGeneration: bigint;
  issuedAt: Date;
  expiresAt: Date;
}>): Prisma.PairingCodeUncheckedCreateInput {
  return {
    pairingCodeId: input.pairingCodeId,
    materialDigest: input.materialDigest,
    digestPurpose: PAIRING_CODE_DIGEST_PURPOSE,
    digestVersion: PAIRING_CODE_DIGEST_VERSION,
    ownerUserId: input.ownerUserId,
    canonicalOrigin: input.canonicalOrigin,
    restoreGeneration: input.restoreGeneration,
    status: "PENDING",
    issuedAt: input.issuedAt,
    expiresAt: input.expiresAt,
    registeredRunnerId: null,
    version: 0,
  };
}

function toRegistrationResult(
  record: PairingCodeRecord,
  runnerId: string,
  replayed: boolean,
): PairingCodeRegistrationResult {
  if (
    record.status !== "CONSUMED" ||
    record.registeredRunnerId !== runnerId ||
    !isSafeOpaqueIdentifier(runnerId)
  ) {
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }

  return Object.freeze({ record, runnerId, replayed });
}

function hasGeneration(
  value: object,
): value is { readonly generation: unknown } {
  try {
    return Object.prototype.hasOwnProperty.call(value, "generation");
  } catch {
    return false;
  }
}

function currentGenerationFromRow(value: unknown): bigint {
  if (
    value === null ||
    typeof value !== "object" ||
    !hasGeneration(value)
  ) {
    throw new PairingCodeStoreError(PAIRING_CODE_STORE_UNAVAILABLE_CODE);
  }

  try {
    return parseGeneration(value.generation);
  } catch (error: unknown) {
    if (error instanceof PairingCodeStoreError) {
      throw error;
    }
    throw new PairingCodeStoreError(PAIRING_CODE_INVARIANT_VIOLATION_CODE);
  }
}

async function fenceCurrentGeneration(
  transaction: Prisma.TransactionClient,
  generation: bigint,
): Promise<void> {
  const fenced = await transaction.restoreGeneration.updateMany({
    where: {
      generation,
      isCurrent: true,
    },
    data: {
      isCurrent: true,
    },
  });
  if (fenced.count === 0) {
    throw new PairingCodeRegistrationRejected();
  }
  if (fenced.count !== 1) {
    throw new PairingCodeStoreError(
      PAIRING_CODE_INVARIANT_VIOLATION_CODE,
    );
  }
}

/** Prisma-backed durable Pairing Code issue and one-time consume. */
export class PrismaPairingCodeStore implements PairingCodeStore {
  private readonly now: () => Date;

  constructor(
    private readonly client: PrismaClient,
    options: PairingCodeStoreOptions = {},
  ) {
    if (
      typeof options !== "object" ||
      options === null ||
      Array.isArray(options) ||
      (options.now !== undefined && typeof options.now !== "function")
    ) {
      throw new PairingCodeStoreError(PAIRING_CODE_CONFIGURATION_INVALID_CODE);
    }
    this.now = options.now ?? (() => new Date());
  }

  async issue(input: PairingCodeIssueInput): Promise<IssuedPairingCode> {
    const value = readInput(input, ["ownerUserId", "canonicalOrigin"]);
    const ownerUserId = parseOwnerUserId(readRequired(value, "ownerUserId"));
    const canonicalOrigin = parseOrigin(
      readRequired(value, "canonicalOrigin"),
    );
    const issuedAt = readClock(this.now);
    const expiresAt = addTtl(issuedAt);
    const code = createPairingMaterial();
    const materialDigest = derivePairingDigest(code);

    try {
      return await this.client.$transaction(
        async (transaction: Prisma.TransactionClient) => {
          const current = await transaction.restoreGeneration.findFirst({
            where: { isCurrent: true },
            select: { generation: true },
          });
          const restoreGeneration = currentGenerationFromRow(current);
          const row = await transaction.pairingCode.create({
            data: toCreateData({
              pairingCodeId: createPairingCodeId(),
              materialDigest,
              ownerUserId,
              canonicalOrigin,
              restoreGeneration,
              issuedAt,
              expiresAt,
            }),
          });

          return Object.freeze({
            code,
            record: toPairingCodeRecord(row),
          });
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      if (error instanceof PairingCodeStoreError) {
        throw error;
      }
      throw new PairingCodeStoreError(PAIRING_CODE_STORE_UNAVAILABLE_CODE);
    }
  }

  async consume(
    input: PairingCodeConsumeInput,
  ): Promise<PairingCodeRecord | null> {
    let code: string;
    let canonicalOrigin: string;
    try {
      const value = readInput(input, ["code", "canonicalOrigin"]);
      code = parsePairingCode(readRequired(value, "code"));
      canonicalOrigin = parseOrigin(
        readRequired(value, "canonicalOrigin"),
      );
    } catch (error: unknown) {
      if (error instanceof PairingCodeStoreError) {
        return null;
      }
      return null;
    }

    const materialDigest = derivePairingDigest(code);
    let candidate: PrismaPairingCode | null;
    try {
      candidate = await this.client.pairingCode.findFirst({
        where: {
          materialDigest,
          digestPurpose: PAIRING_CODE_DIGEST_PURPOSE,
          digestVersion: PAIRING_CODE_DIGEST_VERSION,
        },
      });
    } catch {
      throw new PairingCodeStoreError(PAIRING_CODE_STORE_UNAVAILABLE_CODE);
    }

    if (candidate === null) {
      return null;
    }

    const candidateRecord = toPairingCodeRecord(candidate);
    if (!isConstantTimeDigestEqual(candidateRecord.materialDigest, materialDigest)) {
      return null;
    }

    try {
      return await this.client.$transaction(
        async (transaction: Prisma.TransactionClient) => {
          const current = await transaction.restoreGeneration.findFirst({
            where: { isCurrent: true },
            select: { generation: true },
          });
          if (current === null) {
            return null;
          }
          const currentGeneration = currentGenerationFromRow(current);
          const state = await transaction.pairingCode.findUnique({
            where: { pairingCodeId: candidateRecord.pairingCodeId },
          });
          if (state === null) {
            return null;
          }

          const record = toPairingCodeRecord(state);
          if (
            !isConstantTimeDigestEqual(record.materialDigest, materialDigest) ||
            record.digestPurpose !== PAIRING_CODE_DIGEST_PURPOSE ||
            record.digestVersion !== PAIRING_CODE_DIGEST_VERSION ||
            record.status !== "PENDING" ||
            record.canonicalOrigin !== canonicalOrigin ||
            record.restoreGeneration !== currentGeneration
          ) {
            return null;
          }

          const now = readClock(this.now);
          if (now.getTime() >= record.expiresAt.getTime()) {
            return null;
          }

          const consumed = await transaction.pairingCode.updateMany({
            where: {
              pairingCodeId: record.pairingCodeId,
              materialDigest,
              digestPurpose: PAIRING_CODE_DIGEST_PURPOSE,
              digestVersion: PAIRING_CODE_DIGEST_VERSION,
              ownerUserId: record.ownerUserId,
              canonicalOrigin,
              restoreGeneration: currentGeneration,
              status: "PENDING",
              version: record.version,
              expiresAt: { gt: now },
            },
            data: {
              status: "CONSUMED",
              consumedAt: now,
              version: { increment: 1 },
            },
          });
          if (consumed.count === 0) {
            return null;
          }
          if (consumed.count !== 1) {
            throw new PairingCodeStoreError(
              PAIRING_CODE_INVARIANT_VIOLATION_CODE,
            );
          }

          const consumedState = await transaction.pairingCode.findUnique({
            where: { pairingCodeId: record.pairingCodeId },
          });
          if (consumedState === null) {
            throw new PairingCodeStoreError(
              PAIRING_CODE_INVARIANT_VIOLATION_CODE,
            );
          }
          return toPairingCodeRecord(consumedState);
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      if (isSerializableTransactionConflict(error)) {
        return null;
      }
      if (error instanceof PairingCodeStoreError) {
        throw error;
      }
      throw new PairingCodeStoreError(PAIRING_CODE_STORE_UNAVAILABLE_CODE);
    }
  }

  /**
   * Atomically consume a valid Pairing Code with its Runner registration.
   *
   * The handler receives the same Prisma transaction that owns the Pairing
   * state transition. It creates a Runner for a pending record, or validates
   * the persisted Runner for a replay. Any failure after the handler starts
   * aborts the transaction so a consumed Code cannot outlive registration.
   */
  async consumeAndRegister(
    input: PairingCodeConsumeInput,
    handler: PairingCodeRegistrationHandler,
  ): Promise<PairingCodeRegistrationResult | null> {
    if (typeof handler !== "function") {
      throw new PairingCodeStoreError(
        PAIRING_CODE_CONFIGURATION_INVALID_CODE,
      );
    }

    let code: string;
    let canonicalOrigin: string;
    try {
      const value = readInput(input, ["code", "canonicalOrigin"]);
      code = parsePairingCode(readRequired(value, "code"));
      canonicalOrigin = parseOrigin(
        readRequired(value, "canonicalOrigin"),
      );
    } catch {
      return null;
    }

    const materialDigest = derivePairingDigest(code);
    try {
      return await this.client.$transaction(
        async (transaction: Prisma.TransactionClient) => {
          const initialCurrent = await transaction.restoreGeneration.findFirst(
            {
              where: { isCurrent: true },
              select: { generation: true },
            },
          );
          const initialGeneration = currentGenerationFromRow(initialCurrent);
          const candidate = await transaction.pairingCode.findFirst({
            where: {
              materialDigest,
              digestPurpose: PAIRING_CODE_DIGEST_PURPOSE,
              digestVersion: PAIRING_CODE_DIGEST_VERSION,
            },
          });
          if (candidate === null) return null;

          const record = toPairingCodeRecord(candidate);
          if (
            !isConstantTimeDigestEqual(record.materialDigest, materialDigest) ||
            record.digestPurpose !== PAIRING_CODE_DIGEST_PURPOSE ||
            record.digestVersion !== PAIRING_CODE_DIGEST_VERSION ||
            record.canonicalOrigin !== canonicalOrigin ||
            record.restoreGeneration !== initialGeneration
          ) {
            return null;
          }

          const now = readClock(this.now);
          if (now.getTime() >= record.expiresAt.getTime()) {
            return null;
          }

          if (record.status === "CONSUMED") {
            const existingRunnerId = record.registeredRunnerId;
            if (existingRunnerId === null) return null;

            const replayedRunnerId = await handler(
              transaction,
              record,
              existingRunnerId,
            );
            if (replayedRunnerId !== existingRunnerId) {
              throw new PairingCodeStoreError(
                PAIRING_CODE_INVARIANT_VIOLATION_CODE,
              );
            }
            await fenceCurrentGeneration(transaction, record.restoreGeneration);
            return toRegistrationResult(record, existingRunnerId, true);
          }

          if (record.status !== "PENDING") return null;

          const runnerId = await handler(transaction, record, null);
          if (!isSafeOpaqueIdentifier(runnerId)) {
            throw new PairingCodeStoreError(
              PAIRING_CODE_INVARIANT_VIOLATION_CODE,
            );
          }

          const consumed = await transaction.pairingCode.updateMany({
            where: {
              pairingCodeId: record.pairingCodeId,
              materialDigest,
              digestPurpose: PAIRING_CODE_DIGEST_PURPOSE,
              digestVersion: PAIRING_CODE_DIGEST_VERSION,
              ownerUserId: record.ownerUserId,
              canonicalOrigin,
              restoreGeneration: record.restoreGeneration,
              status: "PENDING",
              registeredRunnerId: null,
              version: record.version,
              expiresAt: { gt: now },
            },
            data: {
              status: "CONSUMED",
              consumedAt: now,
              registeredRunnerId: runnerId,
              version: { increment: 1 },
            },
          });
          if (consumed.count === 0) {
            throw new PairingCodeRegistrationRejected();
          }
          if (consumed.count !== 1) {
            throw new PairingCodeStoreError(
              PAIRING_CODE_INVARIANT_VIOLATION_CODE,
            );
          }

          await fenceCurrentGeneration(transaction, record.restoreGeneration);

          const consumedState = await transaction.pairingCode.findUnique({
            where: { pairingCodeId: record.pairingCodeId },
          });
          if (consumedState === null) {
            throw new PairingCodeStoreError(
              PAIRING_CODE_INVARIANT_VIOLATION_CODE,
            );
          }
          return toRegistrationResult(
            toPairingCodeRecord(consumedState),
            runnerId,
            false,
          );
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      if (
        error instanceof PairingCodeRegistrationRejected ||
        isSerializableTransactionConflict(error)
      ) {
        return null;
      }
      if (error instanceof PairingCodeStoreError) {
        throw error;
      }
      throw new PairingCodeStoreError(PAIRING_CODE_STORE_UNAVAILABLE_CODE);
    }
  }
}

export function createPairingCodeStore(
  client: PrismaClient,
  options: PairingCodeStoreOptions = {},
): PrismaPairingCodeStore {
  return new PrismaPairingCodeStore(client, options);
}

export { derivePairingDigest };
