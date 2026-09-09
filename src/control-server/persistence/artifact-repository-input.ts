import { createHash } from "node:crypto";

import {
  parseArtifactId,
  parseExecutionId,
  parsePayloadDigest,
  parseRestoreGeneration,
  parseTaskId,
  type ArtifactId,
  type ExecutionId,
  type PayloadDigest,
  type ProjectId,
  type RestoreGeneration,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import { projectScopeWhere } from "./project-context.js";
import type {
  ArtifactCreateInput,
  ArtifactDeleteBodyInput,
  ArtifactPlanDeletionInput,
  ArtifactReadInput,
  ArtifactRetryDeletionInput,
  ArtifactCancelDeletionInput,
  ArtifactRepositoryField,
} from "./artifact-repository.js";

export const ARTIFACT_KINDS = [
  "VALIDATION",
  "INTEGRATION",
  "CODE_SNIPPET",
  "DIFF_EXCERPT",
  "LOG_EXCERPT",
  "SCREENSHOT",
  "OTHER",
] as const;

export type ArtifactKind = (typeof ARTIFACT_KINDS)[number];

export const ARTIFACT_ATTACHMENT_KINDS = [
  "CODE_SNIPPET",
  "DIFF_EXCERPT",
  "LOG_EXCERPT",
  "SCREENSHOT",
] as const satisfies readonly ArtifactKind[];

export type ArtifactAttachmentKind =
  (typeof ARTIFACT_ATTACHMENT_KINDS)[number];

export const ARTIFACT_SCAN_STATUSES = [
  "UNSCANNED",
  "PASSED",
  "DETECTED",
  "FAILED",
  "QUARANTINED",
] as const;

export type ArtifactScanStatus = (typeof ARTIFACT_SCAN_STATUSES)[number];

export const ARTIFACT_PUBLICATION_SCOPES = [
  "PRIVATE",
  "REQUESTER_ONLY",
  "PROJECT_READERS",
] as const;

export type ArtifactPublicationScope =
  (typeof ARTIFACT_PUBLICATION_SCOPES)[number];

/** Values accepted by the ArtifactMetadata body_state column after R2. */
export const ARTIFACT_PERSISTED_BODY_STATES = [
  "NOT_STORED",
  "ATTACHED",
  "PENDING_DELETION",
  "DELETE_FAILED",
  "DELETED",
] as const;

export type ArtifactPersistedBodyState =
  (typeof ARTIFACT_PERSISTED_BODY_STATES)[number];

/** B-04 lifecycle values emitted to Audit and lifecycle callers. */
export const ARTIFACT_LIFECYCLE_BODY_STATES = [
  "NOT_STORED",
  "ATTACHED",
  "PENDING_DELETION",
  "DELETE_FAILED",
  "DELETED",
] as const;

export type ArtifactLifecycleBodyState =
  (typeof ARTIFACT_LIFECYCLE_BODY_STATES)[number];

export const ARTIFACT_PROJECT_QUOTA_BYTES = 1_073_741_824;
export const ARTIFACT_ATTACHMENT_QUOTA_BYTES = 25 * 1_048_576;
export const ARTIFACT_STRUCTURED_QUOTA_BYTES = 1 * 1_048_576;
export const ARTIFACT_RETENTION_GRACE_DAYS = 30;
export const ARTIFACT_RETENTION_START_DAYS = 60;
export const ARTIFACT_RETENTION_DELETE_DAYS = 90;
export const ARTIFACT_RETRY_INTERVAL_DAYS = 1;

const MAX_TEXT_LENGTH = 8192;
const MAX_MEDIA_TYPE_LENGTH = 256;
const DAY_MS = 24 * 60 * 60 * 1000;

export type PreparedArtifactCreate = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  taskId: TaskId;
  executionId: ExecutionId | null;
  artifactKind: ArtifactKind;
  contentDigest: PayloadDigest;
  mediaType: string;
  byteSize: number;
  body: Uint8Array | null;
  scanStatus: ArtifactScanStatus;
  publicationScope: ArtifactPublicationScope;
  bodyState: ArtifactPersistedBodyState;
  createdByUserId: string | null;
  restoreGeneration: RestoreGeneration;
  createdAt: Date;
  publishedAt: Date | null;
}>;

export type PreparedArtifactRead = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
}>;

export type PreparedArtifactRetentionCheck = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  /** The caller may omit or report a stale state; Repository never trusts it. */
  lifecycleState: ArtifactLifecycleBodyState | null;
  /** Used only to establish the first durable retention reference. */
  referenceReleasedAt: Date | null;
  taskTerminal: boolean;
  hasActiveReference: boolean;
  /** Used only when a durable deletion plan has no reason yet. */
  deletionReason: string | null;
}>;

export type PreparedArtifactCancelDeletion = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  lifecycleState: ArtifactLifecycleBodyState | null;
  referenceRestored: boolean;
}>;

export type PreparedArtifactRetryDeletion = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  lifecycleState: ArtifactLifecycleBodyState | null;
  lastAttemptAt: Date | null;
  deletionReason: string | null;
}>;

export type ArtifactRepositoryInputFailures = Readonly<{
  input(field?: ArtifactRepositoryField): never;
  projectScope(field?: ArtifactRepositoryField): never;
}>;

export type ArtifactRepositoryInputParser = Readonly<{
  prepareCreateInput(value: ArtifactCreateInput): PreparedArtifactCreate;
  prepareReadInput(value: ArtifactReadInput): PreparedArtifactRead;
  preparePlanDeletionInput(
    value: ArtifactPlanDeletionInput,
  ): PreparedArtifactRetentionCheck;
  prepareDeleteBodyInput(
    value: ArtifactDeleteBodyInput,
  ): PreparedArtifactRetentionCheck;
  prepareCancelDeletionInput(
    value: ArtifactCancelDeletionInput,
  ): PreparedArtifactCancelDeletion;
  prepareRetryDeletionInput(
    value: ArtifactRetryDeletionInput,
  ): PreparedArtifactRetryDeletion;
}>;

const CREATE_FIELDS = [
  "projectContext",
  "artifactId",
  "taskId",
  "executionId",
  "artifactKind",
  "contentDigest",
  "mediaType",
  "byteSize",
  "body",
  "scanStatus",
  "publicationScope",
  "createdByUserId",
  "restoreGeneration",
  "createdAt",
  "publishedAt",
] as const;

const CREATE_OPTIONAL_FIELDS = new Set<string>([
  "executionId",
  "contentDigest",
  "byteSize",
  "body",
  "createdByUserId",
  "publishedAt",
]);

const READ_FIELDS = ["projectContext", "artifactId"] as const;

const RETENTION_FIELDS = [
  "projectContext",
  "artifactId",
  "lifecycleState",
  "referenceReleasedAt",
  "taskTerminal",
  "hasActiveReference",
  "deletionReason",
] as const;

const RETENTION_OPTIONAL_FIELDS = new Set<string>([
  "lifecycleState",
  "referenceReleasedAt",
  "deletionReason",
]);

const DELETE_FIELDS = RETENTION_FIELDS;

const CANCEL_FIELDS = [
  "projectContext",
  "artifactId",
  "lifecycleState",
  "referenceRestored",
] as const;

const CANCEL_OPTIONAL_FIELDS = new Set<string>(["lifecycleState"]);

const RETRY_FIELDS = [
  "projectContext",
  "artifactId",
  "lifecycleState",
  "lastAttemptAt",
  "deletionReason",
] as const;

const RETRY_OPTIONAL_FIELDS = new Set<string>([
  "lifecycleState",
  "lastAttemptAt",
  "deletionReason",
]);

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

export function isSafeArtifactIdentifier(value: unknown): value is string {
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

function hasOwn(value: Record<string, unknown>, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function readInput(
  value: unknown,
  fields: readonly string[],
  optionalFields: ReadonlySet<string> = new Set(),
  failInput: (field?: ArtifactRepositoryField) => never,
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
      return failInput(field as ArtifactRepositoryField);
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return failInput(field as ArtifactRepositoryField);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(field as ArtifactRepositoryField);
    }
  }

  return value;
}

function readRequired(
  value: Record<string, unknown>,
  field: ArtifactRepositoryField,
  failInput: (field?: ArtifactRepositoryField) => never,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(value, field);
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

function readOptional(
  value: Record<string, unknown>,
  field: ArtifactRepositoryField,
  failInput: (field?: ArtifactRepositoryField) => never,
): unknown {
  if (!hasOwn(value, field)) return undefined;

  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(value, field);
  } catch {
    return failInput(field);
  }
  if (descriptor === undefined || !("value" in descriptor)) {
    return failInput(field);
  }
  return descriptor.value;
}

function parseProjectIdFromContext(
  value: unknown,
  failProjectScope: (field?: ArtifactRepositoryField) => never,
): ProjectId {
  try {
    return projectScopeWhere(value).projectId;
  } catch {
    return failProjectScope("projectContext");
  }
}

function parseDate(
  value: unknown,
  field: ArtifactRepositoryField,
  failInput: (field?: ArtifactRepositoryField) => never,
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

function parseIdentifier(
  value: unknown,
  field: ArtifactRepositoryField,
  failInput: (field?: ArtifactRepositoryField) => never,
): string {
  if (!isSafeArtifactIdentifier(value)) return failInput(field);
  return value;
}

function parseArtifactKind(
  value: unknown,
  failInput: (field?: ArtifactRepositoryField) => never,
): ArtifactKind {
  if (
    typeof value !== "string" ||
    !ARTIFACT_KINDS.some((artifactKind) => artifactKind === value)
  ) {
    return failInput("artifactKind");
  }
  return value as ArtifactKind;
}

function parseScanStatus(
  value: unknown,
  failInput: (field?: ArtifactRepositoryField) => never,
): ArtifactScanStatus {
  if (
    typeof value !== "string" ||
    !ARTIFACT_SCAN_STATUSES.some((scanStatus) => scanStatus === value)
  ) {
    return failInput("scanStatus");
  }
  return value as ArtifactScanStatus;
}

function parsePublicationScope(
  value: unknown,
  failInput: (field?: ArtifactRepositoryField) => never,
): ArtifactPublicationScope {
  if (
    typeof value !== "string" ||
    !ARTIFACT_PUBLICATION_SCOPES.some(
      (publicationScope) => publicationScope === value,
    )
  ) {
    return failInput("publicationScope");
  }
  return value as ArtifactPublicationScope;
}

function parseBody(
  value: unknown,
  failInput: (field?: ArtifactRepositoryField) => never,
): Uint8Array | null {
  if (value === undefined || value === null) return null;
  if (!(value instanceof Uint8Array)) return failInput("body");

  try {
    return new Uint8Array(value);
  } catch {
    return failInput("body");
  }
}

function parseOptionalDate(
  value: unknown,
  field: ArtifactRepositoryField,
  failInput: (field?: ArtifactRepositoryField) => never,
): Date | null {
  if (value === undefined || value === null) return null;
  return parseDate(value, field, failInput);
}

function parseOptionalIdentifier(
  value: unknown,
  field: ArtifactRepositoryField,
  failInput: (field?: ArtifactRepositoryField) => never,
): string | null {
  if (value === undefined || value === null) return null;
  return parseIdentifier(value, field, failInput);
}

function parseNonNegativeSize(
  value: unknown,
  field: ArtifactRepositoryField,
  failInput: (field?: ArtifactRepositoryField) => never,
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > ARTIFACT_PROJECT_QUOTA_BYTES
  ) {
    return failInput(field);
  }
  return value;
}

function digestBody(body: Uint8Array): PayloadDigest {
  const digest = createHash("sha256").update(body).digest("hex");
  return parsePayloadDigest(`sha256:${digest}`);
}

function parseDigest(
  value: unknown,
  failInput: (field?: ArtifactRepositoryField) => never,
): PayloadDigest {
  try {
    return parsePayloadDigest(value);
  } catch {
    return failInput("contentDigest");
  }
}

function parseText(
  value: unknown,
  field: ArtifactRepositoryField,
  failInput: (field?: ArtifactRepositoryField) => never,
  maxLength = MAX_TEXT_LENGTH,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > maxLength ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failInput(field);
  }
  return value;
}

function parseBoolean(
  value: unknown,
  field: ArtifactRepositoryField,
  failInput: (field?: ArtifactRepositoryField) => never,
): boolean {
  if (typeof value !== "boolean") return failInput(field);
  return value;
}

function parseLifecycleState(
  value: unknown,
  allowed: readonly ArtifactLifecycleBodyState[],
  failInput: (field?: ArtifactRepositoryField) => never,
): ArtifactLifecycleBodyState {
  if (
    typeof value !== "string" ||
    !allowed.some((lifecycleState) => lifecycleState === value)
  ) {
    return failInput("lifecycleState");
  }
  return value as ArtifactLifecycleBodyState;
}

function parseOptionalLifecycleState(
  value: unknown,
  allowed: readonly ArtifactLifecycleBodyState[],
  failInput: (field?: ArtifactRepositoryField) => never,
): ArtifactLifecycleBodyState | null {
  if (value === undefined || value === null) return null;
  return parseLifecycleState(value, allowed, failInput);
}

function parseRetentionInput(
  input: Record<string, unknown>,
  failInput: (field?: ArtifactRepositoryField) => never,
  failProjectScope: (field?: ArtifactRepositoryField) => never,
): PreparedArtifactRetentionCheck {
  const lifecycleState = parseOptionalLifecycleState(
    readOptional(input, "lifecycleState", failInput),
    [
      "NOT_STORED",
      "ATTACHED",
      "PENDING_DELETION",
      "DELETE_FAILED",
      "DELETED",
    ],
    failInput,
  );
  const rawReferenceReleasedAt = readOptional(
    input,
    "referenceReleasedAt",
    failInput,
  );
  const referenceReleasedAt =
    rawReferenceReleasedAt === undefined || rawReferenceReleasedAt === null
      ? null
      : parseDate(rawReferenceReleasedAt, "referenceReleasedAt", failInput);
  return Object.freeze({
    projectId: parseProjectIdFromContext(
      readRequired(input, "projectContext", failInput),
      failProjectScope,
    ),
    artifactId: (() => {
      try {
        return parseArtifactId(readRequired(input, "artifactId", failInput));
      } catch {
        return failInput("artifactId");
      }
    })(),
    lifecycleState,
    referenceReleasedAt,
    taskTerminal: parseBoolean(
      readRequired(input, "taskTerminal", failInput),
      "taskTerminal",
      failInput,
    ),
    hasActiveReference: parseBoolean(
      readRequired(input, "hasActiveReference", failInput),
      "hasActiveReference",
      failInput,
    ),
    deletionReason: (() => {
      const rawDeletionReason = readOptional(input, "deletionReason", failInput);
      return rawDeletionReason === undefined || rawDeletionReason === null
        ? null
        : parseText(rawDeletionReason, "deletionReason", failInput);
    })(),
  });
}

export function createArtifactRepositoryInputParser(
  failures: ArtifactRepositoryInputFailures,
): ArtifactRepositoryInputParser {
  const failInput = (field?: ArtifactRepositoryField): never =>
    failures.input(field);
  const failProjectScope = (field?: ArtifactRepositoryField): never =>
    failures.projectScope(field);

  function prepareCreateInput(value: ArtifactCreateInput): PreparedArtifactCreate {
    const input = readInput(
      value,
      CREATE_FIELDS,
      CREATE_OPTIONAL_FIELDS,
      failInput,
    );
    const projectId = parseProjectIdFromContext(
      readRequired(input, "projectContext", failInput),
      failProjectScope,
    );

    let artifactId: ArtifactId;
    let taskId: TaskId;
    let executionId: ExecutionId | null = null;
    try {
      artifactId = parseArtifactId(readRequired(input, "artifactId", failInput));
    } catch {
      return failInput("artifactId");
    }
    try {
      taskId = parseTaskId(readRequired(input, "taskId", failInput));
    } catch {
      return failInput("taskId");
    }
    const rawExecutionId = readOptional(input, "executionId", failInput);
    if (rawExecutionId !== undefined && rawExecutionId !== null) {
      try {
        executionId = parseExecutionId(rawExecutionId);
      } catch {
        return failInput("executionId");
      }
    }

    const artifactKind = parseArtifactKind(
      readRequired(input, "artifactKind", failInput),
      failInput,
    );
    const mediaType = parseText(
      readRequired(input, "mediaType", failInput),
      "mediaType",
      failInput,
      MAX_MEDIA_TYPE_LENGTH,
    );
    const body = parseBody(readOptional(input, "body", failInput), failInput);
    const derivedByteSize = body === null ? 0 : body.byteLength;
    const rawByteSize = readOptional(input, "byteSize", failInput);
    const byteSize =
      rawByteSize === undefined
        ? derivedByteSize
        : parseNonNegativeSize(rawByteSize, "byteSize", failInput);
    if (body !== null && byteSize !== derivedByteSize) {
      return failInput("byteSize");
    }

    const maximum = ARTIFACT_ATTACHMENT_KINDS.includes(artifactKind as ArtifactAttachmentKind)
      ? ARTIFACT_ATTACHMENT_QUOTA_BYTES
      : ARTIFACT_STRUCTURED_QUOTA_BYTES;
    if (byteSize > maximum) return failInput("byteSize");

    const derivedDigest = body === null ? null : digestBody(body);
    const rawDigest = readOptional(input, "contentDigest", failInput);
    const contentDigest =
      rawDigest === undefined
        ? derivedDigest ?? digestBody(new Uint8Array())
        : parseDigest(rawDigest, failInput);
    if (derivedDigest !== null && contentDigest !== derivedDigest) {
      return failInput("contentDigest");
    }

    const scanStatus = parseScanStatus(
      readRequired(input, "scanStatus", failInput),
      failInput,
    );
    if (body !== null && scanStatus !== "PASSED") {
      return failInput("scanStatus");
    }
    const publicationScope = parsePublicationScope(
      readRequired(input, "publicationScope", failInput),
      failInput,
    );
    const createdByUserId = parseOptionalIdentifier(
      readOptional(input, "createdByUserId", failInput),
      "createdByUserId",
      failInput,
    );
    if (body !== null && createdByUserId === null) {
      return failInput("createdByUserId");
    }
    const rawRestoreGeneration = readRequired(
      input,
      "restoreGeneration",
      failInput,
    );
    let restoreGeneration: RestoreGeneration;
    try {
      restoreGeneration = parseRestoreGeneration(rawRestoreGeneration);
    } catch {
      return failInput("restoreGeneration");
    }

    return Object.freeze({
      projectId,
      artifactId,
      taskId,
      executionId,
      artifactKind,
      contentDigest,
      mediaType,
      byteSize,
      body,
      scanStatus,
      publicationScope,
      bodyState: body === null ? "NOT_STORED" : "ATTACHED",
      createdByUserId,
      restoreGeneration,
      createdAt: parseDate(
        readRequired(input, "createdAt", failInput),
        "createdAt",
        failInput,
      ),
      publishedAt: parseOptionalDate(
        readOptional(input, "publishedAt", failInput),
        "publishedAt",
        failInput,
      ),
    });
  }

  function prepareReadInput(value: ArtifactReadInput): PreparedArtifactRead {
    const input = readInput(value, READ_FIELDS, new Set(), failInput);
    let artifactId: ArtifactId;
    try {
      artifactId = parseArtifactId(readRequired(input, "artifactId", failInput));
    } catch {
      return failInput("artifactId");
    }
    return Object.freeze({
      projectId: parseProjectIdFromContext(
        readRequired(input, "projectContext", failInput),
        failProjectScope,
      ),
      artifactId,
    });
  }

  function preparePlanDeletionInput(
    value: ArtifactPlanDeletionInput,
  ): PreparedArtifactRetentionCheck {
    return parseRetentionInput(
      readInput(value, RETENTION_FIELDS, RETENTION_OPTIONAL_FIELDS, failInput),
      failInput,
      failProjectScope,
    );
  }

  function prepareDeleteBodyInput(
    value: ArtifactDeleteBodyInput,
  ): PreparedArtifactRetentionCheck {
    return parseRetentionInput(
      readInput(value, DELETE_FIELDS, RETENTION_OPTIONAL_FIELDS, failInput),
      failInput,
      failProjectScope,
    );
  }

  function prepareCancelDeletionInput(
    value: ArtifactCancelDeletionInput,
  ): PreparedArtifactCancelDeletion {
    const input = readInput(value, CANCEL_FIELDS, CANCEL_OPTIONAL_FIELDS, failInput);
    const lifecycleState = parseOptionalLifecycleState(
      readOptional(input, "lifecycleState", failInput),
      [
        "NOT_STORED",
        "ATTACHED",
        "PENDING_DELETION",
        "DELETE_FAILED",
        "DELETED",
      ],
      failInput,
    );
    let artifactId: ArtifactId;
    try {
      artifactId = parseArtifactId(readRequired(input, "artifactId", failInput));
    } catch {
      return failInput("artifactId");
    }
    return Object.freeze({
      projectId: parseProjectIdFromContext(
        readRequired(input, "projectContext", failInput),
        failProjectScope,
      ),
      artifactId,
      lifecycleState,
      referenceRestored: parseBoolean(
        readRequired(input, "referenceRestored", failInput),
        "referenceRestored",
        failInput,
      ),
    });
  }

  function prepareRetryDeletionInput(
    value: ArtifactRetryDeletionInput,
  ): PreparedArtifactRetryDeletion {
    const input = readInput(value, RETRY_FIELDS, RETRY_OPTIONAL_FIELDS, failInput);
    const lifecycleState = parseOptionalLifecycleState(
      readOptional(input, "lifecycleState", failInput),
      [
        "NOT_STORED",
        "ATTACHED",
        "PENDING_DELETION",
        "DELETE_FAILED",
        "DELETED",
      ],
      failInput,
    );
    let artifactId: ArtifactId;
    try {
      artifactId = parseArtifactId(readRequired(input, "artifactId", failInput));
    } catch {
      return failInput("artifactId");
    }
    const rawLastAttemptAt = readOptional(input, "lastAttemptAt", failInput);
    const lastAttemptAt =
      rawLastAttemptAt === undefined || rawLastAttemptAt === null
        ? null
        : parseDate(rawLastAttemptAt, "lastAttemptAt", failInput);
    return Object.freeze({
      projectId: parseProjectIdFromContext(
        readRequired(input, "projectContext", failInput),
        failProjectScope,
      ),
      artifactId,
      lifecycleState,
      lastAttemptAt,
      deletionReason: (() => {
        const rawDeletionReason = readOptional(input, "deletionReason", failInput);
        return rawDeletionReason === undefined || rawDeletionReason === null
          ? null
          : parseText(rawDeletionReason, "deletionReason", failInput);
      })(),
    });
  }

  return Object.freeze({
    prepareCreateInput,
    prepareReadInput,
    preparePlanDeletionInput,
    prepareDeleteBodyInput,
    prepareCancelDeletionInput,
    prepareRetryDeletionInput,
  });
}

export function retentionDaysToMilliseconds(days: number): number {
  if (!Number.isSafeInteger(days) || days < 0) {
    throw new RangeError("Retention days must be a non-negative integer.");
  }
  return days * DAY_MS;
}
