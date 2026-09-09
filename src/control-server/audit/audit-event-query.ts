import type { Prisma } from "@prisma/client";

import {
  AUDIT_ACTOR_KINDS,
  AUDIT_EVENT_KINDS,
  AUDIT_OUTCOMES,
  AUDIT_SUBJECT_KINDS,
  validateAuditEventAppendInput,
  type AuditActorKind,
  type AuditEventKind,
  type AuditEventRecord,
  type AuditOutcome,
  type AuditSubjectKind,
} from "@/src/control-server/audit/audit-event-contract";
import {
  createProjectContext,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context";
import {
  parseArtifactId,
  parseEventId,
  parseExecutionId,
  parseOperationId,
  parseProjectId,
  parseTaskId,
  type EventId,
  type ExecutionId,
  type OperationId,
  type ProjectId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import type { SafeLogAttributes } from "@/src/shared/structured-logging";

export const AUDIT_EVENT_QUERY_INVALID_CODE =
  "AUDIT_EVENT_QUERY_INVALID" as const;
export const AUDIT_EVENT_QUERY_UNAVAILABLE_CODE =
  "AUDIT_EVENT_QUERY_UNAVAILABLE" as const;
export const AUDIT_EVENT_QUERY_INVARIANT_CODE =
  "AUDIT_EVENT_QUERY_INVARIANT_VIOLATION" as const;

export type AuditEventQueryErrorCode =
  | typeof AUDIT_EVENT_QUERY_INVALID_CODE
  | typeof AUDIT_EVENT_QUERY_UNAVAILABLE_CODE
  | typeof AUDIT_EVENT_QUERY_INVARIANT_CODE;

/** Query errors never contain an ID, database message, payload, or metadata. */
export class AuditEventQueryError extends Error {
  constructor(readonly code: AuditEventQueryErrorCode) {
    const message =
      code === AUDIT_EVENT_QUERY_INVALID_CODE
        ? "Audit event query input is invalid."
        : code === AUDIT_EVENT_QUERY_INVARIANT_CODE
          ? "Audit event query invariant violated."
          : "Audit event query is unavailable.";
    super(message);
    this.name = "AuditEventQueryError";
  }
}

export { AuditEventQueryError as AuditQueryError };

export const AUDIT_EVENT_QUERY_DEFAULT_LIMIT = 50 as const;
export const AUDIT_EVENT_QUERY_MAX_LIMIT = 100 as const;

/** Untrusted input accepted by the query boundary. */
export type AuditEventSearchInput = Readonly<{
  projectContext: unknown;
  eventKind?: unknown;
  outcome?: unknown;
  actorKind?: unknown;
  actorId?: unknown;
  subjectKind?: unknown;
  subjectId?: unknown;
  taskId?: unknown;
  executionId?: unknown;
  operationId?: unknown;
  from?: unknown;
  to?: unknown;
  limit?: unknown;
}>;

/** Untrusted detail selector accepted by the query boundary. */
export type AuditEventDetailInput = Readonly<{
  projectContext: unknown;
  auditEventId: unknown;
}>;

export type AuditEventSearchRequest = Readonly<{
  projectContext: ProjectContext;
  eventKind?: AuditEventKind;
  outcome?: AuditOutcome;
  actorKind?: AuditActorKind;
  actorId?: string;
  subjectKind?: AuditSubjectKind;
  subjectId?: string;
  taskId?: TaskId;
  executionId?: ExecutionId;
  operationId?: OperationId;
  from?: Date;
  to?: Date;
  limit: number;
}>;

/** Internal ordered page used to apply per-user visibility before the limit. */
export type AuditEventSearchPageRequest = Readonly<{
  offset: number;
  limit: number;
}>;

export type AuditEventDetailRequest = Readonly<{
  projectContext: ProjectContext;
  auditEventId: EventId;
}>;

/**
 * The only read port required by the application-facing query service. The
 * ProjectContext is already issued by the authorization boundary and is
 * carried through to the persistence adapter for every read.
 */
export type AuditEventQueryPort = Readonly<{
  search(
    input: AuditEventSearchRequest,
  ): Promise<readonly AuditEventRecord[]>;
  searchPage?: (
    input: AuditEventSearchRequest,
    page: AuditEventSearchPageRequest,
  ) => Promise<readonly AuditEventRecord[]>;
  read?: (
    input: AuditEventDetailRequest,
  ) => Promise<AuditEventRecord | null>;
  get?: (
    input: AuditEventDetailRequest,
  ) => Promise<AuditEventRecord | null>;
}>;

export type AuditEventSearchPort = AuditEventQueryPort;

/** Safe, application-facing shape. It deliberately omits ProjectContext. */
export type AuditEventView = Readonly<{
  auditEventId: EventId;
  projectId: ProjectId;
  sequence: bigint;
  actorKind: AuditActorKind;
  actorId: string;
  subjectKind: AuditSubjectKind;
  subjectId: string;
  taskId?: TaskId;
  executionId?: ExecutionId;
  operationId?: OperationId;
  eventKind: AuditEventKind;
  outcome: AuditOutcome;
  payloadDigest: string;
  safeMetadata?: SafeLogAttributes;
  restoreGeneration: number;
  createdAt: Date;
}>;

/**
 * C1 visibility is evaluated after Project authorization and before an audit
 * view crosses the route boundary. The resolver may consult the Request
 * lifecycle without adding a shared authorization operation.
 */
export type AuditEventVisibilityRequest = Readonly<{
  projectContext: ProjectContext;
  viewerUserId: string;
  event: AuditEventView;
}>;

export type AuditEventVisibilityResolver = (
  input: AuditEventVisibilityRequest,
) => boolean | Promise<boolean>;

/** Internal query option carrying the already-authenticated viewer boundary. */
export type AuditEventSearchOptions = Readonly<{
  viewerUserId: unknown;
  resolveVisibility: AuditEventVisibilityResolver | undefined;
}>;

type QueryRecord = Record<string, unknown>;

const SEARCH_INPUT_FIELDS = new Set([
  "projectContext",
  "eventKind",
  "outcome",
  "actorKind",
  "actorId",
  "subjectKind",
  "subjectId",
  "taskId",
  "executionId",
  "operationId",
  "from",
  "to",
  "limit",
]);

const DETAIL_INPUT_FIELDS = new Set(["projectContext", "auditEventId"]);

const MAX_SAFE_INTEGER_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

function fail(code: AuditEventQueryErrorCode): never {
  throw new AuditEventQueryError(code);
}

function isPlainRecord(value: unknown): value is QueryRecord {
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

function readDataProperty(
  value: QueryRecord,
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

function hasOwn(value: QueryRecord, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function assertKnownFields(
  value: QueryRecord,
  fields: ReadonlySet<string>,
): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }

  if (
    keys.some((key) => typeof key !== "string" || !fields.has(key))
  ) {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }

  for (const key of keys) {
    if (typeof key !== "string") fail(AUDIT_EVENT_QUERY_INVALID_CODE);
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      fail(AUDIT_EVENT_QUERY_INVALID_CODE);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      fail(AUDIT_EVENT_QUERY_INVALID_CODE);
    }
  }
}

function requireInputRecord(value: unknown): QueryRecord {
  if (!isPlainRecord(value)) fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  return value;
}

function parseOneOf<const Values extends readonly string[]>(
  value: unknown,
  values: Values,
): Values[number] {
  if (
    typeof value !== "string" ||
    !values.some((candidate) => candidate === value)
  ) {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }
  return value as Values[number];
}

function parseOpaqueIdentifier(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }
  return value;
}

function parseSubjectId(value: unknown, subjectKind: AuditSubjectKind | undefined): string {
  const identifier = parseOpaqueIdentifier(value);
  try {
    switch (subjectKind) {
      case "PROJECT":
        return parseProjectId(identifier);
      case "TASK":
        return parseTaskId(identifier);
      case "EXECUTION":
        return parseExecutionId(identifier);
      case "ARTIFACT":
        return parseArtifactId(identifier);
      default:
        return identifier;
    }
  } catch {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }
}

function parseDate(value: unknown): Date {
  if (value instanceof Date) {
    let time: number;
    try {
      time = Date.prototype.getTime.call(value);
    } catch {
      fail(AUDIT_EVENT_QUERY_INVALID_CODE);
    }
    if (Number.isFinite(time)) return new Date(time);
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }

  if (typeof value !== "string" || value.length === 0 || value.length > 64) {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }
  const time = Date.parse(value);
  if (!Number.isFinite(time)) fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  return new Date(time);
}

function parseLimit(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > AUDIT_EVENT_QUERY_MAX_LIMIT
  ) {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }
  return value;
}

function readOptional(
  value: QueryRecord,
  field: string,
): unknown | undefined {
  if (!hasOwn(value, field)) return undefined;
  const fieldValue = readDataProperty(value, field);
  if (fieldValue === undefined || fieldValue === null) {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }
  return fieldValue;
}

export function parseAuditEventSearchRequest(
  value: unknown,
): AuditEventSearchRequest {
  const record = requireInputRecord(value);
  assertKnownFields(record, SEARCH_INPUT_FIELDS);

  let projectContext: ProjectContext;
  try {
    projectContext = requireProjectContext(readDataProperty(record, "projectContext"));
  } catch {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }

  const eventKindValue = readOptional(record, "eventKind");
  const outcomeValue = readOptional(record, "outcome");
  const actorKindValue = readOptional(record, "actorKind");
  const actorIdValue = readOptional(record, "actorId");
  const subjectKindValue = readOptional(record, "subjectKind");
  const subjectIdValue = readOptional(record, "subjectId");
  const taskIdValue = readOptional(record, "taskId");
  const executionIdValue = readOptional(record, "executionId");
  const operationIdValue = readOptional(record, "operationId");
  const fromValue = readOptional(record, "from");
  const toValue = readOptional(record, "to");
  const limitValue = readOptional(record, "limit");

  const eventKind =
    eventKindValue === undefined
      ? undefined
      : parseOneOf(eventKindValue, AUDIT_EVENT_KINDS);
  const outcome =
    outcomeValue === undefined
      ? undefined
      : parseOneOf(outcomeValue, AUDIT_OUTCOMES);
  const actorKind =
    actorKindValue === undefined
      ? undefined
      : parseOneOf(actorKindValue, AUDIT_ACTOR_KINDS);
  const actorId =
    actorIdValue === undefined ? undefined : parseOpaqueIdentifier(actorIdValue);
  const subjectKind =
    subjectKindValue === undefined
      ? undefined
      : parseOneOf(subjectKindValue, AUDIT_SUBJECT_KINDS);
  const subjectId =
    subjectIdValue === undefined
      ? undefined
      : parseSubjectId(subjectIdValue, subjectKind);

  const taskId =
    taskIdValue === undefined ? undefined : parseTaskId(taskIdValue);
  const executionId =
    executionIdValue === undefined
      ? undefined
      : parseExecutionId(executionIdValue);
  const operationId =
    operationIdValue === undefined
      ? undefined
      : parseOperationId(operationIdValue);
  const from = fromValue === undefined ? undefined : parseDate(fromValue);
  const to = toValue === undefined ? undefined : parseDate(toValue);
  if (from !== undefined && to !== undefined && from.getTime() > to.getTime()) {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }

  const limit =
    limitValue === undefined
      ? AUDIT_EVENT_QUERY_DEFAULT_LIMIT
      : parseLimit(limitValue);

  return Object.freeze({
    projectContext,
    ...(eventKind === undefined ? {} : { eventKind }),
    ...(outcome === undefined ? {} : { outcome }),
    ...(actorKind === undefined ? {} : { actorKind }),
    ...(actorId === undefined ? {} : { actorId }),
    ...(subjectKind === undefined ? {} : { subjectKind }),
    ...(subjectId === undefined ? {} : { subjectId }),
    ...(taskId === undefined ? {} : { taskId }),
    ...(executionId === undefined ? {} : { executionId }),
    ...(operationId === undefined ? {} : { operationId }),
    ...(from === undefined ? {} : { from }),
    ...(to === undefined ? {} : { to }),
    limit,
  });
}

export function parseAuditEventDetailRequest(
  value: unknown,
): AuditEventDetailRequest {
  const record = requireInputRecord(value);
  assertKnownFields(record, DETAIL_INPUT_FIELDS);

  let projectContext: ProjectContext;
  let auditEventId: EventId;
  try {
    projectContext = requireProjectContext(
      readDataProperty(record, "projectContext"),
    );
    auditEventId = parseEventId(readDataProperty(record, "auditEventId"));
  } catch {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }

  return Object.freeze({ projectContext, auditEventId });
}

/** Build a Project-first predicate so every search is scoped before filters. */
export function buildAuditEventWhere(
  input: AuditEventSearchRequest,
): Prisma.AuditEventWhereInput {
  const where: Prisma.AuditEventWhereInput = {
    projectId: input.projectContext.projectId,
  };

  if (input.eventKind !== undefined) where.eventKind = input.eventKind;
  if (input.outcome !== undefined) where.outcome = input.outcome;
  if (input.actorKind !== undefined) where.actorKind = input.actorKind;
  if (input.actorId !== undefined) where.actorId = input.actorId;
  if (input.subjectKind !== undefined) where.subjectKind = input.subjectKind;
  if (input.subjectId !== undefined) where.subjectId = input.subjectId;
  if (input.taskId !== undefined) where.taskId = input.taskId;
  if (input.executionId !== undefined) where.executionId = input.executionId;
  if (input.operationId !== undefined) where.operationId = input.operationId;
  if (input.from !== undefined || input.to !== undefined) {
    where.createdAt = {
      ...(input.from === undefined ? {} : { gte: input.from }),
      ...(input.to === undefined ? {} : { lte: input.to }),
    };
  }

  return where;
}

function parseSequence(value: unknown): bigint {
  if (typeof value === "bigint" && value >= 0n) return value;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
    return BigInt(value);
  }
  if (typeof value === "string" && /^\d+$/u.test(value)) {
    try {
      return BigInt(value);
    } catch {
      fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
    }
  }
  fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
}

function parseRestoreGeneration(value: unknown): number {
  if (typeof value === "bigint") {
    if (value < 0n || value > MAX_SAFE_INTEGER_BIGINT) {
      fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
    }
    return Number(value);
  }
  if (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  ) {
    return value;
  }
  if (typeof value === "string" && /^\d+$/u.test(value)) {
    try {
      const generation = BigInt(value);
      if (generation <= MAX_SAFE_INTEGER_BIGINT) return Number(generation);
    } catch {
      // Fall through to the stable invariant error.
    }
  }
  fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
}

function copyOptionalRowField(
  target: Record<string, unknown>,
  row: QueryRecord,
  field: "taskId" | "executionId" | "operationId" | "safeMetadata",
): void {
  const value = readDataProperty(row, field);
  if (value !== null && value !== undefined) target[field] = value;
}

/**
 * Re-validate selected database data through the C0 schema. This prevents a
 * malformed or over-broad adapter result from becoming an API response and
 * intentionally ignores all unselected fields such as raw payloads.
 */
export function normalizePersistedAuditEvent(
  value: unknown,
  projectContextValue: unknown,
): AuditEventRecord {
  const row = requireInputRecord(value);
  let projectContext: ProjectContext;
  let rowProjectId: ProjectId;
  try {
    projectContext = requireProjectContext(projectContextValue);
    rowProjectId = parseProjectId(readDataProperty(row, "projectId"));
  } catch {
    fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
  }
  if (rowProjectId !== projectContext.projectId) {
    fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
  }

  const appendInput: Record<string, unknown> = {
    auditEventId: readDataProperty(row, "auditEventId"),
    projectContext,
    actorKind: readDataProperty(row, "actorKind"),
    actorId: readDataProperty(row, "actorId"),
    subjectKind: readDataProperty(row, "subjectKind"),
    subjectId: readDataProperty(row, "subjectId"),
    eventKind: readDataProperty(row, "eventKind"),
    outcome: readDataProperty(row, "outcome"),
    payloadDigest: readDataProperty(row, "payloadDigest"),
    restoreGeneration: parseRestoreGeneration(
      readDataProperty(row, "restoreGeneration"),
    ),
    createdAt: readDataProperty(row, "createdAt"),
  };

  copyOptionalRowField(appendInput, row, "taskId");
  copyOptionalRowField(appendInput, row, "executionId");
  copyOptionalRowField(appendInput, row, "operationId");
  copyOptionalRowField(appendInput, row, "safeMetadata");

  let validated: ReturnType<typeof validateAuditEventAppendInput>;
  try {
    validated = validateAuditEventAppendInput(appendInput);
  } catch {
    fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
  }

  const sequence = parseSequence(readDataProperty(row, "sequence"));
  return Object.freeze({ ...validated, sequence });
}

export function normalizeAuditEventRecord(value: unknown): AuditEventRecord {
  const row = requireInputRecord(value);
  return normalizePersistedAuditEvent(
    row,
    readDataProperty(row, "projectContext"),
  );
}

function cloneMetadata(
  value: SafeLogAttributes | undefined,
): SafeLogAttributes | undefined {
  return value === undefined ? undefined : Object.freeze({ ...value });
}

export function toAuditEventView(value: unknown): AuditEventView {
  const record = normalizeAuditEventRecord(value);
  return Object.freeze({
    auditEventId: record.auditEventId,
    projectId: record.projectId,
    sequence: record.sequence,
    actorKind: record.actorKind,
    actorId: record.actorId,
    subjectKind: record.subjectKind,
    subjectId: record.subjectId,
    ...(record.taskId === undefined ? {} : { taskId: record.taskId }),
    ...(record.executionId === undefined
      ? {}
      : { executionId: record.executionId }),
    ...(record.operationId === undefined
      ? {}
      : { operationId: record.operationId }),
    eventKind: record.eventKind,
    outcome: record.outcome,
    payloadDigest: record.payloadDigest,
    ...(record.safeMetadata === undefined
      ? {}
      : { safeMetadata: cloneMetadata(record.safeMetadata) }),
    restoreGeneration: Number(record.restoreGeneration),
    createdAt: new Date(record.createdAt.getTime()),
  });
}

function normalizeViewProjection(value: unknown): AuditEventView {
  const record = requireInputRecord(value);
  if (hasOwn(record, "projectContext")) return toAuditEventView(record);

  // Query results intentionally omit the in-process context token. Reissue a
  // short-lived validation-only token for the serializer; it never authorizes
  // a database operation or crosses the response boundary.
  const projectId = parseProjectId(readDataProperty(record, "projectId"));
  const projectContext = createProjectContext(projectId);
  const row: Record<string, unknown> = {
    auditEventId: readDataProperty(record, "auditEventId"),
    projectId,
    sequence: readDataProperty(record, "sequence"),
    projectContext,
    actorKind: readDataProperty(record, "actorKind"),
    actorId: readDataProperty(record, "actorId"),
    subjectKind: readDataProperty(record, "subjectKind"),
    subjectId: readDataProperty(record, "subjectId"),
    eventKind: readDataProperty(record, "eventKind"),
    outcome: readDataProperty(record, "outcome"),
    payloadDigest: readDataProperty(record, "payloadDigest"),
    restoreGeneration: readDataProperty(record, "restoreGeneration"),
    createdAt: readDataProperty(record, "createdAt"),
  };
  copyOptionalRowField(row, record, "taskId");
  copyOptionalRowField(row, record, "executionId");
  copyOptionalRowField(row, record, "operationId");
  copyOptionalRowField(row, record, "safeMetadata");

  const sequence = parseSequence(row.sequence);
  row.sequence = sequence;
  return toAuditEventView(row);
}

/** JSON-safe response projection; no BigInt or ProjectContext crosses it. */
export function serializeAuditEventView(
  value: unknown,
): Readonly<Record<string, unknown>> {
  const view = normalizeViewProjection(value);
  return Object.freeze({
    auditEventId: view.auditEventId,
    projectId: view.projectId,
    actorKind: view.actorKind,
    actorId: view.actorId,
    subjectKind: view.subjectKind,
    subjectId: view.subjectId,
    ...(view.taskId === undefined ? {} : { taskId: view.taskId }),
    ...(view.executionId === undefined
      ? {}
      : { executionId: view.executionId }),
    ...(view.operationId === undefined
      ? {}
      : { operationId: view.operationId }),
    eventKind: view.eventKind,
    outcome: view.outcome,
    payloadDigest: view.payloadDigest,
    ...(view.safeMetadata === undefined
      ? {}
      : { safeMetadata: { ...view.safeMetadata } }),
    restoreGeneration: view.restoreGeneration,
    createdAt: view.createdAt.toISOString(),
  });
}

type AuditEventVisibilityPolicy = "PROJECT_PUBLIC" | "RESOLVER_REQUIRED";

/**
 * Every known subject kind is explicitly classified at this boundary. Request
 * and Contract visibility is decided by server-owned lifecycle state supplied
 * through the resolver; only the remaining known kinds are Project-public.
 * Keeping this as an exhaustive map prevents a newly-added subject from
 * becoming public through a default branch.
 */
const AUDIT_EVENT_SUBJECT_VISIBILITY = Object.freeze({
  PROJECT: "PROJECT_PUBLIC",
  REQUEST: "RESOLVER_REQUIRED",
  CONTRACT: "RESOLVER_REQUIRED",
  TASK: "PROJECT_PUBLIC",
  EXECUTION: "PROJECT_PUBLIC",
  COMMAND: "PROJECT_PUBLIC",
  ARTIFACT: "PROJECT_PUBLIC",
  MAP: "PROJECT_PUBLIC",
  RUNNER: "PROJECT_PUBLIC",
  MEMBERSHIP: "PROJECT_PUBLIC",
  INVITE: "PROJECT_PUBLIC",
  OTHER: "PROJECT_PUBLIC",
} satisfies Record<AuditSubjectKind, AuditEventVisibilityPolicy>);

/**
 * Resolve a Project-authorized viewer's visibility. A missing or malformed
 * resolver never makes a Request or Contract event visible, and an unknown
 * subject classification never falls through to Project-public behavior.
 */
export async function resolveAuditEventVisibility(
  event: AuditEventView,
  projectContextValue: unknown,
  viewerUserIdValue: unknown,
  resolver: AuditEventVisibilityResolver | undefined,
): Promise<boolean> {
  let projectContext: ProjectContext;
  let viewerUserId: string;
  try {
    projectContext = requireProjectContext(projectContextValue);
    viewerUserId = parseOpaqueIdentifier(viewerUserIdValue);
  } catch {
    fail(AUDIT_EVENT_QUERY_INVALID_CODE);
  }

  if (event.projectId !== projectContext.projectId) {
    fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
  }

  const visibilityPolicy = Object.prototype.hasOwnProperty.call(
    AUDIT_EVENT_SUBJECT_VISIBILITY,
    event.subjectKind,
  )
    ? AUDIT_EVENT_SUBJECT_VISIBILITY[event.subjectKind]
    : undefined;
  if (visibilityPolicy === undefined) {
    fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
  }
  if (visibilityPolicy === "PROJECT_PUBLIC") return true;
  if (visibilityPolicy !== "RESOLVER_REQUIRED") {
    fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
  }
  if (resolver === undefined) fail(AUDIT_EVENT_QUERY_UNAVAILABLE_CODE);

  let visible: boolean;
  try {
    visible = await resolver(
      Object.freeze({ projectContext, viewerUserId, event }),
    );
  } catch {
    fail(AUDIT_EVENT_QUERY_UNAVAILABLE_CODE);
  }
  if (typeof visible !== "boolean") {
    fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
  }
  return visible;
}

function readPortMethod(
  port: AuditEventQueryPort,
): (input: AuditEventDetailRequest) => Promise<AuditEventRecord | null> {
  if (typeof port.read === "function") return port.read.bind(port);
  if (typeof port.get === "function") return port.get.bind(port);
  fail(AUDIT_EVENT_QUERY_UNAVAILABLE_CODE);
}

function readSearchPageMethod(
  port: AuditEventQueryPort,
): (
  input: AuditEventSearchRequest,
  page: AuditEventSearchPageRequest,
) => Promise<readonly AuditEventRecord[]> {
  if (typeof port.searchPage === "function") return port.searchPage.bind(port);
  fail(AUDIT_EVENT_QUERY_UNAVAILABLE_CODE);
}

function rethrowQueryError(error: unknown): never {
  if (error instanceof AuditEventQueryError) throw error;
  throw new AuditEventQueryError(AUDIT_EVENT_QUERY_UNAVAILABLE_CODE);
}

/** Application query service. Authorization is intentionally injected outside. */
export class AuditEventQuery {
  constructor(private readonly port: AuditEventQueryPort) {}

  async search(
    value: unknown,
    options?: AuditEventSearchOptions,
  ): Promise<readonly AuditEventView[]> {
    const input = parseAuditEventSearchRequest(value);

    if (options !== undefined) {
      return this.searchVisible(input, options);
    }

    let records: readonly AuditEventRecord[];
    try {
      records = await this.port.search(input);
    } catch (error: unknown) {
      return rethrowQueryError(error);
    }
    if (!Array.isArray(records)) {
      fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
    }

    try {
      const views = records.map((record) => toAuditEventView(record));
      if (
        views.some((view) => view.projectId !== input.projectContext.projectId)
      ) {
        fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
      }
      return Object.freeze(views);
    } catch (error: unknown) {
      return rethrowQueryError(error);
    }
  }

  private async searchVisible(
    input: AuditEventSearchRequest,
    options: AuditEventSearchOptions,
  ): Promise<readonly AuditEventView[]> {
    const searchPage = readSearchPageMethod(this.port);
    const visibleEvents: AuditEventView[] = [];
    const seenEventIds = new Set<string>();
    let offset = 0;

    while (visibleEvents.length < input.limit) {
      let records: readonly AuditEventRecord[];
      try {
        records = await searchPage(input, {
          offset,
          limit: input.limit,
        });
      } catch (error: unknown) {
        return rethrowQueryError(error);
      }
      if (!Array.isArray(records) || records.length > input.limit) {
        fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
      }
      if (records.length === 0) break;

      try {
        for (const record of records) {
          const view = toAuditEventView(record);
          if (view.projectId !== input.projectContext.projectId) {
            fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
          }
          if (seenEventIds.has(view.auditEventId)) {
            fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
          }
          seenEventIds.add(view.auditEventId);

          if (
            await resolveAuditEventVisibility(
              view,
              input.projectContext,
              options.viewerUserId,
              options.resolveVisibility,
            )
          ) {
            visibleEvents.push(view);
            if (visibleEvents.length === input.limit) break;
          }
        }
      } catch (error: unknown) {
        return rethrowQueryError(error);
      }

      if (visibleEvents.length === input.limit) break;
      if (records.length < input.limit) break;
      if (offset > Number.MAX_SAFE_INTEGER - records.length) {
        fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
      }
      offset += records.length;
    }

    return Object.freeze(visibleEvents);
  }

  async read(value: unknown): Promise<AuditEventView | null> {
    const input = parseAuditEventDetailRequest(value);
    let record: AuditEventRecord | null;
    try {
      record = await readPortMethod(this.port)(input);
    } catch (error: unknown) {
      return rethrowQueryError(error);
    }
    if (record === null) return null;

    try {
      const view = toAuditEventView(record);
      if (view.projectId !== input.projectContext.projectId) {
        fail(AUDIT_EVENT_QUERY_INVARIANT_CODE);
      }
      return view;
    } catch (error: unknown) {
      return rethrowQueryError(error);
    }
  }

  async get(value: unknown): Promise<AuditEventView | null> {
    return this.read(value);
  }

  async list(value: unknown): Promise<readonly AuditEventView[]> {
    return this.search(value);
  }
}

export function createAuditEventQuery(
  port: AuditEventQueryPort,
): AuditEventQuery {
  if (
    (typeof port !== "object" && typeof port !== "function") ||
    port === null ||
    typeof Reflect.get(port, "search") !== "function"
  ) {
    fail(AUDIT_EVENT_QUERY_UNAVAILABLE_CODE);
  }
  return new AuditEventQuery(port);
}

export { AuditEventQuery as AuditEventReadQuery };
