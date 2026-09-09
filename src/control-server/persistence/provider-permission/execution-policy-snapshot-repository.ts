import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";

import {
  parseExecutionId,
  parseProjectId,
  type ExecutionId,
  type ProjectId,
} from "@/src/awop-protocol/contracts";
import type {
  ProviderPermissionAuditAppendInput,
  ProviderPermissionAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  PROVIDER_PERMISSION_POLICY_OWNER_REVOKED_REASON,
  PROVIDER_PERMISSION_POLICY_STOP_REASONS,
  parseProviderPermissionPolicySnapshot,
  type ProviderPermissionPolicyStopReason,
  type ProviderPermissionPolicySnapshot,
} from "@/src/control-server/provider-permission.js";
import {
  projectScopeWhere,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";

export const EXECUTION_POLICY_SNAPSHOT_CONFLICT_CODE =
  "EXECUTION_POLICY_SNAPSHOT_CONFLICT" as const;
export const EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE =
  "EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID" as const;
export const EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE =
  "EXECUTION_POLICY_SNAPSHOT_INVARIANT" as const;
export const EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE_CODE =
  "EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE" as const;

export type ExecutionPolicySnapshotRepositoryErrorCode =
  | typeof EXECUTION_POLICY_SNAPSHOT_CONFLICT_CODE
  | typeof EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE
  | typeof EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE
  | typeof EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE_CODE;

export class ExecutionPolicySnapshotRepositoryError extends Error {
  constructor(readonly code: ExecutionPolicySnapshotRepositoryErrorCode) {
    const message =
      code === EXECUTION_POLICY_SNAPSHOT_CONFLICT_CODE
        ? "Execution policy snapshot already exists with different policy material."
        : code === EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE
          ? "Invalid execution policy snapshot input."
          : code === EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE
            ? "Execution policy snapshot invariant violated."
            : "Execution policy snapshot persistence is unavailable.";
    super(message);
    this.name = "ExecutionPolicySnapshotRepositoryError";
  }
}

export type ExecutionPolicySnapshotRecord = Readonly<{
  executionPolicySnapshotId: string;
  projectId: ProjectId;
  executionId: ExecutionId;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
  projectProviderPermissionId: string;
  runnerProviderAccountPermissionId: string;
  policyVersion: string;
  projectPermissionVersion: number;
  runnerOwnerPermissionVersion: number;
  createdAt: Date;
}>;

export type ExecutionPolicySnapshotCaptureInput = Readonly<{
  projectContext: unknown;
  executionId: unknown;
  snapshot: unknown;
  actorKind?: unknown;
  actorId?: unknown;
  restoreGeneration?: unknown;
  payloadDigest?: unknown;
}>;

export type ExecutionPolicySnapshotReadInput = Readonly<{
  projectContext: unknown;
  executionId: unknown;
}>;

export type ExecutionPolicySnapshotStopWaitingAuditInput = Readonly<{
  projectContext: unknown;
  executionId: unknown;
  snapshot: unknown;
  reason: unknown;
  actorKind?: unknown;
  actorId?: unknown;
  restoreGeneration?: unknown;
  payloadDigest?: unknown;
}>;

export type ExecutionPolicySnapshotRepositoryOptions = Readonly<{
  client: unknown;
  snapshotIdFactory?: () => string;
  auditEventIdFactory?: () => string;
  auditAppendPort?: ProviderPermissionAuditAppendPort;
  now?: () => Date;
}>;

export interface ExecutionPolicySnapshotRepositoryPort {
  capture(
    input: ExecutionPolicySnapshotCaptureInput,
  ): Promise<ExecutionPolicySnapshotRecord>;
  read(
    input: ExecutionPolicySnapshotReadInput,
  ): Promise<ExecutionPolicySnapshotRecord | null>;
}

type SnapshotDelegate = Readonly<{
  findUnique(input: unknown): Promise<unknown>;
  create(input: unknown): Promise<unknown>;
}>;

type SnapshotTransaction = Readonly<{
  executionPolicySnapshot: SnapshotDelegate;
}>;

type SnapshotClient = Readonly<{
  executionPolicySnapshot: SnapshotDelegate;
  $transaction<T>(
    callback: (transaction: SnapshotTransaction) => Promise<T>,
    options?: unknown,
  ): Promise<T>;
}>;

type PreparedCapture = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  executionId: ExecutionId;
  snapshot: ProviderPermissionPolicySnapshot;
  audit: PreparedAuditContext;
}>;

type PreparedRead = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  executionId: ExecutionId;
}>;

type PreparedStopWaitingAudit = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  executionId: ExecutionId;
  snapshot: ProviderPermissionPolicySnapshot;
  reason: ProviderPermissionPolicyStopReason;
  audit: PreparedAuditContext;
}>;

type PreparedAuditContext = Readonly<{
  actorKind: unknown;
  actorId: unknown;
  restoreGeneration: unknown;
  payloadDigest: unknown;
}>;

const SNAPSHOT_SELECT = {
  executionPolicySnapshotId: true,
  projectId: true,
  executionId: true,
  runnerOwnerUserId: true,
  providerId: true,
  adapterId: true,
  accountId: true,
  projectProviderPermissionId: true,
  runnerProviderAccountPermissionId: true,
  policyVersion: true,
  projectPermissionVersion: true,
  runnerOwnerPermissionVersion: true,
  createdAt: true,
} as const;

const CAPTURE_FIELDS = ["projectContext", "executionId", "snapshot"] as const;
const CAPTURE_OPTIONAL_FIELDS = [
  "actorKind",
  "actorId",
  "restoreGeneration",
  "payloadDigest",
] as const;
const READ_FIELDS = ["projectContext", "executionId"] as const;
const STOP_WAITING_AUDIT_FIELDS = [
  "projectContext",
  "executionId",
  "snapshot",
  "reason",
] as const;
const STOP_WAITING_AUDIT_OPTIONAL_FIELDS = [
  "actorKind",
  "actorId",
  "restoreGeneration",
  "payloadDigest",
] as const;
const SAFE_PAYLOAD_DIGEST = `sha256:${"0".repeat(64)}`;

function fail(code: ExecutionPolicySnapshotRepositoryErrorCode): never {
  throw new ExecutionPolicySnapshotRepositoryError(code);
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

function readExactInput(
  value: unknown,
  fields: readonly string[],
  optionalFields: readonly string[] = [],
): Record<string, unknown> {
  if (!isPlainRecord(value)) return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  const allowedFields = new Set([...fields, ...optionalFields]);
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  }
  if (
    keys.some(
      (key) => typeof key !== "string" || !allowedFields.has(key),
    )
  ) {
    return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  }
  for (const field of [...fields, ...optionalFields]) {
    if (optionalFields.includes(field) && !Object.prototype.hasOwnProperty.call(value, field)) {
      continue;
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (
      descriptor === undefined ||
      !("value" in descriptor) ||
      descriptor.value === undefined
    ) {
      return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
    }
  }
  return value;
}

function readField(
  record: Record<string, unknown>,
  field: string,
): unknown {
  const descriptor = Object.getOwnPropertyDescriptor(record, field);
  if (descriptor === undefined || !("value" in descriptor)) {
    return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  }
  return descriptor.value;
}

function optionalField(
  record: Record<string, unknown>,
  field: string,
  fallback: unknown,
): unknown {
  return Object.prototype.hasOwnProperty.call(record, field)
    ? readField(record, field)
    : fallback;
}

function prepareAuditContext(
  input: Record<string, unknown>,
): PreparedAuditContext {
  return Object.freeze({
    actorKind: optionalField(input, "actorKind", "SYSTEM"),
    actorId: optionalField(input, "actorId", "provider-permission-policy"),
    restoreGeneration: optionalField(input, "restoreGeneration", 0),
    payloadDigest: optionalField(input, "payloadDigest", SAFE_PAYLOAD_DIGEST),
  });
}

function parseStopReason(value: unknown): ProviderPermissionPolicyStopReason {
  if (
    typeof value !== "string" ||
    !PROVIDER_PERMISSION_POLICY_STOP_REASONS.some(
      (reason) => reason === value,
    )
  ) {
    return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  }
  return value as ProviderPermissionPolicyStopReason;
}

function parseDate(value: unknown): Date {
  if (!(value instanceof Date)) return fail(EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE);
  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return fail(EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE);
  }
  if (!Number.isFinite(timestamp)) {
    return fail(EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE);
  }
  return new Date(timestamp);
}

function validNow(now: () => Date): Date {
  let value: Date;
  try {
    value = now();
  } catch {
    return fail(EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE_CODE);
  }
  return parseDate(value);
}

function parseGeneratedId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /[\s\u0000-\u001f\u007f\\/]/u.test(value)
  ) {
    return fail(EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE_CODE);
  }
  return value;
}

function prepareCapture(value: unknown): PreparedCapture {
  const input = readExactInput(value, CAPTURE_FIELDS, CAPTURE_OPTIONAL_FIELDS);
  const projectContext = requireProjectContext(readField(input, "projectContext"));
  const projectId = projectScopeWhere(projectContext).projectId as ProjectId;
  let executionId: ExecutionId;
  let snapshot: ProviderPermissionPolicySnapshot;
  try {
    executionId = parseExecutionId(readField(input, "executionId"));
    snapshot = parseProviderPermissionPolicySnapshot(readField(input, "snapshot"));
  } catch {
    return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  }
  if (snapshot.projectId !== projectId) {
    return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  }
  return Object.freeze({
    projectContext,
    projectId,
    executionId,
    snapshot,
    audit: prepareAuditContext(input),
  });
}

function prepareRead(value: unknown): PreparedRead {
  const input = readExactInput(value, READ_FIELDS);
  const projectContext = requireProjectContext(readField(input, "projectContext"));
  const projectId = parseProjectId(projectScopeWhere(projectContext).projectId);
  let executionId: ExecutionId;
  try {
    executionId = parseExecutionId(readField(input, "executionId"));
  } catch {
    return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  }
  return Object.freeze({ projectContext, projectId, executionId });
}

function prepareStopWaitingAudit(
  value: unknown,
): PreparedStopWaitingAudit {
  const input = readExactInput(
    value,
    STOP_WAITING_AUDIT_FIELDS,
    STOP_WAITING_AUDIT_OPTIONAL_FIELDS,
  );
  const projectContext = requireProjectContext(readField(input, "projectContext"));
  const projectId = parseProjectId(projectScopeWhere(projectContext).projectId);
  let executionId: ExecutionId;
  let snapshot: ProviderPermissionPolicySnapshot;
  try {
    executionId = parseExecutionId(readField(input, "executionId"));
    snapshot = parseProviderPermissionPolicySnapshot(readField(input, "snapshot"));
  } catch {
    return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  }
  if (snapshot.projectId !== projectId) {
    return fail(EXECUTION_POLICY_SNAPSHOT_INPUT_INVALID_CODE);
  }
  return Object.freeze({
    projectContext,
    projectId,
    executionId,
    snapshot,
    reason: parseStopReason(readField(input, "reason")),
    audit: prepareAuditContext(input),
  });
}

function parsePersistedRecord(value: unknown): ExecutionPolicySnapshotRecord {
  if (!isPlainRecord(value)) return fail(EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE);
  try {
    const projectId = parseProjectId(value.projectId);
    const executionId = parseExecutionId(value.executionId);
    const snapshot = parseProviderPermissionPolicySnapshot({
      outcome: "ALLOWED",
      projectId,
      runnerOwnerUserId: value.runnerOwnerUserId,
      providerId: value.providerId,
      adapterId: value.adapterId,
      accountId: value.accountId,
      projectProviderPermissionId: value.projectProviderPermissionId,
      runnerProviderAccountPermissionId: value.runnerProviderAccountPermissionId,
      policyVersion: {
        projectPermissionVersion: value.projectPermissionVersion,
        runnerOwnerPermissionVersion: value.runnerOwnerPermissionVersion,
      },
      policyVersionKey: value.policyVersion,
    });
    return Object.freeze({
      executionPolicySnapshotId: parseGeneratedId(value.executionPolicySnapshotId),
      projectId,
      executionId,
      runnerOwnerUserId: snapshot.runnerOwnerUserId,
      providerId: snapshot.providerId,
      adapterId: snapshot.adapterId,
      accountId: snapshot.accountId,
      projectProviderPermissionId: snapshot.projectProviderPermissionId,
      runnerProviderAccountPermissionId: snapshot.runnerProviderAccountPermissionId,
      policyVersion: snapshot.policyVersionKey,
      projectPermissionVersion: snapshot.policyVersion.projectPermissionVersion,
      runnerOwnerPermissionVersion:
        snapshot.policyVersion.runnerOwnerPermissionVersion,
      createdAt: parseDate(value.createdAt),
    });
  } catch {
    return fail(EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE);
  }
}

function readWhere(input: PreparedRead): Record<string, unknown> {
  return {
    projectId_executionId: {
      projectId: input.projectId,
      executionId: input.executionId,
    },
  };
}

function equivalent(
  persisted: ExecutionPolicySnapshotRecord,
  input: PreparedCapture,
): boolean {
  return equivalentSnapshot(
    persisted,
    input.projectId,
    input.executionId,
    input.snapshot,
  );
}

function equivalentSnapshot(
  persisted: ExecutionPolicySnapshotRecord,
  projectId: ProjectId,
  executionId: ExecutionId,
  snapshot: ProviderPermissionPolicySnapshot,
): boolean {
  return (
    persisted.projectId === projectId &&
    persisted.executionId === executionId &&
    persisted.runnerOwnerUserId === snapshot.runnerOwnerUserId &&
    persisted.providerId === snapshot.providerId &&
    persisted.adapterId === snapshot.adapterId &&
    persisted.accountId === snapshot.accountId &&
    persisted.projectProviderPermissionId ===
      snapshot.projectProviderPermissionId &&
    persisted.runnerProviderAccountPermissionId ===
      snapshot.runnerProviderAccountPermissionId &&
    persisted.policyVersion === snapshot.policyVersionKey &&
    persisted.projectPermissionVersion ===
      snapshot.policyVersion.projectPermissionVersion &&
    persisted.runnerOwnerPermissionVersion ===
      snapshot.policyVersion.runnerOwnerPermissionVersion
  );
}

function isPrismaCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === code
  );
}

function rethrow(error: unknown): never {
  if (error instanceof ExecutionPolicySnapshotRepositoryError) throw error;
  if (isPrismaCode(error, "P2002")) {
    return fail(EXECUTION_POLICY_SNAPSHOT_CONFLICT_CODE);
  }
  return fail(EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE_CODE);
}

function snapshotData(
  input: PreparedCapture,
  snapshotId: string,
  createdAt: Date,
): Record<string, unknown> {
  return {
    executionPolicySnapshotId: snapshotId,
    projectId: input.projectId,
    executionId: input.executionId,
    runnerOwnerUserId: input.snapshot.runnerOwnerUserId,
    providerId: input.snapshot.providerId,
    adapterId: input.snapshot.adapterId,
    accountId: input.snapshot.accountId,
    projectProviderPermissionId: input.snapshot.projectProviderPermissionId,
    runnerProviderAccountPermissionId:
      input.snapshot.runnerProviderAccountPermissionId,
    policyVersion: input.snapshot.policyVersionKey,
    projectPermissionVersion:
      input.snapshot.policyVersion.projectPermissionVersion,
    runnerOwnerPermissionVersion:
      input.snapshot.policyVersion.runnerOwnerPermissionVersion,
    createdAt,
  };
}

export class ExecutionPolicySnapshotRepository
  implements ExecutionPolicySnapshotRepositoryPort
{
  private readonly client: SnapshotClient;
  private readonly snapshotIdFactory: () => string;
  private readonly auditEventIdFactory: () => string;
  private readonly auditAppendPort: ProviderPermissionAuditAppendPort | undefined;
  private readonly now: () => Date;

  constructor(options: ExecutionPolicySnapshotRepositoryOptions) {
    if (
      typeof options !== "object" ||
      options === null ||
      typeof options.client !== "object" ||
      options.client === null ||
      typeof (options.client as { $transaction?: unknown }).$transaction !==
        "function" ||
      (options.snapshotIdFactory !== undefined &&
        typeof options.snapshotIdFactory !== "function") ||
      (options.auditEventIdFactory !== undefined &&
        typeof options.auditEventIdFactory !== "function") ||
      (options.auditAppendPort !== undefined &&
        (typeof options.auditAppendPort !== "object" ||
          options.auditAppendPort === null ||
          typeof options.auditAppendPort.appendProviderPermission !==
            "function")) ||
      (options.now !== undefined && typeof options.now !== "function")
    ) {
      throw new ExecutionPolicySnapshotRepositoryError(
        EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE_CODE,
      );
    }
    this.client = options.client as unknown as SnapshotClient;
    this.snapshotIdFactory = options.snapshotIdFactory ?? randomUUID;
    this.auditEventIdFactory = options.auditEventIdFactory ?? randomUUID;
    this.auditAppendPort = options.auditAppendPort;
    this.now = options.now ?? (() => new Date());
  }

  async read(
    input: ExecutionPolicySnapshotReadInput,
  ): Promise<ExecutionPolicySnapshotRecord | null> {
    const prepared = prepareRead(input);
    try {
      return await this.client.$transaction(async (transaction) => {
        const row = await transaction.executionPolicySnapshot.findUnique({
          where: readWhere(prepared),
          select: SNAPSHOT_SELECT,
        });
        return row === null ? null : parsePersistedRecord(row);
      });
    } catch (error: unknown) {
      return rethrow(error);
    }
  }

  async readInTransaction(
    transaction: Prisma.TransactionClient,
    input: ExecutionPolicySnapshotReadInput,
  ): Promise<ExecutionPolicySnapshotRecord | null> {
    const prepared = prepareRead(input);
    try {
      const row = await (
        transaction as unknown as SnapshotTransaction
      ).executionPolicySnapshot.findUnique({
        where: readWhere(prepared),
        select: SNAPSHOT_SELECT,
      });
      return row === null ? null : parsePersistedRecord(row);
    } catch (error: unknown) {
      return rethrow(error);
    }
  }

  async capture(
    input: ExecutionPolicySnapshotCaptureInput,
  ): Promise<ExecutionPolicySnapshotRecord> {
    const prepared = prepareCapture(input);
    try {
      return await this.client.$transaction((transaction) =>
        this.capturePreparedInTransaction(transaction, prepared),
      );
    } catch (error: unknown) {
      return rethrow(error);
    }
  }

  /** Capture and Audit using the transaction supplied by the caller. */
  async captureInTransaction(
    transaction: Prisma.TransactionClient,
    input: ExecutionPolicySnapshotCaptureInput,
  ): Promise<ExecutionPolicySnapshotRecord> {
    const prepared = prepareCapture(input);
    try {
      return await this.capturePreparedInTransaction(
        transaction as unknown as SnapshotTransaction,
        prepared,
      );
    } catch (error: unknown) {
      return rethrow(error);
    }
  }

  private async capturePreparedInTransaction(
    transaction: SnapshotTransaction,
    prepared: PreparedCapture,
  ): Promise<ExecutionPolicySnapshotRecord> {
    const existing = await transaction.executionPolicySnapshot.findUnique({
      where: readWhere(prepared),
      select: SNAPSHOT_SELECT,
    });
    if (existing !== null) {
      const persisted = parsePersistedRecord(existing);
      if (!equivalent(persisted, prepared)) {
        return fail(EXECUTION_POLICY_SNAPSHOT_CONFLICT_CODE);
      }
      return persisted;
    }

    let snapshotId: string;
    try {
      snapshotId = parseGeneratedId(this.snapshotIdFactory());
    } catch {
      return fail(EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE_CODE);
    }
    const createdAt = validNow(this.now);
    const created = await transaction.executionPolicySnapshot.create({
      data: snapshotData(prepared, snapshotId, createdAt),
      select: SNAPSHOT_SELECT,
    });
    const persisted = parsePersistedRecord(created);
    if (!equivalent(persisted, prepared)) {
      return fail(EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE);
    }
    await this.appendSnapshotAudit(transaction, prepared, persisted.createdAt);
    return persisted;
  }

  /** Append the STOP_WAITING transition to the caller-owned transaction. */
  async appendStopWaitingAudit(
    transaction: Prisma.TransactionClient,
    input: ExecutionPolicySnapshotStopWaitingAuditInput,
  ): Promise<void> {
    if (this.auditAppendPort === undefined) {
      return fail(EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE_CODE);
    }
    const prepared = prepareStopWaitingAudit(input);
    try {
      const persisted = await (
        transaction as unknown as SnapshotTransaction
      ).executionPolicySnapshot.findUnique({
        where: readWhere({
          projectContext: prepared.projectContext,
          projectId: prepared.projectId,
          executionId: prepared.executionId,
        }),
        select: SNAPSHOT_SELECT,
      });
      if (persisted === null) {
        return fail(EXECUTION_POLICY_SNAPSHOT_INVARIANT_CODE);
      }
      const persistedRecord = parsePersistedRecord(persisted);
      if (
        !equivalentSnapshot(
          persistedRecord,
          prepared.projectId,
          prepared.executionId,
          prepared.snapshot,
        )
      ) {
        return fail(EXECUTION_POLICY_SNAPSHOT_CONFLICT_CODE);
      }

      const createdAt = validNow(this.now);
      const auditEventId = parseGeneratedId(this.auditEventIdFactory());
      const ownerPermissionRevoked =
        prepared.reason === PROVIDER_PERMISSION_POLICY_OWNER_REVOKED_REASON;
      const auditInput: ProviderPermissionAuditAppendInput = {
        auditEventId,
        projectContext: prepared.projectContext,
        actorKind: prepared.audit.actorKind,
        actorId: prepared.audit.actorId,
        subjectKind: "EXECUTION",
        subjectId: prepared.executionId,
        executionId: prepared.executionId,
        eventKind: "CREDENTIAL_REVOKED",
        outcome: "ACCEPTED",
        payloadDigest: prepared.audit.payloadDigest,
        safeMetadata: {
          permissionKind: ownerPermissionRevoked
            ? "RUNNER_OWNER_PROVIDER_ACCOUNT"
            : "PROJECT_PROVIDER_ADAPTER",
          providerId: prepared.snapshot.providerId,
          adapterId: prepared.snapshot.adapterId,
          accountId: prepared.snapshot.accountId,
          policyVersion: prepared.snapshot.policyVersionKey,
          projectPermissionVersion:
            prepared.snapshot.policyVersion.projectPermissionVersion,
          runnerOwnerPermissionVersion:
            prepared.snapshot.policyVersion.runnerOwnerPermissionVersion,
          action: "STOP_WAITING",
          reason: prepared.reason,
        },
        restoreGeneration: prepared.audit.restoreGeneration,
        createdAt,
      };
      await this.auditAppendPort.appendProviderPermission(
        transaction,
        auditInput,
      );
    } catch (error: unknown) {
      return rethrow(error);
    }
  }

  async appendStopWaitingAuditInTransaction(
    transaction: Prisma.TransactionClient,
    input: ExecutionPolicySnapshotStopWaitingAuditInput,
  ): Promise<void> {
    return this.appendStopWaitingAudit(transaction, input);
  }

  private async appendSnapshotAudit(
    transaction: SnapshotTransaction,
    prepared: PreparedCapture,
    createdAt: Date,
  ): Promise<void> {
    if (this.auditAppendPort === undefined) {
      return fail(EXECUTION_POLICY_SNAPSHOT_UNAVAILABLE_CODE);
    }
    const auditEventId = parseGeneratedId(this.auditEventIdFactory());
    const auditInput: ProviderPermissionAuditAppendInput = {
      auditEventId,
      projectContext: prepared.projectContext,
      actorKind: prepared.audit.actorKind,
      actorId: prepared.audit.actorId,
      subjectKind: "EXECUTION",
      subjectId: prepared.executionId,
      executionId: prepared.executionId,
      eventKind: "STATE_CHANGE",
      outcome: "ACCEPTED",
      payloadDigest: prepared.audit.payloadDigest,
      safeMetadata: {
        permissionKind: "PROJECT_PROVIDER_ADAPTER",
        providerId: prepared.snapshot.providerId,
        adapterId: prepared.snapshot.adapterId,
        accountId: prepared.snapshot.accountId,
        policyVersion: prepared.snapshot.policyVersionKey,
        projectPermissionVersion:
          prepared.snapshot.policyVersion.projectPermissionVersion,
        runnerOwnerPermissionVersion:
          prepared.snapshot.policyVersion.runnerOwnerPermissionVersion,
        action: "SNAPSHOT_CAPTURE",
      },
      restoreGeneration: prepared.audit.restoreGeneration,
      createdAt,
    };
    await this.auditAppendPort.appendProviderPermission(
      transaction as unknown as Prisma.TransactionClient,
      auditInput,
    );
  }
}

export const createExecutionPolicySnapshotRepository = (
  options: ExecutionPolicySnapshotRepositoryOptions,
): ExecutionPolicySnapshotRepository =>
  new ExecutionPolicySnapshotRepository(options);
