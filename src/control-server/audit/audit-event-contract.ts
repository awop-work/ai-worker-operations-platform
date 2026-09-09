import type { Prisma } from "@prisma/client";

import {
  AuditContextValidationError,
  AUDIT_ACTOR_KINDS,
  validateAuditEventContext,
  type AuditActorKind,
  type AuditEventContext,
} from "@/src/control-server/persistence/audit-context";
import {
  parseArtifactId,
  parseEventId,
  parseExecutionId,
  parseOperationId,
  parsePayloadDigest,
  parseProjectId,
  parseTaskId,
  type EventId,
  type ExecutionId,
  type OperationId,
  type PayloadDigest,
  type ProjectId,
  type RestoreGeneration,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import type { ProjectContext } from "@/src/control-server/persistence/project-context";
import type { SafeLogAttributes } from "@/src/shared/structured-logging";

/**
 * Audit classification is deliberately finite. `OTHER` remains available for
 * genuinely generic events, but it is not a synonym for an Invite event.
 */
export const AUDIT_SUBJECT_KINDS = [
  "PROJECT",
  "REQUEST",
  "CONTRACT",
  "TASK",
  "EXECUTION",
  "COMMAND",
  "ARTIFACT",
  "MAP",
  "RUNNER",
  "MEMBERSHIP",
  "INVITE",
  "OTHER",
] as const;

export type AuditSubjectKind = (typeof AUDIT_SUBJECT_KINDS)[number];

export const INVITE_AUDIT_EVENT_KINDS = [
  "INVITE_ISSUED",
  "INVITE_REISSUED",
  "INVITE_ACCEPTED",
  "INVITE_DECLINED",
  "INVITE_REVOKED",
  "INVITE_EXPIRED",
] as const;

export type InviteAuditEventKind = (typeof INVITE_AUDIT_EVENT_KINDS)[number];

/** The five append-only B-04 attachment-body lifecycle events. */
export const ARTIFACT_LIFECYCLE_AUDIT_EVENT_KINDS = [
  "ARTIFACT_DELETION_PLANNED",
  "ARTIFACT_DELETION_CANCELED",
  "ARTIFACT_DELETION_SUCCEEDED",
  "ARTIFACT_DELETION_FAILED",
  "ARTIFACT_DELETION_RETRIED",
] as const;

export type ArtifactLifecycleAuditEventKind =
  (typeof ARTIFACT_LIFECYCLE_AUDIT_EVENT_KINDS)[number];

export const AUDIT_EVENT_KINDS = [
  "AUTHORIZATION_DENIED",
  "CREDENTIAL_REVOKED",
  "GIT_OPERATION",
  "ARTIFACT_SHARED",
  "CANCEL",
  "STATE_CHANGE",
  "RECONCILIATION",
  "OTHER",
  ...INVITE_AUDIT_EVENT_KINDS,
  ...ARTIFACT_LIFECYCLE_AUDIT_EVENT_KINDS,
] as const;

export type AuditEventKind = (typeof AUDIT_EVENT_KINDS)[number];

/** Existing finite events are sufficient for Provider permission audit. */
export const PROVIDER_PERMISSION_AUDIT_EVENT_KINDS = [
  "AUTHORIZATION_DENIED",
  "CREDENTIAL_REVOKED",
  "STATE_CHANGE",
] as const satisfies readonly AuditEventKind[];
export type ProviderPermissionAuditEventKind =
  (typeof PROVIDER_PERMISSION_AUDIT_EVENT_KINDS)[number];

export const PROVIDER_PERMISSION_AUDIT_ACTIONS = [
  "AUTHORIZE",
  "REVOKE",
  "SNAPSHOT_CAPTURE",
  "CONTINUE",
  "STOP_WAITING",
  "REAUTH_REQUIRED",
  "CANCEL",
  "REJECT_NO_SIDE_EFFECT",
] as const;
export type ProviderPermissionAuditAction =
  (typeof PROVIDER_PERMISSION_AUDIT_ACTIONS)[number];

export const PROVIDER_PERMISSION_AUDIT_REASONS = [
  "PERMISSION_RECORD_INVALID",
  "PROJECT_PERMISSION_NOT_ALLOWED",
  "RUNNER_OWNER_PERMISSION_NOT_ALLOWED",
  "PROJECT_PERMISSION_MISMATCH",
  "RUNNER_OWNER_PROJECT_MISMATCH",
  "RUNNER_OWNER_PERMISSION_MISMATCH",
  "PROVIDER_PERMISSION_MISMATCH",
  "ADAPTER_PERMISSION_MISMATCH",
  "ACCOUNT_PERMISSION_MISMATCH",
  "PROVIDER_PERMISSION_POLICY_INVALID",
  "PROJECT_PROVIDER_PERMISSION_REVOKED",
  "RUNNER_OWNER_PROVIDER_PERMISSION_REVOKED",
  "PROVIDER_PERMISSION_POLICY_VERSION_MISMATCH",
  "PROVIDER_PERMISSION_POLICY_IDENTITY_MISMATCH",
] as const;
export type ProviderPermissionAuditReason =
  (typeof PROVIDER_PERMISSION_AUDIT_REASONS)[number];

export const PROVIDER_PERMISSION_AUDIT_PERMISSION_KINDS = [
  "PROJECT_PROVIDER_ADAPTER",
  "RUNNER_OWNER_PROVIDER_ACCOUNT",
] as const;
export type ProviderPermissionAuditPermissionKind =
  (typeof PROVIDER_PERMISSION_AUDIT_PERMISSION_KINDS)[number];

export const AUDIT_OUTCOMES = [
  "ACCEPTED",
  "REJECTED",
  "FAILED",
  "UNKNOWN",
] as const;

export type AuditOutcome = (typeof AUDIT_OUTCOMES)[number];

export const ARTIFACT_LIFECYCLE_BODY_STATES = [
  "NOT_STORED",
  "ATTACHED",
  "PENDING_DELETION",
  "DELETE_FAILED",
  "DELETED",
] as const;

export type ArtifactLifecycleBodyState =
  (typeof ARTIFACT_LIFECYCLE_BODY_STATES)[number];

/** Recovery states carried as safe scalar metadata on cleanup Audit events. */
export const ARTIFACT_CLEANUP_RECOVERY_STATES = [
  "DELETE_FAILED",
  "PENDING",
  "COMPLETED",
] as const;

export type ArtifactCleanupRecoveryState =
  (typeof ARTIFACT_CLEANUP_RECOVERY_STATES)[number];

export const AUDIT_EVENT_CONTRACT_INVALID_CODE =
  "AUDIT_EVENT_CONTRACT_INVALID" as const;
export const AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE =
  "AUDIT_EVENT_CONTRACT_UNSAFE_METADATA" as const;
export const AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE =
  "AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION" as const;

export type AuditEventContractErrorCode =
  | typeof AUDIT_EVENT_CONTRACT_INVALID_CODE
  | typeof AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE
  | typeof AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE;

export type AuditEventContractField =
  | "auditEventId"
  | "eventId"
  | "projectContext"
  | "actorKind"
  | "actorId"
  | "subjectKind"
  | "subjectId"
  | "taskId"
  | "executionId"
  | "operationId"
  | "eventKind"
  | "outcome"
  | "payloadDigest"
  | "safeMetadata"
  | "restoreGeneration"
  | "createdAt"
  | "inviteId";

/**
 * Contract errors expose only stable codes and known field names. They never
 * include an untrusted identifier, metadata value, payload, or database
 * message.
 */
export class AuditEventContractError extends Error {
  constructor(
    readonly code: AuditEventContractErrorCode,
    readonly field?: AuditEventContractField,
  ) {
    const message =
      code === AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE
        ? "Unsafe audit event metadata."
        : code === AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE
          ? "Invalid audit event classification."
          : field === undefined
            ? "Invalid audit event contract."
            : `Invalid audit event contract field: ${field}`;
    super(message);
    this.name = "AuditEventContractError";
  }
}

export {
  AuditEventContractError as AuditEventError,
  AuditEventContractError as AuditEventValidationError,
};

/** Input at the untrusted append boundary. Values are narrowed by validation. */
export type AuditEventAppendInput = Readonly<{
  /** `eventId` is accepted as a wire alias; storage always uses auditEventId. */
  auditEventId?: unknown;
  eventId?: unknown;
  projectContext: unknown;
  actorKind: unknown;
  actorId: unknown;
  subjectKind: unknown;
  subjectId: unknown;
  taskId?: unknown;
  executionId?: unknown;
  operationId?: unknown;
  eventKind: unknown;
  outcome: unknown;
  payloadDigest: unknown;
  safeMetadata?: unknown;
  restoreGeneration: unknown;
  createdAt: unknown;
}>;

export type ValidatedAuditEventAppendInput = Readonly<{
  auditEventId: EventId;
  projectId: ProjectId;
  projectContext: ProjectContext;
  actorKind: AuditActorKind;
  actorId: string;
  subjectKind: AuditSubjectKind;
  subjectId: string;
  taskId?: TaskId;
  executionId?: ExecutionId;
  operationId?: OperationId;
  eventKind: AuditEventKind;
  outcome: AuditOutcome;
  payloadDigest: PayloadDigest;
  safeMetadata?: SafeLogAttributes;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
}>;

export type AuditEventRecord = Readonly<
  ValidatedAuditEventAppendInput & {
    sequence: bigint;
  }
>;

/**
 * The Invite lifecycle cannot select a generic subject or attach arbitrary
 * task/execution fields. It passes only the event identity, project/actor,
 * Invite ID, finite event, outcome, digest, time, and safe scalar metadata.
 */
export type InviteAuditAppendInput = Readonly<{
  auditEventId?: unknown;
  eventId?: unknown;
  projectContext: unknown;
  actorKind: unknown;
  actorId: unknown;
  inviteId: unknown;
  eventKind: unknown;
  outcome: unknown;
  payloadDigest: unknown;
  safeMetadata?: unknown;
  restoreGeneration: unknown;
  createdAt: unknown;
}>;

/** Metadata retained with an Artifact lifecycle event. */
export type ArtifactLifecycleAuditMetadata = Readonly<{
  artifactId: string;
  bodyState: ArtifactLifecycleBodyState;
  artifactKind?: string;
  byteSize?: number;
  contentDigest?: string;
  createdByUserId?: string;
  createdAt?: string;
  deletedAt?: string;
  deletionReason?: string;
  /** Present only on R6 rollback-compensation lifecycle events. */
  source?: string;
  cleanupState?: ArtifactCleanupRecoveryState;
  scheduledAt?: string;
  lastAttemptAt?: string;
  retryAt?: string;
  failureReason?: string;
}>;

export type ArtifactCleanupAuditMetadata = ArtifactLifecycleAuditMetadata &
  Readonly<{
    source: "rollback-compensation";
    cleanupState: ArtifactCleanupRecoveryState;
    scheduledAt: string;
    failureReason?: string;
  }>;

export type ArtifactLifecycleAuditAppendInput = AuditEventAppendInput &
  Readonly<{
    subjectKind: "ARTIFACT";
    eventKind: ArtifactLifecycleAuditEventKind;
    safeMetadata: unknown;
  }>;

/** Safe scalar metadata used to trace the policy fixed on an Execution. */
export type ProviderPermissionAuditMetadata = Readonly<{
  permissionKind: ProviderPermissionAuditPermissionKind;
  providerId: string;
  adapterId?: string;
  accountId?: string;
  policyVersion: string;
  projectPermissionVersion: number;
  runnerOwnerPermissionVersion: number;
  action: ProviderPermissionAuditAction;
  reason?: ProviderPermissionAuditReason;
}>;

export type ProviderPermissionAuditAppendInput = AuditEventAppendInput &
  Readonly<{
    subjectKind: "PROJECT" | "RUNNER" | "EXECUTION";
    eventKind: ProviderPermissionAuditEventKind;
    executionId?: unknown;
    safeMetadata: unknown;
  }>;

export interface ProviderPermissionAuditAppendPort {
  appendProviderPermission(
    transaction: Prisma.TransactionClient,
    input: ProviderPermissionAuditAppendInput,
  ): Promise<AuditEventRecord>;
}

/**
 * A Domain-facing append port. The caller owns the transaction; this port
 * never starts another transaction or exposes the Audit table to the Domain.
 */
export interface AuditEventAppendPort {
  append(
    transaction: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): Promise<AuditEventRecord>;
}

/** Narrow port shape intended for Invite lifecycle code. */
export interface InviteAuditAppendPort {
  append(
    transaction: Prisma.TransactionClient,
    input: InviteAuditAppendInput,
  ): Promise<AuditEventRecord>;
}

export function isAuditSubjectKind(
  value: unknown,
): value is AuditSubjectKind {
  return (
    typeof value === "string" &&
    AUDIT_SUBJECT_KINDS.some((subjectKind) => subjectKind === value)
  );
}

export function parseAuditSubjectKind(value: unknown): AuditSubjectKind {
  if (!isAuditSubjectKind(value)) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "subjectKind");
  }
  return value;
}

export function isAuditEventKind(value: unknown): value is AuditEventKind {
  return (
    typeof value === "string" &&
    AUDIT_EVENT_KINDS.some((eventKind) => eventKind === value)
  );
}

export function parseAuditEventKind(value: unknown): AuditEventKind {
  if (!isAuditEventKind(value)) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "eventKind");
  }
  return value;
}

export function isInviteAuditEventKind(
  value: unknown,
): value is InviteAuditEventKind {
  return (
    typeof value === "string" &&
    INVITE_AUDIT_EVENT_KINDS.some((eventKind) => eventKind === value)
  );
}

export function isArtifactLifecycleAuditEventKind(
  value: unknown,
): value is ArtifactLifecycleAuditEventKind {
  return (
    typeof value === "string" &&
    ARTIFACT_LIFECYCLE_AUDIT_EVENT_KINDS.some(
      (eventKind) => eventKind === value,
    )
  );
}

type ContractRecord = Record<string, unknown>;

const AUDIT_EVENT_INPUT_FIELDS = new Set([
  "auditEventId",
  "eventId",
  "projectContext",
  "actorKind",
  "actorId",
  "subjectKind",
  "subjectId",
  "taskId",
  "executionId",
  "operationId",
  "eventKind",
  "outcome",
  "payloadDigest",
  "safeMetadata",
  "restoreGeneration",
  "createdAt",
]);

const INVITE_AUDIT_INPUT_FIELDS = new Set([
  "auditEventId",
  "eventId",
  "projectContext",
  "actorKind",
  "actorId",
  "inviteId",
  "eventKind",
  "outcome",
  "payloadDigest",
  "safeMetadata",
  "restoreGeneration",
  "createdAt",
]);

function fail(
  code: AuditEventContractErrorCode,
  field?: AuditEventContractField,
): never {
  throw new AuditEventContractError(code, field);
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

function requireRecord(value: unknown): ContractRecord {
  if (!isPlainRecord(value)) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE);
  }
  return value;
}

function hasOwn(record: ContractRecord, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

function readValue(record: ContractRecord, field: string): unknown {
  try {
    return record[field];
  } catch {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE);
  }
}

function requireField(
  record: ContractRecord,
  field: AuditEventContractField,
): unknown {
  if (!hasOwn(record, field)) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, field);
  }
  return readValue(record, field);
}

function assertKnownFields(
  record: ContractRecord,
  allowedFields: ReadonlySet<string>,
): void {
  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(record);
  } catch {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE);
  }

  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      // Never echo an untrusted key. It may itself contain a credential/path.
      fail(AUDIT_EVENT_CONTRACT_INVALID_CODE);
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(record, field);
    } catch {
      fail(AUDIT_EVENT_CONTRACT_INVALID_CODE);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      fail(AUDIT_EVENT_CONTRACT_INVALID_CODE);
    }
  }
}

function parseOneOf<const Values extends readonly string[]>(
  value: unknown,
  values: Values,
  field: AuditEventContractField,
): Values[number] {
  if (
    typeof value !== "string" ||
    !values.some((candidate) => candidate === value)
  ) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, field);
  }
  return value as Values[number];
}

function parseSafeIdentifier(
  value: unknown,
  field: "auditEventId" | "eventId" | "subjectId" | "inviteId",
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
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, field);
  }
  return value;
}

function parseEventIdentifier(record: ContractRecord): EventId {
  const hasAuditEventId = hasOwn(record, "auditEventId");
  const hasEventId = hasOwn(record, "eventId");
  if (!hasAuditEventId && !hasEventId) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, "auditEventId");
  }
  if (hasAuditEventId && hasEventId) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, "auditEventId");
  }

  const field = hasAuditEventId ? "auditEventId" : "eventId";
  const value = parseSafeIdentifier(readValue(record, field), field);
  try {
    return parseEventId(value);
  } catch {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, field);
  }
}

function parseSubjectIdentifier(
  value: unknown,
  subjectKind: AuditSubjectKind,
): string {
  const parsed = parseSafeIdentifier(value, "subjectId");

  // Use the shared entity parsers where a subject has a defined shared ID.
  // The runtime shape is the same opaque identifier, while this keeps the
  // subject-specific brand at the boundary for typed callers.
  try {
    switch (subjectKind) {
      case "PROJECT":
        return parseProjectId(parsed) as string;
      case "TASK":
        return parseTaskId(parsed) as string;
      case "EXECUTION":
        return parseExecutionId(parsed) as string;
      case "ARTIFACT":
        return parseArtifactId(parsed) as string;
      default:
        return parsed;
    }
  } catch {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, "subjectId");
  }
}

function mapContextError(error: unknown): never {
  if (error instanceof AuditContextValidationError) {
    const field = error.field;
    switch (field) {
      case "projectContext":
      case "actorKind":
      case "actorId":
      case "restoreGeneration":
      case "payloadDigest":
      case "createdAt":
        fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, field);
      case "safeMetadata":
        fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, field);
      default:
        break;
    }
  }
  fail(AUDIT_EVENT_CONTRACT_INVALID_CODE);
}

function validateCommonContext(
  record: ContractRecord,
): AuditEventContext {
  const requiredFields: readonly AuditEventContractField[] = [
    "projectContext",
    "actorKind",
    "actorId",
    "restoreGeneration",
    "payloadDigest",
    "createdAt",
  ];
  for (const field of requiredFields) {
    if (!hasOwn(record, field)) {
      fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, field);
    }
  }

  const input: Record<string, unknown> = {
    projectContext: readValue(record, "projectContext"),
    actorKind: readValue(record, "actorKind"),
    actorId: readValue(record, "actorId"),
    restoreGeneration: readValue(record, "restoreGeneration"),
    payloadDigest: readValue(record, "payloadDigest"),
    createdAt: readValue(record, "createdAt"),
  };
  if (hasOwn(record, "safeMetadata")) {
    input.safeMetadata = readValue(record, "safeMetadata");
  }

  try {
    return validateAuditEventContext(input);
  } catch (error: unknown) {
    return mapContextError(error);
  }
}

function parseOptionalId<Id>(
  record: ContractRecord,
  field: "taskId" | "executionId" | "operationId",
  parser: (value: unknown) => Id,
): Id | undefined {
  if (!hasOwn(record, field)) return undefined;
  const value = readValue(record, field);
  if (value === undefined || value === null) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, field);
  }
  try {
    return parser(value);
  } catch {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, field);
  }
}

function parseSafeMetadata(
  context: AuditEventContext,
): SafeLogAttributes | undefined {
  const metadata = context.safeMetadata;
  if (metadata === undefined) return undefined;

  for (const key of Object.keys(metadata)) {
    const normalized = key.replace(/[._ -]/gu, "").toLowerCase();
    if (normalized === "bodystate") {
      if (
        key !== "bodyState" ||
        typeof metadata[key] !== "string" ||
        !ARTIFACT_LIFECYCLE_BODY_STATES.some(
          (bodyState) => bodyState === metadata[key],
        )
      ) {
        fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
      }
      continue;
    }
    const isRawLikeKey =
      normalized === "artifact" ||
      normalized.startsWith("artifactbody") ||
      normalized === "body" ||
      normalized.startsWith("body") ||
      normalized.startsWith("raw") ||
      normalized.includes("payload") ||
      normalized.startsWith("diff") ||
      normalized.startsWith("patch") ||
      normalized.startsWith("sessionoutput") ||
      normalized.startsWith("stack") ||
      normalized.startsWith("stdout") ||
      normalized.startsWith("stderr");
    if (isRawLikeKey) {
      fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
    }
  }
  return metadata;
}

function safeMetadataValue(
  metadata: SafeLogAttributes,
  field: string,
): unknown {
  if (!Object.prototype.hasOwnProperty.call(metadata, field)) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }
  return metadata[field];
}

function requiredMetadataString(
  metadata: SafeLogAttributes,
  field: string,
): string {
  const value = safeMetadataValue(metadata, field);
  if (typeof value !== "string" || value.length === 0) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }
  return value;
}

function requiredMetadataTimestamp(
  metadata: SafeLogAttributes,
  field: string,
): string {
  const value = requiredMetadataString(metadata, field);
  if (!Number.isFinite(Date.parse(value))) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }
  return value;
}

function requiredMetadataByteSize(
  metadata: SafeLogAttributes,
): number {
  const value = safeMetadataValue(metadata, "byteSize");
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }
  return value;
}

function validateOptionalCleanupMetadata(
  metadata: SafeLogAttributes,
): void {
  if (Object.prototype.hasOwnProperty.call(metadata, "source")) {
    const source = requiredMetadataString(metadata, "source");
    if (source !== "rollback-compensation") {
      fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
    }
  }

  if (Object.prototype.hasOwnProperty.call(metadata, "cleanupState")) {
    const cleanupState = requiredMetadataString(metadata, "cleanupState");
    if (
      !ARTIFACT_CLEANUP_RECOVERY_STATES.some(
        (candidate) => candidate === cleanupState,
      )
    ) {
      fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
    }
  }

  for (const field of [
    "scheduledAt",
    "lastAttemptAt",
    "retryAt",
  ] as const) {
    if (Object.prototype.hasOwnProperty.call(metadata, field)) {
      requiredMetadataTimestamp(metadata, field);
    }
  }

  if (Object.prototype.hasOwnProperty.call(metadata, "failureReason")) {
    requiredMetadataString(metadata, "failureReason");
  }
}

function validateArtifactLifecycleMetadata(
  eventKind: ArtifactLifecycleAuditEventKind,
  subjectId: string,
  metadata: SafeLogAttributes | undefined,
): SafeLogAttributes {
  if (metadata === undefined) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }

  const artifactId = requiredMetadataString(metadata, "artifactId");
  try {
    parseArtifactId(artifactId);
  } catch {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }
  if (artifactId !== subjectId) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }

  const bodyState = parseOneOf(
    safeMetadataValue(metadata, "bodyState"),
    ARTIFACT_LIFECYCLE_BODY_STATES,
    "safeMetadata",
  );

  validateOptionalCleanupMetadata(metadata);

  if (eventKind === "ARTIFACT_DELETION_SUCCEEDED") {
    if (bodyState !== "DELETED") {
      fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
    }
    requiredMetadataString(metadata, "artifactKind");
    requiredMetadataByteSize(metadata);
    const contentDigest = requiredMetadataString(metadata, "contentDigest");
    try {
      // Artifact content identity uses the same non-secret digest format.
      parsePayloadDigest(contentDigest);
    } catch {
      fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
    }
    requiredMetadataString(metadata, "createdByUserId");
    requiredMetadataTimestamp(metadata, "createdAt");
    requiredMetadataTimestamp(metadata, "deletedAt");
    requiredMetadataString(metadata, "deletionReason");
  }

  return metadata;
}

function isProviderPermissionAuditEventKind(
  value: AuditEventKind,
): value is ProviderPermissionAuditEventKind {
  return PROVIDER_PERMISSION_AUDIT_EVENT_KINDS.some(
    (eventKind) => eventKind === value,
  );
}

function validateProviderAuditIdentifier(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }
  return value;
}

function validateProviderPermissionAuditMetadata(
  metadata: SafeLogAttributes | undefined,
): ProviderPermissionAuditPermissionKind {
  if (metadata === undefined) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }

  const allowedFields = new Set([
    "permissionKind",
    "providerId",
    "adapterId",
    "accountId",
    "policyVersion",
    "projectPermissionVersion",
    "runnerOwnerPermissionVersion",
    "action",
    "reason",
  ]);
  if (Object.keys(metadata).some((field) => !allowedFields.has(field))) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }

  const permissionKind = safeMetadataValue(metadata, "permissionKind");
  if (
    typeof permissionKind !== "string" ||
    !PROVIDER_PERMISSION_AUDIT_PERMISSION_KINDS.some(
      (candidate) => candidate === permissionKind,
    )
  ) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }
  validateProviderAuditIdentifier(safeMetadataValue(metadata, "providerId"));
  if (Object.prototype.hasOwnProperty.call(metadata, "adapterId")) {
    validateProviderAuditIdentifier(safeMetadataValue(metadata, "adapterId"));
  } else if (permissionKind === "PROJECT_PROVIDER_ADAPTER") {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }
  if (Object.prototype.hasOwnProperty.call(metadata, "accountId")) {
    validateProviderAuditIdentifier(safeMetadataValue(metadata, "accountId"));
  } else if (permissionKind === "RUNNER_OWNER_PROVIDER_ACCOUNT") {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }

  const policyVersion = validateProviderAuditIdentifier(
    safeMetadataValue(metadata, "policyVersion"),
  );
  const projectPermissionVersion = safeMetadataValue(
    metadata,
    "projectPermissionVersion",
  );
  const runnerOwnerPermissionVersion = safeMetadataValue(
    metadata,
    "runnerOwnerPermissionVersion",
  );
  if (
    typeof projectPermissionVersion !== "number" ||
    !Number.isSafeInteger(projectPermissionVersion) ||
    projectPermissionVersion < 0 ||
    typeof runnerOwnerPermissionVersion !== "number" ||
    !Number.isSafeInteger(runnerOwnerPermissionVersion) ||
    runnerOwnerPermissionVersion < 0 ||
    policyVersion !==
      `project:${projectPermissionVersion};owner:${runnerOwnerPermissionVersion}`
  ) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }

  const action = safeMetadataValue(metadata, "action");
  if (
    typeof action !== "string" ||
    !PROVIDER_PERMISSION_AUDIT_ACTIONS.some((candidate) => candidate === action)
  ) {
    fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
  }
  if (Object.prototype.hasOwnProperty.call(metadata, "reason")) {
    const reason = validateProviderAuditIdentifier(
      safeMetadataValue(metadata, "reason"),
    );
    if (!PROVIDER_PERMISSION_AUDIT_REASONS.some((candidate) => candidate === reason)) {
      fail(AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE, "safeMetadata");
    }
  }
  return permissionKind as ProviderPermissionAuditPermissionKind;
}

/**
 * Validate provider permission mutations and policy transitions. The finite
 * event kinds are shared with the existing Audit table; no alternate route or
 * free-form event classification is introduced here.
 */
export function validateProviderPermissionAuditAppendInput(
  value: unknown,
): ValidatedAuditEventAppendInput {
  const validated = validateAuditEventAppendInput(value);
  if (!isProviderPermissionAuditEventKind(validated.eventKind)) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "eventKind");
  }
  const permissionKind = validateProviderPermissionAuditMetadata(
    validated.safeMetadata,
  );
  const metadata = validated.safeMetadata as Record<string, unknown>;
  const action = metadata.action;
  const isMutation = action === "AUTHORIZE" || action === "REVOKE";
  const isSnapshotCapture = action === "SNAPSHOT_CAPTURE";

  if (validated.eventKind === "STATE_CHANGE") {
    if (isMutation) {
      const expectedSubjectKind =
        permissionKind === "PROJECT_PROVIDER_ADAPTER" ? "PROJECT" : "RUNNER";
      if (
        validated.subjectKind !== expectedSubjectKind ||
        validated.executionId !== undefined
      ) {
        fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "subjectKind");
      }
    } else if (
      !isSnapshotCapture ||
      validated.subjectKind !== "EXECUTION" ||
      validated.executionId === undefined ||
      validated.subjectId !== validated.executionId
    ) {
      fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "subjectKind");
    }
  } else if (
    validated.subjectKind !== "EXECUTION" ||
    validated.executionId === undefined ||
    validated.subjectId !== validated.executionId ||
    isMutation ||
    isSnapshotCapture
  ) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "subjectKind");
  }
  return validated;
}

/** Validate the common append shape and its finite subject/event classes. */
export function validateAuditEventAppendInput(
  value: unknown,
): ValidatedAuditEventAppendInput {
  const record = requireRecord(value);
  assertKnownFields(record, AUDIT_EVENT_INPUT_FIELDS);

  const auditEventId = parseEventIdentifier(record);
  const context = validateCommonContext(record);
  const subjectKind = parseAuditSubjectKind(
    requireField(record, "subjectKind"),
  );
  const subjectId = parseSubjectIdentifier(
    requireField(record, "subjectId"),
    subjectKind,
  );
  if (
    subjectKind === "PROJECT" &&
    subjectId !== context.projectContext.projectId
  ) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "subjectId");
  }
  const eventKind = parseAuditEventKind(
    requireField(record, "eventKind"),
  );
  const outcome = parseOneOf(
    requireField(record, "outcome"),
    AUDIT_OUTCOMES,
    "outcome",
  );

  if (subjectKind === "INVITE" && !isInviteAuditEventKind(eventKind)) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "eventKind");
  }
  if (isInviteAuditEventKind(eventKind) && subjectKind !== "INVITE") {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "subjectKind");
  }
  if (
    isArtifactLifecycleAuditEventKind(eventKind) &&
    subjectKind !== "ARTIFACT"
  ) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "subjectKind");
  }

  const safeMetadata = isArtifactLifecycleAuditEventKind(eventKind)
    ? validateArtifactLifecycleMetadata(
        eventKind,
        subjectId,
        parseSafeMetadata(context),
      )
    : parseSafeMetadata(context);
  const taskId = parseOptionalId(record, "taskId", parseTaskId);
  const executionId = parseOptionalId(
    record,
    "executionId",
    parseExecutionId,
  );
  const operationId = parseOptionalId(
    record,
    "operationId",
    parseOperationId,
  );

  if (context.payloadDigest === undefined) {
    // validateCommonContext currently requires this, but keep the invariant
    // explicit at this schema boundary if that lower-level context evolves.
    fail(AUDIT_EVENT_CONTRACT_INVALID_CODE, "payloadDigest");
  }

  return Object.freeze({
    auditEventId,
    projectId: context.projectContext.projectId,
    projectContext: context.projectContext,
    actorKind: context.actorKind,
    actorId: context.actorId,
    subjectKind,
    subjectId,
    ...(taskId === undefined ? {} : { taskId }),
    ...(executionId === undefined ? {} : { executionId }),
    ...(operationId === undefined ? {} : { operationId }),
    eventKind,
    outcome,
    payloadDigest: context.payloadDigest,
    ...(safeMetadata === undefined ? {} : { safeMetadata }),
    restoreGeneration: context.restoreGeneration,
    createdAt: new Date(context.createdAt.getTime()),
  });
}

/** Validate the Invite-only narrow append shape. */
export function validateInviteAuditAppendInput(
  value: unknown,
): ValidatedAuditEventAppendInput {
  const record = requireRecord(value);
  assertKnownFields(record, INVITE_AUDIT_INPUT_FIELDS);

  const common: Record<string, unknown> = {
    projectContext: requireField(record, "projectContext"),
    actorKind: requireField(record, "actorKind"),
    actorId: requireField(record, "actorId"),
    subjectKind: "INVITE",
    subjectId: requireField(record, "inviteId"),
    eventKind: requireField(record, "eventKind"),
    outcome: requireField(record, "outcome"),
    payloadDigest: requireField(record, "payloadDigest"),
    restoreGeneration: requireField(record, "restoreGeneration"),
    createdAt: requireField(record, "createdAt"),
  };

  if (hasOwn(record, "auditEventId")) {
    common.auditEventId = readValue(record, "auditEventId");
  }
  if (hasOwn(record, "eventId")) {
    common.eventId = readValue(record, "eventId");
  }
  if (hasOwn(record, "safeMetadata")) {
    common.safeMetadata = readValue(record, "safeMetadata");
  }

  const inviteId = parseSafeIdentifier(
    requireField(record, "inviteId"),
    "inviteId",
  );
  const validated = validateAuditEventAppendInput(common);
  if (validated.subjectKind !== "INVITE" || validated.subjectId !== inviteId) {
    fail(AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE, "inviteId");
  }
  return validated;
}

export const validateAuditEvent = validateAuditEventAppendInput;
export const parseAuditEventAppendInput = validateAuditEventAppendInput;
export const parseInviteAuditAppendInput = validateInviteAuditAppendInput;

// Keep these names available to consumers that model the append contract as a
// parser rather than a validator.
export const createAuditEvent = validateAuditEventAppendInput;
export const createInviteAuditEvent = validateInviteAuditAppendInput;

// Re-export the actor catalog from the existing common audit context so there
// is one runtime source of truth for actor classification.
export { AUDIT_ACTOR_KINDS };
export type { AuditActorKind };
