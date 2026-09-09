import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import type {
  ArtifactMetadata as PrismaArtifactMetadata,
  ArtifactCleanupRecovery as PrismaArtifactCleanupRecovery,
  Prisma,
} from "@prisma/client";

import {
  parseArtifactId,
  parseExecutionId,
  parsePayloadDigest,
  parseProjectId,
  parseRestoreGeneration,
  parseTaskId,
  type ArtifactId,
  type ExecutionId,
  type ProjectId,
  type RestoreGeneration,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import type {
  ArtifactCleanupRecoveryDraft,
  ArtifactCleanupRecoveryRecord,
  ArtifactMetadataRecord,
} from "./artifact-repository.js";
import {
  ARTIFACT_KINDS,
  ARTIFACT_LIFECYCLE_BODY_STATES,
  ARTIFACT_PUBLICATION_SCOPES,
  ARTIFACT_SCAN_STATUSES,
  type ArtifactKind,
  type ArtifactLifecycleBodyState,
  type ArtifactPublicationScope,
  type ArtifactScanStatus,
  type PreparedArtifactCreate,
} from "./artifact-repository-input.js";
import type { ArtifactRepositoryField } from "./artifact-repository.js";

export type ArtifactMetadataRow = Pick<
  PrismaArtifactMetadata,
  | "artifactId"
  | "projectId"
  | "taskId"
  | "executionId"
  | "artifactKind"
  | "contentDigest"
  | "mediaType"
  | "byteSize"
  | "scanStatus"
  | "publicationScope"
  | "bodyState"
  | "createdByUserId"
  | "restoreGeneration"
  | "version"
  | "createdAt"
  | "updatedAt"
  | "publishedAt"
  | "referenceReleasedAt"
  | "deletionPlannedAt"
  | "lastAttemptAt"
  | "retryAt"
  | "deletedAt"
  | "deletionReason"
>;

export type ArtifactCleanupRecoveryRow = Pick<
  PrismaArtifactCleanupRecovery,
  | "artifactId"
  | "projectId"
  | "artifactKind"
  | "contentDigest"
  | "byteSize"
  | "createdByUserId"
  | "restoreGeneration"
  | "artifactCreatedAt"
  | "cleanupState"
  | "scheduledAt"
  | "lastAttemptAt"
  | "retryAt"
  | "completedAt"
  | "failureReason"
  | "auditRecorded"
  | "version"
  | "createdAt"
  | "updatedAt"
>;

export const ARTIFACT_METADATA_SELECT = {
  artifactId: true,
  projectId: true,
  taskId: true,
  executionId: true,
  artifactKind: true,
  contentDigest: true,
  mediaType: true,
  byteSize: true,
  scanStatus: true,
  publicationScope: true,
  bodyState: true,
  createdByUserId: true,
  restoreGeneration: true,
  version: true,
  createdAt: true,
  updatedAt: true,
  publishedAt: true,
  referenceReleasedAt: true,
  deletionPlannedAt: true,
  lastAttemptAt: true,
  retryAt: true,
  deletedAt: true,
  deletionReason: true,
} as const satisfies Prisma.ArtifactMetadataSelect;

export const ARTIFACT_CLEANUP_RECOVERY_SELECT = {
  artifactId: true,
  projectId: true,
  artifactKind: true,
  contentDigest: true,
  byteSize: true,
  createdByUserId: true,
  restoreGeneration: true,
  artifactCreatedAt: true,
  cleanupState: true,
  scheduledAt: true,
  lastAttemptAt: true,
  retryAt: true,
  completedAt: true,
  failureReason: true,
  auditRecorded: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.ArtifactCleanupRecoverySelect;

export type ArtifactRepositoryMappingFailures = Readonly<{
  input(field?: ArtifactRepositoryField): never;
  invariant(): never;
}>;

export type ArtifactRepositoryMapping = Readonly<{
  cloneDate(value: Date): Date;
  toArtifactMetadataRecord(
    row: ArtifactMetadataRow,
    expectedProjectId: ProjectId,
  ): ArtifactMetadataRecord;
  toArtifactCleanupRecoveryRecord(
    row: ArtifactCleanupRecoveryRow,
    expectedProjectId: ProjectId,
  ): ArtifactCleanupRecoveryRecord;
  toCreateData(
    prepared: PreparedArtifactCreate,
  ): Prisma.ArtifactMetadataUncheckedCreateInput;
  toCleanupRecoveryCreateData(
    draft: ArtifactCleanupRecoveryDraft,
  ): Prisma.ArtifactCleanupRecoveryUncheckedCreateInput;
}>;

export const ARTIFACT_BODY_ENCRYPTION_ALGORITHM = "AES-256-GCM" as const;
export const ARTIFACT_BODY_ENCRYPTION_IV_BYTES = 12;
export const ARTIFACT_BODY_ENCRYPTION_KEY_BYTES = 32;
export const ARTIFACT_BODY_ENCRYPTION_TAG_BYTES = 16;

/** Key material is supplied by the process boundary and never persisted. */
export type ArtifactEncryptionKey = Readonly<{
  key: Uint8Array;
  version: string;
}>;

/** The Volume stores only this encrypted envelope, never plaintext body data. */
export type ArtifactEncryptedBody = Readonly<{
  algorithm: typeof ARTIFACT_BODY_ENCRYPTION_ALGORITHM;
  iv: Uint8Array;
  authTag: Uint8Array;
  ciphertext: Uint8Array;
}>;

function cloneBytes(value: Uint8Array): Uint8Array {
  return new Uint8Array(value);
}

function isSafeVersion(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 128 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

export function assertArtifactEncryptionKey(
  value: unknown,
): asserts value is ArtifactEncryptionKey {
  const record =
    typeof value === "object" && value !== null
      ? (value as { key?: unknown; version?: unknown })
      : null;
  if (
    record === null ||
    !Object.prototype.hasOwnProperty.call(record, "key") ||
    !Object.prototype.hasOwnProperty.call(record, "version") ||
    !(record.key instanceof Uint8Array) ||
    record.key.byteLength !== ARTIFACT_BODY_ENCRYPTION_KEY_BYTES ||
    !isSafeVersion(record.version)
  ) {
    throw new Error("Artifact encryption key is invalid.");
  }
}

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) return false;
  return left.every((value, index) => value === right[index]);
}

/** B-04 requires a distinct key for any VPS-external backup operation. */
export function assertBackupEncryptionKeyIsSeparate(
  artifactKey: ArtifactEncryptionKey,
  backupKey: ArtifactEncryptionKey,
): void {
  assertArtifactEncryptionKey(artifactKey);
  assertArtifactEncryptionKey(backupKey);
  if (sameBytes(artifactKey.key, backupKey.key)) {
    throw new Error("Artifact and backup encryption keys must be separate.");
  }
}

export function encryptArtifactBody(
  body: Uint8Array,
  keyMaterial: ArtifactEncryptionKey,
): ArtifactEncryptedBody {
  assertArtifactEncryptionKey(keyMaterial);
  const iv = randomBytes(ARTIFACT_BODY_ENCRYPTION_IV_BYTES);
  const cipher = createCipheriv(
    "aes-256-gcm",
    Buffer.from(keyMaterial.key),
    iv,
  );
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.from(body)),
    cipher.final(),
  ]);
  return Object.freeze({
    algorithm: ARTIFACT_BODY_ENCRYPTION_ALGORITHM,
    iv: cloneBytes(iv),
    authTag: cloneBytes(cipher.getAuthTag()),
    ciphertext: cloneBytes(ciphertext),
  });
}

export function decryptArtifactBody(
  encrypted: ArtifactEncryptedBody,
  keyMaterial: ArtifactEncryptionKey,
): Uint8Array {
  assertArtifactEncryptionKey(keyMaterial);
  if (
    encrypted.algorithm !== ARTIFACT_BODY_ENCRYPTION_ALGORITHM ||
    encrypted.iv.byteLength !== ARTIFACT_BODY_ENCRYPTION_IV_BYTES ||
    encrypted.authTag.byteLength !== ARTIFACT_BODY_ENCRYPTION_TAG_BYTES ||
    !(encrypted.ciphertext instanceof Uint8Array)
  ) {
    throw new Error("Artifact encrypted body is invalid.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(keyMaterial.key),
    Buffer.from(encrypted.iv),
  );
  decipher.setAuthTag(Buffer.from(encrypted.authTag));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(encrypted.ciphertext)),
    decipher.final(),
  ]);
  return cloneBytes(plaintext);
}

function parseDate(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): Date {
  if (!(value instanceof Date)) return failures.invariant();
  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failures.invariant();
  }
  if (!Number.isFinite(timestamp)) return failures.invariant();
  return new Date(timestamp);
}

function parseNumber(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failures.invariant();
  }
  return value;
}

function parseByteSize(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): number {
  let numberValue: number;
  if (typeof value === "bigint") {
    if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
      return failures.invariant();
    }
    numberValue = Number(value);
  } else {
    numberValue = parseNumber(value, failures);
  }
  return numberValue;
}

function parseRestoreGenerationValue(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): RestoreGeneration {
  let numericValue: number;
  if (typeof value === "bigint") {
    if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
      return failures.invariant();
    }
    numericValue = Number(value);
  } else if (typeof value === "number") {
    numericValue = value;
  } else {
    return failures.invariant();
  }
  try {
    return parseRestoreGeneration(numericValue);
  } catch {
    return failures.invariant();
  }
}

function parseArtifactKindValue(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): ArtifactKind {
  if (
    typeof value !== "string" ||
    !ARTIFACT_KINDS.some((artifactKind) => artifactKind === value)
  ) {
    return failures.invariant();
  }
  return value as ArtifactKind;
}

function parseScanStatusValue(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): ArtifactScanStatus {
  if (
    typeof value !== "string" ||
    !ARTIFACT_SCAN_STATUSES.some((scanStatus) => scanStatus === value)
  ) {
    return failures.invariant();
  }
  return value as ArtifactScanStatus;
}

function parsePublicationScopeValue(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): ArtifactPublicationScope {
  if (
    typeof value !== "string" ||
    !ARTIFACT_PUBLICATION_SCOPES.some(
      (publicationScope) => publicationScope === value,
    )
  ) {
    return failures.invariant();
  }
  return value as ArtifactPublicationScope;
}

function parseLifecycleStateValue(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): ArtifactLifecycleBodyState {
  if (
    typeof value !== "string" ||
    !ARTIFACT_LIFECYCLE_BODY_STATES.some(
      (lifecycleState) => lifecycleState === value,
    )
  ) {
    return failures.invariant();
  }
  return value as ArtifactLifecycleBodyState;
}

const ARTIFACT_CLEANUP_STATES = [
  "STAGING",
  "COMMITTED",
  "DELETE_FAILED",
  "PENDING",
  "COMPLETED",
] as const;

function parseCleanupStateValue(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): ArtifactCleanupRecoveryRecord["cleanupState"] {
  if (
    typeof value !== "string" ||
    !ARTIFACT_CLEANUP_STATES.some((cleanupState) => cleanupState === value)
  ) {
    return failures.invariant();
  }
  return value as ArtifactCleanupRecoveryRecord["cleanupState"];
}

function parseIdentifier(
  value: unknown,
  parser: (value: unknown) => string,
  failures: ArtifactRepositoryMappingFailures,
): string {
  try {
    return parser(value);
  } catch {
    return failures.invariant();
  }
}

function parseMediaType(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 256 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failures.invariant();
  }
  return value;
}

function parseOptionalDate(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): Date | null {
  if (value === null) return null;
  const date = parseDate(value, failures);
  return new Date(date.getTime());
}

function parseOptionalDeletionReason(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): string | null {
  if (value === null) return null;
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 8192 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failures.invariant();
  }
  return value;
}

function parseOptionalFailureReason(
  value: unknown,
  failures: ArtifactRepositoryMappingFailures,
): string | null {
  if (value === null) return null;
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 256 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return failures.invariant();
  }
  return value;
}

export function createArtifactRepositoryMapping(
  failures: ArtifactRepositoryMappingFailures,
): ArtifactRepositoryMapping {
  function cloneDate(value: Date): Date {
    return new Date(value.getTime());
  }

  function toArtifactMetadataRecord(
    row: ArtifactMetadataRow,
    expectedProjectId: ProjectId,
  ): ArtifactMetadataRecord {
    let projectId: ProjectId;
    let artifactId: ArtifactId;
    let taskId: TaskId;
    let executionId: ExecutionId | null = null;
    try {
      projectId = parseProjectId(row.projectId);
      artifactId = parseArtifactId(row.artifactId);
      taskId = parseTaskId(row.taskId);
      if (row.executionId !== null) executionId = parseExecutionId(row.executionId);
    } catch {
      return failures.invariant();
    }
    if (projectId !== expectedProjectId) return failures.invariant();

    let contentDigest: ArtifactMetadataRecord["contentDigest"];
    try {
      contentDigest = parsePayloadDigest(row.contentDigest);
    } catch {
      return failures.invariant();
    }

    const createdByUserId =
      row.createdByUserId === null
        ? null
        : parseIdentifier(row.createdByUserId, (value) => {
            if (
              typeof value !== "string" ||
              value.length === 0 ||
              value.length > 512 ||
              value !== value.trim() ||
              /\s/u.test(value) ||
              /[\u0000-\u001f\u007f\\/]/u.test(value)
            ) {
              throw new Error("Invalid artifact creator.");
            }
            return value;
          }, failures);

    return Object.freeze({
      projectId,
      artifactId,
      taskId,
      executionId,
      artifactKind: parseArtifactKindValue(row.artifactKind, failures),
      contentDigest,
      mediaType: parseMediaType(row.mediaType, failures),
      byteSize: parseByteSize(row.byteSize, failures),
      scanStatus: parseScanStatusValue(row.scanStatus, failures),
      publicationScope: parsePublicationScopeValue(
        row.publicationScope,
        failures,
      ),
      bodyState: parseLifecycleStateValue(row.bodyState, failures),
      createdByUserId,
      restoreGeneration: parseRestoreGenerationValue(
        row.restoreGeneration,
        failures,
      ),
      version: parseNumber(row.version, failures),
      createdAt: cloneDate(parseDate(row.createdAt, failures)),
      updatedAt: cloneDate(parseDate(row.updatedAt, failures)),
      publishedAt:
        row.publishedAt === null
          ? null
          : cloneDate(parseDate(row.publishedAt, failures)),
      referenceReleasedAt: parseOptionalDate(row.referenceReleasedAt, failures),
      deletionPlannedAt: parseOptionalDate(row.deletionPlannedAt, failures),
      lastAttemptAt: parseOptionalDate(row.lastAttemptAt, failures),
      retryAt: parseOptionalDate(row.retryAt, failures),
      deletedAt: parseOptionalDate(row.deletedAt, failures),
      deletionReason: parseOptionalDeletionReason(row.deletionReason, failures),
    });
  }

  function toArtifactCleanupRecoveryRecord(
    row: ArtifactCleanupRecoveryRow,
    expectedProjectId: ProjectId,
  ): ArtifactCleanupRecoveryRecord {
    let projectId: ProjectId;
    let artifactId: ArtifactId;
    try {
      projectId = parseProjectId(row.projectId);
      artifactId = parseArtifactId(row.artifactId);
    } catch {
      return failures.invariant();
    }
    if (projectId !== expectedProjectId) return failures.invariant();

    let contentDigest: ArtifactCleanupRecoveryRecord["contentDigest"];
    try {
      contentDigest = parsePayloadDigest(row.contentDigest);
    } catch {
      return failures.invariant();
    }

    const createdByUserId = parseIdentifier(
      row.createdByUserId,
      (value) => {
        if (
          typeof value !== "string" ||
          value.length === 0 ||
          value.length > 512 ||
          value !== value.trim() ||
          /\s/u.test(value) ||
          /[\u0000-\u001f\u007f\\/]/u.test(value)
        ) {
          throw new Error("Invalid artifact creator.");
        }
        return value;
      },
      failures,
    );

    return Object.freeze({
      projectId,
      artifactId,
      artifactKind: parseArtifactKindValue(row.artifactKind, failures),
      contentDigest,
      byteSize: parseByteSize(row.byteSize, failures),
      createdByUserId,
      restoreGeneration: parseRestoreGenerationValue(
        row.restoreGeneration,
        failures,
      ),
      artifactCreatedAt: cloneDate(parseDate(row.artifactCreatedAt, failures)),
      cleanupState: parseCleanupStateValue(row.cleanupState, failures),
      scheduledAt: cloneDate(parseDate(row.scheduledAt, failures)),
      lastAttemptAt: parseOptionalDate(row.lastAttemptAt, failures),
      retryAt: parseOptionalDate(row.retryAt, failures),
      completedAt: parseOptionalDate(row.completedAt, failures),
      failureReason: parseOptionalFailureReason(row.failureReason, failures),
      auditRecorded:
        typeof row.auditRecorded === "boolean"
          ? row.auditRecorded
          : failures.invariant(),
      version: parseNumber(row.version, failures),
      createdAt: cloneDate(parseDate(row.createdAt, failures)),
      updatedAt: cloneDate(parseDate(row.updatedAt, failures)),
    });
  }

  function toCreateData(
    prepared: PreparedArtifactCreate,
  ): Prisma.ArtifactMetadataUncheckedCreateInput {
    return {
      artifactId: prepared.artifactId,
      projectId: prepared.projectId,
      taskId: prepared.taskId,
      executionId: prepared.executionId,
      artifactKind: prepared.artifactKind,
      contentDigest: prepared.contentDigest,
      mediaType: prepared.mediaType,
      byteSize: BigInt(prepared.byteSize),
      scanStatus: prepared.scanStatus,
      publicationScope: prepared.publicationScope,
      bodyState: prepared.bodyState,
      createdByUserId: prepared.createdByUserId,
      restoreGeneration: BigInt(prepared.restoreGeneration),
      createdAt: cloneDate(prepared.createdAt),
      publishedAt:
        prepared.publishedAt === null
          ? null
          : cloneDate(prepared.publishedAt),
      referenceReleasedAt: null,
      deletionPlannedAt: null,
      lastAttemptAt: null,
      retryAt: null,
      deletedAt: null,
      deletionReason: null,
    };
  }

  function toCleanupRecoveryCreateData(
    draft: ArtifactCleanupRecoveryDraft,
  ): Prisma.ArtifactCleanupRecoveryUncheckedCreateInput {
    return {
      artifactId: draft.artifactId,
      projectId: draft.projectId,
      artifactKind: draft.artifactKind,
      contentDigest: draft.contentDigest,
      byteSize: BigInt(draft.byteSize),
      createdByUserId: draft.createdByUserId,
      restoreGeneration: BigInt(draft.restoreGeneration),
      artifactCreatedAt: cloneDate(draft.artifactCreatedAt),
      cleanupState: draft.cleanupState,
      scheduledAt: cloneDate(draft.scheduledAt),
      lastAttemptAt:
        draft.lastAttemptAt === null
          ? null
          : cloneDate(draft.lastAttemptAt),
      retryAt: draft.retryAt === null ? null : cloneDate(draft.retryAt),
      completedAt:
        draft.completedAt === null ? null : cloneDate(draft.completedAt),
      failureReason: draft.failureReason,
      auditRecorded: draft.auditRecorded,
      version: draft.version,
      createdAt: cloneDate(draft.createdAt),
      updatedAt: cloneDate(draft.updatedAt),
    };
  }

  return Object.freeze({
    cloneDate,
    toArtifactMetadataRecord,
    toArtifactCleanupRecoveryRecord,
    toCreateData,
    toCleanupRecoveryCreateData,
  });
}
