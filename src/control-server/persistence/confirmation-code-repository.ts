import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";

import {
  canTransitionConfirmationCodeStatus,
  CONFIRMATION_CODE_DIGEST_VERSION,
  CONFIRMATION_CODE_HMAC_PURPOSE,
  CONFIRMATION_CODE_MAX_ATTEMPTS,
  CONFIRMATION_CODE_TTL_MS,
  isConfirmationCodeUsableAt,
  type ConfirmationCodeDigestLookupInput,
  type ConfirmationCodeGenerationReadInput,
  type ConfirmationCodeIssueInput,
  type ConfirmationCodeRecord,
  type ConfirmationCodeReadInput,
  type ConfirmationCodeScopedTransitionInput,
  type ConfirmationCodeStatus,
  type ConfirmationCodeVerificationInput,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import {
  createConfirmationCodeRepositoryInputParser,
  type PreparedScopedTransition,
  type PreparedVerification,
} from "./confirmation-code-repository-input.js";
import { createConfirmationCodeRepositoryMapping } from "./confirmation-code-repository-mapping.js";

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

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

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

function failStoreUnavailable(): never {
  throw new ConfirmationCodeRepositoryError(
    CONFIRMATION_CODE_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
}

const repositoryInput = createConfirmationCodeRepositoryInputParser({
  input: failInput,
  scope: failScope,
  isRepositoryError: (
    error: unknown,
  ): error is ConfirmationCodeRepositoryError =>
    error instanceof ConfirmationCodeRepositoryError,
});

const repositoryMapping = createConfirmationCodeRepositoryMapping({
  invariant: failInvariant,
  storeUnavailable: failStoreUnavailable,
});

const {
  parseEnvironment,
  prepareIssueInput,
  prepareReadInput,
  prepareGenerationReadInput,
  prepareLatestReadInput,
  prepareDigestLookupInput,
  prepareScopedTransitionInput,
  prepareVerificationInput,
} = repositoryInput;

const {
  readClock,
  toConfirmationCodeRecord,
  toCreateData,
  idWhere,
  generationWhere,
  matchesVerification,
  matchesDigestLookup,
  isSerializableTransactionConflict,
} = repositoryMapping;

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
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
        : parseEnvironment(options.environment);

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
