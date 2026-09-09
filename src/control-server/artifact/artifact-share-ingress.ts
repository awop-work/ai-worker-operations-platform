import { createHash, randomUUID } from "node:crypto";

import type { Prisma } from "@prisma/client";

import {
  AUDIT_ACTOR_KINDS,
  isArtifactLifecycleAuditEventKind,
  validateAuditEventAppendInput,
  type ArtifactLifecycleAuditMetadata,
  type AuditEventAppendInput,
  type AuditEventAppendPort,
  type AuditEventRecord,
  type ValidatedAuditEventAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  ARTIFACT_ATTACHMENT_KINDS,
  ARTIFACT_PUBLICATION_SCOPES,
  ARTIFACT_SCAN_STATUSES,
  ArtifactRepositoryError,
  type ArtifactKind,
  type ArtifactCreateCompensationInput,
  type ArtifactLifecycleAuditIntent,
  type ArtifactPublicationScope,
  type ArtifactRepositoryPort,
  type ArtifactRecord,
  type ArtifactScanStatus,
} from "@/src/control-server/persistence/artifact-repository.js";
import {
  assertProjectContext,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  parseArtifactId,
  parseEventId,
  parseExecutionId,
  parsePayloadDigest,
  parseProjectId,
  parseRestoreGeneration,
  parseTaskId,
  type ArtifactId,
  type EventId,
  type ExecutionId,
  type PayloadDigest,
  type ProjectId,
  type RestoreGeneration,
  type TaskId,
} from "@/src/awop-protocol/contracts";

export const ARTIFACT_SHARE_INGRESS_ERROR_CODES = [
  "ARTIFACT_SHARE_INGRESS_INPUT_INVALID",
  "ARTIFACT_SHARE_INGRESS_CONFIRMATION_REQUIRED",
  "ARTIFACT_SHARE_INGRESS_UNSUPPORTED_KIND",
  "ARTIFACT_SHARE_INGRESS_SCAN_REQUIRED",
  "ARTIFACT_SHARE_INGRESS_PROJECT_SCOPE_DENIED",
  "ARTIFACT_SHARE_INGRESS_TRANSACTION_REQUIRED",
  "ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID",
  "ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION",
  "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  "ARTIFACT_SHARE_INGRESS_COMPENSATION_FAILED",
] as const;

export type ArtifactShareIngressErrorCode =
  (typeof ARTIFACT_SHARE_INGRESS_ERROR_CODES)[number];

export type ArtifactShareIngressField =
  | "projectContext"
  | "projectId"
  | "previewId"
  | "artifactId"
  | "taskId"
  | "executionId"
  | "artifactKind"
  | "mediaType"
  | "body"
  | "byteSize"
  | "contentDigest"
  | "scanStatus"
  | "publicationScope"
  | "createdByUserId"
  | "actorKind"
  | "actorId"
  | "restoreGeneration"
  | "createdAt"
  | "publishedAt"
  | "auditEventId"
  | "confirmed"
  | "intent";

const ERROR_MESSAGES: Readonly<
  Record<ArtifactShareIngressErrorCode, string>
> = {
  ARTIFACT_SHARE_INGRESS_INPUT_INVALID: "Artifact share input is invalid.",
  ARTIFACT_SHARE_INGRESS_CONFIRMATION_REQUIRED:
    "Artifact sharing requires explicit confirmation.",
  ARTIFACT_SHARE_INGRESS_UNSUPPORTED_KIND:
    "Artifact share kind is unsupported.",
  ARTIFACT_SHARE_INGRESS_SCAN_REQUIRED:
    "Artifact sharing requires a completed local scan.",
  ARTIFACT_SHARE_INGRESS_PROJECT_SCOPE_DENIED:
    "Artifact share Project scope is unavailable.",
  ARTIFACT_SHARE_INGRESS_TRANSACTION_REQUIRED:
    "Artifact share transaction is unavailable.",
  ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID:
    "Artifact share ingress is not configured.",
  ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION:
    "Artifact share persistence invariant violated.",
  ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID:
    "Artifact lifecycle Audit input is invalid.",
  ARTIFACT_SHARE_INGRESS_COMPENSATION_FAILED:
    "Artifact share transaction compensation failed.",
};

/** Boundary errors expose stable codes and never echo body or metadata values. */
export class ArtifactShareIngressError extends Error {
  constructor(
    readonly code: ArtifactShareIngressErrorCode,
    readonly field?: ArtifactShareIngressField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ArtifactShareIngressError";
  }
}

export type ArtifactShareIngressInput = Readonly<{
  /** Issued by the authorization boundary; a raw project ID is not authority. */
  projectContext: unknown;
  projectId?: unknown;
  previewId?: unknown;
  artifactId: unknown;
  taskId: unknown;
  executionId?: unknown;
  artifactKind: unknown;
  mediaType: unknown;
  body: unknown;
  byteSize?: unknown;
  contentDigest?: unknown;
  scanStatus: unknown;
  publicationScope: unknown;
  createdByUserId: unknown;
  actorKind?: unknown;
  actorId?: unknown;
  restoreGeneration: unknown;
  createdAt: unknown;
  publishedAt?: unknown;
  auditEventId?: unknown;
  eventId?: unknown;
  /** Exactly the literal true is accepted. */
  confirmed?: unknown;
  confirmation?: unknown;
}>;

export type ArtifactShareTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

export type ArtifactShareTransactionRunner = <T>(
  operation: ArtifactShareTransactionOperation<T>,
) => Promise<T>;

export type ArtifactShareTransactionRepositoryFactory = (
  transaction: Prisma.TransactionClient,
) => ArtifactShareRepositoryPort;

export type ArtifactShareRepositoryPort = Pick<
  ArtifactRepositoryPort,
  "create" | "compensateCreate"
>;

export type ArtifactShareIngressOptions = Readonly<{
  auditAppendPort: AuditEventAppendPort;
  /** The C0 repository must be constructed from the caller-owned transaction. */
  transactionRepositoryFactory: ArtifactShareTransactionRepositoryFactory;
  /** Owns the transaction callback and observes rollback/commit failure. */
  transactionRunner: ArtifactShareTransactionRunner;
}>;

export type ArtifactShareIngressResult = Readonly<{
  artifact: ArtifactRecord;
  audit: AuditEventRecord;
}>;

export type ArtifactLifecycleAuditAppendInput = Readonly<{
  projectContext: unknown;
  actorKind: unknown;
  actorId: unknown;
  taskId?: unknown;
  executionId?: unknown;
  payloadDigest: unknown;
  restoreGeneration: unknown;
  createdAt: unknown;
  auditEventId?: unknown;
  eventId?: unknown;
  intent: unknown;
}>;

type PreparedShare = Readonly<{
  projectContext: ProjectContext;
  projectId: ProjectId;
  previewId: string | undefined;
  artifactId: ArtifactId;
  taskId: TaskId;
  executionId: ExecutionId | undefined;
  artifactKind: Extract<
    ArtifactKind,
    "CODE_SNIPPET" | "DIFF_EXCERPT" | "LOG_EXCERPT" | "SCREENSHOT"
  >;
  mediaType: string;
  body: Uint8Array;
  contentDigest: PayloadDigest;
  scanStatus: Extract<ArtifactScanStatus, "PASSED">;
  publicationScope: ArtifactPublicationScope;
  createdByUserId: string;
  actorKind: "USER";
  actorId: string;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  publishedAt: Date;
  auditEventId: EventId;
}>;

type ContractRecord = Record<string, unknown>;

const SHARE_FIELDS = new Set([
  "projectContext",
  "projectId",
  "previewId",
  "artifactId",
  "taskId",
  "executionId",
  "artifactKind",
  "mediaType",
  "body",
  "byteSize",
  "contentDigest",
  "scanStatus",
  "publicationScope",
  "createdByUserId",
  "actorKind",
  "actorId",
  "restoreGeneration",
  "createdAt",
  "publishedAt",
  "auditEventId",
  "eventId",
  "confirmed",
  "confirmation",
]);

const LIFECYCLE_FIELDS = new Set([
  "projectContext",
  "actorKind",
  "actorId",
  "taskId",
  "executionId",
  "payloadDigest",
  "restoreGeneration",
  "createdAt",
  "auditEventId",
  "eventId",
  "intent",
]);

const LIFECYCLE_INTENT_FIELDS = new Set([
  "projectId",
  "artifactId",
  "eventKind",
  "safeMetadata",
]);

const LIFECYCLE_METADATA_FIELDS = new Set([
  "artifactId",
  "bodyState",
  "artifactKind",
  "byteSize",
  "contentDigest",
  "createdByUserId",
  "createdAt",
  "deletedAt",
  "deletionReason",
  "source",
  "cleanupState",
  "scheduledAt",
  "lastAttemptAt",
  "retryAt",
  "failureReason",
]);

const LIFECYCLE_BODY_STATES = new Set([
  "NOT_STORED",
  "ATTACHED",
  "PENDING_DELETION",
  "DELETE_FAILED",
  "DELETED",
]);

const LIFECYCLE_CLEANUP_STATES = new Set([
  "DELETE_FAILED",
  "PENDING",
  "COMPLETED",
]);

const EXPECTED_LIFECYCLE_STATES: Readonly<
  Record<
    ArtifactLifecycleAuditIntent["eventKind"],
    ArtifactLifecycleAuditMetadata["bodyState"]
  >
> = {
  ARTIFACT_DELETION_PLANNED: "PENDING_DELETION",
  ARTIFACT_DELETION_CANCELED: "ATTACHED",
  ARTIFACT_DELETION_SUCCEEDED: "DELETED",
  ARTIFACT_DELETION_FAILED: "DELETE_FAILED",
  ARTIFACT_DELETION_RETRIED: "PENDING_DELETION",
};

function fail(
  code: ArtifactShareIngressErrorCode,
  field?: ArtifactShareIngressField,
): never {
  throw new ArtifactShareIngressError(code, field);
}

function isPlainRecord(value: unknown): value is ContractRecord {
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

function hasOwn(value: ContractRecord, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function readOwn(
  value: ContractRecord,
  field: string,
  code: ArtifactShareIngressErrorCode = "ARTIFACT_SHARE_INGRESS_INPUT_INVALID",
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) return fail(code);
    return descriptor.value;
  } catch {
    return fail(code);
  }
}

function assertKnownFields(
  value: ContractRecord,
  fields: ReadonlySet<string>,
  code: ArtifactShareIngressErrorCode = "ARTIFACT_SHARE_INGRESS_INPUT_INVALID",
): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return fail(code);
  }
  for (const key of keys) {
    if (typeof key !== "string" || !fields.has(key)) return fail(code);
    readOwn(value, key, code);
  }
}

function required(
  value: ContractRecord,
  field: string,
  code: ArtifactShareIngressErrorCode = "ARTIFACT_SHARE_INGRESS_INPUT_INVALID",
): unknown {
  if (!hasOwn(value, field)) return fail(code, field as ArtifactShareIngressField);
  const result = readOwn(value, field, code);
  if (result === undefined) return fail(code, field as ArtifactShareIngressField);
  return result;
}

function optional(
  value: ContractRecord,
  field: string,
  code: ArtifactShareIngressErrorCode = "ARTIFACT_SHARE_INGRESS_INPUT_INVALID",
): unknown {
  return hasOwn(value, field) ? readOwn(value, field, code) : undefined;
}

function parseSafeIdentifier(
  value: unknown,
  field: ArtifactShareIngressField,
  code: ArtifactShareIngressErrorCode = "ARTIFACT_SHARE_INGRESS_INPUT_INVALID",
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return fail(code, field);
  }
  return value;
}

function parseDate(
  value: unknown,
  field: ArtifactShareIngressField,
  code: ArtifactShareIngressErrorCode = "ARTIFACT_SHARE_INGRESS_INPUT_INVALID",
): Date {
  if (!(value instanceof Date)) return fail(code, field);
  try {
    const timestamp = Date.prototype.getTime.call(value);
    if (!Number.isFinite(timestamp)) return fail(code, field);
    return new Date(timestamp);
  } catch {
    return fail(code, field);
  }
}

function parseLifecycleText(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 256 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  return value;
}

function parseBody(value: unknown): Uint8Array {
  if (!(value instanceof Uint8Array)) {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "body");
  }
  try {
    return new Uint8Array(value);
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "body");
  }
}

function digestBody(body: Uint8Array): PayloadDigest {
  try {
    return parsePayloadDigest(
      `sha256:${createHash("sha256").update(body).digest("hex")}`,
    );
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "body");
  }
}

function parseArtifactKind(
  value: unknown,
): PreparedShare["artifactKind"] {
  if (
    typeof value !== "string" ||
    !ARTIFACT_ATTACHMENT_KINDS.includes(value as PreparedShare["artifactKind"])
  ) {
    return fail("ARTIFACT_SHARE_INGRESS_UNSUPPORTED_KIND", "artifactKind");
  }
  return value as PreparedShare["artifactKind"];
}

function parseScanStatus(value: unknown): PreparedShare["scanStatus"] {
  if (!ARTIFACT_SCAN_STATUSES.includes(value as ArtifactScanStatus)) {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "scanStatus");
  }
  if (value !== "PASSED") {
    return fail("ARTIFACT_SHARE_INGRESS_SCAN_REQUIRED", "scanStatus");
  }
  return "PASSED";
}

function parsePublicationScope(value: unknown): ArtifactPublicationScope {
  if (!ARTIFACT_PUBLICATION_SCOPES.includes(value as ArtifactPublicationScope)) {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "publicationScope");
  }
  return value as ArtifactPublicationScope;
}

function parseEventIdentity(value: ContractRecord): EventId {
  const hasAuditEventId = hasOwn(value, "auditEventId");
  const hasEventId = hasOwn(value, "eventId");
  if (hasAuditEventId && hasEventId) {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "auditEventId");
  }
  const candidate = hasAuditEventId
    ? readOwn(value, "auditEventId")
    : hasEventId
      ? readOwn(value, "eventId")
      : randomUUID();
  try {
    return parseEventId(candidate);
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "auditEventId");
  }
}

function parseConfirmation(value: ContractRecord): void {
  const hasConfirmed = hasOwn(value, "confirmed");
  const hasConfirmation = hasOwn(value, "confirmation");
  if (hasConfirmed === hasConfirmation) {
    return fail("ARTIFACT_SHARE_INGRESS_CONFIRMATION_REQUIRED", "confirmed");
  }
  const confirmation = hasConfirmed
    ? readOwn(value, "confirmed")
    : readOwn(value, "confirmation");
  if (confirmation !== true) {
    return fail("ARTIFACT_SHARE_INGRESS_CONFIRMATION_REQUIRED", "confirmed");
  }
}

function parseProjectContext(value: unknown): ProjectContext {
  try {
    return requireProjectContext(value);
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_PROJECT_SCOPE_DENIED", "projectContext");
  }
}

function parseScopedProjectId(
  context: ProjectContext,
  value: unknown,
): ProjectId {
  let projectId: ProjectId;
  try {
    projectId = parseProjectId(value);
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_PROJECT_SCOPE_DENIED", "projectId");
  }
  try {
    assertProjectContext(context, projectId);
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_PROJECT_SCOPE_DENIED", "projectId");
  }
  return projectId;
}

function prepareShare(value: unknown): PreparedShare {
  if (!isPlainRecord(value)) return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID");
  assertKnownFields(value, SHARE_FIELDS);
  parseConfirmation(value);

  const projectContext = parseProjectContext(required(value, "projectContext"));
  const projectId = hasOwn(value, "projectId")
    ? parseScopedProjectId(projectContext, readOwn(value, "projectId"))
    : projectContext.projectId;
  const previewId = hasOwn(value, "previewId")
    ? parseSafeIdentifier(readOwn(value, "previewId"), "previewId")
    : undefined;

  let artifactId: ArtifactId;
  let taskId: TaskId;
  try {
    artifactId = parseArtifactId(required(value, "artifactId"));
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "artifactId");
  }
  try {
    taskId = parseTaskId(required(value, "taskId"));
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "taskId");
  }

  let executionId: ExecutionId | undefined;
  const rawExecutionId = optional(value, "executionId");
  if (rawExecutionId !== undefined && rawExecutionId !== null) {
    try {
      executionId = parseExecutionId(rawExecutionId);
    } catch {
      return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "executionId");
    }
  }

  const artifactKind = parseArtifactKind(required(value, "artifactKind"));
  const rawMediaType = required(value, "mediaType");
  if (
    typeof rawMediaType !== "string" ||
    rawMediaType.length === 0 ||
    rawMediaType.length > 256 ||
    rawMediaType !== rawMediaType.trim() ||
    /[\u0000-\u001f\u007f]/u.test(rawMediaType)
  ) {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "mediaType");
  }
  const body = parseBody(required(value, "body"));
  if (hasOwn(value, "byteSize")) {
    const byteSize = readOwn(value, "byteSize");
    if (
      typeof byteSize !== "number" ||
      !Number.isSafeInteger(byteSize) ||
      byteSize < 0 ||
      byteSize !== body.byteLength
    ) {
      return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "byteSize");
    }
  }
  const contentDigest = digestBody(body);
  if (hasOwn(value, "contentDigest")) {
    try {
      if (parsePayloadDigest(readOwn(value, "contentDigest")) !== contentDigest) {
        return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "contentDigest");
      }
    } catch {
      return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "contentDigest");
    }
  }

  const scanStatus = parseScanStatus(required(value, "scanStatus"));
  const publicationScope = parsePublicationScope(
    required(value, "publicationScope"),
  );
  const createdByUserId = parseSafeIdentifier(
    required(value, "createdByUserId"),
    "createdByUserId",
  );
  const actorKind = hasOwn(value, "actorKind")
    ? readOwn(value, "actorKind")
    : "USER";
  if (actorKind !== "USER") {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "actorKind");
  }
  const actorId = hasOwn(value, "actorId")
    ? parseSafeIdentifier(readOwn(value, "actorId"), "actorId")
    : createdByUserId;
  if (actorId !== createdByUserId) {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "actorId");
  }

  let restoreGeneration: RestoreGeneration;
  try {
    restoreGeneration = parseRestoreGeneration(
      required(value, "restoreGeneration"),
    );
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_INPUT_INVALID", "restoreGeneration");
  }
  const createdAt = parseDate(required(value, "createdAt"), "createdAt");
  const rawPublishedAt = optional(value, "publishedAt");
  const publishedAt =
    rawPublishedAt === undefined || rawPublishedAt === null
      ? new Date(createdAt.getTime())
      : parseDate(rawPublishedAt, "publishedAt");

  return Object.freeze({
    projectContext,
    projectId,
    previewId,
    artifactId,
    taskId,
    executionId,
    artifactKind,
    mediaType: rawMediaType,
    body,
    contentDigest,
    scanStatus,
    publicationScope,
    createdByUserId,
    actorKind: "USER",
    actorId,
    restoreGeneration,
    createdAt,
    publishedAt,
    auditEventId: parseEventIdentity(value),
  });
}

function buildArtifactCreateInput(
  prepared: PreparedShare,
): Parameters<ArtifactRepositoryPort["create"]>[0] {
  return {
    projectContext: prepared.projectContext,
    artifactId: prepared.artifactId,
    taskId: prepared.taskId,
    ...(prepared.executionId === undefined
      ? {}
      : { executionId: prepared.executionId }),
    artifactKind: prepared.artifactKind,
    contentDigest: prepared.contentDigest,
    mediaType: prepared.mediaType,
    byteSize: prepared.body.byteLength,
    body: new Uint8Array(prepared.body),
    scanStatus: prepared.scanStatus,
    publicationScope: prepared.publicationScope,
    createdByUserId: prepared.createdByUserId,
    restoreGeneration: prepared.restoreGeneration,
    createdAt: new Date(prepared.createdAt.getTime()),
    publishedAt: new Date(prepared.publishedAt.getTime()),
  };
}

function buildArtifactCompensationInput(
  prepared: PreparedShare,
): ArtifactCreateCompensationInput {
  return Object.freeze({
    projectContext: prepared.projectContext,
    artifactId: prepared.artifactId,
    artifactKind: prepared.artifactKind,
    contentDigest: prepared.contentDigest,
    byteSize: prepared.body.byteLength,
    createdByUserId: prepared.createdByUserId,
    restoreGeneration: prepared.restoreGeneration,
    createdAt: new Date(prepared.createdAt.getTime()),
  });
}

function toAuditEventAppendInput(
  validated: ValidatedAuditEventAppendInput,
): AuditEventAppendInput {
  return Object.freeze({
    auditEventId: validated.auditEventId,
    projectContext: validated.projectContext,
    actorKind: validated.actorKind,
    actorId: validated.actorId,
    subjectKind: validated.subjectKind,
    subjectId: validated.subjectId,
    ...(validated.taskId === undefined ? {} : { taskId: validated.taskId }),
    ...(validated.executionId === undefined
      ? {}
      : { executionId: validated.executionId }),
    ...(validated.operationId === undefined
      ? {}
      : { operationId: validated.operationId }),
    eventKind: validated.eventKind,
    outcome: validated.outcome,
    payloadDigest: validated.payloadDigest,
    ...(validated.safeMetadata === undefined
      ? {}
      : { safeMetadata: Object.freeze({ ...validated.safeMetadata }) }),
    restoreGeneration: validated.restoreGeneration,
    createdAt: new Date(validated.createdAt.getTime()),
  });
}

function buildShareAuditInput(prepared: PreparedShare): AuditEventAppendInput {
  const input: AuditEventAppendInput = {
    auditEventId: prepared.auditEventId,
    projectContext: prepared.projectContext,
    actorKind: prepared.actorKind,
    actorId: prepared.actorId,
    subjectKind: "ARTIFACT",
    subjectId: prepared.artifactId,
    taskId: prepared.taskId,
    ...(prepared.executionId === undefined
      ? {}
      : { executionId: prepared.executionId }),
    eventKind: "ARTIFACT_SHARED",
    outcome: "ACCEPTED",
    payloadDigest: prepared.contentDigest,
    safeMetadata: {
      source: "manual-preview-share",
      artifactKind: prepared.artifactKind,
      byteSize: prepared.body.byteLength,
      mediaType: prepared.mediaType,
    },
    restoreGeneration: prepared.restoreGeneration,
    createdAt: new Date(prepared.createdAt.getTime()),
  };
  return toAuditEventAppendInput(validateAuditEventAppendInput(input));
}

function assertStoredArtifact(
  artifact: ArtifactRecord,
  prepared: PreparedShare,
): void {
  if (
    typeof artifact !== "object" ||
    artifact === null ||
    typeof artifact.metadata !== "object" ||
    artifact.metadata === null
  ) {
    return fail("ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION");
  }
  const metadata = artifact.metadata;
  try {
    if (
      !(artifact.body instanceof Uint8Array) ||
      artifact.body.byteLength !== prepared.body.byteLength ||
      digestBody(artifact.body) !== prepared.contentDigest ||
      metadata.projectId !== prepared.projectId ||
      metadata.artifactId !== prepared.artifactId ||
      metadata.taskId !== prepared.taskId ||
      metadata.executionId !== (prepared.executionId ?? null) ||
      metadata.artifactKind !== prepared.artifactKind ||
      metadata.contentDigest !== prepared.contentDigest ||
      metadata.mediaType !== prepared.mediaType ||
      metadata.byteSize !== prepared.body.byteLength ||
      metadata.scanStatus !== prepared.scanStatus ||
      metadata.publicationScope !== prepared.publicationScope ||
      metadata.bodyState !== "ATTACHED" ||
      metadata.createdByUserId !== prepared.createdByUserId ||
      metadata.restoreGeneration !== prepared.restoreGeneration ||
      metadata.createdAt.getTime() !== prepared.createdAt.getTime() ||
      metadata.publishedAt?.getTime() !== prepared.publishedAt.getTime()
    ) {
      return fail("ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION");
    }
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION");
  }
}

function isArtifactRepository(
  value: unknown,
): value is ArtifactShareRepositoryPort {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "create") === "function" &&
      typeof Reflect.get(value, "compensateCreate") === "function"
    );
  } catch {
    return false;
  }
}

function isAuditAppendPort(value: unknown): value is AuditEventAppendPort {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "append") === "function";
  } catch {
    return false;
  }
}

function isTransactionRepositoryFactory(
  value: unknown,
): value is ArtifactShareTransactionRepositoryFactory {
  return typeof value === "function";
}

function isTransactionRunner(
  value: unknown,
): value is ArtifactShareTransactionRunner {
  return typeof value === "function";
}

type ArtifactShareIngressDependencies = Readonly<{
  auditAppendPort: AuditEventAppendPort;
  transactionRepositoryFactory: ArtifactShareTransactionRepositoryFactory;
  transactionRunner: ArtifactShareTransactionRunner;
}>;

type ArtifactShareCompensation = Readonly<{
  repository: ArtifactShareRepositoryPort;
  input: ArtifactCreateCompensationInput;
}>;

function normalizeDependencies(
  optionsOrRepository: unknown,
): ArtifactShareIngressDependencies {
  if (!isPlainRecord(optionsOrRepository)) {
    return fail("ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID");
  }
  if (
    hasOwn(optionsOrRepository, "artifactRepository") ||
    hasOwn(optionsOrRepository, "repositoryFactory")
  ) {
    return fail("ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID");
  }

  const auditAppendPort = hasOwn(optionsOrRepository, "auditAppendPort")
    ? readOwn(
        optionsOrRepository,
        "auditAppendPort",
        "ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID",
      )
    : undefined;
  if (!isAuditAppendPort(auditAppendPort)) {
    return fail("ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID");
  }

  const transactionRepositoryFactory = hasOwn(
    optionsOrRepository,
    "transactionRepositoryFactory",
  )
    ? readOwn(
        optionsOrRepository,
        "transactionRepositoryFactory",
        "ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID",
      )
    : undefined;
  if (!isTransactionRepositoryFactory(transactionRepositoryFactory)) {
    return fail("ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID");
  }

  const transactionRunner = hasOwn(optionsOrRepository, "transactionRunner")
    ? readOwn(
        optionsOrRepository,
        "transactionRunner",
        "ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID",
      )
    : undefined;
  if (!isTransactionRunner(transactionRunner)) {
    return fail("ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID");
  }
  return Object.freeze({
    auditAppendPort,
    transactionRepositoryFactory,
    transactionRunner,
  });
}

function resolveArtifactRepository(
  dependencies: ArtifactShareIngressDependencies,
  transaction: Prisma.TransactionClient,
): ArtifactShareRepositoryPort {
  let repository: ArtifactShareRepositoryPort;
  try {
    repository = dependencies.transactionRepositoryFactory(transaction);
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION");
  }
  if (!isArtifactRepository(repository)) {
    return fail("ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID");
  }
  return repository;
}

async function compensateShare(
  compensation: ArtifactShareCompensation,
): Promise<void> {
  try {
    await compensation.repository.compensateCreate(compensation.input);
  } catch (error: unknown) {
    if (error instanceof ArtifactRepositoryError) throw error;
    return fail("ARTIFACT_SHARE_INGRESS_COMPENSATION_FAILED");
  }
}

function parseLifecycleMetadata(
  value: unknown,
  artifactId: ArtifactId,
): ArtifactLifecycleAuditMetadata {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  assertKnownFields(
    value,
    LIFECYCLE_METADATA_FIELDS,
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  const metadataArtifactId = parseSafeIdentifier(
    required(
      value,
      "artifactId",
      "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
    ),
    "intent",
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  if (metadataArtifactId !== artifactId) {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  const rawBodyState = required(
    value,
    "bodyState",
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  if (
    typeof rawBodyState !== "string" ||
    !LIFECYCLE_BODY_STATES.has(rawBodyState)
  ) {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  const metadata: Record<string, string | number> = {
    artifactId: metadataArtifactId,
    bodyState: rawBodyState,
  };
  for (const field of [
    "artifactKind",
    "createdByUserId",
    "createdAt",
    "deletedAt",
    "deletionReason",
    "source",
    "cleanupState",
    "scheduledAt",
    "lastAttemptAt",
    "retryAt",
    "failureReason",
  ] as const) {
    if (!hasOwn(value, field)) continue;
    const fieldValue = readOwn(
      value,
      field,
      "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
    );
    if (field === "artifactKind" || field === "createdByUserId") {
      metadata[field] = parseSafeIdentifier(
        fieldValue,
        "intent",
        "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
      );
    } else if (field === "cleanupState") {
      if (
        typeof fieldValue !== "string" ||
        !LIFECYCLE_CLEANUP_STATES.has(fieldValue)
      ) {
        return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
      }
      metadata[field] = fieldValue;
    } else {
      const text = parseLifecycleText(fieldValue);
      if (
        (field === "createdAt" ||
          field === "deletedAt" ||
          field === "scheduledAt" ||
          field === "lastAttemptAt" ||
          field === "retryAt") &&
        !Number.isFinite(Date.parse(text))
      ) {
        return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
      }
      metadata[field] = text;
    }
  }
  if (hasOwn(value, "byteSize")) {
    const byteSize = readOwn(
      value,
      "byteSize",
      "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
    );
    if (
      typeof byteSize !== "number" ||
      !Number.isSafeInteger(byteSize) ||
      byteSize < 0
    ) {
      return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
    }
    metadata.byteSize = byteSize;
  }
  if (hasOwn(value, "contentDigest")) {
    try {
      metadata.contentDigest = parsePayloadDigest(
        readOwn(
          value,
          "contentDigest",
          "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
        ),
      );
    } catch {
      return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
    }
  }
  return Object.freeze(metadata) as ArtifactLifecycleAuditMetadata;
}

function parseLifecycleIntent(
  value: unknown,
): ArtifactLifecycleAuditIntent {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  assertKnownFields(
    value,
    LIFECYCLE_INTENT_FIELDS,
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  let projectId: ProjectId;
  let artifactId: ArtifactId;
  try {
    projectId = parseProjectId(
      required(
        value,
        "projectId",
        "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
      ),
    );
    artifactId = parseArtifactId(
      required(
        value,
        "artifactId",
        "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
      ),
    );
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  const eventKind = required(
    value,
    "eventKind",
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  if (!isArtifactLifecycleAuditEventKind(eventKind)) {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  const safeMetadata = parseLifecycleMetadata(
    required(
      value,
      "safeMetadata",
      "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
    ),
    artifactId,
  );
  if (safeMetadata.bodyState !== EXPECTED_LIFECYCLE_STATES[eventKind]) {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  return Object.freeze({
    projectId,
    artifactId,
    eventKind,
    safeMetadata,
  });
}

/** Convert a C0 lifecycle intent into the existing append-only Audit shape. */
export function normalizeArtifactLifecycleAuditInput(
  value: unknown,
): AuditEventAppendInput {
  if (!isPlainRecord(value)) {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  assertKnownFields(
    value,
    LIFECYCLE_FIELDS,
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  const projectContext = (() => {
    try {
      return requireProjectContext(
        required(
          value,
          "projectContext",
          "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
        ),
      );
    } catch {
      return fail("ARTIFACT_SHARE_INGRESS_PROJECT_SCOPE_DENIED", "projectContext");
    }
  })();
  const intent = parseLifecycleIntent(
    required(value, "intent", "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID"),
  );
  if (intent.projectId !== projectContext.projectId) {
    return fail("ARTIFACT_SHARE_INGRESS_PROJECT_SCOPE_DENIED", "intent");
  }

  const actorKindValue = required(
    value,
    "actorKind",
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  if (!AUDIT_ACTOR_KINDS.includes(actorKindValue as (typeof AUDIT_ACTOR_KINDS)[number])) {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "actorKind");
  }
  const actorId = parseSafeIdentifier(
    required(value, "actorId", "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID"),
    "actorId",
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );

  let taskId: TaskId | undefined;
  const rawTaskId = optional(
    value,
    "taskId",
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  if (rawTaskId !== undefined && rawTaskId !== null) {
    try {
      taskId = parseTaskId(rawTaskId);
    } catch {
      return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "taskId");
    }
  }
  let executionId: ExecutionId | undefined;
  const rawExecutionId = optional(
    value,
    "executionId",
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  if (rawExecutionId !== undefined && rawExecutionId !== null) {
    try {
      executionId = parseExecutionId(rawExecutionId);
    } catch {
      return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "executionId");
    }
  }
  let payloadDigest: PayloadDigest;
  try {
    payloadDigest = parsePayloadDigest(
      required(value, "payloadDigest", "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID"),
    );
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  let restoreGeneration: RestoreGeneration;
  try {
    restoreGeneration = parseRestoreGeneration(
      required(
        value,
        "restoreGeneration",
        "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
      ),
    );
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
  const createdAt = parseDate(
    required(value, "createdAt", "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID"),
    "intent",
    "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  let auditEventId: EventId;
  try {
    auditEventId = parseEventIdentity(value);
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "auditEventId");
  }

  const input: AuditEventAppendInput = {
    auditEventId,
    projectContext,
    actorKind: actorKindValue,
    actorId,
    subjectKind: "ARTIFACT",
    subjectId: intent.artifactId,
    ...(taskId === undefined ? {} : { taskId }),
    ...(executionId === undefined ? {} : { executionId }),
    eventKind: intent.eventKind,
    outcome:
      intent.eventKind === "ARTIFACT_DELETION_FAILED" ? "FAILED" : "ACCEPTED",
    payloadDigest,
    safeMetadata: intent.safeMetadata,
    restoreGeneration,
    createdAt,
  };
  try {
    return toAuditEventAppendInput(validateAuditEventAppendInput(input));
  } catch {
    return fail("ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID", "intent");
  }
}

/** Server boundary for a manually confirmed attachment. */
export class ArtifactShareIngress {
  private readonly dependencies: ArtifactShareIngressDependencies;

  constructor(options: ArtifactShareIngressOptions) {
    this.dependencies = normalizeDependencies(options);
  }

  private async shareInTransactionWithCompensation(
    transaction: Prisma.TransactionClient,
    value: unknown,
    onArtifactCreated?: (compensation: ArtifactShareCompensation) => void,
  ): Promise<ArtifactShareIngressResult> {
    if (typeof transaction !== "object" || transaction === null) {
      return fail("ARTIFACT_SHARE_INGRESS_TRANSACTION_REQUIRED");
    }
    const prepared = prepareShare(value);
    let auditInput: AuditEventAppendInput;
    try {
      auditInput = buildShareAuditInput(prepared);
    } catch {
      return fail("ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION");
    }

    const repository = resolveArtifactRepository(this.dependencies, transaction);
    let artifact: ArtifactRecord;
    try {
      artifact = await repository.create(buildArtifactCreateInput(prepared));
    } catch (error: unknown) {
      if (error instanceof ArtifactRepositoryError) throw error;
      return fail("ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION");
    }

    const compensation = Object.freeze({
      repository,
      input: buildArtifactCompensationInput(prepared),
    });
    onArtifactCreated?.(compensation);
    try {
      assertStoredArtifact(artifact, prepared);
    } catch (error: unknown) {
      // The transaction runner owns rollback.  Compensation is intentionally
      // deferred to share() so a root cleanup transaction never waits on the
      // still-active caller transaction's Project or cleanup locks.
      throw error;
    }
    let audit: AuditEventRecord;
    try {
      audit = await this.dependencies.auditAppendPort.append(
        transaction,
        auditInput,
      );
    } catch {
      return fail("ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION");
    }
    return Object.freeze({ artifact, audit });
  }

  async share(value: unknown): Promise<ArtifactShareIngressResult>;
  async share(value: unknown): Promise<ArtifactShareIngressResult> {
    let compensation: ArtifactShareCompensation | undefined;
    try {
      const result = await this.dependencies.transactionRunner((transaction) =>
        this.shareInTransactionWithCompensation(
          transaction,
          value,
          (created) => {
            compensation = created;
          },
        ),
      );
      compensation = undefined;
      return result;
    } catch (error: unknown) {
      const pendingCompensation = compensation;
      compensation = undefined;
      if (pendingCompensation !== undefined) {
        await compensateShare(pendingCompensation);
      }
      throw error;
    }
  }

  async ingest(value: unknown): Promise<ArtifactShareIngressResult>;
  async ingest(value: unknown): Promise<ArtifactShareIngressResult> {
    return this.share(value);
  }

  async appendLifecycleAuditInTransaction(
    transaction: Prisma.TransactionClient,
    value: unknown,
  ): Promise<AuditEventRecord> {
    if (typeof transaction !== "object" || transaction === null) {
      return fail("ARTIFACT_SHARE_INGRESS_TRANSACTION_REQUIRED");
    }
    const input = normalizeArtifactLifecycleAuditInput(value);
    try {
      return await this.dependencies.auditAppendPort.append(transaction, input);
    } catch {
      return fail("ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION");
    }
  }

  async appendLifecycleAudit(
    transaction: Prisma.TransactionClient,
    value: unknown,
  ): Promise<AuditEventRecord>;
  async appendLifecycleAudit(value: unknown): Promise<AuditEventRecord>;
  async appendLifecycleAudit(
    transactionOrValue: Prisma.TransactionClient | unknown,
    value?: unknown,
  ): Promise<AuditEventRecord> {
    if (arguments.length > 1) {
      return this.appendLifecycleAuditInTransaction(
        transactionOrValue as Prisma.TransactionClient,
        value,
      );
    }
    if (this.dependencies.transactionRunner === undefined) {
      return fail("ARTIFACT_SHARE_INGRESS_TRANSACTION_REQUIRED");
    }
    return this.dependencies.transactionRunner((transaction) =>
      this.appendLifecycleAuditInTransaction(transaction, transactionOrValue),
    );
  }

  async recordLifecycleAudit(
    transaction: Prisma.TransactionClient,
    value: unknown,
  ): Promise<AuditEventRecord>;
  async recordLifecycleAudit(value: unknown): Promise<AuditEventRecord>;
  async recordLifecycleAudit(
    transactionOrValue: Prisma.TransactionClient | unknown,
    value?: unknown,
  ): Promise<AuditEventRecord> {
    return arguments.length > 1
      ? this.appendLifecycleAuditInTransaction(
          transactionOrValue as Prisma.TransactionClient,
          value,
        )
      : this.appendLifecycleAudit(transactionOrValue);
  }
}

export function createArtifactShareIngress(
  options: ArtifactShareIngressOptions,
): ArtifactShareIngress {
  return new ArtifactShareIngress(options);
}

export const createArtifactShareIngestor = createArtifactShareIngress;
export const createArtifactShareIngressBoundary = createArtifactShareIngress;
export { ArtifactShareIngress as ArtifactShareIngestor };
