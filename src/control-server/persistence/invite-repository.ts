import { randomUUID, timingSafeEqual } from "node:crypto";
import type { Invite as PrismaInvite, Prisma, PrismaClient } from "@prisma/client";

import {
  canTransitionInviteStatus,
  INVITE_TTL_MS,
  isInviteAcceptableAt,
  isInviteLifetimeValid,
  isInviteTokenHash,
  normalizeInviteRecipientEmail,
  parseInviteExpectedVersion,
  parseInviteId,
  parseInviteIssuerUserId,
  parseInviteRole,
  parseInviteStatus,
  parseInviteTokenHash,
  parseInviteVersion,
  type InviteIssueInput,
  type InviteRecord,
  type InviteReadInput,
  type InviteScopedTransitionInput,
  type InviteStatus,
  type InviteTokenHashReadInput,
  type InviteTokenTransitionInput,
} from "@/src/control-server/invite/invite-contract.js";
import { projectScopeWhere } from "@/src/control-server/persistence/project-context.js";

export const INVITE_REPOSITORY_INPUT_INVALID_CODE =
  "INVITE_REPOSITORY_INPUT_INVALID" as const;
export const INVITE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE =
  "INVITE_REPOSITORY_PROJECT_SCOPE_VIOLATION" as const;
export const INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE =
  "INVITE_REPOSITORY_STORE_UNAVAILABLE" as const;
export const INVITE_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "INVITE_REPOSITORY_INVARIANT_VIOLATION" as const;

export type InviteRepositoryErrorCode =
  | typeof INVITE_REPOSITORY_INPUT_INVALID_CODE
  | typeof INVITE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE
  | typeof INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE
  | typeof INVITE_REPOSITORY_INVARIANT_VIOLATION_CODE;

export type InviteRepositoryField =
  | "projectContext"
  | "inviteId"
  | "recipientEmail"
  | "issuedByUserId"
  | "roleKey"
  | "tokenHash"
  | "status"
  | "issuedAt"
  | "expiresAt"
  | "version"
  | "expectedVersion";

const ERROR_MESSAGES: Readonly<
  Record<InviteRepositoryErrorCode, string>
> = {
  [INVITE_REPOSITORY_INPUT_INVALID_CODE]: "Invalid Invite repository input.",
  [INVITE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE]:
    "Invite project scope rejected.",
  [INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE]:
    "Invite repository is unavailable.",
  [INVITE_REPOSITORY_INVARIANT_VIOLATION_CODE]:
    "Invite persistence invariant violated.",
};

export class InviteRepositoryError extends Error {
  constructor(
    readonly code: InviteRepositoryErrorCode,
    readonly field?: InviteRepositoryField,
  ) {
    const message =
      code === INVITE_REPOSITORY_INPUT_INVALID_CODE && field !== undefined
        ? `Invalid Invite repository input field: ${field}`
        : ERROR_MESSAGES[code];
    super(message);
    this.name = "InviteRepositoryError";
  }
}

export type InviteRepositoryOptions = Readonly<{
  now?: () => Date;
}>;

export interface InviteRepositoryPort {
  issue(input: InviteIssueInput): Promise<InviteRecord>;
  create(input: InviteIssueInput): Promise<InviteRecord>;
  read(input: InviteReadInput): Promise<InviteRecord | null>;
  findByTokenHash(
    input: InviteTokenHashReadInput,
  ): Promise<InviteRecord | null>;
  accept(input: InviteTokenTransitionInput): Promise<InviteRecord | null>;
  decline(input: InviteTokenTransitionInput): Promise<InviteRecord | null>;
  revoke(input: InviteScopedTransitionInput): Promise<InviteRecord | null>;
  expire(input: InviteScopedTransitionInput): Promise<InviteRecord | null>;
}

type InviteTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

type InviteTransactionRunner = <T>(
  operation: InviteTransactionOperation<T>,
  options?: Readonly<{
    isolationLevel?: Prisma.TransactionIsolationLevel;
  }>,
) => Promise<T>;

const SERIALIZABLE_TRANSACTION_OPTIONS = {
  isolationLevel: "Serializable" as Prisma.TransactionIsolationLevel,
};

const ISSUE_INPUT_FIELDS = [
  "projectContext",
  "issuedByUserId",
  "recipientEmail",
  "roleKey",
  "tokenHash",
] as const;

const READ_INPUT_FIELDS = ["projectContext", "inviteId"] as const;
const TOKEN_HASH_READ_INPUT_FIELDS = ["tokenHash"] as const;
const SCOPED_TRANSITION_INPUT_FIELDS = [
  "projectContext",
  "inviteId",
  "expectedVersion",
] as const;
const TOKEN_TRANSITION_INPUT_FIELDS = [
  "projectContext",
  "inviteId",
  "expectedVersion",
  "tokenHash",
] as const;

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

function failInput(field?: InviteRepositoryField): never {
  throw new InviteRepositoryError(
    INVITE_REPOSITORY_INPUT_INVALID_CODE,
    field,
  );
}

function failScope(): never {
  throw new InviteRepositoryError(
    INVITE_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  );
}

function failInvariant(): never {
  throw new InviteRepositoryError(
    INVITE_REPOSITORY_INVARIANT_VIOLATION_CODE,
  );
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
      return failInput(field as InviteRepositoryField);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(field as InviteRepositoryField);
    }
  }

  return value;
}

function requireInputField(
  input: Record<string, unknown>,
  field: InviteRepositoryField,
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
    if (error instanceof InviteRepositoryError) {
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
      field !== undefined
        ? (field as InviteRepositoryField)
        : undefined,
    );
  }
}

function parsePersistedContract<T>(operation: () => T): T {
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

type PreparedIssue = Readonly<{
  projectId: string;
  issuedByUserId: string;
  recipientEmail: string;
  roleKey: ReturnType<typeof parseInviteRole>;
  tokenHash: string;
}>;

function prepareIssueInput(value: unknown): PreparedIssue {
  const input = readInput(value, ISSUE_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      requireInputField(input, "projectContext"),
    ),
    issuedByUserId: parseContract(() =>
      parseInviteIssuerUserId(requireInputField(input, "issuedByUserId")),
    ),
    recipientEmail: parseContract(() =>
      normalizeInviteRecipientEmail(
        requireInputField(input, "recipientEmail"),
      ),
    ),
    roleKey: parseContract(() =>
      parseInviteRole(requireInputField(input, "roleKey")),
    ),
    tokenHash: parseContract(() =>
      parseInviteTokenHash(requireInputField(input, "tokenHash")),
    ),
  });
}

type PreparedRead = Readonly<{
  projectId: string;
  inviteId: string;
}>;

function prepareReadInput(value: unknown): PreparedRead {
  const input = readInput(value, READ_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      requireInputField(input, "projectContext"),
    ),
    inviteId: parseContract(() =>
      parseInviteId(requireInputField(input, "inviteId")),
    ),
  });
}

type PreparedTokenHashRead = Readonly<{
  tokenHash: string;
}>;

function prepareTokenHashReadInput(value: unknown): PreparedTokenHashRead {
  const input = readInput(value, TOKEN_HASH_READ_INPUT_FIELDS);
  return Object.freeze({
    tokenHash: parseContract(() =>
      parseInviteTokenHash(requireInputField(input, "tokenHash")),
    ),
  });
}

type PreparedScopedTransition = Readonly<{
  projectId: string;
  inviteId: string;
  expectedVersion: number;
}>;

function prepareScopedTransitionInput(
  value: unknown,
): PreparedScopedTransition {
  const input = readInput(value, SCOPED_TRANSITION_INPUT_FIELDS);
  return Object.freeze({
    projectId: projectIdFromContext(
      requireInputField(input, "projectContext"),
    ),
    inviteId: parseContract(() =>
      parseInviteId(requireInputField(input, "inviteId")),
    ),
    expectedVersion: parseContract(() =>
      parseInviteExpectedVersion(
        requireInputField(input, "expectedVersion"),
      ),
    ),
  });
}

type PreparedTokenTransition = PreparedScopedTransition &
  Readonly<{
    tokenHash: string;
  }>;

function prepareTokenTransitionInput(
  value: unknown,
): PreparedTokenTransition {
  const input = readInput(value, TOKEN_TRANSITION_INPUT_FIELDS);
  return Object.freeze({
    ...prepareScopedTransitionInput({
      projectContext: requireInputField(input, "projectContext"),
      inviteId: requireInputField(input, "inviteId"),
      expectedVersion: requireInputField(input, "expectedVersion"),
    }),
    tokenHash: parseContract(() =>
      parseInviteTokenHash(requireInputField(input, "tokenHash")),
    ),
  });
}

function readClock(now: () => Date): Date {
  let value: Date;
  try {
    value = now();
  } catch {
    throw new InviteRepositoryError(
      INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE,
    );
  }

  if (!(value instanceof Date)) {
    throw new InviteRepositoryError(
      INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE,
    );
  }

  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    throw new InviteRepositoryError(
      INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE,
    );
  }
  if (!Number.isFinite(timestamp)) {
    throw new InviteRepositoryError(
      INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE,
    );
  }
  return new Date(timestamp);
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function parsePersistedDate(value: unknown): Date {
  if (!(value instanceof Date)) {
    return failInvariant();
  }

  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failInvariant();
  }
  if (!Number.isFinite(timestamp)) {
    return failInvariant();
  }
  return new Date(timestamp);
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

function isConstantTimeHashEqual(left: string, right: string): boolean {
  if (!isInviteTokenHash(left) || !isInviteTokenHash(right)) {
    return false;
  }
  const leftBytes = Buffer.from(left, "utf8");
  const rightBytes = Buffer.from(right, "utf8");
  return (
    leftBytes.length === rightBytes.length &&
    timingSafeEqual(leftBytes, rightBytes)
  );
}

function toInviteRecord(
  row: PrismaInvite,
  expectedProjectId?: string,
): InviteRecord {
  if (
    !isSafeOpaqueIdentifier(row.inviteId) ||
    !isSafeOpaqueIdentifier(row.projectId) ||
    (expectedProjectId !== undefined && row.projectId !== expectedProjectId)
  ) {
    return failInvariant();
  }

  const recipientEmail = parsePersistedContract(() =>
    normalizeInviteRecipientEmail(row.recipientEmail),
  );
  if (recipientEmail !== row.recipientEmail) {
    return failInvariant();
  }

  const roleKey = parsePersistedContract(() => parseInviteRole(row.roleKey));
  if (!isSafeOpaqueIdentifier(row.issuedByUserId)) {
    return failInvariant();
  }
  const tokenHash = parsePersistedContract(() =>
    parseInviteTokenHash(row.tokenHash),
  );
  const status = parsePersistedContract(() => parseInviteStatus(row.status));
  const issuedAt = parsePersistedDate(row.issuedAt);
  const expiresAt = parsePersistedDate(row.expiresAt);
  if (!isInviteLifetimeValid(issuedAt, expiresAt)) {
    return failInvariant();
  }

  const version = parsePersistedContract(() => parseInviteVersion(row.version));
  const createdAt = parsePersistedDate(row.createdAt);
  const updatedAt = parsePersistedDate(row.updatedAt);

  return Object.freeze({
    inviteId: row.inviteId,
    projectId: row.projectId,
    recipientEmail,
    roleKey,
    issuedByUserId: row.issuedByUserId,
    tokenHash,
    status,
    issuedAt: cloneDate(issuedAt),
    expiresAt: cloneDate(expiresAt),
    version,
    createdAt: cloneDate(createdAt),
    updatedAt: cloneDate(updatedAt),
  });
}

function toCreateData(input: Readonly<{
  inviteId: string;
  projectId: string;
  recipientEmail: string;
  roleKey: ReturnType<typeof parseInviteRole>;
  issuedByUserId: string;
  tokenHash: string;
  issuedAt: Date;
  expiresAt: Date;
}>): Prisma.InviteUncheckedCreateInput {
  return {
    inviteId: input.inviteId,
    projectId: input.projectId,
    recipientEmail: input.recipientEmail,
    roleKey: input.roleKey,
    issuedByUserId: input.issuedByUserId,
    tokenHash: input.tokenHash,
    status: "PENDING",
    issuedAt: cloneDate(input.issuedAt),
    expiresAt: cloneDate(input.expiresAt),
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

function compositeWhere(projectId: string, inviteId: string): {
  projectId_inviteId: { projectId: string; inviteId: string };
} {
  return { projectId_inviteId: { projectId, inviteId } };
}

/**
 * Prisma-backed Invite persistence. Token material is intentionally absent:
 * callers must hash it before crossing this boundary.
 */
export class PrismaInviteRepository implements InviteRepositoryPort {
  private readonly now: () => Date;
  private readonly runInTransaction: InviteTransactionRunner;

  constructor(
    private readonly client: PrismaClient | Prisma.TransactionClient,
    options: InviteRepositoryOptions = {},
    transactionRunner?: InviteTransactionRunner,
  ) {
    if (
      typeof options !== "object" ||
      options === null ||
      Array.isArray(options) ||
      (options.now !== undefined && typeof options.now !== "function")
    ) {
      throw new InviteRepositoryError(
        INVITE_REPOSITORY_INPUT_INVALID_CODE,
      );
    }
    this.now = options.now ?? (() => new Date());
    if (transactionRunner !== undefined) {
      this.runInTransaction = transactionRunner;
    } else {
      if (!("$transaction" in client)) {
        throw new InviteRepositoryError(
          INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE,
        );
      }
      this.runInTransaction = <T>(
        operation: InviteTransactionOperation<T>,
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

  async issue(input: InviteIssueInput): Promise<InviteRecord> {
    const prepared = prepareIssueInput(input);
    const issuedAt = readClock(this.now);
    const expiresAt = new Date(issuedAt.getTime() + INVITE_TTL_MS);
    if (!Number.isFinite(expiresAt.getTime())) {
      throw new InviteRepositoryError(
        INVITE_REPOSITORY_INPUT_INVALID_CODE,
      );
    }

    try {
      const row = await this.client.invite.create({
        data: toCreateData({
          inviteId: randomUUID(),
          projectId: prepared.projectId,
          recipientEmail: prepared.recipientEmail,
          roleKey: prepared.roleKey,
          issuedByUserId: prepared.issuedByUserId,
          tokenHash: prepared.tokenHash,
          issuedAt,
          expiresAt,
        }),
      });
      return toInviteRecord(row, prepared.projectId);
    } catch (error: unknown) {
      if (error instanceof InviteRepositoryError) {
        throw error;
      }
      throw new InviteRepositoryError(
        INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
  }

  async create(input: InviteIssueInput): Promise<InviteRecord> {
    return this.issue(input);
  }

  async read(input: InviteReadInput): Promise<InviteRecord | null> {
    const prepared = prepareReadInput(input);
    let row: PrismaInvite | null;
    try {
      row = await this.client.invite.findUnique({
        where: compositeWhere(prepared.projectId, prepared.inviteId),
      });
    } catch {
      throw new InviteRepositoryError(
        INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
    return row === null ? null : toInviteRecord(row, prepared.projectId);
  }

  async findByTokenHash(
    input: InviteTokenHashReadInput,
  ): Promise<InviteRecord | null> {
    const prepared = prepareTokenHashReadInput(input);
    let row: PrismaInvite | null;
    try {
      row = await this.client.invite.findUnique({
        where: { tokenHash: prepared.tokenHash },
      });
    } catch {
      throw new InviteRepositoryError(
        INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
    if (row === null) {
      return null;
    }
    const record = toInviteRecord(row);
    return isConstantTimeHashEqual(record.tokenHash, prepared.tokenHash)
      ? record
      : null;
  }

  async accept(input: InviteTokenTransitionInput): Promise<InviteRecord | null> {
    return this.transition(
      prepareTokenTransitionInput(input),
      "ACCEPTED",
    );
  }

  async decline(input: InviteTokenTransitionInput): Promise<InviteRecord | null> {
    return this.transition(
      prepareTokenTransitionInput(input),
      "DECLINED",
    );
  }

  async revoke(input: InviteScopedTransitionInput): Promise<InviteRecord | null> {
    return this.transition(
      prepareScopedTransitionInput(input),
      "REVOKED",
    );
  }

  async expire(input: InviteScopedTransitionInput): Promise<InviteRecord | null> {
    return this.transition(
      prepareScopedTransitionInput(input),
      "EXPIRED",
    );
  }

  private async transition(
    prepared: PreparedScopedTransition | PreparedTokenTransition,
    target: InviteStatus,
  ): Promise<InviteRecord | null> {
    if (target === "PENDING") {
      return failInvariant();
    }

    const now = readClock(this.now);
    const tokenHash = "tokenHash" in prepared ? prepared.tokenHash : undefined;

    try {
      return await this.runInTransaction(
        async (transaction: Prisma.TransactionClient) => {
          const row = await transaction.invite.findUnique({
            where: compositeWhere(prepared.projectId, prepared.inviteId),
          });
          if (row === null) {
            return null;
          }

          const record = toInviteRecord(row, prepared.projectId);
          if (
            !canTransitionInviteStatus(record.status, target) ||
            (tokenHash !== undefined &&
              !isConstantTimeHashEqual(record.tokenHash, tokenHash))
          ) {
            return null;
          }

          const acceptable = isInviteAcceptableAt(record, now);
          if (target === "EXPIRED" ? acceptable : !acceptable) {
            return null;
          }

          const updated = await transaction.invite.updateMany({
            where: {
              projectId: prepared.projectId,
              inviteId: prepared.inviteId,
              tokenHash: record.tokenHash,
              status: "PENDING",
              version: prepared.expectedVersion,
              ...(target === "EXPIRED"
                ? { expiresAt: { lte: now } }
                : { expiresAt: { gt: now } }),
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

          const updatedRow = await transaction.invite.findUnique({
            where: compositeWhere(prepared.projectId, prepared.inviteId),
          });
          if (updatedRow === null) {
            return failInvariant();
          }
          return toInviteRecord(updatedRow, prepared.projectId);
        },
        SERIALIZABLE_TRANSACTION_OPTIONS,
      );
    } catch (error: unknown) {
      if (isSerializableTransactionConflict(error)) {
        return null;
      }
      if (error instanceof InviteRepositoryError) {
        throw error;
      }
      throw new InviteRepositoryError(
        INVITE_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
  }
}

export function createInviteRepository(
  client: PrismaClient,
  options: InviteRepositoryOptions = {},
): PrismaInviteRepository {
  return new PrismaInviteRepository(client, options);
}

/**
 * Bind Invite persistence to a caller-owned Prisma transaction. Every
 * operation on the returned repository uses this exact transaction client;
 * no nested or independent transaction is started. The caller must own the
 * surrounding `client.$transaction` so Invite changes can be composed with
 * other writes and an Audit append before the callback returns.
 */
export function createTransactionBoundInviteRepository(
  transaction: Prisma.TransactionClient,
  options: InviteRepositoryOptions = {},
): PrismaInviteRepository {
  const runInTransaction: InviteTransactionRunner = async <T>(
    operation: InviteTransactionOperation<T>,
  ): Promise<T> => operation(transaction);

  return new PrismaInviteRepository(transaction, options, runInTransaction);
}
