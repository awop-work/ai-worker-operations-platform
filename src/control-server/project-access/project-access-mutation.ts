import type { Prisma, PrismaClient } from "@prisma/client";

import {
  AUDIT_ACTOR_KINDS,
  type AuditActorKind,
} from "@/src/control-server/persistence/audit-context.js";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  revokeProjectRunnerBindingsInTransaction,
  type ProjectRunnerBindingRevocationInput,
  type ProjectRunnerBindingRevocationResult,
} from "@/src/control-server/persistence/repository-runner-binding.js";
import {
  parseEventId,
  parsePayloadDigest,
  parseProjectId,
  parseRestoreGeneration,
  parseTaskId,
  type EventId,
  type PayloadDigest,
  type ProjectId,
  type RestoreGeneration,
  type TaskId,
} from "@/src/shared/contracts.js";
import {
  redactLogAttributes,
  type SafeLogAttributes,
} from "@/src/shared/structured-logging.js";
import {
  parseProjectOperation,
  parseProjectPermissionMatrix,
  parseProjectRole,
  PROJECT_OPERATIONS,
  PROJECT_ROLES,
  type ProjectOperation,
  type ProjectPermissionMatrix,
  type ProjectRole,
} from "@/src/control-server/authorization/role-permissions-contract.js";

/** The finite outcomes used by IP-13 for this integration boundary. */
export const PROJECT_ACCESS_ACTION_OUTCOMES = [
  "CONTINUE",
  "STOP_WAITING",
  "REAUTH_REQUIRED",
  "CANCEL",
  "REJECT_NO_SIDE_EFFECT",
] as const;

export type ProjectAccessActionOutcome =
  (typeof PROJECT_ACCESS_ACTION_OUTCOMES)[number];

export const PROJECT_ACCESS_MEMBERSHIP_REVOKED_REASON =
  "PROJECT_MEMBERSHIP_REVOKED" as const;
export const PROJECT_ACCESS_ROLE_PERMISSION_REVOKED_REASON =
  "PROJECT_ROLE_PERMISSION_REVOKED" as const;
export const PROJECT_ACCESS_PERMISSION_REVOKED_REASON =
  "PROJECT_PERMISSION_REVOKED" as const;
export const PROJECT_ACCESS_PERMISSION_RETAINED_REASON =
  "PROJECT_PERMISSION_RETAINED" as const;
export const PROJECT_ACCESS_NO_ACTIVE_TASK_REASON =
  "NO_ACTIVE_TASK" as const;
export const PROJECT_ACCESS_STATE_UNDEFINED_REASON =
  "PROJECT_ACCESS_STATE_UNDEFINED" as const;
export const PROJECT_ACCESS_EVENT_REPLAY_CONFLICT_REASON =
  "EVENT_REPLAY_CONFLICT" as const;
export const PROJECT_ACCESS_ADMIN_SELF_EXIT_REASON =
  "ADMIN_SELF_EXIT" as const;
export const PROJECT_ACCESS_INPUT_INVALID_REASON =
  "PROJECT_ACCESS_INPUT_INVALID" as const;

export type ProjectAccessActionReason =
  | typeof PROJECT_ACCESS_MEMBERSHIP_REVOKED_REASON
  | typeof PROJECT_ACCESS_ROLE_PERMISSION_REVOKED_REASON
  | typeof PROJECT_ACCESS_PERMISSION_REVOKED_REASON
  | typeof PROJECT_ACCESS_PERMISSION_RETAINED_REASON
  | typeof PROJECT_ACCESS_NO_ACTIVE_TASK_REASON
  | typeof PROJECT_ACCESS_STATE_UNDEFINED_REASON
  | typeof PROJECT_ACCESS_EVENT_REPLAY_CONFLICT_REASON
  | typeof PROJECT_ACCESS_ADMIN_SELF_EXIT_REASON
  | typeof PROJECT_ACCESS_INPUT_INVALID_REASON;

export type ProjectAccessMutationDecision = Readonly<{
  outcome: ProjectAccessActionOutcome;
  reason: ProjectAccessActionReason;
}>;

export const PROJECT_ACCESS_TASK_STATES = [
  "IN_PROGRESS",
] as const;
export type ProjectAccessTaskState = (typeof PROJECT_ACCESS_TASK_STATES)[number];
const PROJECT_ACCESS_KNOWN_TASK_STATES = [
  "READY",
  "IN_PROGRESS",
  "WAITING",
  "REVIEW",
  "CANCELING",
  "DONE",
  "CANCELED",
] as const;

export const PROJECT_ACCESS_AUDIT_EVENT_KIND = "STATE_CHANGE" as const;
export const PROJECT_ACCESS_AUDIT_ACTIONS = [
  "PROJECT_EXIT",
  "ROLE_CHANGE",
  "PERMISSION_CHANGE",
] as const;
export type ProjectAccessAuditAction =
  (typeof PROJECT_ACCESS_AUDIT_ACTIONS)[number];

export const PROJECT_ACCESS_AUDIT_SUBJECT_KINDS = [
  "PROJECT",
  "MEMBERSHIP",
  "TASK",
  "RUNNER",
] as const;
export type ProjectAccessAuditSubjectKind =
  (typeof PROJECT_ACCESS_AUDIT_SUBJECT_KINDS)[number];

export type ProjectAccessTask = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  displayState: ProjectAccessTaskState;
  assigneeUserId: string | null;
  /** The assignee's current Project role, when the row is available. */
  roleKey?: ProjectRole;
  /** Defaults to TASK_EXECUTE because Task has no second permission column. */
  requiredOperation: ProjectOperation;
}>;

export type ProjectAccessTaskQuery = Readonly<{
  projectContext: ProjectContext;
  assigneeUserId?: string;
  roleKey?: ProjectRole;
}>;

export interface ProjectAccessTaskReader {
  listActiveTasks(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessTaskQuery,
  ): PromiseLike<readonly unknown[]> | readonly unknown[];
}

export interface ProjectAccessPermissionMatrixReader {
  read(
    transaction: Prisma.TransactionClient,
    projectContext: ProjectContext,
  ): PromiseLike<ProjectPermissionMatrix | null> | ProjectPermissionMatrix | null;
}

export type ProjectRunnerBindingRevocation = Readonly<{
  projectContext: ProjectContext;
  ownerUserId: string;
  changedByUserId: string | null;
  revokedAt: Date;
}>;

export interface ProjectRunnerBindingRevocationPort {
  revokeInTransaction(
    transaction: Prisma.TransactionClient,
    input: ProjectRunnerBindingRevocation,
  ): PromiseLike<ProjectRunnerBindingRevocationResult> | ProjectRunnerBindingRevocationResult;
}

export type BrowserProjectAccessRevocation = Readonly<{
  projectContext: ProjectContext;
  userId: string;
  actorKind: AuditActorKind;
  actorId: string;
  restoreGeneration: RestoreGeneration;
  revokedAt: Date;
}>;

export interface BrowserProjectAccessRevocationPort {
  revokeProjectAccess(
    transaction: Prisma.TransactionClient,
    input: BrowserProjectAccessRevocation,
  ): PromiseLike<void> | void;
}

export type ProjectTaskWaitingEvent = Readonly<{
  eventId: EventId;
  projectContext: ProjectContext;
  taskId: TaskId;
  outcome: typeof PROJECT_ACCESS_STOP_WAITING_OUTCOME;
  reason: ProjectAccessActionReason;
  actorKind: AuditActorKind;
  actorId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
}>;

export const PROJECT_ACCESS_STOP_WAITING_OUTCOME = "STOP_WAITING" as const;
export const PROJECT_ACCESS_WAITING_EVENT_RESULTS = [
  "EMITTED",
  "REPLAY",
  "CONFLICT",
] as const;
export type ProjectAccessWaitingEventResult =
  (typeof PROJECT_ACCESS_WAITING_EVENT_RESULTS)[number];

/**
 * Implementations must make publish idempotent by eventId. A durable adapter
 * can use an existing outbox/event store; this Ticket does not add a Task
 * state-machine table or mutate Task rows.
 */
export interface ProjectTaskWaitingEventPort {
  publish(
    transaction: Prisma.TransactionClient,
    input: ProjectTaskWaitingEvent,
  ):
    | PromiseLike<ProjectAccessWaitingEventResult | void>
    | ProjectAccessWaitingEventResult
    | void;
}

export type ProjectAccessAuditAppendInput = Readonly<{
  auditEventId: EventId;
  eventId: EventId;
  eventKind: typeof PROJECT_ACCESS_AUDIT_EVENT_KIND;
  subjectKind: ProjectAccessAuditSubjectKind;
  subjectId: string;
  action: ProjectAccessAuditAction;
  outcome: ProjectAccessActionOutcome;
  auditOutcome: "ACCEPTED" | "REJECTED";
  reason: ProjectAccessActionReason;
  actorKind: AuditActorKind;
  actorId: string;
  projectContext: ProjectContext;
  restoreGeneration: RestoreGeneration;
  payloadDigest?: PayloadDigest;
  safeMetadata: SafeLogAttributes;
  createdAt: Date;
}>;

export interface ProjectAccessAuditAppendPort {
  append(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessAuditAppendInput,
  ): PromiseLike<void> | void;
}

export type ProjectAccessMutationOptions = Readonly<{
  client?: PrismaClient;
  taskReader?: ProjectAccessTaskReader;
  permissionMatrixReader?: ProjectAccessPermissionMatrixReader;
  runnerBindingRevocationPort?: ProjectRunnerBindingRevocationPort;
  browserProjectAccessRevocationPort?: BrowserProjectAccessRevocationPort;
  waitingEventPort?: ProjectTaskWaitingEventPort;
  auditAppendPort?: ProjectAccessAuditAppendPort;
}>;

export const PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE =
  "PROJECT_ACCESS_MUTATION_INPUT_INVALID" as const;
export const PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE =
  "PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION" as const;
export const PROJECT_ACCESS_MUTATION_EVENT_CONFLICT_CODE =
  "PROJECT_ACCESS_MUTATION_EVENT_CONFLICT" as const;

export type ProjectAccessMutationErrorCode =
  | typeof PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE
  | typeof PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE
  | typeof PROJECT_ACCESS_MUTATION_EVENT_CONFLICT_CODE;

export class ProjectAccessMutationError extends Error {
  constructor(
    readonly code: ProjectAccessMutationErrorCode,
    readonly field?: string,
  ) {
    const message =
      code === PROJECT_ACCESS_MUTATION_EVENT_CONFLICT_CODE
        ? "Project access event identity conflicts with a previous event."
        : code === PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE
          ? "Project access mutation invariant violated."
          : field === undefined
            ? "Invalid project access mutation input."
            : `Invalid project access mutation input field: ${field}`;
    super(message);
    this.name = "ProjectAccessMutationError";
  }
}

type CommonInput = Readonly<{
  projectContext: ProjectContext;
  actorKind: AuditActorKind;
  actorId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  eventId?: EventId;
  payloadDigest?: PayloadDigest;
  safeMetadata?: SafeLogAttributes;
}>;

export type ProjectAccessMembershipLeaveInput = Readonly<{
  projectContext: ProjectContext;
  actorKind: AuditActorKind;
  actorId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  userId: string;
  previousRole?: ProjectRole;
  activeAdminCountBefore?: number;
  expectedVersion?: number;
  eventId?: EventId;
  payloadDigest?: PayloadDigest;
  safeMetadata?: SafeLogAttributes;
}>;

export type ProjectAccessRoleChangeInput = Readonly<{
  projectContext: ProjectContext;
  actorKind: AuditActorKind;
  actorId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  userId: string;
  previousRole: ProjectRole;
  nextRole: ProjectRole;
  expectedVersion?: number;
  eventId?: EventId;
  payloadDigest?: PayloadDigest;
  safeMetadata?: SafeLogAttributes;
  /** Optional direct matrix is useful for deterministic unit boundaries. */
  nextMatrix?: ProjectPermissionMatrix;
}>;

export type ProjectAccessPermissionChangeInput = Readonly<{
  projectContext: ProjectContext;
  actorKind: AuditActorKind;
  actorId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  roleKey: ProjectRole;
  operationKey: ProjectOperation;
  previousEnabled: boolean;
  enabled: boolean;
  expectedVersion?: number;
  eventId?: EventId;
  payloadDigest?: PayloadDigest;
  safeMetadata?: SafeLogAttributes;
  currentMatrix?: ProjectPermissionMatrix;
  nextMatrix?: ProjectPermissionMatrix;
}>;

export interface ProjectAccessMutationPort {
  onMembershipLeave?(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessMembershipLeaveInput,
  ): PromiseLike<ProjectAccessMutationDecision | void> | ProjectAccessMutationDecision | void;
  onRoleChange?(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessRoleChangeInput,
  ): PromiseLike<ProjectAccessMutationDecision | void> | ProjectAccessMutationDecision | void;
  onPermissionChange?(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessPermissionChangeInput,
  ): PromiseLike<ProjectAccessMutationDecision | void> | ProjectAccessMutationDecision | void;
}

type PreparedMembershipLeave = CommonInput &
  Readonly<{
    userId: string;
    previousRole?: ProjectRole;
    activeAdminCountBefore?: number;
    expectedVersion?: number;
  }>;

type PreparedRoleChange = CommonInput &
  Readonly<{
    userId: string;
    previousRole: ProjectRole;
    nextRole: ProjectRole;
    expectedVersion?: number;
    nextMatrix?: ProjectPermissionMatrix;
    matrixInvalid: boolean;
  }>;

type PreparedPermissionChange = CommonInput &
  Readonly<{
    roleKey: ProjectRole;
    operationKey: ProjectOperation;
    previousEnabled: boolean;
    enabled: boolean;
    expectedVersion?: number;
    currentMatrix?: ProjectPermissionMatrix;
    nextMatrix?: ProjectPermissionMatrix;
    matrixInvalid: boolean;
  }>;

type ReplayEntry = Readonly<{
  fingerprint: string;
  decision: ProjectAccessMutationDecision;
}>;

const TASK_SELECT = {
  taskId: true,
  projectId: true,
  displayState: true,
  assigneeUserId: true,
  assigneeMembership: {
    select: {
      projectId: true,
      userId: true,
      roleKey: true,
      status: true,
      leftAt: true,
    },
  },
} as const;

const PERMISSION_SELECT = {
  projectId: true,
  roleKey: true,
  operationKey: true,
  enabled: true,
  version: true,
} as const;

const COMMON_FIELDS = [
  "projectContext",
  "actorKind",
  "actorId",
  "restoreGeneration",
  "createdAt",
  "eventId",
  "payloadDigest",
  "safeMetadata",
] as const;

const MEMBERSHIP_LEAVE_FIELDS = [
  ...COMMON_FIELDS,
  "userId",
  "previousRole",
  "activeAdminCountBefore",
  "expectedVersion",
] as const;

const ROLE_CHANGE_FIELDS = [
  ...COMMON_FIELDS,
  "userId",
  "previousRole",
  "nextRole",
  "expectedVersion",
  "nextMatrix",
] as const;

const PERMISSION_CHANGE_FIELDS = [
  ...COMMON_FIELDS,
  "roleKey",
  "operationKey",
  "previousEnabled",
  "enabled",
  "expectedVersion",
  "currentMatrix",
  "nextMatrix",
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

function hasOwn(value: Record<string, unknown>, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function readInput(
  value: unknown,
  fields: readonly string[],
): Record<string, unknown> | null {
  if (!isPlainRecord(value)) return null;
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return null;
  }
  if (
    keys.some(
      (key) => typeof key !== "string" || !fields.includes(key),
    )
  ) {
    return null;
  }
  for (const key of keys) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      return null;
    }
    if (descriptor === undefined || !("value" in descriptor)) return null;
  }
  return value;
}

function required(
  value: Record<string, unknown>,
  field: string,
): unknown {
  if (!hasOwn(value, field) || value[field] === undefined) {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      field,
    );
  }
  return value[field];
}

function optional(value: Record<string, unknown>, field: string): unknown {
  return hasOwn(value, field) && value[field] !== undefined
    ? value[field]
    : undefined;
}

function safeIdentifier(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f\\/]/u.test(value)
  ) {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      field,
    );
  }
  return value;
}

function safeDate(value: unknown, field: string): Date {
  if (!(value instanceof Date)) {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      field,
    );
  }
  let timestamp: number;
  try {
    timestamp = value.getTime();
  } catch {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      field,
    );
  }
  if (!Number.isFinite(timestamp)) {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      field,
    );
  }
  return new Date(timestamp);
}

function parseActorKind(value: unknown): AuditActorKind {
  if (
    typeof value === "string" &&
    AUDIT_ACTOR_KINDS.some((actorKind) => actorKind === value)
  ) {
    return value as AuditActorKind;
  }
  throw new ProjectAccessMutationError(
    PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
    "actorKind",
  );
}

function parseSafeMetadata(value: unknown): SafeLogAttributes | undefined {
  if (value === undefined) return undefined;
  try {
    return Object.freeze({ ...redactLogAttributes(value) });
  } catch {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      "safeMetadata",
    );
  }
}

function parseOptionalVersion(
  value: unknown,
  field = "expectedVersion",
): number | undefined {
  if (value === undefined) return undefined;
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      field,
    );
  }
  return value;
}

function parseOptionalRole(
  value: unknown,
  field: string,
): ProjectRole | undefined {
  if (value === undefined) return undefined;
  try {
    return parseProjectRole(value);
  } catch {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      field,
    );
  }
}

function parseOptionalMatrix(
  value: unknown,
): ProjectPermissionMatrix | undefined {
  if (value === undefined) return undefined;
  try {
    return parseProjectPermissionMatrix(value);
  } catch {
    return undefined;
  }
}

function parseCommon(
  input: Record<string, unknown>,
): CommonInput {
  let projectContext: ProjectContext;
  try {
    projectContext = requireProjectContext(required(input, "projectContext"));
  } catch (error: unknown) {
    if (error instanceof ProjectAccessMutationError) throw error;
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      "projectContext",
    );
  }

  const restoreGenerationValue = required(input, "restoreGeneration");
  let restoreGeneration: RestoreGeneration;
  try {
    restoreGeneration = parseRestoreGeneration(restoreGenerationValue);
  } catch {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      "restoreGeneration",
    );
  }

  const eventIdValue = optional(input, "eventId");
  let eventId: EventId | undefined;
  if (eventIdValue !== undefined) {
    try {
      eventId = parseEventId(eventIdValue);
    } catch {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
        "eventId",
      );
    }
  }

  const digestValue = optional(input, "payloadDigest");
  let payloadDigest: PayloadDigest | undefined;
  if (digestValue !== undefined) {
    try {
      payloadDigest = parsePayloadDigest(digestValue);
    } catch {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
        "payloadDigest",
      );
    }
  }

  return Object.freeze({
    projectContext,
    actorKind: parseActorKind(required(input, "actorKind")),
    actorId: safeIdentifier(required(input, "actorId"), "actorId"),
    restoreGeneration,
    createdAt: safeDate(required(input, "createdAt"), "createdAt"),
    ...(eventId === undefined ? {} : { eventId }),
    ...(payloadDigest === undefined ? {} : { payloadDigest }),
    ...(optional(input, "safeMetadata") === undefined
      ? {}
      : { safeMetadata: parseSafeMetadata(optional(input, "safeMetadata")) }),
  });
}

function prepareMembershipLeave(value: unknown): PreparedMembershipLeave {
  const input = readInput(value, MEMBERSHIP_LEAVE_FIELDS);
  if (input === null) {
    throw new ProjectAccessMutationError(PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE);
  }
  const previousRole = parseOptionalRole(
    optional(input, "previousRole"),
    "previousRole",
  );
  const activeAdminCountBefore = parseOptionalVersion(
    optional(input, "activeAdminCountBefore"),
    "activeAdminCountBefore",
  );
  return Object.freeze({
    ...parseCommon(input),
    userId: safeIdentifier(required(input, "userId"), "userId"),
    ...(previousRole === undefined ? {} : { previousRole }),
    ...(activeAdminCountBefore === undefined
      ? {}
      : { activeAdminCountBefore }),
    ...(() => {
      const expectedVersion = parseOptionalVersion(
        optional(input, "expectedVersion"),
      );
      return expectedVersion === undefined ? {} : { expectedVersion };
    })(),
  });
}

function prepareRoleChange(value: unknown): PreparedRoleChange {
  const input = readInput(value, ROLE_CHANGE_FIELDS);
  if (input === null) {
    throw new ProjectAccessMutationError(PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE);
  }
  let previousRole: ProjectRole;
  let nextRole: ProjectRole;
  try {
    previousRole = parseProjectRole(required(input, "previousRole"));
    nextRole = parseProjectRole(required(input, "nextRole"));
  } catch (error: unknown) {
    if (error instanceof ProjectAccessMutationError) throw error;
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      "roleKey",
    );
  }
  const matrixValue = optional(input, "nextMatrix");
  const nextMatrix = parseOptionalMatrix(matrixValue);
  return Object.freeze({
    ...parseCommon(input),
    userId: safeIdentifier(required(input, "userId"), "userId"),
    previousRole,
    nextRole,
    ...(parseOptionalVersion(optional(input, "expectedVersion")) === undefined
      ? {}
      : {
          expectedVersion: parseOptionalVersion(
            optional(input, "expectedVersion"),
          ),
        }),
    ...(nextMatrix === undefined ? {} : { nextMatrix }),
    matrixInvalid: matrixValue !== undefined && nextMatrix === undefined,
  });
}

function preparePermissionChange(
  value: unknown,
): PreparedPermissionChange {
  const input = readInput(value, PERMISSION_CHANGE_FIELDS);
  if (input === null) {
    throw new ProjectAccessMutationError(PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE);
  }

  let roleKey: ProjectRole;
  let operationKey: ProjectOperation;
  try {
    roleKey = parseProjectRole(required(input, "roleKey"));
    operationKey = parseProjectOperation(required(input, "operationKey"));
  } catch (error: unknown) {
    if (error instanceof ProjectAccessMutationError) throw error;
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      "roleKey",
    );
  }
  const previousEnabled = required(input, "previousEnabled");
  const enabled = required(input, "enabled");
  if (typeof previousEnabled !== "boolean") {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      "previousEnabled",
    );
  }
  if (typeof enabled !== "boolean") {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INPUT_INVALID_CODE,
      "enabled",
    );
  }

  const currentMatrixValue = optional(input, "currentMatrix");
  const nextMatrixValue = optional(input, "nextMatrix");
  const currentMatrix = parseOptionalMatrix(currentMatrixValue);
  const nextMatrix = parseOptionalMatrix(nextMatrixValue);
  const matrixValuesConflict =
    (currentMatrix !== undefined &&
      currentMatrix[roleKey][operationKey] !== previousEnabled) ||
    (nextMatrix !== undefined &&
      nextMatrix[roleKey][operationKey] !== enabled);
  return Object.freeze({
    ...parseCommon(input),
    roleKey,
    operationKey,
    previousEnabled,
    enabled,
    ...(parseOptionalVersion(optional(input, "expectedVersion")) === undefined
      ? {}
      : {
          expectedVersion: parseOptionalVersion(
            optional(input, "expectedVersion"),
          ),
        }),
    ...(currentMatrix === undefined ? {} : { currentMatrix }),
    ...(nextMatrix === undefined ? {} : { nextMatrix }),
    matrixInvalid:
      currentMatrixValue === undefined ||
      currentMatrix === undefined ||
      (nextMatrixValue !== undefined && nextMatrix === undefined) ||
      matrixValuesConflict,
  });
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function stableHash(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function identifierFromParts(parts: readonly string[]): EventId {
  const raw = parts.join(":");
  const candidate = raw.length <= 512 ? raw : `project-access:${stableHash(raw)}`;
  try {
    return parseEventId(candidate);
  } catch {
    return parseEventId(`project-access:${stableHash(raw)}`);
  }
}

function baseEventId(
  common: CommonInput,
  kind: string,
  subjectId: string,
  version: number | undefined,
): EventId {
  return (
    common.eventId ??
    identifierFromParts([
      "project-access",
      kind,
      common.projectContext.projectId,
      subjectId,
      version === undefined ? "current" : String(version),
    ])
  );
}

function fingerprint(parts: readonly (string | number | boolean)[]): string {
  return stableHash(parts.map((part) => String(part)).join("\u0000"));
}

function matrixFingerprint(
  matrix: ProjectPermissionMatrix | undefined,
): string {
  if (matrix === undefined) return "undefined";
  return PROJECT_ROLES.flatMap((role) =>
    PROJECT_OPERATIONS.map((operation) =>
      matrix[role][operation] ? "1" : "0",
    ),
  ).join("");
}

function safeMetadataFingerprint(
  metadata: SafeLogAttributes | undefined,
): string {
  if (metadata === undefined) return "undefined";
  return Object.keys(metadata)
    .sort()
    .map((key) => `${key}=${String(metadata[key])}`)
    .join("\u0001");
}

function commonFingerprint(
  common: CommonInput,
): readonly (string | number | boolean)[] {
  return [
    common.projectContext.projectId,
    common.actorKind,
    common.actorId,
    common.restoreGeneration,
    common.createdAt.getTime(),
    common.payloadDigest ?? "undefined",
    safeMetadataFingerprint(common.safeMetadata),
  ];
}

function decision(
  outcome: ProjectAccessActionOutcome,
  reason: ProjectAccessActionReason,
): ProjectAccessMutationDecision {
  return Object.freeze({ outcome, reason });
}

function readDataProperty(
  value: Record<string, unknown>,
  field: string,
): unknown | undefined {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function isPrismaClientArgument(value: unknown): boolean {
  if (!isPlainRecord(value)) return true;
  return typeof readDataProperty(value, "$transaction") === "function";
}

function normalizedTask(
  value: unknown,
  projectId: ProjectId,
  fallbackAssigneeUserId: string | undefined,
): ProjectAccessTask | null {
  if (!isPlainRecord(value)) {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
    );
  }
  let actualProjectId: ProjectId;
  let taskId: TaskId;
  try {
    actualProjectId = parseProjectId(readDataProperty(value, "projectId"));
    taskId = parseTaskId(readDataProperty(value, "taskId"));
  } catch {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
    );
  }
  if (actualProjectId !== projectId) {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
    );
  }

  const displayState = readDataProperty(value, "displayState");
  if (
    typeof displayState !== "string" ||
    !PROJECT_ACCESS_KNOWN_TASK_STATES.includes(
      displayState as (typeof PROJECT_ACCESS_KNOWN_TASK_STATES)[number],
    )
  ) {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
    );
  }
  if (
    !PROJECT_ACCESS_TASK_STATES.includes(
      displayState as ProjectAccessTaskState,
    )
  ) {
    return null;
  }

  const assigneeValue = readDataProperty(value, "assigneeUserId");
  let assigneeUserId: string | null;
  if (assigneeValue === undefined) {
    if (fallbackAssigneeUserId === undefined) {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
      );
    }
    assigneeUserId = fallbackAssigneeUserId;
  } else if (assigneeValue === null) {
    assigneeUserId = null;
  } else {
    assigneeUserId = safeIdentifier(assigneeValue, "assigneeUserId");
  }

  const membershipValue = readDataProperty(value, "assigneeMembership");
  const roleValue = readDataProperty(value, "roleKey");
  let roleKey = parseOptionalRole(roleValue, "roleKey");
  if (roleKey === undefined && isPlainRecord(membershipValue)) {
    const membershipProjectId = readDataProperty(membershipValue, "projectId");
    const membershipUserId = readDataProperty(membershipValue, "userId");
    const membershipStatus = readDataProperty(membershipValue, "status");
    const leftAt = readDataProperty(membershipValue, "leftAt");
    if (
      membershipProjectId !== projectId ||
      membershipUserId !== assigneeUserId
    ) {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
      );
    }
    if (membershipStatus === "ACTIVE" && leftAt === null) {
      roleKey = parseOptionalRole(
        readDataProperty(membershipValue, "roleKey"),
        "roleKey",
      );
    } else {
      if (membershipStatus !== "LEFT" && membershipStatus !== "REVOKED") {
        throw new ProjectAccessMutationError(
          PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
        );
      }
      if (fallbackAssigneeUserId === undefined) {
        throw new ProjectAccessMutationError(
          PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
        );
      }
    }
  }

  const requiredOperationValue = readDataProperty(
    value,
    "requiredOperation",
  );
  let requiredOperation: ProjectOperation = "TASK_EXECUTE";
  if (requiredOperationValue !== undefined) {
    try {
      requiredOperation = parseProjectOperation(requiredOperationValue);
    } catch {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
      );
    }
  }

  return Object.freeze({
    projectId,
    taskId,
    displayState: displayState as ProjectAccessTaskState,
    assigneeUserId,
    ...(roleKey === undefined ? {} : { roleKey }),
    requiredOperation,
  });
}

function normalizeTasks(
  values: readonly unknown[],
  projectId: ProjectId,
  fallbackAssigneeUserId: string | undefined,
): readonly ProjectAccessTask[] {
  const tasks: ProjectAccessTask[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const task = normalizedTask(value, projectId, fallbackAssigneeUserId);
    if (task === null) continue;
    if (seen.has(task.taskId)) {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
      );
    }
    seen.add(task.taskId);
    if (
      fallbackAssigneeUserId !== undefined &&
      task.assigneeUserId !== fallbackAssigneeUserId
    ) {
      continue;
    }
    tasks.push(task);
  }
  return Object.freeze(tasks);
}

type TaskReadResult = Readonly<{
  tasks: readonly ProjectAccessTask[];
  invalid: boolean;
}>;

async function readTasks(
  reader: ProjectAccessTaskReader,
  transaction: Prisma.TransactionClient,
  input: ProjectAccessTaskQuery,
): Promise<TaskReadResult> {
  let rows: readonly unknown[];
  try {
    const result = await reader.listActiveTasks(transaction, input);
    if (!Array.isArray(result)) return { tasks: [], invalid: true };
    rows = result;
    return {
      tasks: normalizeTasks(rows, input.projectContext.projectId, input.assigneeUserId),
      invalid: false,
    };
  } catch (error: unknown) {
    if (error instanceof ProjectAccessMutationError) {
      return { tasks: [], invalid: true };
    }
    return { tasks: [], invalid: true };
  }
}

function matrixFromRows(
  projectId: ProjectId,
  rows: readonly unknown[],
): ProjectPermissionMatrix {
  const matrix: Record<ProjectRole, Record<ProjectOperation, boolean>> = {
    PROJECT_ADMIN: {} as Record<ProjectOperation, boolean>,
    MEMBER: {} as Record<ProjectOperation, boolean>,
    VIEWER: {} as Record<ProjectOperation, boolean>,
  };
  const seen = new Set<string>();
  for (const value of rows) {
    if (!isPlainRecord(value)) {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
      );
    }
    let rowProjectId: ProjectId;
    let roleKey: ProjectRole;
    let operationKey: ProjectOperation;
    try {
      rowProjectId = parseProjectId(readDataProperty(value, "projectId"));
      roleKey = parseProjectRole(readDataProperty(value, "roleKey"));
      operationKey = parseProjectOperation(
        readDataProperty(value, "operationKey"),
      );
    } catch {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
      );
    }
    if (rowProjectId !== projectId || typeof readDataProperty(value, "enabled") !== "boolean") {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
      );
    }
    const key = `${roleKey}\u0000${operationKey}`;
    if (seen.has(key)) {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
      );
    }
    seen.add(key);
    matrix[roleKey][operationKey] = readDataProperty(value, "enabled") as boolean;
  }
  if (seen.size !== PROJECT_ROLES.length * PROJECT_OPERATIONS.length) {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
    );
  }
  try {
    return parseProjectPermissionMatrix(matrix);
  } catch {
    throw new ProjectAccessMutationError(
      PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
    );
  }
}

class PrismaProjectAccessTaskReader implements ProjectAccessTaskReader {
  async listActiveTasks(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessTaskQuery,
  ): Promise<readonly unknown[]> {
    const rows = await transaction.task.findMany({
      where: {
        projectId: input.projectContext.projectId,
        displayState: { in: [...PROJECT_ACCESS_TASK_STATES] },
        ...(input.assigneeUserId === undefined
          ? {}
          : { assigneeUserId: input.assigneeUserId }),
      },
      select: TASK_SELECT,
      orderBy: { taskId: "asc" },
    });
    return rows;
  }
}

class PrismaProjectAccessPermissionMatrixReader
  implements ProjectAccessPermissionMatrixReader
{
  async read(
    transaction: Prisma.TransactionClient,
    projectContext: ProjectContext,
  ): Promise<ProjectPermissionMatrix | null> {
    const rows = await transaction.projectRolePermission.findMany({
      where: { projectId: projectContext.projectId },
      select: PERMISSION_SELECT,
    });
    return matrixFromRows(projectContext.projectId, rows);
  }
}

class InMemoryProjectTaskWaitingEventPort
  implements ProjectTaskWaitingEventPort
{
  readonly events: ProjectTaskWaitingEvent[] = [];
  private readonly byEventId = new Map<string, string>();

  publish(
    _transaction: Prisma.TransactionClient,
    input: ProjectTaskWaitingEvent,
  ): ProjectAccessWaitingEventResult {
    const identity = [
      input.projectContext.projectId,
      input.taskId,
      input.reason,
      input.actorKind,
      input.actorId,
      input.restoreGeneration,
      input.createdAt.getTime(),
    ].join("\u0000");
    const existing = this.byEventId.get(input.eventId);
    if (existing !== undefined) {
      return existing === identity ? "REPLAY" : "CONFLICT";
    }
    this.byEventId.set(input.eventId, identity);
    this.events.push(
      Object.freeze({
        ...input,
        createdAt: cloneDate(input.createdAt),
      }),
    );
    return "EMITTED";
  }
}

class InMemoryProjectAccessAuditAppendPort
  implements ProjectAccessAuditAppendPort
{
  readonly events: ProjectAccessAuditAppendInput[] = [];
  private readonly byAuditEventId = new Map<string, string>();

  append(
    _transaction: Prisma.TransactionClient,
    input: ProjectAccessAuditAppendInput,
  ): void {
    const identity = [
      input.projectContext.projectId,
      input.eventId,
      input.outcome,
      input.reason,
      input.action,
      input.actorKind,
      input.actorId,
      input.restoreGeneration,
      input.createdAt.getTime(),
    ].join("\u0000");
    const existing = this.byAuditEventId.get(input.auditEventId);
    if (existing !== undefined) {
      if (existing !== identity) {
        throw new ProjectAccessMutationError(
          PROJECT_ACCESS_MUTATION_EVENT_CONFLICT_CODE,
        );
      }
      return;
    }
    this.byAuditEventId.set(input.auditEventId, identity);
    this.events.push(
      Object.freeze({
        ...input,
        createdAt: cloneDate(input.createdAt),
      }),
    );
  }
}

function defaultRunnerBindingPort(): ProjectRunnerBindingRevocationPort {
  return Object.freeze({
    revokeInTransaction: (
      transaction: Prisma.TransactionClient,
      input: ProjectRunnerBindingRevocation,
    ) =>
      revokeProjectRunnerBindingsInTransaction(transaction, {
        projectContext: input.projectContext,
        ownerUserId: input.ownerUserId,
        changedByUserId: input.changedByUserId,
        revokedAt: input.revokedAt,
      } satisfies ProjectRunnerBindingRevocationInput),
  });
}

function defaultFailClosedTaskReader(): ProjectAccessTaskReader {
  return Object.freeze({
    listActiveTasks: () => {
      throw new ProjectAccessMutationError(
        PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
      );
    },
  });
}

function defaultFailClosedPermissionMatrixReader(): ProjectAccessPermissionMatrixReader {
  return Object.freeze({
    read: () => null,
  });
}

function defaultWaitingEventPort(): InMemoryProjectTaskWaitingEventPort {
  return new InMemoryProjectTaskWaitingEventPort();
}

function defaultAuditPort(): InMemoryProjectAccessAuditAppendPort {
  return new InMemoryProjectAccessAuditAppendPort();
}

function subjectForAction(
  action: ProjectAccessAuditAction,
  projectId: ProjectId,
  userId?: string,
): { subjectKind: ProjectAccessAuditSubjectKind; subjectId: string } {
  if (action === "PROJECT_EXIT" || action === "PERMISSION_CHANGE") {
    return { subjectKind: "PROJECT", subjectId: projectId };
  }
  return {
    subjectKind: "MEMBERSHIP",
    subjectId: userId ?? projectId,
  };
}

export class ProjectAccessMutation implements ProjectAccessMutationPort {
  private readonly taskReader: ProjectAccessTaskReader;
  private readonly permissionMatrixReader: ProjectAccessPermissionMatrixReader;
  private readonly runnerBindingRevocationPort:
    | ProjectRunnerBindingRevocationPort
    | undefined;
  private readonly browserProjectAccessRevocationPort:
    | BrowserProjectAccessRevocationPort
    | undefined;
  private readonly waitingEventPort: ProjectTaskWaitingEventPort;
  private readonly auditAppendPort: ProjectAccessAuditAppendPort;
  private readonly replay = new Map<string, ReplayEntry>();
  private readonly client: PrismaClient | undefined;

  constructor(options: ProjectAccessMutationOptions);
  constructor(client: PrismaClient, options?: ProjectAccessMutationOptions);
  constructor(
    clientOrOptions: PrismaClient | ProjectAccessMutationOptions,
    suppliedOptions: ProjectAccessMutationOptions = {},
  ) {
    const options: ProjectAccessMutationOptions = isPrismaClientArgument(
      clientOrOptions,
    )
      ? { ...suppliedOptions, client: clientOrOptions as PrismaClient }
      : (clientOrOptions as ProjectAccessMutationOptions);
    this.client = options.client;
    this.taskReader =
      options.taskReader ??
      (this.client === undefined
        ? defaultFailClosedTaskReader()
        : new PrismaProjectAccessTaskReader());
    this.permissionMatrixReader =
      options.permissionMatrixReader ??
      (this.client === undefined
        ? defaultFailClosedPermissionMatrixReader()
        : new PrismaProjectAccessPermissionMatrixReader());
    this.runnerBindingRevocationPort =
      options.runnerBindingRevocationPort ??
      (this.client === undefined ? undefined : defaultRunnerBindingPort());
    this.browserProjectAccessRevocationPort =
      options.browserProjectAccessRevocationPort;
    this.waitingEventPort = options.waitingEventPort ?? defaultWaitingEventPort();
    this.auditAppendPort = options.auditAppendPort ?? defaultAuditPort();
  }

  get waitingEvents(): readonly ProjectTaskWaitingEvent[] {
    const port = this.waitingEventPort as Partial<InMemoryProjectTaskWaitingEventPort>;
    return port.events === undefined ? [] : Object.freeze([...port.events]);
  }

  get auditEvents(): readonly ProjectAccessAuditAppendInput[] {
    const port = this.auditAppendPort as Partial<InMemoryProjectAccessAuditAppendPort>;
    return port.events === undefined ? [] : Object.freeze([...port.events]);
  }

  private replayDecision(
    eventId: EventId,
    inputFingerprint: string,
  ): ProjectAccessMutationDecision | null {
    const existing = this.replay.get(eventId);
    if (existing === undefined) return null;
    if (existing.fingerprint === inputFingerprint) return existing.decision;
    return decision(
      "REJECT_NO_SIDE_EFFECT",
      PROJECT_ACCESS_EVENT_REPLAY_CONFLICT_REASON,
    );
  }

  private remember(
    eventId: EventId,
    inputFingerprint: string,
    result: ProjectAccessMutationDecision,
  ): void {
    this.replay.set(eventId, Object.freeze({ fingerprint: inputFingerprint, decision: result }));
  }

  private async appendAudit(
    transaction: Prisma.TransactionClient,
    common: CommonInput,
    action: ProjectAccessAuditAction,
    subjectId: string,
    eventId: EventId,
    result: ProjectAccessMutationDecision,
    taskCount: number,
    metadata: Readonly<Record<string, string | number | boolean>> = {},
  ): Promise<void> {
    const auditEventId = identifierFromParts([
      eventId,
      result.reason === PROJECT_ACCESS_EVENT_REPLAY_CONFLICT_REASON
        ? "replay-conflict"
        : "audit",
    ]);
    const safeMetadata = Object.freeze({
      ...(common.safeMetadata ?? {}),
      action,
      actionOutcome: result.outcome,
      reason: result.reason,
      affectedTaskCount: taskCount,
      ...metadata,
    });
    const subject = subjectForAction(
      action,
      common.projectContext.projectId,
      action === "PROJECT_EXIT" || action === "ROLE_CHANGE"
        ? subjectId
        : undefined,
    );
    await this.auditAppendPort.append(transaction, {
      auditEventId,
      eventId,
      eventKind: PROJECT_ACCESS_AUDIT_EVENT_KIND,
      subjectKind: subject.subjectKind,
      subjectId: subject.subjectId,
      action,
      outcome: result.outcome,
      auditOutcome: result.outcome === "REJECT_NO_SIDE_EFFECT" ? "REJECTED" : "ACCEPTED",
      reason: result.reason,
      actorKind: common.actorKind,
      actorId: common.actorId,
      projectContext: common.projectContext,
      restoreGeneration: common.restoreGeneration,
      ...(common.payloadDigest === undefined
        ? {}
        : { payloadDigest: common.payloadDigest }),
      safeMetadata: redactLogAttributes(safeMetadata),
      createdAt: cloneDate(common.createdAt),
    });
  }

  private async publishWaitingEvents(
    transaction: Prisma.TransactionClient,
    common: CommonInput,
    baseId: EventId,
    reason: ProjectAccessActionReason,
    tasks: readonly ProjectAccessTask[],
  ): Promise<readonly EventId[]> {
    const eventIds: EventId[] = [];
    for (const task of tasks) {
      const eventId = identifierFromParts([baseId, "task", task.taskId, "waiting"]);
      const event: ProjectTaskWaitingEvent = Object.freeze({
        eventId,
        projectContext: common.projectContext,
        taskId: task.taskId,
        outcome: PROJECT_ACCESS_STOP_WAITING_OUTCOME,
        reason,
        actorKind: common.actorKind,
        actorId: common.actorId,
        restoreGeneration: common.restoreGeneration,
        createdAt: cloneDate(common.createdAt),
      });
      const published = await this.waitingEventPort.publish(transaction, event);
      if (
        published !== undefined &&
        !PROJECT_ACCESS_WAITING_EVENT_RESULTS.includes(published)
      ) {
        throw new ProjectAccessMutationError(
          PROJECT_ACCESS_MUTATION_INVARIANT_VIOLATION_CODE,
        );
      }
      if (published === "CONFLICT") {
        throw new ProjectAccessMutationError(
          PROJECT_ACCESS_MUTATION_EVENT_CONFLICT_CODE,
        );
      }
      eventIds.push(eventId);
    }
    return Object.freeze(eventIds);
  }

  private async revokeProjectAccess(
    transaction: Prisma.TransactionClient,
    common: CommonInput,
    userId: string,
  ): Promise<void> {
    const revokedAt = cloneDate(common.createdAt);
    if (this.runnerBindingRevocationPort !== undefined) {
      await this.runnerBindingRevocationPort.revokeInTransaction(transaction, {
        projectContext: common.projectContext,
        ownerUserId: userId,
        changedByUserId: common.actorKind === "USER" ? common.actorId : null,
        revokedAt,
      });
    }
    if (this.browserProjectAccessRevocationPort !== undefined) {
      await this.browserProjectAccessRevocationPort.revokeProjectAccess(
        transaction,
        {
          projectContext: common.projectContext,
          userId,
          actorKind: common.actorKind,
          actorId: common.actorId,
          restoreGeneration: common.restoreGeneration,
          revokedAt,
        },
      );
    }
  }

  async onMembershipLeave(
    transaction: Prisma.TransactionClient,
    value: ProjectAccessMembershipLeaveInput,
  ): Promise<ProjectAccessMutationDecision> {
    let prepared: PreparedMembershipLeave;
    try {
      prepared = prepareMembershipLeave(value);
    } catch (error: unknown) {
      if (error instanceof ProjectAccessMutationError) {
        return decision("REJECT_NO_SIDE_EFFECT", PROJECT_ACCESS_INPUT_INVALID_REASON);
      }
      throw error;
    }
    const eventId = baseEventId(
      prepared,
      "project-exit",
      prepared.userId,
      prepared.expectedVersion,
    );
    const inputFingerprint = fingerprint([
      ...commonFingerprint(prepared),
      prepared.userId,
      prepared.previousRole ?? "unknown",
      prepared.activeAdminCountBefore ?? -1,
      prepared.expectedVersion ?? -1,
    ]);
    const replayed = this.replayDecision(eventId, inputFingerprint);
    if (replayed !== null) {
      if (replayed.reason === PROJECT_ACCESS_EVENT_REPLAY_CONFLICT_REASON) {
        await this.appendAudit(
          transaction,
          prepared,
          "PROJECT_EXIT",
          prepared.userId,
          eventId,
          replayed,
          0,
        );
      }
      return replayed;
    }

    if (prepared.previousRole === undefined) {
      const stopped = decision(
        "STOP_WAITING",
        PROJECT_ACCESS_STATE_UNDEFINED_REASON,
      );
      await this.appendAudit(
        transaction,
        prepared,
        "PROJECT_EXIT",
        prepared.userId,
        eventId,
        stopped,
        0,
      );
      this.remember(eventId, inputFingerprint, stopped);
      return stopped;
    }

    if (
      prepared.previousRole === "PROJECT_ADMIN" &&
      prepared.actorKind === "USER" &&
      prepared.actorId === prepared.userId &&
      (prepared.activeAdminCountBefore === undefined ||
        prepared.activeAdminCountBefore <= 1)
    ) {
      const rejected = decision(
        "REJECT_NO_SIDE_EFFECT",
        PROJECT_ACCESS_ADMIN_SELF_EXIT_REASON,
      );
      await this.appendAudit(
        transaction,
        prepared,
        "PROJECT_EXIT",
        prepared.userId,
        eventId,
        rejected,
        0,
      );
      this.remember(eventId, inputFingerprint, rejected);
      return rejected;
    }

    await this.revokeProjectAccess(transaction, prepared, prepared.userId);
    const read = await readTasks(this.taskReader, transaction, {
      projectContext: prepared.projectContext,
      assigneeUserId: prepared.userId,
    });
    const result = read.invalid
      ? decision("STOP_WAITING", PROJECT_ACCESS_STATE_UNDEFINED_REASON)
      : read.tasks.length === 0
        ? decision("CONTINUE", PROJECT_ACCESS_NO_ACTIVE_TASK_REASON)
        : decision("STOP_WAITING", PROJECT_ACCESS_MEMBERSHIP_REVOKED_REASON);
    if (result.outcome === "STOP_WAITING" && !read.invalid) {
      await this.publishWaitingEvents(
        transaction,
        prepared,
        eventId,
        result.reason,
        read.tasks,
      );
    }
    await this.appendAudit(
      transaction,
      prepared,
      "PROJECT_EXIT",
      prepared.userId,
      eventId,
      result,
      read.invalid ? 0 : read.tasks.length,
    );
    this.remember(eventId, inputFingerprint, result);
    return result;
  }

  async onRoleChange(
    transaction: Prisma.TransactionClient,
    value: ProjectAccessRoleChangeInput,
  ): Promise<ProjectAccessMutationDecision> {
    let prepared: PreparedRoleChange;
    try {
      prepared = prepareRoleChange(value);
    } catch (error: unknown) {
      if (error instanceof ProjectAccessMutationError) {
        return decision("REJECT_NO_SIDE_EFFECT", PROJECT_ACCESS_INPUT_INVALID_REASON);
      }
      throw error;
    }
    const eventId = baseEventId(
      prepared,
      "role-change",
      prepared.userId,
      prepared.expectedVersion,
    );
    const inputFingerprint = fingerprint([
      ...commonFingerprint(prepared),
      prepared.userId,
      prepared.previousRole,
      prepared.nextRole,
      prepared.expectedVersion ?? -1,
      matrixFingerprint(prepared.nextMatrix),
    ]);
    const replayed = this.replayDecision(eventId, inputFingerprint);
    if (replayed !== null) {
      if (replayed.reason === PROJECT_ACCESS_EVENT_REPLAY_CONFLICT_REASON) {
        await this.appendAudit(transaction, prepared, "ROLE_CHANGE", prepared.userId, eventId, replayed, 0);
      }
      return replayed;
    }

    const matrixValue = prepared.matrixInvalid
      ? undefined
      : prepared.nextMatrix ??
        (await Promise.resolve(
          this.permissionMatrixReader.read(
            transaction,
            prepared.projectContext,
          ),
        ).catch(() => null));
    let matrix: ProjectPermissionMatrix | null = null;
    if (matrixValue !== null && matrixValue !== undefined) {
      try {
        matrix = parseProjectPermissionMatrix(matrixValue);
      } catch {
        matrix = null;
      }
    }
    if (matrix === null) {
      const stopped = decision("STOP_WAITING", PROJECT_ACCESS_STATE_UNDEFINED_REASON);
      await this.appendAudit(transaction, prepared, "ROLE_CHANGE", prepared.userId, eventId, stopped, 0);
      this.remember(eventId, inputFingerprint, stopped);
      return stopped;
    }

    const read = await readTasks(this.taskReader, transaction, {
      projectContext: prepared.projectContext,
      assigneeUserId: prepared.userId,
    });
    const affected = read.invalid
      ? []
      : read.tasks.filter(
          (task) =>
            (task.roleKey ?? prepared.previousRole) !== undefined &&
            !matrix[prepared.nextRole][task.requiredOperation],
        );
    const result = read.invalid
      ? decision("STOP_WAITING", PROJECT_ACCESS_STATE_UNDEFINED_REASON)
      : affected.length === 0
        ? decision("CONTINUE", PROJECT_ACCESS_PERMISSION_RETAINED_REASON)
        : decision("STOP_WAITING", PROJECT_ACCESS_ROLE_PERMISSION_REVOKED_REASON);
    if (result.outcome === "STOP_WAITING" && !read.invalid) {
      await this.publishWaitingEvents(transaction, prepared, eventId, result.reason, affected);
    }
    await this.appendAudit(transaction, prepared, "ROLE_CHANGE", prepared.userId, eventId, result, affected.length, {
      previousRole: prepared.previousRole,
      nextRole: prepared.nextRole,
    });
    this.remember(eventId, inputFingerprint, result);
    return result;
  }

  async onPermissionChange(
    transaction: Prisma.TransactionClient,
    value: ProjectAccessPermissionChangeInput,
  ): Promise<ProjectAccessMutationDecision> {
    let prepared: PreparedPermissionChange;
    try {
      prepared = preparePermissionChange(value);
    } catch (error: unknown) {
      if (error instanceof ProjectAccessMutationError) {
        return decision("REJECT_NO_SIDE_EFFECT", PROJECT_ACCESS_INPUT_INVALID_REASON);
      }
      throw error;
    }
    const eventId = baseEventId(
      prepared,
      "permission-change",
      `${prepared.roleKey}:${prepared.operationKey}`,
      prepared.expectedVersion,
    );
    const inputFingerprint = fingerprint([
      ...commonFingerprint(prepared),
      prepared.roleKey,
      prepared.operationKey,
      prepared.previousEnabled,
      prepared.enabled,
      prepared.expectedVersion ?? -1,
      matrixFingerprint(prepared.currentMatrix),
      matrixFingerprint(prepared.nextMatrix),
    ]);
    const replayed = this.replayDecision(eventId, inputFingerprint);
    if (replayed !== null) {
      if (replayed.reason === PROJECT_ACCESS_EVENT_REPLAY_CONFLICT_REASON) {
        await this.appendAudit(transaction, prepared, "PERMISSION_CHANGE", prepared.projectContext.projectId, eventId, replayed, 0);
      }
      return replayed;
    }

    if (prepared.matrixInvalid) {
      const stopped = decision("STOP_WAITING", PROJECT_ACCESS_STATE_UNDEFINED_REASON);
      await this.appendAudit(transaction, prepared, "PERMISSION_CHANGE", prepared.projectContext.projectId, eventId, stopped, 0, {
        roleKey: prepared.roleKey,
        operationKey: prepared.operationKey,
      });
      this.remember(eventId, inputFingerprint, stopped);
      return stopped;
    }

    const nextMatrix = prepared.nextMatrix;
    if (nextMatrix === undefined) {
      const stopped = decision("STOP_WAITING", PROJECT_ACCESS_STATE_UNDEFINED_REASON);
      await this.appendAudit(transaction, prepared, "PERMISSION_CHANGE", prepared.projectContext.projectId, eventId, stopped, 0, {
        roleKey: prepared.roleKey,
        operationKey: prepared.operationKey,
      });
      this.remember(eventId, inputFingerprint, stopped);
      return stopped;
    }

    const read = await readTasks(this.taskReader, transaction, {
      projectContext: prepared.projectContext,
    });
    const taskStateUndefined =
      read.invalid ||
      read.tasks.some(
        (task) => task.assigneeUserId !== null && task.roleKey === undefined,
      );
    const affected = read.invalid
      ? []
      : read.tasks.filter(
          (task) =>
            task.roleKey === prepared.roleKey &&
            task.requiredOperation === prepared.operationKey &&
            !nextMatrix[prepared.roleKey][prepared.operationKey],
        );
    const result = taskStateUndefined
      ? decision("STOP_WAITING", PROJECT_ACCESS_STATE_UNDEFINED_REASON)
      : affected.length === 0
        ? decision("CONTINUE", PROJECT_ACCESS_PERMISSION_RETAINED_REASON)
        : decision("STOP_WAITING", PROJECT_ACCESS_PERMISSION_REVOKED_REASON);
    if (result.outcome === "STOP_WAITING" && !taskStateUndefined) {
      await this.publishWaitingEvents(transaction, prepared, eventId, result.reason, affected);
    }
    await this.appendAudit(transaction, prepared, "PERMISSION_CHANGE", prepared.projectContext.projectId, eventId, result, affected.length, {
      roleKey: prepared.roleKey,
      operationKey: prepared.operationKey,
      enabled: prepared.enabled,
    });
    this.remember(eventId, inputFingerprint, result);
    return result;
  }

  async onProjectExit(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessMembershipLeaveInput,
  ): Promise<ProjectAccessMutationDecision> {
    return this.onMembershipLeave(transaction, input);
  }

  async handleProjectExit(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessMembershipLeaveInput,
  ): Promise<ProjectAccessMutationDecision> {
    return this.onMembershipLeave(transaction, input);
  }

  async handleRoleChange(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessRoleChangeInput,
  ): Promise<ProjectAccessMutationDecision> {
    return this.onRoleChange(transaction, input);
  }

  async handlePermissionChange(
    transaction: Prisma.TransactionClient,
    input: ProjectAccessPermissionChangeInput,
  ): Promise<ProjectAccessMutationDecision> {
    return this.onPermissionChange(transaction, input);
  }
}

export function createProjectAccessMutation(
  options: ProjectAccessMutationOptions,
): ProjectAccessMutation {
  return new ProjectAccessMutation(options);
}

export function createProjectAccessCoordinator(
  options: ProjectAccessMutationOptions,
): ProjectAccessMutation {
  return new ProjectAccessMutation(options);
}

export {
  ProjectAccessMutation as ProjectAccessCoordinator,
  ProjectAccessMutation as ProjectAccessChangeCoordinator,
  InMemoryProjectTaskWaitingEventPort,
  InMemoryProjectAccessAuditAppendPort,
};
