import { createHash } from "node:crypto";

import { Prisma, type PrismaClient } from "@prisma/client";

import type {
  ArtifactLifecycleAuditEventKind,
  ArtifactLifecycleAuditMetadata,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  type ArtifactId,
  type ExecutionId,
  type PayloadDigest,
  type ProjectId,
  type RestoreGeneration,
  type TaskId,
} from "@/src/shared/contracts.js";
import {
  ARTIFACT_ATTACHMENT_KINDS,
  ARTIFACT_ATTACHMENT_QUOTA_BYTES,
  ARTIFACT_PROJECT_QUOTA_BYTES,
  ARTIFACT_RETRY_INTERVAL_DAYS,
  ARTIFACT_RETENTION_DELETE_DAYS,
  ARTIFACT_RETENTION_START_DAYS,
  ARTIFACT_STRUCTURED_QUOTA_BYTES,
  createArtifactRepositoryInputParser,
  retentionDaysToMilliseconds,
  type ArtifactAttachmentKind,
  type ArtifactKind,
  type ArtifactLifecycleBodyState,
  type ArtifactPublicationScope,
  type ArtifactScanStatus,
  type PreparedArtifactCreate,
  type PreparedArtifactRead,
} from "./artifact-repository-input.js";
import {
  ARTIFACT_METADATA_SELECT,
  assertArtifactEncryptionKey,
  assertBackupEncryptionKeyIsSeparate,
  createArtifactRepositoryMapping,
  decryptArtifactBody,
  encryptArtifactBody,
  type ArtifactEncryptedBody,
  type ArtifactEncryptionKey,
  type ArtifactMetadataRow,
} from "./artifact-repository-mapping.js";

export type {
  ArtifactAttachmentKind,
  ArtifactKind,
  ArtifactLifecycleBodyState,
  ArtifactPublicationScope,
  ArtifactScanStatus,
} from "./artifact-repository-input.js";
export {
  ARTIFACT_ATTACHMENT_KINDS,
  ARTIFACT_ATTACHMENT_QUOTA_BYTES,
  ARTIFACT_KINDS,
  ARTIFACT_LIFECYCLE_BODY_STATES,
  ARTIFACT_PROJECT_QUOTA_BYTES,
  ARTIFACT_PERSISTED_BODY_STATES,
  ARTIFACT_PUBLICATION_SCOPES,
  ARTIFACT_RETRY_INTERVAL_DAYS,
  ARTIFACT_RETENTION_DELETE_DAYS,
  ARTIFACT_RETENTION_GRACE_DAYS,
  ARTIFACT_RETENTION_START_DAYS,
  ARTIFACT_SCAN_STATUSES,
  ARTIFACT_STRUCTURED_QUOTA_BYTES,
} from "./artifact-repository-input.js";
export {
  ARTIFACT_BODY_ENCRYPTION_ALGORITHM,
  ARTIFACT_BODY_ENCRYPTION_IV_BYTES,
  ARTIFACT_BODY_ENCRYPTION_KEY_BYTES,
  ARTIFACT_BODY_ENCRYPTION_TAG_BYTES,
  assertArtifactEncryptionKey,
  assertBackupEncryptionKeyIsSeparate,
  decryptArtifactBody,
  encryptArtifactBody,
} from "./artifact-repository-mapping.js";
export type {
  ArtifactEncryptedBody,
  ArtifactEncryptionKey,
} from "./artifact-repository-mapping.js";

export const ARTIFACT_REPOSITORY_INPUT_INVALID_CODE =
  "ARTIFACT_REPOSITORY_INPUT_INVALID" as const;
export const ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE =
  "ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION" as const;
export const ARTIFACT_REPOSITORY_QUOTA_EXCEEDED_CODE =
  "ARTIFACT_REPOSITORY_QUOTA_EXCEEDED" as const;
export const ARTIFACT_REPOSITORY_ATTACHMENT_SIZE_EXCEEDED_CODE =
  "ARTIFACT_REPOSITORY_ATTACHMENT_SIZE_EXCEEDED" as const;
export const ARTIFACT_REPOSITORY_STRUCTURED_SIZE_EXCEEDED_CODE =
  "ARTIFACT_REPOSITORY_STRUCTURED_SIZE_EXCEEDED" as const;
export const ARTIFACT_REPOSITORY_LIFECYCLE_INVALID_CODE =
  "ARTIFACT_REPOSITORY_LIFECYCLE_INVALID" as const;
export const ARTIFACT_REPOSITORY_RETENTION_NOT_ELIGIBLE_CODE =
  "ARTIFACT_REPOSITORY_RETENTION_NOT_ELIGIBLE" as const;
export const ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE =
  "ARTIFACT_REPOSITORY_RETRY_NOT_READY" as const;
export const ARTIFACT_REPOSITORY_BODY_UNAVAILABLE_CODE =
  "ARTIFACT_REPOSITORY_BODY_UNAVAILABLE" as const;
export const ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE =
  "ARTIFACT_REPOSITORY_STORE_UNAVAILABLE" as const;
export const ARTIFACT_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "ARTIFACT_REPOSITORY_INVARIANT_VIOLATION" as const;

export type ArtifactRepositoryErrorCode =
  | typeof ARTIFACT_REPOSITORY_INPUT_INVALID_CODE
  | typeof ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE
  | typeof ARTIFACT_REPOSITORY_QUOTA_EXCEEDED_CODE
  | typeof ARTIFACT_REPOSITORY_ATTACHMENT_SIZE_EXCEEDED_CODE
  | typeof ARTIFACT_REPOSITORY_STRUCTURED_SIZE_EXCEEDED_CODE
  | typeof ARTIFACT_REPOSITORY_LIFECYCLE_INVALID_CODE
  | typeof ARTIFACT_REPOSITORY_RETENTION_NOT_ELIGIBLE_CODE
  | typeof ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE
  | typeof ARTIFACT_REPOSITORY_BODY_UNAVAILABLE_CODE
  | typeof ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE
  | typeof ARTIFACT_REPOSITORY_INVARIANT_VIOLATION_CODE;

export type ArtifactRepositoryField =
  | "projectContext"
  | "artifactId"
  | "taskId"
  | "executionId"
  | "artifactKind"
  | "contentDigest"
  | "mediaType"
  | "byteSize"
  | "body"
  | "scanStatus"
  | "publicationScope"
  | "createdByUserId"
  | "restoreGeneration"
  | "createdAt"
  | "publishedAt"
  | "lifecycleState"
  | "referenceReleasedAt"
  | "taskTerminal"
  | "hasActiveReference"
  | "now"
  | "deletionReason"
  | "referenceRestored"
  | "lastAttemptAt";

const ERROR_MESSAGES: Readonly<
  Record<
    Exclude<
      ArtifactRepositoryErrorCode,
      typeof ARTIFACT_REPOSITORY_INPUT_INVALID_CODE
    >,
    string
  >
> = {
  [ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE]:
    "Artifact project scope rejected.",
  [ARTIFACT_REPOSITORY_QUOTA_EXCEEDED_CODE]:
    "Artifact project quota rejected.",
  [ARTIFACT_REPOSITORY_ATTACHMENT_SIZE_EXCEEDED_CODE]:
    "Artifact attachment size rejected.",
  [ARTIFACT_REPOSITORY_STRUCTURED_SIZE_EXCEEDED_CODE]:
    "Structured artifact size rejected.",
  [ARTIFACT_REPOSITORY_LIFECYCLE_INVALID_CODE]:
    "Artifact lifecycle transition rejected.",
  [ARTIFACT_REPOSITORY_RETENTION_NOT_ELIGIBLE_CODE]:
    "Artifact retention period is not complete.",
  [ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE]:
    "Artifact deletion retry is not ready.",
  [ARTIFACT_REPOSITORY_BODY_UNAVAILABLE_CODE]:
    "Artifact body is unavailable.",
  [ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE]:
    "Artifact repository is unavailable.",
  [ARTIFACT_REPOSITORY_INVARIANT_VIOLATION_CODE]:
    "Artifact persistence invariant violated.",
};

/** Errors never echo body bytes, identifiers, paths, keys, or database text. */
export class ArtifactRepositoryError extends Error {
  constructor(
    readonly code: ArtifactRepositoryErrorCode,
    readonly field?: ArtifactRepositoryField,
  ) {
    const message =
      code === ARTIFACT_REPOSITORY_INPUT_INVALID_CODE
        ? field === undefined
          ? "Invalid artifact repository input."
          : `Invalid artifact repository input field: ${field}`
        : ERROR_MESSAGES[
            code as Exclude<
              ArtifactRepositoryErrorCode,
              typeof ARTIFACT_REPOSITORY_INPUT_INVALID_CODE
            >
          ];
    super(message);
    this.name = "ArtifactRepositoryError";
  }
}

export type ArtifactCreateInput = Readonly<{
  projectContext: unknown;
  artifactId: unknown;
  taskId: unknown;
  executionId?: unknown;
  artifactKind: unknown;
  contentDigest?: unknown;
  mediaType: unknown;
  byteSize?: unknown;
  body?: unknown;
  scanStatus: unknown;
  publicationScope: unknown;
  createdByUserId?: unknown;
  restoreGeneration: unknown;
  createdAt: unknown;
  publishedAt?: unknown;
}>;

export type ArtifactReadInput = Readonly<{
  projectContext: unknown;
  artifactId: unknown;
}>;

/**
 * Identifies a body written before the caller-owned transaction outcome was
 * known.  The compensation boundary deliberately accepts the same scoped
 * input shape as a read so an untrusted artifact identifier is not sent to
 * the Volume without validation.
 */
export type ArtifactCreateCompensationInput = Readonly<{
  projectContext: unknown;
  artifactId: unknown;
}>;

export type ArtifactRetentionInput = Readonly<{
  projectContext: unknown;
  artifactId: unknown;
  lifecycleState?: unknown;
  referenceReleasedAt?: unknown;
  taskTerminal: unknown;
  hasActiveReference: unknown;
  deletionReason?: unknown;
}>;

export type ArtifactPlanDeletionInput = ArtifactRetentionInput;
export type ArtifactDeleteBodyInput = ArtifactRetentionInput;

export type ArtifactCancelDeletionInput = Readonly<{
  projectContext: unknown;
  artifactId: unknown;
  lifecycleState?: unknown;
  referenceRestored: unknown;
}>;

export type ArtifactRetryDeletionInput = Readonly<{
  projectContext: unknown;
  artifactId: unknown;
  lifecycleState?: unknown;
  lastAttemptAt?: unknown;
  deletionReason?: unknown;
}>;

export type ArtifactMetadataRecord = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  taskId: TaskId;
  executionId: ExecutionId | null;
  artifactKind: ArtifactKind;
  contentDigest: PayloadDigest;
  mediaType: string;
  byteSize: number;
  scanStatus: ArtifactScanStatus;
  publicationScope: ArtifactPublicationScope;
  bodyState: ArtifactLifecycleBodyState;
  createdByUserId: string | null;
  restoreGeneration: RestoreGeneration;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
  referenceReleasedAt: Date | null;
  deletionPlannedAt: Date | null;
  lastAttemptAt: Date | null;
  retryAt: Date | null;
  deletedAt: Date | null;
  deletionReason: string | null;
}>;

export type ArtifactRecord = Readonly<{
  metadata: ArtifactMetadataRecord;
  body: Uint8Array | null;
}>;

/** Single-volume boundary. It is not a multi-provider or object-storage API. */
export type ArtifactVolume = Readonly<{
  put(artifactId: ArtifactId, body: ArtifactEncryptedBody): Promise<void>;
  read(artifactId: ArtifactId): Promise<ArtifactEncryptedBody | null>;
  delete(artifactId: ArtifactId): Promise<void>;
}>;

export type ArtifactRepositoryOptions = Readonly<{
  volume: ArtifactVolume;
  artifactKey: ArtifactEncryptionKey;
  backupKey: ArtifactEncryptionKey;
  now?: () => Date;
}>;

export type ArtifactLifecycleAuditIntent = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  eventKind: ArtifactLifecycleAuditEventKind;
  safeMetadata: ArtifactLifecycleAuditMetadata;
}>;

export type ArtifactLifecycleResult = Readonly<{
  metadata: ArtifactMetadataRecord;
  lifecycleState: ArtifactLifecycleBodyState;
  changed: boolean;
  eligibleForDeletion: boolean;
  retryAt: Date | null;
  deletedAt: Date | null;
  deletionReason: string | null;
  audit: ArtifactLifecycleAuditIntent | null;
}>;

export interface ArtifactRepositoryPort {
  create(input: ArtifactCreateInput): Promise<ArtifactRecord>;
  compensateCreate(input: ArtifactCreateCompensationInput): Promise<void>;
  read(input: ArtifactReadInput): Promise<ArtifactRecord | null>;
  readMetadata(input: ArtifactReadInput): Promise<ArtifactMetadataRecord | null>;
  readBody(input: ArtifactReadInput): Promise<Uint8Array | null>;
  planDeletion(input: ArtifactPlanDeletionInput): Promise<ArtifactLifecycleResult | null>;
  cancelDeletion(input: ArtifactCancelDeletionInput): Promise<ArtifactLifecycleResult | null>;
  retryDeletion(input: ArtifactRetryDeletionInput): Promise<ArtifactLifecycleResult | null>;
  deleteBody(input: ArtifactDeleteBodyInput): Promise<ArtifactLifecycleResult | null>;
}

type ArtifactTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

type ArtifactTransactionRunner = <T>(
  operation: ArtifactTransactionOperation<T>,
) => Promise<T>;

type TaskScopeRow = Readonly<{
  projectId: string;
  taskId: string;
}>;

type ExecutionScopeRow = Readonly<{
  projectId: string;
  executionId: string;
  taskId: string;
}>;

const TASK_SCOPE_SELECT = {
  projectId: true,
  taskId: true,
} as const satisfies Prisma.TaskSelect;

const EXECUTION_SCOPE_SELECT = {
  projectId: true,
  executionId: true,
  taskId: true,
} as const satisfies Prisma.ExecutionSelect;

function failInput(field?: ArtifactRepositoryField): never {
  throw new ArtifactRepositoryError(
    ARTIFACT_REPOSITORY_INPUT_INVALID_CODE,
    field,
  );
}

function failProjectScope(field?: ArtifactRepositoryField): never {
  throw new ArtifactRepositoryError(
    ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
    field,
  );
}

function failQuota(field: ArtifactRepositoryField = "byteSize"): never {
  throw new ArtifactRepositoryError(
    ARTIFACT_REPOSITORY_QUOTA_EXCEEDED_CODE,
    field,
  );
}

function failLifecycle(field?: ArtifactRepositoryField): never {
  throw new ArtifactRepositoryError(
    ARTIFACT_REPOSITORY_LIFECYCLE_INVALID_CODE,
    field,
  );
}

function failRetention(field: ArtifactRepositoryField = "now"): never {
  throw new ArtifactRepositoryError(
    ARTIFACT_REPOSITORY_RETENTION_NOT_ELIGIBLE_CODE,
    field,
  );
}

function failRetry(field: ArtifactRepositoryField = "now"): never {
  throw new ArtifactRepositoryError(
    ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE,
    field,
  );
}

function failBody(): never {
  throw new ArtifactRepositoryError(ARTIFACT_REPOSITORY_BODY_UNAVAILABLE_CODE);
}

function failStore(): never {
  throw new ArtifactRepositoryError(ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE);
}

function failInvariant(): never {
  throw new ArtifactRepositoryError(
    ARTIFACT_REPOSITORY_INVARIANT_VIOLATION_CODE,
  );
}

function readRepositoryClock(clock: () => Date): Date {
  let value: Date;
  try {
    value = clock();
  } catch {
    return failStore();
  }
  if (!(value instanceof Date)) return failStore();

  let timestamp: number;
  try {
    timestamp = Date.prototype.getTime.call(value);
  } catch {
    return failStore();
  }
  if (!Number.isFinite(timestamp)) return failStore();
  return new Date(timestamp);
}

const inputParser = createArtifactRepositoryInputParser({
  input: failInput,
  projectScope: failProjectScope,
});

const mapping = createArtifactRepositoryMapping({
  input: failInput,
  invariant: failInvariant,
});

function rethrowKnown(error: unknown): never {
  if (error instanceof ArtifactRepositoryError) throw error;
  return failStore();
}

async function lockProjectRow(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
): Promise<void> {
  const rawTransaction = transaction as unknown as {
    $queryRaw?: <T>(query: unknown) => Promise<T>;
    project?: {
      findUnique?: (args: {
        where: { projectId: string };
        select: { projectId: true };
      }) => Promise<unknown>;
    };
  };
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
      return failStore();
    }
    if (!Array.isArray(rows) || rows.length !== 1) return failProjectScope();
    return;
  }

  const projectDelegate = rawTransaction.project;
  if (projectDelegate === undefined || typeof projectDelegate.findUnique !== "function") {
    return failStore();
  }
  let project: unknown;
  try {
    project = await projectDelegate.findUnique({
      where: { projectId },
      select: { projectId: true },
    });
  } catch {
    return failStore();
  }
  if (project === null) return failProjectScope();
}

/** Serialize lifecycle transitions without holding a DB transaction over Volume I/O. */
async function lockArtifactRow(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  artifactId: ArtifactId,
): Promise<void> {
  const rawTransaction = transaction as unknown as {
    $queryRaw?: <T>(query: unknown) => Promise<T>;
    artifactMetadata?: {
      findUnique?: (args: {
        where: {
          projectId_artifactId: { projectId: string; artifactId: string };
        };
        select: { artifactId: true };
      }) => Promise<unknown>;
    };
  };
  if (typeof rawTransaction.$queryRaw === "function") {
    let rows: unknown;
    try {
      rows = await rawTransaction.$queryRaw<unknown[]>(
        Prisma.sql`
          SELECT "artifact_id"
          FROM "artifact_metadata"
          WHERE "project_id" = ${projectId}
            AND "artifact_id" = ${artifactId}
          FOR UPDATE
        `,
      );
    } catch {
      return failStore();
    }
    if (!Array.isArray(rows) || rows.length > 1) return failStore();
    return;
  }

  const artifactMetadataDelegate = rawTransaction.artifactMetadata;
  if (
    artifactMetadataDelegate === undefined ||
    typeof artifactMetadataDelegate.findUnique !== "function"
  ) {
    return failStore();
  }
  try {
    await artifactMetadataDelegate.findUnique({
      where: { projectId_artifactId: { projectId, artifactId } },
      select: { artifactId: true },
    });
  } catch {
    return failStore();
  }
}

async function assertTaskInProject(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  taskId: TaskId,
): Promise<void> {
  let row: TaskScopeRow | null;
  try {
    row = await transaction.task.findUnique({
      where: { projectId_taskId: { projectId, taskId } },
      select: TASK_SCOPE_SELECT,
    });
  } catch {
    return failStore();
  }
  if (
    row === null ||
    row.projectId !== projectId ||
    row.taskId !== taskId
  ) {
    return failProjectScope("taskId");
  }
}

async function assertExecutionInProject(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  executionId: ExecutionId,
  taskId: TaskId,
): Promise<void> {
  let row: ExecutionScopeRow | null;
  try {
    row = await transaction.execution.findUnique({
      where: { projectId_executionId: { projectId, executionId } },
      select: EXECUTION_SCOPE_SELECT,
    });
  } catch {
    return failStore();
  }
  if (
    row === null ||
    row.projectId !== projectId ||
    row.executionId !== executionId ||
    row.taskId !== taskId
  ) {
    return failProjectScope("executionId");
  }
}

async function assertQuotaAvailable(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  byteSize: number,
): Promise<void> {
  await lockProjectRow(transaction, projectId);

  let aggregate: { _sum: { byteSize: bigint | number | null } };
  try {
    aggregate = await transaction.artifactMetadata.aggregate({
      where: { projectId, bodyState: { not: "DELETED" } },
      _sum: { byteSize: true },
    });
  } catch {
    return failStore();
  }
  const existing = aggregate._sum.byteSize;
  const existingBytes: bigint =
    existing === null
      ? 0n
      : typeof existing === "bigint"
        ? existing
        : BigInt(existing);
  if (existingBytes < 0n || existingBytes + BigInt(byteSize) > BigInt(ARTIFACT_PROJECT_QUOTA_BYTES)) {
    return failQuota();
  }
}

async function readMetadataInTransaction(
  transaction: Prisma.TransactionClient,
  prepared: PreparedArtifactRead,
): Promise<ArtifactMetadataRecord | null> {
  let row: ArtifactMetadataRow | null;
  try {
    row = await transaction.artifactMetadata.findUnique({
      where: {
        projectId_artifactId: {
          projectId: prepared.projectId,
          artifactId: prepared.artifactId,
        },
      },
      select: ARTIFACT_METADATA_SELECT,
    });
  } catch {
    return failStore();
  }
  if (row === null) return null;
  return mapping.toArtifactMetadataRecord(row, prepared.projectId);
}

async function updateMetadataInTransaction(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  artifactId: ArtifactId,
  data: Prisma.ArtifactMetadataUncheckedUpdateInput,
): Promise<ArtifactMetadataRecord> {
  let row: ArtifactMetadataRow;
  try {
    row = await transaction.artifactMetadata.update({
      where: { projectId_artifactId: { projectId, artifactId } },
      data,
      select: ARTIFACT_METADATA_SELECT,
    });
  } catch {
    return failStore();
  }
  return mapping.toArtifactMetadataRecord(row, projectId);
}

async function persistCreate(
  transaction: Prisma.TransactionClient,
  prepared: PreparedArtifactCreate,
  volume: ArtifactVolume,
  artifactKey: ArtifactEncryptionKey,
  onBodyStored: () => void,
): Promise<ArtifactMetadataRecord> {
  await assertTaskInProject(transaction, prepared.projectId, prepared.taskId);
  if (prepared.executionId !== null) {
    await assertExecutionInProject(
      transaction,
      prepared.projectId,
      prepared.executionId,
      prepared.taskId,
    );
  }
  await assertQuotaAvailable(transaction, prepared.projectId, prepared.byteSize);

  if (prepared.body !== null) {
    try {
      await volume.put(
        prepared.artifactId,
        encryptArtifactBody(prepared.body, artifactKey),
      );
      onBodyStored();
    } catch (error: unknown) {
      if (error instanceof ArtifactRepositoryError) throw error;
      return failStore();
    }
  }

  let row: ArtifactMetadataRow;
  try {
    row = await transaction.artifactMetadata.create({
      data: mapping.toCreateData(prepared),
      select: ARTIFACT_METADATA_SELECT,
    });
  } catch {
    return failStore();
  }
  return mapping.toArtifactMetadataRecord(row, prepared.projectId);
}

function requireDurableLifecycleMetadata(
  metadata: ArtifactMetadataRecord,
): void {
  const hasPlan =
    metadata.referenceReleasedAt !== null &&
    metadata.deletionPlannedAt !== null &&
    metadata.deletionReason !== null;

  switch (metadata.bodyState) {
    case "NOT_STORED":
      if (
        metadata.referenceReleasedAt !== null ||
        metadata.deletionPlannedAt !== null ||
        metadata.lastAttemptAt !== null ||
        metadata.retryAt !== null ||
        metadata.deletedAt !== null ||
        metadata.deletionReason !== null
      ) {
        return failInvariant();
      }
      return;
    case "ATTACHED":
      if (
        metadata.deletionPlannedAt !== null ||
        metadata.lastAttemptAt !== null ||
        metadata.retryAt !== null ||
        metadata.deletedAt !== null ||
        metadata.deletionReason !== null
      ) {
        return failInvariant();
      }
      return;
    case "PENDING_DELETION":
      if (
        !hasPlan ||
        metadata.retryAt !== null ||
        metadata.deletedAt !== null
      ) {
        return failInvariant();
      }
      return;
    case "DELETE_FAILED":
      if (
        !hasPlan ||
        metadata.lastAttemptAt === null ||
        metadata.retryAt === null ||
        metadata.deletedAt !== null
      ) {
        return failInvariant();
      }
      return;
    case "DELETED":
      if (metadata.deletedAt === null || metadata.deletionReason === null) {
        return failInvariant();
      }
      return;
    default: {
      const exhaustive: never = metadata.bodyState;
      return exhaustive;
    }
  }
}

function makeAuditIntent(
  metadata: ArtifactMetadataRecord,
  eventKind: ArtifactLifecycleAuditEventKind,
  bodyState: ArtifactLifecycleBodyState,
  deletedAt: Date | null,
  deletionReason: string | null,
): ArtifactLifecycleAuditIntent {
  const safeMetadata: ArtifactLifecycleAuditMetadata =
    bodyState === "DELETED"
      ? {
          artifactId: metadata.artifactId,
          bodyState,
          artifactKind: metadata.artifactKind,
          byteSize: metadata.byteSize,
          contentDigest: metadata.contentDigest,
          createdByUserId: metadata.createdByUserId ?? undefined,
          createdAt: metadata.createdAt.toISOString(),
          deletedAt: deletedAt?.toISOString() ?? metadata.deletedAt?.toISOString(),
          deletionReason: deletionReason ?? metadata.deletionReason ?? undefined,
        }
      : {
          artifactId: metadata.artifactId,
          bodyState,
          ...(deletionReason === null && metadata.deletionReason === null
            ? {}
            : {
                deletionReason:
                  deletionReason ?? metadata.deletionReason ?? undefined,
              }),
        };
  return Object.freeze({
    projectId: metadata.projectId,
    artifactId: metadata.artifactId,
    eventKind,
    safeMetadata,
  });
}

function lifecycleResult(
  metadata: ArtifactMetadataRecord,
  lifecycleState: ArtifactLifecycleBodyState,
  values: Readonly<{
    changed: boolean;
    eligibleForDeletion: boolean;
    retryAt?: Date | null;
    deletedAt?: Date | null;
    deletionReason?: string | null;
    audit?: ArtifactLifecycleAuditIntent | null;
  }>,
): ArtifactLifecycleResult {
  return Object.freeze({
    metadata,
    lifecycleState,
    changed: values.changed,
    eligibleForDeletion: values.eligibleForDeletion,
    retryAt: values.retryAt ?? null,
    deletedAt: values.deletedAt ?? null,
    deletionReason: values.deletionReason ?? null,
    audit: values.audit ?? null,
  });
}

function ageInDays(
  referenceReleasedAt: Date,
  now: Date,
): number {
  return Math.floor(
    (now.getTime() - referenceReleasedAt.getTime()) / (24 * 60 * 60 * 1000),
  );
}

function isAttachmentKind(kind: ArtifactKind): kind is ArtifactAttachmentKind {
  return ARTIFACT_ATTACHMENT_KINDS.includes(kind as ArtifactAttachmentKind);
}

function assertPreparedSize(prepared: PreparedArtifactCreate): void {
  const maximum = isAttachmentKind(prepared.artifactKind)
    ? ARTIFACT_ATTACHMENT_QUOTA_BYTES
    : ARTIFACT_STRUCTURED_QUOTA_BYTES;
  if (prepared.byteSize > maximum) {
    throw new ArtifactRepositoryError(
      isAttachmentKind(prepared.artifactKind)
        ? ARTIFACT_REPOSITORY_ATTACHMENT_SIZE_EXCEEDED_CODE
        : ARTIFACT_REPOSITORY_STRUCTURED_SIZE_EXCEEDED_CODE,
      "byteSize",
    );
  }
}

function cloneBody(value: Uint8Array | null): Uint8Array | null {
  return value === null ? null : new Uint8Array(value);
}

export class ArtifactRepository implements ArtifactRepositoryPort {
  private readonly runInTransaction!: ArtifactTransactionRunner;
  private readonly now!: () => Date;

  constructor(
    client: PrismaClient | Prisma.TransactionClient,
    private readonly options: ArtifactRepositoryOptions,
    transactionRunner?: ArtifactTransactionRunner,
  ) {
    try {
      if (
        typeof options !== "object" ||
        options === null ||
        typeof options.volume?.put !== "function" ||
        typeof options.volume.read !== "function" ||
        typeof options.volume.delete !== "function"
      ) {
        return failInvariant();
      }
      assertArtifactEncryptionKey(options.artifactKey);
      assertBackupEncryptionKeyIsSeparate(
        options.artifactKey,
        options.backupKey,
      );
    } catch {
      return failInvariant();
    }
    const clock = options.now ?? (() => new Date());
    if (typeof clock !== "function") return failInvariant();
    this.now = clock;

    if (transactionRunner !== undefined) {
      this.runInTransaction = transactionRunner;
      return;
    }
    if (!("$transaction" in client)) return failStore();
    this.runInTransaction = <T>(
      operation: ArtifactTransactionOperation<T>,
    ): Promise<T> =>
      client.$transaction((transaction: Prisma.TransactionClient) =>
        operation(transaction),
      );
  }

  async create(input: ArtifactCreateInput): Promise<ArtifactRecord> {
    const prepared = inputParser.prepareCreateInput(input);
    assertPreparedSize(prepared);
    let bodyStored = false;
    try {
      const metadata = await this.runInTransaction((transaction) =>
        persistCreate(
          transaction,
          prepared,
          this.options.volume,
          this.options.artifactKey,
          () => {
            bodyStored = true;
          },
        ),
      );
      return Object.freeze({ metadata, body: cloneBody(prepared.body) });
    } catch (error: unknown) {
      if (bodyStored) {
        try {
          await this.options.volume.delete(prepared.artifactId);
        } catch {
          return failStore();
        }
      }
      return rethrowKnown(error);
    }
  }

  /**
   * Remove a body whose surrounding caller-owned transaction did not commit.
   * This operation intentionally does not touch Metadata: the transaction
   * owner has already rolled the row back (or rejected its commit), and the
   * Volume is outside that database transaction.
   */
  async compensateCreate(
    input: ArtifactCreateCompensationInput,
  ): Promise<void> {
    const prepared = inputParser.prepareReadInput(input);
    try {
      await this.options.volume.delete(prepared.artifactId);
    } catch (error: unknown) {
      if (error instanceof ArtifactRepositoryError) throw error;
      return failStore();
    }
  }

  async readMetadata(
    input: ArtifactReadInput,
  ): Promise<ArtifactMetadataRecord | null> {
    const prepared = inputParser.prepareReadInput(input);
    try {
      return await this.runInTransaction((transaction) =>
        readMetadataInTransaction(transaction, prepared),
      );
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  async readBody(input: ArtifactReadInput): Promise<Uint8Array | null> {
    const prepared = inputParser.prepareReadInput(input);
    let metadata: ArtifactMetadataRecord | null;
    try {
      metadata = await this.runInTransaction((transaction) =>
        readMetadataInTransaction(transaction, prepared),
      );
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
    if (metadata === null || metadata.bodyState === "NOT_STORED" || metadata.bodyState === "DELETED") {
      return null;
    }

    let encrypted: ArtifactEncryptedBody | null;
    try {
      encrypted = await this.options.volume.read(metadata.artifactId);
    } catch {
      return failStore();
    }
    if (encrypted === null) return failBody();

    let plaintext: Uint8Array;
    try {
      plaintext = decryptArtifactBody(encrypted, this.options.artifactKey);
    } catch {
      return failBody();
    }
    if (plaintext.byteLength !== metadata.byteSize) return failInvariant();
    const digest = `sha256:${createHash("sha256").update(plaintext).digest("hex")}`;
    if (digest !== metadata.contentDigest) return failInvariant();
    return cloneBody(plaintext);
  }

  async read(input: ArtifactReadInput): Promise<ArtifactRecord | null> {
    const prepared = inputParser.prepareReadInput(input);
    let metadata: ArtifactMetadataRecord | null;
    try {
      metadata = await this.runInTransaction((transaction) =>
        readMetadataInTransaction(transaction, prepared),
      );
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
    if (metadata === null) return null;
    const body = await this.readBody({
      projectContext: input.projectContext,
      artifactId: input.artifactId,
    });
    return Object.freeze({ metadata, body });
  }

  async planDeletion(
    input: ArtifactPlanDeletionInput,
  ): Promise<ArtifactLifecycleResult | null> {
    const prepared = inputParser.preparePlanDeletionInput(input);
    const now = readRepositoryClock(this.now);
    try {
      return await this.runInTransaction(async (transaction) => {
        await lockArtifactRow(
          transaction,
          prepared.projectId,
          prepared.artifactId,
        );
        const metadata = await readMetadataInTransaction(transaction, {
          projectId: prepared.projectId,
          artifactId: prepared.artifactId,
        });
        if (metadata === null) return null;
        requireDurableLifecycleMetadata(metadata);

        if (metadata.bodyState === "NOT_STORED") {
          return failLifecycle("lifecycleState");
        }
        if (metadata.bodyState === "DELETED") {
          return lifecycleResult(metadata, "DELETED", {
            changed: false,
            eligibleForDeletion: false,
            deletedAt: metadata.deletedAt,
            deletionReason: metadata.deletionReason,
          });
        }
        if (metadata.bodyState === "PENDING_DELETION") {
          const age =
            metadata.referenceReleasedAt === null
              ? -1
              : ageInDays(metadata.referenceReleasedAt, now);
          return lifecycleResult(metadata, "PENDING_DELETION", {
            changed: false,
            eligibleForDeletion:
              prepared.taskTerminal &&
              !prepared.hasActiveReference &&
              age >= ARTIFACT_RETENTION_DELETE_DAYS,
            retryAt: metadata.retryAt,
            deletionReason: metadata.deletionReason,
          });
        }
        if (metadata.bodyState === "DELETE_FAILED") {
          return lifecycleResult(metadata, "DELETE_FAILED", {
            changed: false,
            eligibleForDeletion: false,
            retryAt: metadata.retryAt,
            deletionReason: metadata.deletionReason,
          });
        }

        if (!prepared.taskTerminal || prepared.hasActiveReference) {
          if (metadata.referenceReleasedAt !== null) {
            const reset = await updateMetadataInTransaction(
              transaction,
              prepared.projectId,
              prepared.artifactId,
              {
                referenceReleasedAt: null,
                updatedAt: new Date(now.getTime()),
                version: { increment: 1 },
              },
            );
            requireDurableLifecycleMetadata(reset);
            return lifecycleResult(reset, "ATTACHED", {
              changed: true,
              eligibleForDeletion: false,
            });
          }
          return lifecycleResult(metadata, "ATTACHED", {
            changed: false,
            eligibleForDeletion: false,
          });
        }

        let durableMetadata = metadata;
        if (durableMetadata.referenceReleasedAt === null) {
          if (prepared.referenceReleasedAt === null) {
            return failLifecycle("referenceReleasedAt");
          }
          if (
            prepared.referenceReleasedAt.getTime() <
            durableMetadata.createdAt.getTime()
          ) {
            return failRetention("referenceReleasedAt");
          }
          if (prepared.referenceReleasedAt.getTime() > now.getTime()) {
            return failRetention("referenceReleasedAt");
          }
          durableMetadata = await updateMetadataInTransaction(
            transaction,
            prepared.projectId,
            prepared.artifactId,
            {
              referenceReleasedAt: new Date(
                prepared.referenceReleasedAt.getTime(),
              ),
              updatedAt: new Date(now.getTime()),
              version: { increment: 1 },
            },
          );
          requireDurableLifecycleMetadata(durableMetadata);
        }

        const referenceReleasedAt = durableMetadata.referenceReleasedAt;
        if (referenceReleasedAt === null) return failInvariant();
        const age = ageInDays(referenceReleasedAt, now);
        if (age < ARTIFACT_RETENTION_START_DAYS) {
          return lifecycleResult(durableMetadata, "ATTACHED", {
            changed: durableMetadata.version !== metadata.version,
            eligibleForDeletion: false,
          });
        }

        const deletionReason =
          durableMetadata.deletionReason ??
          prepared.deletionReason ??
          "RETENTION_EXPIRED";
        const plannedAt =
          durableMetadata.deletionPlannedAt ?? new Date(now.getTime());
        const planned = await updateMetadataInTransaction(
          transaction,
          prepared.projectId,
          prepared.artifactId,
          {
            bodyState: "PENDING_DELETION",
            deletionPlannedAt: plannedAt,
            deletionReason,
            deletedAt: null,
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableLifecycleMetadata(planned);
        const audit = makeAuditIntent(
          planned,
          "ARTIFACT_DELETION_PLANNED",
          "PENDING_DELETION",
          null,
          planned.deletionReason,
        );
        return lifecycleResult(planned, "PENDING_DELETION", {
          changed: true,
          eligibleForDeletion: age >= ARTIFACT_RETENTION_DELETE_DAYS,
          retryAt: planned.retryAt,
          deletionReason: planned.deletionReason,
          audit,
        });
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  async cancelDeletion(
    input: ArtifactCancelDeletionInput,
  ): Promise<ArtifactLifecycleResult | null> {
    const prepared = inputParser.prepareCancelDeletionInput(input);
    if (!prepared.referenceRestored) return failLifecycle("referenceRestored");
    const now = readRepositoryClock(this.now);
    try {
      return await this.runInTransaction(async (transaction) => {
        await lockArtifactRow(
          transaction,
          prepared.projectId,
          prepared.artifactId,
        );
        const metadata = await readMetadataInTransaction(transaction, {
          projectId: prepared.projectId,
          artifactId: prepared.artifactId,
        });
        if (metadata === null) return null;
        requireDurableLifecycleMetadata(metadata);
        if (
          metadata.bodyState !== "PENDING_DELETION" &&
          metadata.bodyState !== "DELETE_FAILED"
        ) {
          return failLifecycle("lifecycleState");
        }
        if (
          metadata.bodyState === "PENDING_DELETION" &&
          metadata.lastAttemptAt !== null
        ) {
          return failLifecycle("lifecycleState");
        }
        const canceled = await updateMetadataInTransaction(
          transaction,
          prepared.projectId,
          prepared.artifactId,
          {
            bodyState: "ATTACHED",
            referenceReleasedAt: null,
            deletionPlannedAt: null,
            lastAttemptAt: null,
            retryAt: null,
            deletedAt: null,
            deletionReason: null,
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableLifecycleMetadata(canceled);
        const audit = makeAuditIntent(
          canceled,
          "ARTIFACT_DELETION_CANCELED",
          "ATTACHED",
          null,
          null,
        );
        return lifecycleResult(canceled, "ATTACHED", {
          changed: true,
          eligibleForDeletion: false,
          audit,
        });
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  async retryDeletion(
    input: ArtifactRetryDeletionInput,
  ): Promise<ArtifactLifecycleResult | null> {
    const prepared = inputParser.prepareRetryDeletionInput(input);
    const now = readRepositoryClock(this.now);

    let retryCandidate: ArtifactMetadataRecord | null;
    try {
      retryCandidate = await this.runInTransaction(async (transaction) => {
        await lockArtifactRow(
          transaction,
          prepared.projectId,
          prepared.artifactId,
        );
        const metadata = await readMetadataInTransaction(transaction, {
          projectId: prepared.projectId,
          artifactId: prepared.artifactId,
        });
        if (metadata === null) return null;
        requireDurableLifecycleMetadata(metadata);
        if (metadata.bodyState !== "DELETE_FAILED") {
          return failLifecycle("lifecycleState");
        }
        const retryAt = metadata.retryAt;
        if (retryAt === null) return failInvariant();
        if (now.getTime() < retryAt.getTime()) return failRetry();
        return metadata;
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }

    if (retryCandidate === null) return null;

    let bodyExists: boolean;
    try {
      bodyExists = (await this.options.volume.read(retryCandidate.artifactId)) !== null;
    } catch {
      return failStore();
    }

    try {
      return await this.runInTransaction(async (transaction) => {
        await lockArtifactRow(
          transaction,
          prepared.projectId,
          prepared.artifactId,
        );
        const metadata = await readMetadataInTransaction(transaction, {
          projectId: prepared.projectId,
          artifactId: prepared.artifactId,
        });
        if (metadata === null) return null;
        requireDurableLifecycleMetadata(metadata);
        if (metadata.bodyState !== "DELETE_FAILED") {
          return failLifecycle("lifecycleState");
        }
        const retryAt = metadata.retryAt;
        if (retryAt === null) return failInvariant();
        if (now.getTime() < retryAt.getTime()) return failRetry();
        const retried = await updateMetadataInTransaction(
          transaction,
          prepared.projectId,
          prepared.artifactId,
          {
            bodyState: "PENDING_DELETION",
            // A body that is still present is cancelable while it is in the
            // retry window.  A missing body means only DB finalization is
            // pending; retain the durable attempt marker so cancellation
            // cannot resurrect Metadata for a body that was already deleted.
            lastAttemptAt: bodyExists ? null : metadata.lastAttemptAt,
            retryAt: null,
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableLifecycleMetadata(retried);
        const audit = makeAuditIntent(
          retried,
          "ARTIFACT_DELETION_RETRIED",
          "PENDING_DELETION",
          null,
          retried.deletionReason,
        );
        return lifecycleResult(retried, "PENDING_DELETION", {
          changed: true,
          eligibleForDeletion: false,
          retryAt: retried.retryAt,
          deletionReason: retried.deletionReason,
          audit,
        });
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  async deleteBody(
    input: ArtifactDeleteBodyInput,
  ): Promise<ArtifactLifecycleResult | null> {
    const prepared = inputParser.prepareDeleteBodyInput(input);
    const now = readRepositoryClock(this.now);
    let attemptMetadata: ArtifactMetadataRecord | null;
    try {
      attemptMetadata = await this.runInTransaction(async (transaction) => {
        await lockArtifactRow(
          transaction,
          prepared.projectId,
          prepared.artifactId,
        );
        const metadata = await readMetadataInTransaction(transaction, {
          projectId: prepared.projectId,
          artifactId: prepared.artifactId,
        });
        if (metadata === null) return null;
        requireDurableLifecycleMetadata(metadata);
        if (metadata.bodyState !== "PENDING_DELETION") {
          return failLifecycle("lifecycleState");
        }
        if (metadata.referenceReleasedAt === null) return failInvariant();
        if (!prepared.taskTerminal || prepared.hasActiveReference) {
          return failRetention("hasActiveReference");
        }
        if (
          ageInDays(metadata.referenceReleasedAt, now) <
          ARTIFACT_RETENTION_DELETE_DAYS
        ) {
          return failRetention("now");
        }
        const started = await updateMetadataInTransaction(
          transaction,
          prepared.projectId,
          prepared.artifactId,
          {
            bodyState: "PENDING_DELETION",
            lastAttemptAt: new Date(now.getTime()),
            retryAt: null,
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableLifecycleMetadata(started);
        return started;
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }

    if (attemptMetadata === null) return null;

    const markFailed = async (): Promise<ArtifactMetadataRecord> => {
      try {
        return await this.runInTransaction(async (transaction) => {
          await lockArtifactRow(
            transaction,
            prepared.projectId,
            prepared.artifactId,
          );
          const metadata = await readMetadataInTransaction(transaction, {
            projectId: prepared.projectId,
            artifactId: prepared.artifactId,
          });
          if (metadata === null) return failInvariant();
          requireDurableLifecycleMetadata(metadata);
          if (metadata.bodyState === "DELETED") return metadata;
          if (metadata.bodyState !== "PENDING_DELETION") {
            return failInvariant();
          }
          if (metadata.deletionReason === null) return failInvariant();
          const retryAt = new Date(
            now.getTime() +
              retentionDaysToMilliseconds(ARTIFACT_RETRY_INTERVAL_DAYS),
          );
          const failed = await updateMetadataInTransaction(
            transaction,
            prepared.projectId,
            prepared.artifactId,
            {
              bodyState: "DELETE_FAILED",
              lastAttemptAt: new Date(now.getTime()),
              retryAt,
              deletedAt: null,
              deletionReason: metadata.deletionReason,
              updatedAt: new Date(now.getTime()),
              version: { increment: 1 },
            },
          );
          requireDurableLifecycleMetadata(failed);
          return failed;
        });
      } catch (error: unknown) {
        return rethrowKnown(error);
      }
    };

    let encrypted: ArtifactEncryptedBody | null;
    try {
      encrypted = await this.options.volume.read(attemptMetadata.artifactId);
    } catch {
      return failStore();
    }

    if (encrypted !== null) {
      try {
        await this.options.volume.delete(attemptMetadata.artifactId);
      } catch {
        const failed = await markFailed();
        if (failed.bodyState === "DELETED") {
          return lifecycleResult(failed, "DELETED", {
            changed: false,
            eligibleForDeletion: false,
            deletedAt: failed.deletedAt,
            deletionReason: failed.deletionReason,
          });
        }
        const audit = makeAuditIntent(
          failed,
          "ARTIFACT_DELETION_FAILED",
          "DELETE_FAILED",
          null,
          failed.deletionReason,
        );
        return lifecycleResult(failed, "DELETE_FAILED", {
          changed: true,
          eligibleForDeletion: false,
          retryAt: failed.retryAt,
          deletionReason: failed.deletionReason,
          audit,
        });
      }

      try {
        if (await this.options.volume.read(attemptMetadata.artifactId) !== null) {
          const failed = await markFailed();
          if (failed.bodyState === "DELETED") {
            return lifecycleResult(failed, "DELETED", {
              changed: false,
              eligibleForDeletion: false,
              deletedAt: failed.deletedAt,
              deletionReason: failed.deletionReason,
            });
          }
          const audit = makeAuditIntent(
            failed,
            "ARTIFACT_DELETION_FAILED",
            "DELETE_FAILED",
            null,
            failed.deletionReason,
          );
          return lifecycleResult(failed, "DELETE_FAILED", {
            changed: true,
            eligibleForDeletion: false,
            retryAt: failed.retryAt,
            deletionReason: failed.deletionReason,
            audit,
          });
        }
      } catch {
        return failStore();
      }
    }

    let deletedMetadata: ArtifactMetadataRecord;
    let finalizedNow = true;
    try {
      deletedMetadata = await this.runInTransaction(async (transaction) => {
        await lockArtifactRow(
          transaction,
          prepared.projectId,
          prepared.artifactId,
        );
        const metadata = await readMetadataInTransaction(transaction, {
          projectId: prepared.projectId,
          artifactId: prepared.artifactId,
        });
        if (metadata === null) return failInvariant();
        requireDurableLifecycleMetadata(metadata);
        if (metadata.bodyState === "DELETED") {
          finalizedNow = false;
          return metadata;
        }
        if (metadata.bodyState !== "PENDING_DELETION") return failInvariant();
        if (metadata.deletionReason === null) return failInvariant();
        const finalized = await updateMetadataInTransaction(
          transaction,
          prepared.projectId,
          prepared.artifactId,
          {
            bodyState: "DELETED",
            deletedAt: new Date(now.getTime()),
            retryAt: null,
            deletionReason: metadata.deletionReason,
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableLifecycleMetadata(finalized);
        return finalized;
      });
    } catch (error: unknown) {
      // The durable PENDING_DELETION marker remains in the database.  A later
      // invocation will inspect the Volume and reconcile the absent body.
      return rethrowKnown(error);
    }

    const deletedAt = deletedMetadata.deletedAt;
    if (deletedAt === null || deletedMetadata.deletionReason === null) {
      return failInvariant();
    }
    const audit = makeAuditIntent(
      deletedMetadata,
      "ARTIFACT_DELETION_SUCCEEDED",
      "DELETED",
      deletedAt,
      deletedMetadata.deletionReason,
    );
    return lifecycleResult(deletedMetadata, "DELETED", {
      changed: finalizedNow,
      eligibleForDeletion: false,
      deletedAt,
      deletionReason: deletedMetadata.deletionReason,
      audit: finalizedNow ? audit : null,
    });
  }
}

export { ArtifactRepository as PrismaArtifactRepository };

export function createArtifactRepository(
  client: PrismaClient,
  options: ArtifactRepositoryOptions,
): ArtifactRepository {
  return new ArtifactRepository(client, options);
}

export function createTransactionBoundArtifactRepository(
  transaction: Prisma.TransactionClient,
  options: ArtifactRepositoryOptions,
): ArtifactRepository {
  const runInTransaction: ArtifactTransactionRunner = async <T>(
    operation: ArtifactTransactionOperation<T>,
  ): Promise<T> => operation(transaction);
  return new ArtifactRepository(transaction, options, runInTransaction);
}
