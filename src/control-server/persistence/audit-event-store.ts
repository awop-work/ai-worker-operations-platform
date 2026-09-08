import { Prisma, type PrismaClient } from "@prisma/client";

import {
  validateAuditEventAppendInput,
  validateInviteAuditAppendInput,
  validateProviderPermissionAuditAppendInput,
  type AuditEventAppendInput,
  type AuditEventAppendPort,
  type AuditEventRecord,
  type InviteAuditAppendInput,
  type InviteAuditAppendPort,
  type ProviderPermissionAuditAppendInput,
  type ProviderPermissionAuditAppendPort,
  type ValidatedAuditEventAppendInput,
} from "@/src/control-server/audit/audit-event-contract";
import {
  AUDIT_EVENT_QUERY_MAX_LIMIT,
  buildAuditEventWhere,
  normalizePersistedAuditEvent,
  parseAuditEventDetailRequest,
  parseAuditEventSearchRequest,
  type AuditEventDetailRequest,
  type AuditEventQueryPort,
  type AuditEventSearchPageRequest,
  type AuditEventSearchRequest,
} from "@/src/control-server/audit/audit-event-query";

export const AUDIT_EVENT_STORE_PROJECT_SCOPE_CODE =
  "AUDIT_EVENT_PROJECT_SCOPE_DENIED" as const;
export const AUDIT_EVENT_STORE_TRANSACTION_CODE =
  "AUDIT_EVENT_TRANSACTION_INVALID" as const;
export const AUDIT_EVENT_STORE_INVARIANT_CODE =
  "AUDIT_EVENT_STORE_INVARIANT_VIOLATION" as const;
export const AUDIT_EVENT_STORE_WRITE_CODE =
  "AUDIT_EVENT_STORE_WRITE_FAILED" as const;
export const AUDIT_EVENT_STORE_READ_CODE =
  "AUDIT_EVENT_STORE_READ_FAILED" as const;

export type AuditEventStoreErrorCode =
  | typeof AUDIT_EVENT_STORE_PROJECT_SCOPE_CODE
  | typeof AUDIT_EVENT_STORE_TRANSACTION_CODE
  | typeof AUDIT_EVENT_STORE_INVARIANT_CODE
  | typeof AUDIT_EVENT_STORE_WRITE_CODE
  | typeof AUDIT_EVENT_STORE_READ_CODE;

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
            : code === AUDIT_EVENT_STORE_READ_CODE
              ? "Audit event read failed."
              : "Audit event write failed.";
    super(message);
    this.name = "AuditEventStoreError";
  }
}

export { AuditEventStoreError as AuditStoreError };

type AuditEventRow = Readonly<{
  sequence: unknown;
}>;

export const AUDIT_EVENT_READ_SELECT = {
  auditEventId: true,
  projectId: true,
  sequence: true,
  actorKind: true,
  actorId: true,
  subjectKind: true,
  subjectId: true,
  taskId: true,
  executionId: true,
  operationId: true,
  eventKind: true,
  outcome: true,
  payloadDigest: true,
  safeMetadata: true,
  restoreGeneration: true,
  createdAt: true,
} as const satisfies Prisma.AuditEventSelect;

type AuditEventReadRow = Prisma.AuditEventGetPayload<{
  select: typeof AUDIT_EVENT_READ_SELECT;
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

function validateSearchPage(
  value: AuditEventSearchPageRequest,
): AuditEventSearchPageRequest {
  if (
    !Number.isSafeInteger(value.offset) ||
    value.offset < 0 ||
    !Number.isSafeInteger(value.limit) ||
    value.limit < 1 ||
    value.limit > AUDIT_EVENT_QUERY_MAX_LIMIT
  ) {
    fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
  }
  return value;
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
  implements
    AuditEventAppendPort,
    InviteAuditAppendPort,
    ProviderPermissionAuditAppendPort,
    AuditEventQueryPort
{
  private readonly client: PrismaClient | undefined;

  constructor(client?: PrismaClient) {
    // Append still belongs to the caller-owned transaction. The client is
    // retained only for the separately-scoped read port below.
    this.client = client;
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

  async appendProviderPermission(
    transaction: Prisma.TransactionClient,
    input: ProviderPermissionAuditAppendInput,
  ): Promise<AuditEventRecord> {
    const validated = validateProviderPermissionAuditAppendInput(input);
    return persistValidatedAuditEvent(transaction, validated);
  }

  async search(
    input: AuditEventSearchRequest,
  ): Promise<readonly AuditEventRecord[]> {
    const prepared = parseAuditEventSearchRequest(input);
    return this.readSearchPage(prepared, { offset: 0, limit: prepared.limit });
  }

  async searchPage(
    input: AuditEventSearchRequest,
    page: AuditEventSearchPageRequest,
  ): Promise<readonly AuditEventRecord[]> {
    const prepared = parseAuditEventSearchRequest(input);
    return this.readSearchPage(prepared, page);
  }

  private async readSearchPage(
    prepared: AuditEventSearchRequest,
    pageValue: AuditEventSearchPageRequest,
  ): Promise<readonly AuditEventRecord[]> {
    const page = validateSearchPage(pageValue);
    if (this.client === undefined) {
      fail(AUDIT_EVENT_STORE_READ_CODE);
    }

    let rows: readonly AuditEventReadRow[];
    try {
      rows = await this.client.auditEvent.findMany({
        where: buildAuditEventWhere(prepared),
        orderBy: [{ createdAt: "desc" }, { sequence: "desc" }],
        skip: page.offset,
        take: page.limit,
        select: AUDIT_EVENT_READ_SELECT,
      });
    } catch {
      fail(AUDIT_EVENT_STORE_READ_CODE);
    }
    if (!Array.isArray(rows)) {
      fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
    }

    try {
      return Object.freeze(
        rows.map((row) =>
          normalizePersistedAuditEvent(row, prepared.projectContext),
        ),
      );
    } catch {
      fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
    }
  }

  async read(
    input: AuditEventDetailRequest,
  ): Promise<AuditEventRecord | null> {
    const prepared = parseAuditEventDetailRequest(input);
    if (this.client === undefined) {
      fail(AUDIT_EVENT_STORE_READ_CODE);
    }

    let row: AuditEventReadRow | null;
    try {
      row = await this.client.auditEvent.findUnique({
        where: {
          projectId_auditEventId: {
            projectId: prepared.projectContext.projectId,
            auditEventId: prepared.auditEventId,
          },
        },
        select: AUDIT_EVENT_READ_SELECT,
      });
    } catch {
      fail(AUDIT_EVENT_STORE_READ_CODE);
    }
    if (row === null) return null;

    try {
      return normalizePersistedAuditEvent(row, prepared.projectContext);
    } catch {
      fail(AUDIT_EVENT_STORE_INVARIANT_CODE);
    }
  }

  async get(
    input: AuditEventDetailRequest,
  ): Promise<AuditEventRecord | null> {
    return this.read(input);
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

/** Adapt the store to the read-only query port without exposing Prisma. */
export function createAuditEventQueryPort(
  store: Pick<AuditEventStore, "search" | "searchPage" | "read">,
): AuditEventQueryPort {
  return Object.freeze({
    search: (input: AuditEventSearchRequest) => store.search(input),
    searchPage: (
      input: AuditEventSearchRequest,
      page: AuditEventSearchPageRequest,
    ) => store.searchPage(input, page),
    read: (input: AuditEventDetailRequest) => store.read(input),
  });
}
