import { createHash, randomUUID } from "node:crypto";

import { Prisma, type PrismaClient } from "@prisma/client";

import type { AuditEventAppendPort } from
  "@/src/control-server/audit/audit-event-contract.js";
import {
  createAuditEventAppendPort,
  createAuditEventStore,
} from "@/src/control-server/persistence/audit-event-store.js";
import {
  createTransactionBoundTaskContractVersionStore,
  TaskContractVersionStoreError,
  type TaskContractVersionRecord,
  type TaskContractVersionStoreOptions,
  type TaskContractVersionStorePort,
} from "@/src/control-server/persistence/task-contract-version/store.js";
import {
  createTransactionBoundRequestRepository,
  RequestRepositoryError,
  type RequestRecord,
  type RequestRepositoryOptions,
  type RequestRepositoryPort,
} from "@/src/control-server/persistence/request-repository.js";
import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parsePayloadDigest,
  parseRestoreGeneration,
  type ProjectId,
  type RestoreGeneration,
} from "@/src/shared/contracts.js";

export const TASK_CONTRACT_APPROVAL_INPUT_INVALID_CODE =
  "TASK_CONTRACT_APPROVAL_INPUT_INVALID" as const;
export const TASK_CONTRACT_APPROVAL_PROJECT_SCOPE_VIOLATION_CODE =
  "TASK_CONTRACT_APPROVAL_PROJECT_SCOPE_VIOLATION" as const;
export const TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE =
  "TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED" as const;
export const TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE =
  "TASK_CONTRACT_APPROVAL_STALE_VERSION" as const;
export const TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE =
  "TASK_CONTRACT_APPROVAL_STATE_CONFLICT" as const;
export const TASK_CONTRACT_APPROVAL_CONFLICT_CODE =
  "TASK_CONTRACT_APPROVAL_CONFLICT" as const;
export const TASK_CONTRACT_APPROVAL_NOT_FOUND_CODE =
  "TASK_CONTRACT_APPROVAL_NOT_FOUND" as const;
export const TASK_CONTRACT_APPROVAL_STORE_UNAVAILABLE_CODE =
  "TASK_CONTRACT_APPROVAL_STORE_UNAVAILABLE" as const;
export const TASK_CONTRACT_APPROVAL_INVARIANT_VIOLATION_CODE =
  "TASK_CONTRACT_APPROVAL_INVARIANT_VIOLATION" as const;

export type TaskContractApprovalErrorCode =
  | typeof TASK_CONTRACT_APPROVAL_INPUT_INVALID_CODE
  | typeof TASK_CONTRACT_APPROVAL_PROJECT_SCOPE_VIOLATION_CODE
  | typeof TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE
  | typeof TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE
  | typeof TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE
  | typeof TASK_CONTRACT_APPROVAL_CONFLICT_CODE
  | typeof TASK_CONTRACT_APPROVAL_NOT_FOUND_CODE
  | typeof TASK_CONTRACT_APPROVAL_STORE_UNAVAILABLE_CODE
  | typeof TASK_CONTRACT_APPROVAL_INVARIANT_VIOLATION_CODE;

export type TaskContractApprovalField =
  | "projectContext"
  | "requestId"
  | "requesterUserId"
  | "approvalId"
  | "contractVersionId"
  | "expectedVersion"
  | "restoreGeneration"
  | "reason"
  | "decidedAt";

const ERROR_MESSAGES: Readonly<
  Record<
    Exclude<
      TaskContractApprovalErrorCode,
      typeof TASK_CONTRACT_APPROVAL_INPUT_INVALID_CODE
    >,
    string
  >
> = {
  [TASK_CONTRACT_APPROVAL_PROJECT_SCOPE_VIOLATION_CODE]:
    "Task Contract Approval project scope rejected.",
  [TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE]:
    "Task Contract Approval requester is not authorized.",
  [TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE]:
    "Task Contract Approval targets a stale Contract Version.",
  [TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE]:
    "Task Contract Approval Request state conflicts with the approval.",
  [TASK_CONTRACT_APPROVAL_CONFLICT_CODE]:
    "Task Contract Approval conflicts with an existing approval.",
  [TASK_CONTRACT_APPROVAL_NOT_FOUND_CODE]:
    "Approved Task Contract Version was not found.",
  [TASK_CONTRACT_APPROVAL_STORE_UNAVAILABLE_CODE]:
    "Task Contract Approval store is unavailable.",
  [TASK_CONTRACT_APPROVAL_INVARIANT_VIOLATION_CODE]:
    "Task Contract Approval persistence invariant violated.",
};

/** Approval failures never echo IDs, reasons, SQL, or database details. */
export class TaskContractApprovalError extends Error {
  constructor(
    readonly code: TaskContractApprovalErrorCode,
    readonly field?: TaskContractApprovalField,
  ) {
    const message =
      code === TASK_CONTRACT_APPROVAL_INPUT_INVALID_CODE
        ? field === undefined
          ? "Task Contract Approval input is invalid."
          : `Task Contract Approval input field is invalid: ${field}`
        : ERROR_MESSAGES[code];
    super(message);
    this.name = "TaskContractApprovalError";
  }
}

export type RequesterApprovalInput = Readonly<{
  projectContext: unknown;
  requestId: unknown;
  requesterUserId: unknown;
  contractVersionId: unknown;
  expectedVersion: unknown;
  restoreGeneration: unknown;
  reason?: unknown;
  decidedAt?: unknown;
}>;

export type ApprovedContractVersionReadInput = Readonly<{
  projectContext: unknown;
  contractVersionId: unknown;
}>;

export type TaskContractApprovalRecord = Readonly<{
  projectId: ProjectId;
  approvalId: string;
  contractVersionId: string;
  requesterUserId: string;
  decision: "APPROVED" | "REJECTED" | "RETURNED";
  reason: string | null;
  decidedAt: Date;
}>;

export type ApprovalKind = "INITIAL" | "REAPPROVAL";

export type RequesterApprovalResult = Readonly<{
  approval: TaskContractApprovalRecord;
  request: RequestRecord;
  contractVersion: TaskContractVersionRecord;
  approvalKind: ApprovalKind;
}>;

export type ApprovedContractVersionRecord = Readonly<{
  contractVersion: TaskContractVersionRecord;
  approval: TaskContractApprovalRecord;
}>;

export type TaskContractApprovalStoreOptions = Readonly<{
  now?: () => Date;
  approvalIdFactory?: () => string;
  auditAppendPort?: AuditEventAppendPort;
  requestRepository?: RequestRepositoryPort;
  requestRepositoryFactory?: (
    transaction: Prisma.TransactionClient,
    options: RequestRepositoryOptions,
  ) => RequestRepositoryPort;
  versionStoreFactory?: (
    transaction: Prisma.TransactionClient,
    options: TaskContractVersionStoreOptions,
  ) => TaskContractVersionStorePort;
}>;

export interface TaskContractApprovalStorePort {
  approve(input: RequesterApprovalInput): Promise<RequesterApprovalResult>;
  create(input: RequesterApprovalInput): Promise<RequesterApprovalResult>;
  readApproved(
    input: ApprovedContractVersionReadInput,
  ): Promise<ApprovedContractVersionRecord | null>;
  readApprovedVersion(
    input: ApprovedContractVersionReadInput,
  ): Promise<ApprovedContractVersionRecord | null>;
}

type TaskContractApprovalTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

type TaskContractApprovalTransactionRunner = <T>(
  operation: TaskContractApprovalTransactionOperation<T>,
) => Promise<T>;

type PreparedApproval = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  requestId: string;
  requesterUserId: string;
  contractVersionId: string;
  expectedVersion: number;
  restoreGeneration: RestoreGeneration;
  reason: string | null;
  decidedAt: Date;
}>;

type PreparedApprovedRead = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  contractVersionId: string;
}>;

const APPROVAL_INPUT_FIELDS = [
  "projectContext",
  "requestId",
  "requesterUserId",
  "contractVersionId",
  "expectedVersion",
  "restoreGeneration",
  "reason",
  "decidedAt",
] as const;
const APPROVAL_OPTIONAL_FIELDS = new Set<string>(["reason", "decidedAt"]);
const APPROVED_READ_FIELDS = ["projectContext", "contractVersionId"] as const;
const MAX_IDENTIFIER_LENGTH = 512;
const MAX_DATABASE_INT = 2_147_483_647;
const MAX_REASON_LENGTH = 4096;
const APPROVAL_DECISIONS = ["APPROVED", "REJECTED", "RETURNED"] as const;

export const TASK_CONTRACT_APPROVAL_SELECT = {
  approvalId: true,
  projectId: true,
  contractVersionId: true,
  requesterUserId: true,
  decision: true,
  reason: true,
  decidedAt: true,
} as const satisfies Prisma.ApprovalSelect;

type PersistedApprovalRow = Prisma.ApprovalGetPayload<{
  select: typeof TASK_CONTRACT_APPROVAL_SELECT;
}>;

function fail(
  code: TaskContractApprovalErrorCode,
  field?: TaskContractApprovalField,
): never {
  throw new TaskContractApprovalError(code, field);
}

function failInput(field?: TaskContractApprovalField): never {
  return fail(TASK_CONTRACT_APPROVAL_INPUT_INVALID_CODE, field);
}

function failScope(field?: TaskContractApprovalField): never {
  return fail(TASK_CONTRACT_APPROVAL_PROJECT_SCOPE_VIOLATION_CODE, field);
}

function failUnauthorized(): never {
  return fail(TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE);
}

function failStaleVersion(): never {
  return fail(TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE);
}

function failStateConflict(): never {
  return fail(TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE);
}

function failConflict(): never {
  return fail(TASK_CONTRACT_APPROVAL_CONFLICT_CODE);
}

function failNotFound(): never {
  return fail(TASK_CONTRACT_APPROVAL_NOT_FOUND_CODE);
}

function failUnavailable(): never {
  return fail(TASK_CONTRACT_APPROVAL_STORE_UNAVAILABLE_CODE);
}

function failInvariant(): never {
  return fail(TASK_CONTRACT_APPROVAL_INVARIANT_VIOLATION_CODE);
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

function hasOwn(value: Record<string, unknown>, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function readDataProperty(
  value: Record<string, unknown>,
  field: string,
  errorField?: TaskContractApprovalField,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(errorField);
    }
    return descriptor.value;
  } catch {
    return failInput(errorField);
  }
}

function readExactInput(
  value: unknown,
  fields: readonly string[],
  optionalFields: ReadonlySet<string> = new Set(),
): Record<string, unknown> {
  if (!isPlainRecord(value)) return failInput();

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }

  const knownFields = new Set(fields);
  if (
    ownKeys.some(
      (key) => typeof key !== "string" || !knownFields.has(key),
    )
  ) {
    return failInput();
  }

  for (const field of fields) {
    if (!hasOwn(value, field)) {
      if (optionalFields.has(field)) continue;
      return failInput(field as TaskContractApprovalField);
    }
    readDataProperty(value, field, field as TaskContractApprovalField);
  }
  return value;
}

function parseIdentifier(
  value: unknown,
  field: TaskContractApprovalField,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_IDENTIFIER_LENGTH ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\\/]/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInput(field);
  }
  return value;
}

function parseExpectedVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > MAX_DATABASE_INT
  ) {
    return failInput("expectedVersion");
  }
  return value;
}

function parseReason(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (
    typeof value !== "string" ||
    value.length > MAX_REASON_LENGTH ||
    value.trim().length === 0 ||
    value.includes("\u0000")
  ) {
    return failInput("reason");
  }
  return value;
}

function parseDate(
  value: unknown,
  field: "decidedAt",
): Date {
  if (!(value instanceof Date)) return failInput(field);
  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failInput(field);
  }
  if (!Number.isFinite(timestamp)) return failInput(field);
  return new Date(timestamp);
}

function readNow(now: () => Date): Date {
  let value: Date;
  try {
    value = now();
  } catch {
    return failUnavailable();
  }
  return parseDate(value, "decidedAt");
}

function parseProjectContextAndScope(
  value: unknown,
): Readonly<{ projectContext: ProjectContext; projectId: ProjectId }> {
  try {
    // Keep the authorization-issued token for downstream repositories. The
    // scope object is only a query predicate and is not a valid context.
    const projectContext = requireProjectContext(value);
    return Object.freeze({
      projectContext,
      projectId: projectScopeWhere(projectContext).projectId,
    });
  } catch {
    return failScope("projectContext");
  }
}

function parseApprovalInput(
  value: RequesterApprovalInput,
  now: () => Date,
): PreparedApproval {
  const input = readExactInput(
    value,
    APPROVAL_INPUT_FIELDS,
    APPROVAL_OPTIONAL_FIELDS,
  );
  const { projectContext, projectId } = parseProjectContextAndScope(
    readDataProperty(input, "projectContext", "projectContext"),
  );

  const rawDecidedAt = hasOwn(input, "decidedAt")
    ? readDataProperty(input, "decidedAt", "decidedAt")
    : undefined;
  return Object.freeze({
    projectContext,
    projectId,
    requestId: parseIdentifier(
      readDataProperty(input, "requestId", "requestId"),
      "requestId",
    ),
    requesterUserId: parseIdentifier(
      readDataProperty(input, "requesterUserId", "requesterUserId"),
      "requesterUserId",
    ),
    contractVersionId: parseIdentifier(
      readDataProperty(input, "contractVersionId", "contractVersionId"),
      "contractVersionId",
    ),
    expectedVersion: parseExpectedVersion(
      readDataProperty(input, "expectedVersion", "expectedVersion"),
    ),
    restoreGeneration: (() => {
      try {
        return parseRestoreGeneration(
          readDataProperty(input, "restoreGeneration", "restoreGeneration"),
        );
      } catch {
        return failInput("restoreGeneration");
      }
    })(),
    reason: parseReason(
      hasOwn(input, "reason")
        ? readDataProperty(input, "reason", "reason")
        : undefined,
    ),
    decidedAt:
      rawDecidedAt === undefined ? readNow(now) : parseDate(rawDecidedAt, "decidedAt"),
  });
}

function parseApprovedReadInput(
  value: ApprovedContractVersionReadInput,
): PreparedApprovedRead {
  const input = readExactInput(value, APPROVED_READ_FIELDS);
  const { projectContext, projectId } = parseProjectContextAndScope(
    readDataProperty(input, "projectContext", "projectContext"),
  );
  return Object.freeze({
    projectContext,
    projectId,
    contractVersionId: parseIdentifier(
      readDataProperty(input, "contractVersionId", "contractVersionId"),
      "contractVersionId",
    ),
  });
}

function parsePersistedIdentifier(value: unknown): string {
  return parseIdentifier(value, "contractVersionId");
}

function parsePersistedDate(value: unknown): Date {
  if (!(value instanceof Date)) return failInvariant();
  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failInvariant();
  }
  if (!Number.isFinite(timestamp)) return failInvariant();
  return new Date(timestamp);
}

function mapApprovalRow(
  row: PersistedApprovalRow,
  expectedProjectId: ProjectId,
): TaskContractApprovalRecord {
  if (row.projectId !== expectedProjectId) return failInvariant();
  const decision = row.decision;
  if (
    typeof decision !== "string" ||
    !APPROVAL_DECISIONS.includes(decision as (typeof APPROVAL_DECISIONS)[number])
  ) {
    return failInvariant();
  }
  return Object.freeze({
    projectId: expectedProjectId,
    approvalId: parsePersistedIdentifier(row.approvalId),
    contractVersionId: parsePersistedIdentifier(row.contractVersionId),
    requesterUserId: parsePersistedIdentifier(row.requesterUserId),
    decision: decision as TaskContractApprovalRecord["decision"],
    reason:
      row.reason === null
        ? null
        : typeof row.reason === "string"
          ? row.reason
          : failInvariant(),
    decidedAt: parsePersistedDate(row.decidedAt),
  });
}

function prismaErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  try {
    const code = Reflect.get(error, "code");
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

function rethrowWrite(error: unknown): never {
  if (
    error instanceof TaskContractApprovalError ||
    error instanceof RequestRepositoryError ||
    error instanceof TaskContractVersionStoreError
  ) {
    throw error;
  }
  if (prismaErrorCode(error) === "P2002") return failConflict();
  return failUnavailable();
}

function rethrowRead(error: unknown): never {
  if (
    error instanceof TaskContractApprovalError ||
    error instanceof TaskContractVersionStoreError
  ) {
    throw error;
  }
  return failUnavailable();
}

function approvalPayloadDigest(input: Readonly<{
  approvalId: string;
  contractVersionId: string;
  requestId: string;
  requesterUserId: string;
  approvalKind: ApprovalKind;
}>): string {
  const canonical = Object.entries(input)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("\u001f");
  const digest = createHash("sha256").update(canonical, "utf8").digest("hex");
  try {
    return parsePayloadDigest(`sha256:${digest}`);
  } catch {
    return failInvariant();
  }
}

async function readLatestPendingVersion(
  transaction: Prisma.TransactionClient,
  prepared: PreparedApproval,
  versionStoreFactory: TaskContractApprovalStoreOptions["versionStoreFactory"],
  now: () => Date,
): Promise<TaskContractVersionRecord> {
  const versionStore =
    versionStoreFactory === undefined
      ? createTransactionBoundTaskContractVersionStore(transaction, { now })
      : versionStoreFactory(transaction, { now });
  const version = await versionStore.readLatestPending({
    projectContext: prepared.projectContext,
    requestId: prepared.requestId,
  });
  if (version === null) return failStaleVersion();
  if (
    version.projectId !== prepared.projectId ||
    version.requestId !== prepared.requestId ||
    version.requesterUserId !== prepared.requesterUserId ||
    version.contractVersionId !== prepared.contractVersionId
  ) {
    return failStaleVersion();
  }
  return version;
}

async function determineApprovalKind(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  contractRootId: string,
): Promise<ApprovalKind> {
  let row: { contractVersionId: string } | null;
  try {
    row = await transaction.contractVersion.findFirst({
      where: {
        projectId,
        contractRootId,
        approvals: { some: { decision: "APPROVED" } },
      },
      orderBy: [{ versionNumber: "asc" }, { createdAt: "asc" }],
      select: { contractVersionId: true },
    });
  } catch {
    return failUnavailable();
  }
  return row === null ? "INITIAL" : "REAPPROVAL";
}

async function persistApproval(
  transaction: Prisma.TransactionClient,
  prepared: PreparedApproval,
  version: TaskContractVersionRecord,
  approvalIdFactory: () => string,
  auditAppendPort: AuditEventAppendPort,
  requestRepository: RequestRepositoryPort,
): Promise<RequesterApprovalResult> {
  const approvalKind = await determineApprovalKind(
    transaction,
    prepared.projectId,
    version.contractRootId,
  );
  const approvalId = parseIdentifier(
    (() => {
      try {
        return approvalIdFactory();
      } catch {
        return failUnavailable();
      }
    })(),
    "approvalId",
  );

  let row: PersistedApprovalRow;
  try {
    row = await transaction.approval.create({
      data: {
        approvalId,
        projectId: prepared.projectId,
        contractVersionId: version.contractVersionId,
        requesterUserId: prepared.requesterUserId,
        decision: "APPROVED",
        reason: prepared.reason,
        decidedAt: new Date(prepared.decidedAt.getTime()),
      },
      select: TASK_CONTRACT_APPROVAL_SELECT,
    });
  } catch (error: unknown) {
    return rethrowWrite(error);
  }
  const approval = mapApprovalRow(row, prepared.projectId);

  let request: RequestRecord;
  try {
    request = await requestRepository.transition({
      projectContext: prepared.projectContext,
      requestId: prepared.requestId,
      expectedVersion: prepared.expectedVersion,
      actor: "REQUESTER",
      toStatus: "APPROVED",
    });
  } catch (error: unknown) {
    if (error instanceof RequestRepositoryError) {
      if (error.code === "REQUEST_REPOSITORY_VERSION_CONFLICT") {
        return failStaleVersion();
      }
      if (error.code === "REQUEST_REPOSITORY_STATE_TRANSITION_INVALID") {
        return failStateConflict();
      }
      if (
        error.code === "REQUEST_REPOSITORY_PROJECT_SCOPE_VIOLATION" ||
        error.code === "REQUEST_REPOSITORY_REQUEST_NOT_FOUND"
      ) {
        return failUnauthorized();
      }
    }
    return rethrowWrite(error);
  }
  if (
    request.projectId !== prepared.projectId ||
    request.requestId !== prepared.requestId ||
    request.requesterUserId !== prepared.requesterUserId ||
    request.status !== "APPROVED" ||
    request.version !== prepared.expectedVersion + 1
  ) {
    return failInvariant();
  }

  try {
    await auditAppendPort.append(transaction, {
      auditEventId: randomUUID(),
      projectContext: prepared.projectContext,
      actorKind: "USER",
      actorId: prepared.requesterUserId,
      subjectKind: "CONTRACT",
      subjectId: version.contractVersionId,
      eventKind: "STATE_CHANGE",
      outcome: "ACCEPTED",
      payloadDigest: approvalPayloadDigest({
        approvalId: approval.approvalId,
        contractVersionId: approval.contractVersionId,
        requestId: prepared.requestId,
        requesterUserId: prepared.requesterUserId,
        approvalKind,
      }),
      safeMetadata: {
        approvalAction: "APPROVED",
        approvalKind,
        requestId: prepared.requestId,
        contractVersionId: version.contractVersionId,
        versionNumber: version.versionNumber,
      },
      restoreGeneration: prepared.restoreGeneration,
      createdAt: new Date(prepared.decidedAt.getTime()),
    });
  } catch (error: unknown) {
    return rethrowWrite(error);
  }

  return Object.freeze({
    approval,
    request,
    contractVersion: version,
    approvalKind,
  });
}

async function readApprovedVersion(
  transaction: Prisma.TransactionClient,
  prepared: PreparedApprovedRead,
  versionStoreFactory: TaskContractApprovalStoreOptions["versionStoreFactory"],
  now: () => Date,
): Promise<ApprovedContractVersionRecord | null> {
  let row: PersistedApprovalRow | null;
  try {
    row = await transaction.approval.findFirst({
      where: {
        projectId: prepared.projectId,
        contractVersionId: prepared.contractVersionId,
        decision: "APPROVED",
      },
      orderBy: { decidedAt: "desc" },
      select: TASK_CONTRACT_APPROVAL_SELECT,
    });
  } catch {
    return failUnavailable();
  }
  if (row === null) return null;

  const versionStore =
    versionStoreFactory === undefined
      ? createTransactionBoundTaskContractVersionStore(transaction, { now })
      : versionStoreFactory(transaction, { now });
  const version = await versionStore.read({
    projectContext: prepared.projectContext,
    contractVersionId: prepared.contractVersionId,
  });
  if (version === null) return failNotFound();
  const approval = mapApprovalRow(row, prepared.projectId);
  if (
    approval.contractVersionId !== version.contractVersionId ||
    approval.requesterUserId !== version.requesterUserId ||
    version.projectId !== prepared.projectId
  ) {
    return failInvariant();
  }
  return Object.freeze({ contractVersion: version, approval });
}

export class TaskContractApprovalStore implements TaskContractApprovalStorePort {
  private readonly now!: () => Date;
  private readonly approvalIdFactory!: () => string;
  private readonly auditAppendPort!: AuditEventAppendPort;
  private readonly requestRepository?: RequestRepositoryPort;
  private readonly requestRepositoryFactory!: NonNullable<
    TaskContractApprovalStoreOptions["requestRepositoryFactory"]
  >;
  private readonly versionStoreFactory:
    | TaskContractApprovalStoreOptions["versionStoreFactory"]
    | undefined;
  private readonly runInTransaction!: TaskContractApprovalTransactionRunner;

  constructor(
    client: PrismaClient | Prisma.TransactionClient,
    options: TaskContractApprovalStoreOptions = {},
    transactionRunner?: TaskContractApprovalTransactionRunner,
  ) {
    if (
      typeof options !== "object" ||
      options === null ||
      Array.isArray(options) ||
      (options.now !== undefined && typeof options.now !== "function") ||
      (options.approvalIdFactory !== undefined &&
        typeof options.approvalIdFactory !== "function") ||
      (options.auditAppendPort !== undefined &&
        (typeof options.auditAppendPort !== "object" ||
          options.auditAppendPort === null ||
          typeof options.auditAppendPort.append !== "function")) ||
      (options.requestRepository !== undefined &&
        (typeof options.requestRepository !== "object" ||
          options.requestRepository === null ||
          typeof options.requestRepository.read !== "function" ||
          typeof options.requestRepository.transition !== "function")) ||
      (options.requestRepositoryFactory !== undefined &&
        typeof options.requestRepositoryFactory !== "function") ||
      (options.versionStoreFactory !== undefined &&
        typeof options.versionStoreFactory !== "function")
    ) {
      return failUnavailable();
    }

    this.now = options.now ?? (() => new Date());
    this.approvalIdFactory = options.approvalIdFactory ?? randomUUID;
    this.auditAppendPort =
      options.auditAppendPort ??
      createAuditEventAppendPort(
        createAuditEventStore(client as unknown as PrismaClient),
      );
    this.requestRepository = options.requestRepository;
    this.requestRepositoryFactory =
      options.requestRepositoryFactory ??
      ((transaction, repositoryOptions) =>
        createTransactionBoundRequestRepository(transaction, repositoryOptions));
    this.versionStoreFactory = options.versionStoreFactory;

    if (transactionRunner !== undefined) {
      if (typeof transactionRunner !== "function") return failUnavailable();
      this.runInTransaction = transactionRunner;
      return;
    }
    if (!("$transaction" in client)) return failUnavailable();
    this.runInTransaction = <T>(
      operation: TaskContractApprovalTransactionOperation<T>,
    ): Promise<T> =>
      client.$transaction((transaction: Prisma.TransactionClient) =>
        operation(transaction),
      );
  }

  async approve(input: RequesterApprovalInput): Promise<RequesterApprovalResult> {
    const prepared = parseApprovalInput(input, this.now);
    try {
      return await this.runInTransaction(async (transaction) => {
        const requestRepository =
          this.requestRepository ??
          this.requestRepositoryFactory(transaction, { now: this.now });
        const request = await requestRepository.read({
          projectContext: prepared.projectContext,
          requestId: prepared.requestId,
        });
        if (
          request === null ||
          request.projectId !== prepared.projectId ||
          request.requestId !== prepared.requestId ||
          request.requesterUserId !== prepared.requesterUserId
        ) {
          return failUnauthorized();
        }
        if (request.status !== "AWAITING_REQUESTER_APPROVAL") {
          return failStateConflict();
        }
        if (request.version !== prepared.expectedVersion) {
          return failStaleVersion();
        }

        const version = await readLatestPendingVersion(
          transaction,
          prepared,
          this.versionStoreFactory,
          this.now,
        );
        return persistApproval(
          transaction,
          prepared,
          version,
          this.approvalIdFactory,
          this.auditAppendPort,
          requestRepository,
        );
      });
    } catch (error: unknown) {
      return rethrowWrite(error);
    }
  }

  async create(input: RequesterApprovalInput): Promise<RequesterApprovalResult> {
    return this.approve(input);
  }

  async readApproved(
    input: ApprovedContractVersionReadInput,
  ): Promise<ApprovedContractVersionRecord | null> {
    const prepared = parseApprovedReadInput(input);
    try {
      return await this.runInTransaction((transaction) =>
        readApprovedVersion(
          transaction,
          prepared,
          this.versionStoreFactory,
          this.now,
        ),
      );
    } catch (error: unknown) {
      return rethrowRead(error);
    }
  }

  async readApprovedVersion(
    input: ApprovedContractVersionReadInput,
  ): Promise<ApprovedContractVersionRecord | null> {
    return this.readApproved(input);
  }
}

export { TaskContractApprovalStore as RequesterApprovalStore };

export function createTaskContractApprovalStore(
  client: PrismaClient,
  options: TaskContractApprovalStoreOptions = {},
): TaskContractApprovalStore {
  return new TaskContractApprovalStore(client, options);
}

export function createRequesterApprovalStore(
  client: PrismaClient,
  options: TaskContractApprovalStoreOptions = {},
): TaskContractApprovalStore {
  return createTaskContractApprovalStore(client, options);
}

/** Bind Approval, Request, Version, and Audit work to a caller-owned transaction. */
export function createTransactionBoundTaskContractApprovalStore(
  transaction: Prisma.TransactionClient,
  options: TaskContractApprovalStoreOptions = {},
): TaskContractApprovalStore {
  const runInTransaction: TaskContractApprovalTransactionRunner = async <T>(
    operation: TaskContractApprovalTransactionOperation<T>,
  ): Promise<T> => operation(transaction);
  return new TaskContractApprovalStore(transaction, options, runInTransaction);
}

export function createTransactionBoundRequesterApprovalStore(
  transaction: Prisma.TransactionClient,
  options: TaskContractApprovalStoreOptions = {},
): TaskContractApprovalStore {
  return createTransactionBoundTaskContractApprovalStore(transaction, options);
}
