import { Prisma, type PrismaClient } from "@prisma/client";

import {
  validateAuditEventAppendInput,
  validateInviteAuditAppendInput,
  type AuditEventAppendInput,
  type AuditEventAppendPort,
  type AuditEventRecord,
  type InviteAuditAppendInput,
  type InviteAuditAppendPort,
  type ValidatedAuditEventAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";

export const AUDIT_EVENT_STORE_PROJECT_SCOPE_CODE =
  "AUDIT_EVENT_PROJECT_SCOPE_DENIED" as const;
export const AUDIT_EVENT_STORE_TRANSACTION_CODE =
  "AUDIT_EVENT_TRANSACTION_INVALID" as const;
export const AUDIT_EVENT_STORE_INVARIANT_CODE =
  "AUDIT_EVENT_STORE_INVARIANT_VIOLATION" as const;
export const AUDIT_EVENT_STORE_WRITE_CODE =
  "AUDIT_EVENT_STORE_WRITE_FAILED" as const;

export type AuditEventStoreErrorCode =
  | typeof AUDIT_EVENT_STORE_PROJECT_SCOPE_CODE
  | typeof AUDIT_EVENT_STORE_TRANSACTION_CODE
  | typeof AUDIT_EVENT_STORE_INVARIANT_CODE
  | typeof AUDIT_EVENT_STORE_WRITE_CODE;

/** Store failures do not expose SQL, IDs, payloads, or database messages. */
export class AuditEventStoreError extends Error {
  constructor(readonly code: AuditEventStoreErrorCode) {
    const message =
      code === AUDIT_EVENT_STORE_PROJECT_SCOPE_CODE
        ? "Audit event project scope is unavailable."
        : code === AUDIT_EVENT_STORE_TRANSACTION_CODE
          ? "Audit event transaction is invalid."
          : code === AUDIT_EVENT_STORE_INVARIANT_CODE
            ? "Audit event persistence invariant violated."
            : "Audit event write failed.";
    super(message);
    this.name = "AuditEventStoreError";
  }
}

export { AuditEventStoreError as AuditStoreError };

type AuditEventRow = Readonly<{
  sequence: unknown;
}>;

type RawQueryTransaction = {
  $queryRaw?: <T>(query: unknown) => Promise<T>;
};

type ProjectLookupTransaction = {
  project?: {
    findUnique?: (args: {
      where: { projectId: string };
      select: { projectId: true };
    }) => Promise<unknown>;
  };
};

function fail(code: AuditEventStoreErrorCode): never {
  throw new AuditEventStoreError(code);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isInviteAppendInput(
  value: AuditEventAppendInput | InviteAuditAppendInput,
): value is InviteAuditAppendInput {
  if (!isRecord(value)) return false;
  return (
    Object.prototype.hasOwnProperty.call(value, "inviteId") &&
    !Object.prototype.hasOwnProperty.call(value, "subjectKind")
  );
}

function assertTransaction(transaction: unknown): asserts transaction is Prisma.TransactionClient {
  if (typeof transaction !== "object" || transaction === null) {
    fail(AUDIT_EVENT_STORE_TRANSACTION_CODE);
  }
}

function parseSequence(value: unknown): bigint {
  if (typeof value === "bigint") {
    return value;
  }
  if (typeof value === "number" && Number.isSafeInteger(value)) {
    return BigInt(value);
  }
  if (typeof value === "string" && /^\d+$/u.test(value)) {
    try {
      return BigInt(value);
    } catch {
      fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
    }
  }
  fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
}

async function lockProjectRow(
  transaction: Prisma.TransactionClient,
  projectId: string,
): Promise<void> {
  const rawTransaction = transaction as unknown as RawQueryTransaction;
  if (typeof rawTransaction.$queryRaw === "function") {
    let rows: unknown;
    try {
      rows = await rawTransaction.$queryRaw<unknown[]>(
        Prisma.sql`
          SELECT "project_id"
          FROM "projects"
          WHERE "project_id" = ${projectId}
          FOR UPDATE
        `,
      );
    } catch {
      fail(AUDIT_EVENT_STORE_WRITE_CODE);
    }

    if (!Array.isArray(rows)) {
      fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
    }
    if (rows.length === 0) {
      fail(AUDIT_EVENT_STORE_PROJECT_SCOPE_CODE);
    }
    if (rows.length !== 1) {
      fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
    }
    return;
  }

  // The real Prisma transaction always exposes $queryRaw. This narrow
  // fallback keeps unit fakes small while still checking the Project FK when
  // a structural transaction double provides the Project delegate.
  const lookupTransaction = transaction as unknown as ProjectLookupTransaction;
  const projectDelegate = lookupTransaction.project;
  if (projectDelegate === undefined || typeof projectDelegate.findUnique !== "function") {
    return;
  }

  let project: unknown;
  try {
    project = await projectDelegate.findUnique({
      where: { projectId },
      select: { projectId: true },
    });
  } catch {
    fail(AUDIT_EVENT_STORE_WRITE_CODE);
  }
  if (project === null) {
    fail(AUDIT_EVENT_STORE_PROJECT_SCOPE_CODE);
  }
}

async function nextSequence(
  transaction: Prisma.TransactionClient,
  projectId: string,
): Promise<bigint> {
  await lockProjectRow(transaction, projectId);

  let latest: AuditEventRow | null;
  try {
    latest = await transaction.auditEvent.findFirst({
      where: { projectId },
      orderBy: { sequence: "desc" },
      select: { sequence: true },
    });
  } catch {
    fail(AUDIT_EVENT_STORE_WRITE_CODE);
  }

  if (latest === null) return 0n;
  const currentSequence = parseSequence(latest.sequence);
  if (currentSequence < 0n) {
    fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
  }
  return currentSequence + 1n;
}

async function persistValidatedAuditEvent(
  transaction: Prisma.TransactionClient,
  input: ValidatedAuditEventAppendInput,
): Promise<AuditEventRecord> {
  assertTransaction(transaction);
  const sequence = await nextSequence(transaction, input.projectId);

  const data: Prisma.AuditEventUncheckedCreateInput = {
    auditEventId: input.auditEventId,
    projectId: input.projectId,
    sequence,
    actorKind: input.actorKind,
    actorId: input.actorId,
    subjectKind: input.subjectKind,
    subjectId: input.subjectId,
    eventKind: input.eventKind,
    outcome: input.outcome,
    payloadDigest: input.payloadDigest,
    restoreGeneration: BigInt(input.restoreGeneration),
    createdAt: new Date(input.createdAt.getTime()),
  };
  if (input.taskId !== undefined) data.taskId = input.taskId;
  if (input.executionId !== undefined) data.executionId = input.executionId;
  if (input.operationId !== undefined) data.operationId = input.operationId;
  if (input.safeMetadata !== undefined) {
    data.safeMetadata = { ...input.safeMetadata };
  }

  let stored: AuditEventRow;
  try {
    stored = await transaction.auditEvent.create({ data });
  } catch (error: unknown) {
    if (error instanceof AuditEventStoreError) throw error;
    throw new AuditEventStoreError(AUDIT_EVENT_STORE_WRITE_CODE);
  }

  const storedSequence = parseSequence(stored.sequence);
  if (storedSequence !== sequence) {
    fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
  }

  return Object.freeze({
    ...input,
    sequence,
  });
}

/**
 * Append-only Prisma store. It accepts an outer transaction and never creates
 * a nested transaction; callers can therefore compose the append with their
 * Domain mutation atomically.
 */
export class AuditEventStore
  implements AuditEventAppendPort, InviteAuditAppendPort
{
  constructor(client?: PrismaClient) {
    // The client is intentionally not retained. Persistence belongs to the
    // transaction supplied by the caller, including the Project row lock.
    void client;
  }

  async append(
    transaction: Prisma.TransactionClient,
    input: AuditEventAppendInput | InviteAuditAppendInput,
  ): Promise<AuditEventRecord> {
    const validated = isInviteAppendInput(input)
      ? validateInviteAuditAppendInput(input)
      : validateAuditEventAppendInput(input);
    return persistValidatedAuditEvent(transaction, validated);
  }

  async appendInvite(
    transaction: Prisma.TransactionClient,
    input: InviteAuditAppendInput,
  ): Promise<AuditEventRecord> {
    const validated = validateInviteAuditAppendInput(input);
    return persistValidatedAuditEvent(transaction, validated);
  }
}

export { AuditEventStore as PrismaAuditEventStore };
export { AuditEventStore as AuditEventAppendStore };

export function createAuditEventStore(client?: PrismaClient): AuditEventStore {
  return new AuditEventStore(client);
}

/** Adapt the store to the Invite lifecycle's narrow `append` method. */
export function createInviteAuditAppendPort(
  store: Pick<AuditEventStore, "appendInvite">,
): InviteAuditAppendPort {
  return Object.freeze({
    append: (transaction: Prisma.TransactionClient, input: InviteAuditAppendInput) =>
      store.appendInvite(transaction, input),
  });
}

/** Adapt the store to the common Domain append port without exposing a client. */
export function createAuditEventAppendPort(
  store: Pick<AuditEventStore, "append">,
): AuditEventAppendPort {
  return Object.freeze({
    append: (
      transaction: Prisma.TransactionClient,
      input: AuditEventAppendInput,
    ) => store.append(transaction, input),
  });
}
