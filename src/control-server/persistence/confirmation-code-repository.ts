import { randomUUID, timingSafeEqual } from "node:crypto";
import type {
  ConfirmationCode as PrismaConfirmationCode,
  Prisma,
  PrismaClient,
} from "@prisma/client";

import { projectScopeWhere } from "@/src/control-server/persistence/project-context.js";
import {
  canTransitionConfirmationCodeStatus,
  CONFIRMATION_CODE_DIGEST_VERSION,
  CONFIRMATION_CODE_HMAC_PURPOSE,
  CONFIRMATION_CODE_MAX_ATTEMPTS,
  CONFIRMATION_CODE_TTL_MS,
  isConfirmationCodeDigest,
  isConfirmationCodeLifetimeValid,
  isConfirmationCodeUsableAt,
  parseConfirmationCodeAttemptCount,
  parseConfirmationCodeDigest,
  parseConfirmationCodeDigestVersion,
  parseConfirmationCodeEmail,
  parseConfirmationCodeExpectedVersion,
  parseConfirmationCodeGeneration,
  parseConfirmationCodeHmacEnvironment,
  parseConfirmationCodeHmacPurpose,
  parseConfirmationCodeId,
  parseConfirmationCodeInviteId,
  parseConfirmationCodeRestoreGeneration,
  parseConfirmationCodeStatus,
  parseConfirmationCodeTimestamp,
  parseConfirmationCodeUserId,
  parseConfirmationCodeVersion,
  type ConfirmationCodeDigestLookupInput,
  type ConfirmationCodeGenerationReadInput,
  type ConfirmationCodeIssueInput,
  type ConfirmationCodeRecord,
  type ConfirmationCodeReadInput,
  type ConfirmationCodeScopedTransitionInput,
  type ConfirmationCodeStatus,
  type ConfirmationCodeVerificationInput,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";

export const CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE =
  "CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID" as const;
export const CONFIRMATION_CODE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE =
  "CONFIRMATION_CODE_REPOSITORY_PROJECT_SCOPE_VIOLATION" as const;
export const CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE =
  "CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE" as const;
export const CONFIRMATION_CODE_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "CONFIRMATION_CODE_REPOSITORY_INVARIANT_VIOLATION" as const;

export type ConfirmationCodeRepositoryErrorCode =
  | typeof CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE
  | typeof CONFIRMATION_CODE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE
  | typeof CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE
  | typeof CONFIRMATION_CODE_REPOSITORY_INVARIANT_VIOLATION_CODE;

export type ConfirmationCodeRepositoryField =
  | "projectContext"
  | "confirmationCodeId"
  | "inviteId"
  | "canonicalEmail"
  | "userId"
  | "generation"
  | "materialDigest"
  | "hmacEnvironment"
  | "hmacPurpose"
  | "digestVersion"
  | "restoreGeneration"
  | "status"
  | "attemptCount"
  | "issuedAt"
  | "expiresAt"
  | "consumedAt"
  | "version"
  | "expectedVersion";

const ERROR_MESSAGES: Readonly<
  Record<ConfirmationCodeRepositoryErrorCode, string>
> = {
  [CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE]:
    "Invalid Confirmation Code repository input.",
  [CONFIRMATION_CODE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE]:
    "Confirmation Code project scope rejected.",
  [CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE]:
    "Confirmation Code repository is unavailable.",
  [CONFIRMATION_CODE_REPOSITORY_INVARIANT_VIOLATION_CODE]:
    "Confirmation Code persistence invariant violated.",
};

export class ConfirmationCodeRepositoryError extends Error {
  constructor(
    readonly code: ConfirmationCodeRepositoryErrorCode,
    readonly field?: ConfirmationCodeRepositoryField,
  ) {
    const message =
      code === CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE &&
      field !== undefined
        ? `Invalid Confirmation Code repository input field: ${field}`
        : ERROR_MESSAGES[code];
    super(message);
    this.name = "ConfirmationCodeRepositoryError";
  }
}

export type ConfirmationCodeRepositoryOptions = Readonly<{
  now?: () => Date;
  /** Optional server-side environment fence for every issue/read operation. */
  environment?: unknown;
}>;

export interface ConfirmationCodeRepositoryPort {
  issue(input: ConfirmationCodeIssueInput): Promise<ConfirmationCodeRecord>;
  create(input: ConfirmationCodeIssueInput): Promise<ConfirmationCodeRecord>;
  read(input: ConfirmationCodeReadInput): Promise<ConfirmationCodeRecord | null>;
  findByGeneration(
    input: ConfirmationCodeGenerationReadInput,
  ): Promise<ConfirmationCodeRecord | null>;
  findLatest(input: Readonly<{
    projectContext: unknown;
    inviteId: unknown;
  }>): Promise<ConfirmationCodeRecord | null>;
  findByDigest(
    input: ConfirmationCodeDigestLookupInput,
  ): Promise<ConfirmationCodeRecord | null>;
  consume(
    input: ConfirmationCodeVerificationInput,
  ): Promise<ConfirmationCodeRecord | null>;
  recordFailedAttempt(
    input: ConfirmationCodeVerificationInput,
  ): Promise<ConfirmationCodeRecord | null>;
  revoke(
    input: ConfirmationCodeScopedTransitionInput,
  ): Promise<ConfirmationCodeRecord | null>;
  expire(
    input: ConfirmationCodeScopedTransitionInput,
  ): Promise<ConfirmationCodeRecord | null>;
}

/** Repository capability for composing mutations on one transaction. */
export type ConfirmationCodeTransactionalRepositoryPort =
  ConfirmationCodeRepositoryPort & {
    withTransaction<T>(
      operation: (
        repository: ConfirmationCodeRepositoryPort,
      ) => Promise<T>,
    ): Promise<T>;
  };

type ConfirmationCodeTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

type ConfirmationCodeTransactionRunner = <T>(
  operation: ConfirmationCodeTransactionOperation<T>,
  options?: Readonly<{
    isolationLevel?: Prisma.TransactionIsolationLevel;
  }>,
) => Promise<T>;

type PreparedIssue = Readonly<{
  projectId: string;
  inviteId: string;
  canonicalEmail: string;
  userId: string;
  generation: number;
  materialDigest: string;
  hmacEnvironment: string;
  restoreGeneration: bigint;
}>;

type PreparedRead = Readonly<{
  projectId: string;
  confirmationCodeId: string;
}>;

type PreparedGenerationRead = Readonly<{
  projectId: string;
  inviteId: string;
  generation: number;
}>;

type PreparedLatestRead = Readonly<{
  projectId: string;
  inviteId: string;
}>;

type PreparedDigestLookup = Readonly<{
  projectId: string;
  inviteId: string;
  canonicalEmail: string;
  userId: string;
  generation: number;
  materialDigest: string;
  hmacEnvironment: string;
}>;

type PreparedScopedTransition = Readonly<{
  projectId: string;
  confirmationCodeId: string;
  expectedVersion: number;
}>;

type PreparedVerification = PreparedScopedTransition &
  Readonly<{
    canonicalEmail: string;
    userId: string;
    generation: number;
    materialDigest: string;
    hmacEnvironment: string;
  }>;

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

const ISSUE_INPUT_FIELDS = [
  "projectContext",
  "inviteId",
  "canonicalEmail",
  "userId",
  "generation",
  "materialDigest",
  "hmacEnvironment",
  "restoreGeneration",
] as const;

const READ_INPUT_FIELDS = ["projectContext", "confirmationCodeId"] as const;
const GENERATION_READ_INPUT_FIELDS = [
  "projectContext",
  "inviteId",
  "generation",
] as const;
const LATEST_READ_INPUT_FIELDS = ["projectContext", "inviteId"] as const;
const DIGEST_LOOKUP_INPUT_FIELDS = [
  "projectContext",
  "inviteId",
  "canonicalEmail",
  "userId",
  "generation",
  "materialDigest",
  "hmacEnvironment",
] as const;
const SCOPED_TRANSITION_INPUT_FIELDS = [
  "projectContext",
  "confirmationCodeId",
  "expectedVersion",
] as const;
const VERIFICATION_INPUT_FIELDS = [
  "projectContext",
  "confirmationCodeId",
  "expectedVersion",
  "canonicalEmail",
  "userId",
  "generation",
  "materialDigest",
  "hmacEnvironment",
] as const;

function failInput(field?: ConfirmationCodeRepositoryField): never {
  throw new ConfirmationCodeRepositoryError(
    CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE,
    field,
  );
}

function failScope(): never {
  throw new ConfirmationCodeRepositoryError(
    CONFIRMATION_CODE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  );
}

function failInvariant(): never {
  throw new ConfirmationCodeRepositoryError(
    CONFIRMATION_CODE_REPOSITORY_INVARIANT_VIOLATION_CODE,
  );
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
    return failInput();
  }

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }

  if (
    ownKeys.length !== fields.length ||
    ownKeys.some(
      (key) => typeof key !== "string" || !fields.includes(key),
    )
  ) {
    return failInput();
  }

  for (const field of fields) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return failInput();
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(field as ConfirmationCodeRepositoryField);
    }
  }

  return value;
}

function requireInputField(
  input: Record<string, unknown>,
  field: ConfirmationCodeRepositoryField,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(input, field);
  } catch {
    return failInput(field);
  }
  if (
    descriptor === undefined ||
    !("value" in descriptor) ||
    descriptor.value === undefined
  ) {
    return failInput(field);
  }
  return descriptor.value;
}

function parseContract<T>(operation: () => T): T {
  try {
    return operation();
  } catch (error: unknown) {
    if (error instanceof ConfirmationCodeRepositoryError) {
      throw error;
    }
    const field =
      typeof error === "object" &&
      error !== null &&
      "field" in error &&
      typeof error.field === "string"
        ? error.field
        : undefined;
    return failInput(
      field === undefined
        ? undefined
        : (field as ConfirmationCodeRepositoryField),
    );
  }
}

function parsePersisted<T>(operation: () => T): T {
  try {
    return operation();
  } catch {
    return failInvariant();
  }
}

function projectIdFromContext(value: unknown): string {
  try {
    return projectScopeWhere(value).projectId;
  } catch {
    return failScope();
  }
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

function prepareIssueInput(value: unknown): PreparedIssue {
  const input = readInput(value, ISSUE_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      requireInputField(input, "projectContext"),
    ),
    inviteId: parseContract(() =>
      parseConfirmationCodeInviteId(requireInputField(input, "inviteId")),
    ),
    canonicalEmail: parseContract(() =>
      parseConfirmationCodeEmail(
        requireInputField(input, "canonicalEmail"),
      ),
    ),
    userId: parseContract(() =>
      parseConfirmationCodeUserId(requireInputField(input, "userId")),
    ),
    generation: parseContract(() =>
      parseConfirmationCodeGeneration(requireInputField(input, "generation")),
    ),
    materialDigest: parseContract(() =>
      parseConfirmationCodeDigest(
        requireInputField(input, "materialDigest"),
      ),
    ),
    hmacEnvironment: parseContract(() =>
      parseConfirmationCodeHmacEnvironment(
        requireInputField(input, "hmacEnvironment"),
      ),
    ),
    restoreGeneration: parseContract(() =>
      parseConfirmationCodeRestoreGeneration(
        requireInputField(input, "restoreGeneration"),
      ),
    ),
  });
}

function prepareReadInput(value: unknown): PreparedRead {
  const input = readInput(value, READ_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      requireInputField(input, "projectContext"),
    ),
    confirmationCodeId: parseContract(() =>
      parseConfirmationCodeId(
        requireInputField(input, "confirmationCodeId"),
      ),
    ),
  });
}

function prepareGenerationReadInput(
  value: unknown,
): PreparedGenerationRead {
  const input = readInput(value, GENERATION_READ_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      requireInputField(input, "projectContext"),
    ),
    inviteId: parseContract(() =>
      parseConfirmationCodeInviteId(requireInputField(input, "inviteId")),
    ),
    generation: parseContract(() =>
      parseConfirmationCodeGeneration(requireInputField(input, "generation")),
    ),
  });
}

function prepareLatestReadInput(value: unknown): PreparedLatestRead {
  const input = readInput(value, LATEST_READ_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      requireInputField(input, "projectContext"),
    ),
    inviteId: parseContract(() =>
      parseConfirmationCodeInviteId(requireInputField(input, "inviteId")),
    ),
  });
}

function prepareDigestLookupInput(
  value: unknown,
): PreparedDigestLookup {
  const input = readInput(value, DIGEST_LOOKUP_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      requireInputField(input, "projectContext"),
    ),
    inviteId: parseContract(() =>
      parseConfirmationCodeInviteId(requireInputField(input, "inviteId")),
    ),
    canonicalEmail: parseContract(() =>
      parseConfirmationCodeEmail(
        requireInputField(input, "canonicalEmail"),
      ),
    ),
    userId: parseContract(() =>
      parseConfirmationCodeUserId(requireInputField(input, "userId")),
    ),
    generation: parseContract(() =>
      parseConfirmationCodeGeneration(requireInputField(input, "generation")),
    ),
    materialDigest: parseContract(() =>
      parseConfirmationCodeDigest(
        requireInputField(input, "materialDigest"),
      ),
    ),
    hmacEnvironment: parseContract(() =>
      parseConfirmationCodeHmacEnvironment(
        requireInputField(input, "hmacEnvironment"),
      ),
    ),
  });
}

function prepareScopedTransitionInput(
  value: unknown,
): PreparedScopedTransition {
  const input = readInput(value, SCOPED_TRANSITION_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      requireInputField(input, "projectContext"),
    ),
    confirmationCodeId: parseContract(() =>
      parseConfirmationCodeId(
        requireInputField(input, "confirmationCodeId"),
      ),
    ),
    expectedVersion: parseContract(() =>
      parseConfirmationCodeExpectedVersion(
        requireInputField(input, "expectedVersion"),
      ),
    ),
  });
}

function prepareVerificationInput(value: unknown): PreparedVerification {
  const input = readInput(value, VERIFICATION_INPUT_FIELDS);
  return Object.freeze({
    ...prepareScopedTransitionInput({
      projectContext: requireInputField(input, "projectContext"),
      confirmationCodeId: requireInputField(input, "confirmationCodeId"),
      expectedVersion: requireInputField(input, "expectedVersion"),
    }),
    canonicalEmail: parseContract(() =>
      parseConfirmationCodeEmail(
        requireInputField(input, "canonicalEmail"),
      ),
    ),
    userId: parseContract(() =>
      parseConfirmationCodeUserId(requireInputField(input, "userId")),
    ),
    generation: parseContract(() =>
      parseConfirmationCodeGeneration(requireInputField(input, "generation")),
    ),
    materialDigest: parseContract(() =>
      parseConfirmationCodeDigest(
        requireInputField(input, "materialDigest"),
      ),
    ),
    hmacEnvironment: parseContract(() =>
      parseConfirmationCodeHmacEnvironment(
        requireInputField(input, "hmacEnvironment"),
      ),
    ),
  });
}

function readClock(now: () => Date): Date {
  try {
    return parsePersisted(() => parseConfirmationCodeTimestamp(now(), "issuedAt"));
  } catch (error: unknown) {
    if (error instanceof ConfirmationCodeRepositoryError) {
      throw new ConfirmationCodeRepositoryError(
        CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
    throw new ConfirmationCodeRepositoryError(
      CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
    );
  }
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function parsePersistedDate(
  value: unknown,
  field: "issuedAt" | "expiresAt" | "consumedAt",
): Date {
  return parsePersisted(() => parseConfirmationCodeTimestamp(value, field));
}

function parseNullablePersistedDate(value: unknown): Date | null {
  return value === null ? null : parsePersistedDate(value, "consumedAt");
}

function isConstantTimeDigestEqual(left: string, right: string): boolean {
  if (!isConfirmationCodeDigest(left) || !isConfirmationCodeDigest(right)) {
    return false;
  }
  return timingSafeEqual(Buffer.from(left, "ascii"), Buffer.from(right, "ascii"));
}

function toConfirmationCodeRecord(
  row: PrismaConfirmationCode,
  expectedProjectId?: string,
  expectedEnvironment?: string,
): ConfirmationCodeRecord {
  if (
    !isSafeOpaqueIdentifier(row.confirmationCodeId) ||
    !isSafeOpaqueIdentifier(row.projectId) ||
    (expectedProjectId !== undefined && row.projectId !== expectedProjectId) ||
    !isSafeOpaqueIdentifier(row.inviteId) ||
    !isSafeOpaqueIdentifier(row.userId)
  ) {
    return failInvariant();
  }

  const canonicalEmail = parsePersisted(() =>
    parseConfirmationCodeEmail(row.canonicalEmail),
  );
  if (canonicalEmail !== row.canonicalEmail) {
    return failInvariant();
  }

  const generation = parsePersisted(() =>
    parseConfirmationCodeGeneration(row.generation),
  );
  const materialDigest = parsePersisted(() =>
    parseConfirmationCodeDigest(row.materialDigest),
  );
  const hmacEnvironment = parsePersisted(() =>
    parseConfirmationCodeHmacEnvironment(row.hmacEnvironment),
  );
  if (
    expectedEnvironment !== undefined &&
    hmacEnvironment !== expectedEnvironment
  ) {
    return failInvariant();
  }
  const hmacPurpose = parsePersisted(() =>
    parseConfirmationCodeHmacPurpose(row.hmacPurpose),
  );
  const digestVersion = parsePersisted(() =>
    parseConfirmationCodeDigestVersion(row.digestVersion),
  );
  const restoreGeneration = parsePersisted(() =>
    parseConfirmationCodeRestoreGeneration(row.restoreGeneration),
  );
  const status = parsePersisted(() => parseConfirmationCodeStatus(row.status));
  const attemptCount = parsePersisted(() =>
    parseConfirmationCodeAttemptCount(row.attemptCount),
  );
  const issuedAt = parsePersistedDate(row.issuedAt, "issuedAt");
  const expiresAt = parsePersistedDate(row.expiresAt, "expiresAt");
  if (!isConfirmationCodeLifetimeValid(issuedAt, expiresAt)) {
    return failInvariant();
  }

  const consumedAt = parseNullablePersistedDate(row.consumedAt);
  if ((status === "CONSUMED") !== (consumedAt !== null)) {
    return failInvariant();
  }
  if (status === "PENDING" && attemptCount >= CONFIRMATION_CODE_MAX_ATTEMPTS) {
    return failInvariant();
  }
  if (status === "EXHAUSTED" && attemptCount !== CONFIRMATION_CODE_MAX_ATTEMPTS) {
    return failInvariant();
  }
  if (status === "CONSUMED" && attemptCount < 1) {
    return failInvariant();
  }

  const version = parsePersisted(() => parseConfirmationCodeVersion(row.version));
  const createdAt = parsePersistedDate(row.createdAt, "issuedAt");
  const updatedAt = parsePersistedDate(row.updatedAt, "issuedAt");

  return Object.freeze({
    confirmationCodeId: row.confirmationCodeId,
    projectId: row.projectId,
    inviteId: row.inviteId,
    canonicalEmail,
    userId: row.userId,
    generation,
    materialDigest,
    hmacEnvironment,
    hmacPurpose,
    digestVersion,
    restoreGeneration,
    status,
    attemptCount,
    issuedAt: cloneDate(issuedAt),
    expiresAt: cloneDate(expiresAt),
    consumedAt: consumedAt === null ? null : cloneDate(consumedAt),
    version,
    createdAt: cloneDate(createdAt),
    updatedAt: cloneDate(updatedAt),
  });
}

function toCreateData(input: Readonly<{
  confirmationCodeId: string;
  projectId: string;
  inviteId: string;
  canonicalEmail: string;
  userId: string;
  generation: number;
  materialDigest: string;
  hmacEnvironment: string;
  restoreGeneration: bigint;
  issuedAt: Date;
  expiresAt: Date;
}>): Prisma.ConfirmationCodeUncheckedCreateInput {
  return {
    confirmationCodeId: input.confirmationCodeId,
    projectId: input.projectId,
    inviteId: input.inviteId,
    canonicalEmail: input.canonicalEmail,
    userId: input.userId,
    generation: input.generation,
    materialDigest: input.materialDigest,
    hmacEnvironment: input.hmacEnvironment,
    hmacPurpose: CONFIRMATION_CODE_HMAC_PURPOSE,
    digestVersion: CONFIRMATION_CODE_DIGEST_VERSION,
    restoreGeneration: input.restoreGeneration,
    status: "PENDING",
    attemptCount: 0,
    issuedAt: cloneDate(input.issuedAt),
    expiresAt: cloneDate(input.expiresAt),
    consumedAt: null,
    version: 0,
  };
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

function idWhere(projectId: string, confirmationCodeId: string): {
  projectId_confirmationCodeId: {
    projectId: string;
    confirmationCodeId: string;
  };
} {
  return {
    projectId_confirmationCodeId: { projectId, confirmationCodeId },
  };
}

function generationWhere(projectId: string, inviteId: string, generation: number): {
  projectId_inviteId_generation: {
    projectId: string;
    inviteId: string;
    generation: number;
  };
} {
  return {
    projectId_inviteId_generation: { projectId, inviteId, generation },
  };
}

function matchesVerification(
  record: ConfirmationCodeRecord,
  input: PreparedVerification,
): boolean {
  return (
    record.projectId === input.projectId &&
    record.confirmationCodeId === input.confirmationCodeId &&
    record.canonicalEmail === input.canonicalEmail &&
    record.userId === input.userId &&
    record.generation === input.generation &&
    record.hmacEnvironment === input.hmacEnvironment &&
    isConstantTimeDigestEqual(record.materialDigest, input.materialDigest)
  );
}

/** Prisma-backed hash-only Confirmation Code persistence. */
export class PrismaConfirmationCodeRepository
  implements ConfirmationCodeRepositoryPort
{
  private readonly now: () => Date;
  private readonly expectedEnvironment: string | undefined;
  private readonly runInTransaction: ConfirmationCodeTransactionRunner;

  constructor(
    private readonly client: PrismaClient | Prisma.TransactionClient,
    options: ConfirmationCodeRepositoryOptions = {},
    transactionRunner?: ConfirmationCodeTransactionRunner,
  ) {
    if (
      typeof options !== "object" ||
      options === null ||
      Array.isArray(options) ||
      (options.now !== undefined && typeof options.now !== "function")
    ) {
      throw new ConfirmationCodeRepositoryError(
        CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE,
      );
    }
    this.now = options.now ?? (() => new Date());
    this.expectedEnvironment =
      options.environment === undefined
        ? undefined
        : parseContract(() =>
            parseConfirmationCodeHmacEnvironment(options.environment),
          );

    if (transactionRunner !== undefined) {
      if (typeof transactionRunner !== "function") {
        throw new ConfirmationCodeRepositoryError(
          CONFIRMATION_CODE_REPOSITORY_INPUT_INVALID_CODE,
        );
      }
      this.runInTransaction = transactionRunner;
    } else {
      if (!("$transaction" in client)) {
        throw new ConfirmationCodeRepositoryError(
          CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
        );
      }
      this.runInTransaction = <T>(
        operation: ConfirmationCodeTransactionOperation<T>,
        transactionOptions?: Readonly<{
          isolationLevel?: Prisma.TransactionIsolationLevel;
        }>,
      ): Promise<T> =>
        client.$transaction(
          (transaction: Prisma.TransactionClient) => operation(transaction),
          transactionOptions,
        );
    }
  }

  async issue(input: ConfirmationCodeIssueInput): Promise<ConfirmationCodeRecord> {
    const prepared = prepareIssueInput(input);
    if (
      this.expectedEnvironment !== undefined &&
      prepared.hmacEnvironment !== this.expectedEnvironment
    ) {
      return failInput("hmacEnvironment");
    }

    const issuedAt = readClock(this.now);
    const expiresAt = new Date(issuedAt.getTime() + CONFIRMATION_CODE_TTL_MS);
    if (!Number.isFinite(expiresAt.getTime())) {
      return failInput("expiresAt");
    }

    try {
      const row = await this.client.confirmationCode.create({
        data: toCreateData({
          confirmationCodeId: randomUUID(),
          projectId: prepared.projectId,
          inviteId: prepared.inviteId,
          canonicalEmail: prepared.canonicalEmail,
          userId: prepared.userId,
          generation: prepared.generation,
          materialDigest: prepared.materialDigest,
          hmacEnvironment: prepared.hmacEnvironment,
          restoreGeneration: prepared.restoreGeneration,
          issuedAt,
          expiresAt,
        }),
      });
      return toConfirmationCodeRecord(
        row,
        prepared.projectId,
        this.expectedEnvironment,
      );
    } catch (error: unknown) {
      if (error instanceof ConfirmationCodeRepositoryError) {
        throw error;
      }
      throw new ConfirmationCodeRepositoryError(
        CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
  }

  async create(input: ConfirmationCodeIssueInput): Promise<ConfirmationCodeRecord> {
    return this.issue(input);
  }

  /**
   * Compose lifecycle mutations without allowing the old generation to be
   * committed if a replacement generation cannot be issued.
   */
  async withTransaction<T>(
    operation: (
      repository: ConfirmationCodeRepositoryPort,
    ) => Promise<T>,
  ): Promise<T> {
    if (typeof operation !== "function") {
      return failInput();
    }

    return this.runInTransaction(
      async (transaction: Prisma.TransactionClient) => {
        const transactionRepository = new PrismaConfirmationCodeRepository(
          transaction,
          {
            now: this.now,
            environment: this.expectedEnvironment,
          },
          async <T>(
            nestedOperation: ConfirmationCodeTransactionOperation<T>,
          ): Promise<T> => nestedOperation(transaction),
        );
        return operation(transactionRepository);
      },
      SERIALIZABLE_TRANSACTION_OPTIONS,
    );
  }

  async read(input: ConfirmationCodeReadInput): Promise<ConfirmationCodeRecord | null> {
    const prepared = prepareReadInput(input);
    try {
      const row = await this.client.confirmationCode.findUnique({
        where: idWhere(prepared.projectId, prepared.confirmationCodeId),
      });
      return row === null
        ? null
        : toConfirmationCodeRecord(
            row,
            prepared.projectId,
            this.expectedEnvironment,
          );
    } catch (error: unknown) {
      if (error instanceof ConfirmationCodeRepositoryError) {
        throw error;
      }
      throw new ConfirmationCodeRepositoryError(
        CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
  }

  async findByGeneration(
    input: ConfirmationCodeGenerationReadInput,
  ): Promise<ConfirmationCodeRecord | null> {
    const prepared = prepareGenerationReadInput(input);
    try {
      const row = await this.client.confirmationCode.findUnique({
        where: generationWhere(
          prepared.projectId,
          prepared.inviteId,
          prepared.generation,
        ),
      });
      return row === null
        ? null
        : toConfirmationCodeRecord(
            row,
            prepared.projectId,
            this.expectedEnvironment,
          );
    } catch (error: unknown) {
      if (error instanceof ConfirmationCodeRepositoryError) {
        throw error;
      }
      throw new ConfirmationCodeRepositoryError(
        CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
  }

  async findLatest(input: Readonly<{
    projectContext: unknown;
    inviteId: unknown;
  }>): Promise<ConfirmationCodeRecord | null> {
    const prepared = prepareLatestReadInput(input);
    try {
      const row = await this.client.confirmationCode.findFirst({
        where: {
          projectId: prepared.projectId,
          inviteId: prepared.inviteId,
        },
        orderBy: [
          { generation: "desc" },
          { issuedAt: "desc" },
        ],
      });
      return row === null
        ? null
        : toConfirmationCodeRecord(
            row,
            prepared.projectId,
            this.expectedEnvironment,
          );
    } catch (error: unknown) {
      if (error instanceof ConfirmationCodeRepositoryError) {
        throw error;
      }
      throw new ConfirmationCodeRepositoryError(
        CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
  }

  async findByDigest(
    input: ConfirmationCodeDigestLookupInput,
  ): Promise<ConfirmationCodeRecord | null> {
    const prepared = prepareDigestLookupInput(input);
    if (
      this.expectedEnvironment !== undefined &&
      prepared.hmacEnvironment !== this.expectedEnvironment
    ) {
      return null;
    }

    try {
      const row = await this.client.confirmationCode.findFirst({
        where: {
          projectId: prepared.projectId,
          inviteId: prepared.inviteId,
          canonicalEmail: prepared.canonicalEmail,
          userId: prepared.userId,
          generation: prepared.generation,
          materialDigest: prepared.materialDigest,
          hmacEnvironment: prepared.hmacEnvironment,
          hmacPurpose: CONFIRMATION_CODE_HMAC_PURPOSE,
          digestVersion: CONFIRMATION_CODE_DIGEST_VERSION,
        },
      });
      if (row === null) {
        return null;
      }
      const record = toConfirmationCodeRecord(
        row,
        prepared.projectId,
        this.expectedEnvironment,
      );
      return matchesDigestLookup(record, prepared) ? record : null;
    } catch (error: unknown) {
      if (error instanceof ConfirmationCodeRepositoryError) {
        throw error;
      }
      throw new ConfirmationCodeRepositoryError(
        CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
  }

  async consume(
    input: ConfirmationCodeVerificationInput,
  ): Promise<ConfirmationCodeRecord | null> {
    return this.mutateVerification(
      prepareVerificationInput(input),
      "CONSUMED",
    );
  }

  async recordFailedAttempt(
    input: ConfirmationCodeVerificationInput,
  ): Promise<ConfirmationCodeRecord | null> {
    return this.mutateVerification(
      prepareVerificationInput(input),
      "FAILED_ATTEMPT",
    );
  }

  async revoke(
    input: ConfirmationCodeScopedTransitionInput,
  ): Promise<ConfirmationCodeRecord | null> {
    return this.transition(
      prepareScopedTransitionInput(input),
      "REVOKED",
    );
  }

  async expire(
    input: ConfirmationCodeScopedTransitionInput,
  ): Promise<ConfirmationCodeRecord | null> {
    return this.transition(
      prepareScopedTransitionInput(input),
      "EXPIRED",
    );
  }

  private async transition(
    prepared: PreparedScopedTransition,
    target: ConfirmationCodeStatus,
  ): Promise<ConfirmationCodeRecord | null> {
    if (target === "PENDING") {
      return failInvariant();
    }
    const now = readClock(this.now);

    try {
      return await this.runInTransaction(
        async (transaction: Prisma.TransactionClient) => {
          const row = await transaction.confirmationCode.findUnique({
            where: idWhere(prepared.projectId, prepared.confirmationCodeId),
          });
          if (row === null) {
            return null;
          }

          const record = toConfirmationCodeRecord(
            row,
            prepared.projectId,
            this.expectedEnvironment,
          );
          if (!canTransitionConfirmationCodeStatus(record.status, target)) {
            return null;
          }

          const updated = await transaction.confirmationCode.updateMany({
            where: {
              projectId: prepared.projectId,
              confirmationCodeId: prepared.confirmationCodeId,
              status: "PENDING",
              version: prepared.expectedVersion,
              ...(target === "EXPIRED"
                ? { expiresAt: { lte: now } }
                : {}),
            },
            data: {
              status: target,
              version: { increment: 1 },
              updatedAt: cloneDate(now),
            },
          });
          if (updated.count === 0) {
            return null;
          }
          if (updated.count !== 1) {
            return failInvariant();
          }

          const updatedRow = await transaction.confirmationCode.findUnique({
            where: idWhere(prepared.projectId, prepared.confirmationCodeId),
          });
          if (updatedRow === null) {
            return failInvariant();
          }
          return toConfirmationCodeRecord(
            updatedRow,
            prepared.projectId,
            this.expectedEnvironment,
          );
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      if (isSerializableTransactionConflict(error)) {
        return null;
      }
      if (error instanceof ConfirmationCodeRepositoryError) {
        throw error;
      }
      throw new ConfirmationCodeRepositoryError(
        CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
  }

  private async mutateVerification(
    prepared: PreparedVerification,
    operation: "CONSUMED" | "FAILED_ATTEMPT",
  ): Promise<ConfirmationCodeRecord | null> {
    const now = readClock(this.now);

    try {
      return await this.runInTransaction(
        async (transaction: Prisma.TransactionClient) => {
          const row = await transaction.confirmationCode.findUnique({
            where: idWhere(prepared.projectId, prepared.confirmationCodeId),
          });
          if (row === null) {
            return null;
          }

          const record = toConfirmationCodeRecord(
            row,
            prepared.projectId,
            this.expectedEnvironment,
          );
          if (
            !matchesVerification(record, prepared) ||
            !isConfirmationCodeUsableAt(record, now)
          ) {
            return null;
          }

          const nextAttemptCount = record.attemptCount + 1;
          const updated = await transaction.confirmationCode.updateMany({
            where: {
              projectId: prepared.projectId,
              confirmationCodeId: prepared.confirmationCodeId,
              status: "PENDING",
              version: prepared.expectedVersion,
              attemptCount: record.attemptCount,
              materialDigest: record.materialDigest,
              canonicalEmail: record.canonicalEmail,
              userId: record.userId,
              generation: record.generation,
              hmacEnvironment: record.hmacEnvironment,
              hmacPurpose: CONFIRMATION_CODE_HMAC_PURPOSE,
              digestVersion: CONFIRMATION_CODE_DIGEST_VERSION,
              expiresAt: { gt: now },
              ...(operation === "CONSUMED"
                ? { attemptCount: { lt: CONFIRMATION_CODE_MAX_ATTEMPTS } }
                : {}),
            },
            data:
              operation === "CONSUMED"
                ? {
                    status: "CONSUMED",
                    attemptCount: { increment: 1 },
                    consumedAt: cloneDate(now),
                    version: { increment: 1 },
                    updatedAt: cloneDate(now),
                  }
                : {
                    status:
                      nextAttemptCount >= CONFIRMATION_CODE_MAX_ATTEMPTS
                        ? "EXHAUSTED"
                        : "PENDING",
                    attemptCount: { increment: 1 },
                    version: { increment: 1 },
                    updatedAt: cloneDate(now),
                  },
          });
          if (updated.count === 0) {
            return null;
          }
          if (updated.count !== 1) {
            return failInvariant();
          }

          const updatedRow = await transaction.confirmationCode.findUnique({
            where: idWhere(prepared.projectId, prepared.confirmationCodeId),
          });
          if (updatedRow === null) {
            return failInvariant();
          }
          return toConfirmationCodeRecord(
            updatedRow,
            prepared.projectId,
            this.expectedEnvironment,
          );
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      if (isSerializableTransactionConflict(error)) {
        return null;
      }
      if (error instanceof ConfirmationCodeRepositoryError) {
        throw error;
      }
      throw new ConfirmationCodeRepositoryError(
        CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
  }
}

function matchesDigestLookup(
  record: ConfirmationCodeRecord,
  input: PreparedDigestLookup,
): boolean {
  return (
    record.projectId === input.projectId &&
    record.inviteId === input.inviteId &&
    record.canonicalEmail === input.canonicalEmail &&
    record.userId === input.userId &&
    record.generation === input.generation &&
    record.hmacEnvironment === input.hmacEnvironment &&
    isConstantTimeDigestEqual(record.materialDigest, input.materialDigest)
  );
}

export function createConfirmationCodeRepository(
  client: PrismaClient,
  options: ConfirmationCodeRepositoryOptions = {},
): PrismaConfirmationCodeRepository {
  return new PrismaConfirmationCodeRepository(client, options);
}

/** Bind all mutations to a caller-owned Prisma transaction. */
export function createTransactionBoundConfirmationCodeRepository(
  transaction: Prisma.TransactionClient,
  options: ConfirmationCodeRepositoryOptions = {},
): PrismaConfirmationCodeRepository {
  const runInTransaction: ConfirmationCodeTransactionRunner = async <T>(
    operation: ConfirmationCodeTransactionOperation<T>,
  ): Promise<T> => operation(transaction);

  return new PrismaConfirmationCodeRepository(
    transaction,
    options,
    runInTransaction,
  );
}
