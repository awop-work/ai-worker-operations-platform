import { createHash, randomUUID } from "node:crypto";

import { Prisma, type PrismaClient } from "@prisma/client";

import type {
  ArtifactCleanupAuditMetadata,
  ArtifactLifecycleAuditEventKind,
  ArtifactLifecycleAuditMetadata,
  AuditEventAppendInput,
  AuditEventAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext, requireProjectContext } from "./project-context.js";
import {
  parsePayloadDigest,
  parseRestoreGeneration,
  type ArtifactId,
  type ExecutionId,
  type PayloadDigest,
  type ProjectId,
  type RestoreGeneration,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import {
  ARTIFACT_ATTACHMENT_KINDS,
  ARTIFACT_ATTACHMENT_QUOTA_BYTES,
  ARTIFACT_KINDS,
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
  ARTIFACT_CLEANUP_RECOVERY_SELECT,
  assertArtifactEncryptionKey,
  assertBackupEncryptionKeyIsSeparate,
  createArtifactRepositoryMapping,
  decryptArtifactBody,
  encryptArtifactBody,
  type ArtifactEncryptedBody,
  type ArtifactEncryptionKey,
  type ArtifactCleanupRecoveryRow,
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
  artifactKind: unknown;
  contentDigest: unknown;
  byteSize: unknown;
  createdByUserId: unknown;
  restoreGeneration: unknown;
  createdAt: unknown;
}>;

export const ARTIFACT_CLEANUP_RECOVERY_STATES = [
  "STAGING",
  "COMMITTED",
  "DELETE_FAILED",
  "PENDING",
  "COMPLETED",
] as const;

export type ArtifactCleanupRecoveryState =
  (typeof ARTIFACT_CLEANUP_RECOVERY_STATES)[number];

export const ARTIFACT_CLEANUP_FAILURE_REASONS = {
  COMPENSATION_DELETE_FAILED: "COMPENSATION_DELETE_FAILED",
  VOLUME_DELETE_FAILED: "VOLUME_DELETE_FAILED",
  COMMITTED_ARTIFACT_METADATA_PRESENT: "COMMITTED_ARTIFACT_METADATA_PRESENT",
} as const;

const ACTIVE_ARTIFACT_CLEANUP_STATES = [
  "STAGING",
  "DELETE_FAILED",
  "PENDING",
] as const satisfies readonly ArtifactCleanupRecoveryState[];

type ArtifactCleanupAuditState = Extract<
  ArtifactCleanupRecoveryState,
  "DELETE_FAILED" | "PENDING" | "COMPLETED"
>;

export type ArtifactCleanupListInput = Readonly<{
  projectContext: unknown;
}>;

export type ArtifactCleanupRetryInput = Readonly<{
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

export type ArtifactCleanupRecoveryRecord = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  artifactKind: ArtifactKind;
  contentDigest: PayloadDigest;
  byteSize: number;
  createdByUserId: string;
  restoreGeneration: RestoreGeneration;
  artifactCreatedAt: Date;
  cleanupState: ArtifactCleanupRecoveryState;
  scheduledAt: Date;
  lastAttemptAt: Date | null;
  retryAt: Date | null;
  completedAt: Date | null;
  failureReason: string | null;
  auditRecorded: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type ArtifactCleanupRecoveryDraft = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  artifactKind: ArtifactKind;
  contentDigest: PayloadDigest;
  byteSize: number;
  createdByUserId: string;
  restoreGeneration: RestoreGeneration;
  artifactCreatedAt: Date;
  cleanupState: ArtifactCleanupRecoveryState;
  scheduledAt: Date;
  lastAttemptAt: Date | null;
  retryAt: Date | null;
  completedAt: Date | null;
  failureReason: string | null;
  auditRecorded: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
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
  /** Root client used after a caller-owned transaction has rolled back. */
  cleanupClient?: PrismaClient;
  /** Optional append port for recovery lifecycle events. */
  cleanupAuditAppendPort?: AuditEventAppendPort;
}>;

/**
 * Recovery capability required by a repository that runs inside a caller-owned
 * transaction.  The transaction client cannot outlive a rollback, so the
 * cleanup client and append port must be supplied from the root composition.
 */
export type ArtifactTransactionBoundRepositoryOptions = Omit<
  ArtifactRepositoryOptions,
  "cleanupClient" | "cleanupAuditAppendPort"
> &
  Readonly<{
    cleanupClient: PrismaClient;
    cleanupAuditAppendPort: AuditEventAppendPort;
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

export type ArtifactCleanupResult = Readonly<{
  record: ArtifactCleanupRecoveryRecord;
  cleanupState: ArtifactCleanupRecoveryState;
  changed: boolean;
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
  listCleanup(
    input: ArtifactCleanupListInput,
  ): Promise<readonly ArtifactCleanupRecoveryRecord[]>;
  retryCleanup(input: ArtifactCleanupRetryInput): Promise<ArtifactCleanupResult | null>;
  recoverPendingCleanup(
    input: ArtifactCleanupListInput,
  ): Promise<readonly ArtifactCleanupResult[]>;
}

type ArtifactTransactionOperation<T> = (
  transaction: Prisma.TransactionClient,
) => Promise<T>;

type ArtifactTransactionRunner = <T>(
  operation: ArtifactTransactionOperation<T>,
) => Promise<T>;

type ArtifactCompensationReconciliation =
  | Readonly<{ kind: "DELETE" }>
  | Readonly<{ kind: "PRESERVE" }>
  | Readonly<{ kind: "SCHEDULE" }>;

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

/**
 * Try to acquire a Project lock without waiting on a caller-owned
 * transaction.  This is used only by compensation paths that may run while
 * the failed outer transaction still owns the Project row.
 */
async function tryLockProjectRow(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
): Promise<boolean> {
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
          FOR UPDATE SKIP LOCKED
        `,
      );
    } catch {
      return failStore();
    }
    if (!Array.isArray(rows)) return failInvariant();
    return rows.length === 1;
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
  return true;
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

/** Serialize cleanup recovery transitions without holding a transaction over Volume I/O. */
async function lockCleanupRow(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  artifactId: ArtifactId,
): Promise<void> {
  const rawTransaction = transaction as unknown as {
    $queryRaw?: <T>(query: unknown) => Promise<T>;
    artifactCleanupRecovery?: {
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
          FROM "artifact_cleanup_recovery"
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

  const cleanupDelegate = rawTransaction.artifactCleanupRecovery;
  if (
    cleanupDelegate === undefined ||
    typeof cleanupDelegate.findUnique !== "function"
  ) {
    return failStore();
  }
  try {
    await cleanupDelegate.findUnique({
      where: { projectId_artifactId: { projectId, artifactId } },
      select: { artifactId: true },
    });
  } catch {
    return failStore();
  }
}

/** Try to acquire a cleanup-row lock without waiting on an outer transaction. */
async function tryLockCleanupRow(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  artifactId: ArtifactId,
): Promise<boolean> {
  const rawTransaction = transaction as unknown as {
    $queryRaw?: <T>(query: unknown) => Promise<T>;
    artifactCleanupRecovery?: {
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
          FROM "artifact_cleanup_recovery"
          WHERE "project_id" = ${projectId}
            AND "artifact_id" = ${artifactId}
          FOR UPDATE SKIP LOCKED
        `,
      );
    } catch {
      return failStore();
    }
    if (!Array.isArray(rows)) return failInvariant();
    return rows.length === 1;
  }

  const cleanupDelegate = rawTransaction.artifactCleanupRecovery;
  if (
    cleanupDelegate === undefined ||
    typeof cleanupDelegate.findUnique !== "function"
  ) {
    return failStore();
  }
  let row: unknown;
  try {
    row = await cleanupDelegate.findUnique({
      where: { projectId_artifactId: { projectId, artifactId } },
      select: { artifactId: true },
    });
  } catch {
    return failStore();
  }
  return row !== null;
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

async function readCleanupInTransaction(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  artifactId: ArtifactId,
): Promise<ArtifactCleanupRecoveryRecord | null> {
  let row: ArtifactCleanupRecoveryRow | null;
  try {
    row = await transaction.artifactCleanupRecovery.findUnique({
      where: { projectId_artifactId: { projectId, artifactId } },
      select: ARTIFACT_CLEANUP_RECOVERY_SELECT,
    });
  } catch {
    return failStore();
  }
  if (row === null) return null;
  return mapping.toArtifactCleanupRecoveryRecord(row, projectId);
}

/**
 * A cleanup record is an exclusive ownership fence for its Artifact ID until
 * the external body has been deleted and the recovery row is completed.
 *
 * Cleanup transitions use the Project-then-cleanup lock order when the caller
 * already owns the Project row.  The transaction-bound share path may call
 * this helper from a root staging transaction while its outer Audit append
 * owns that Project row; the cleanup-row lock still serializes same-ID
 * ownership, while the caller transaction performs the authoritative quota
 * check before the body write.
 */
async function assertNoActiveCleanupRecovery(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  artifactId: ArtifactId,
): Promise<void> {
  await lockCleanupRow(transaction, projectId, artifactId);
  const record = await readCleanupInTransaction(
    transaction,
    projectId,
    artifactId,
  );
  if (record === null) return;
  requireDurableCleanupRecord(record);
  if (
    ACTIVE_ARTIFACT_CLEANUP_STATES.some(
      (state) => state === record.cleanupState,
    )
  ) {
    return failLifecycle("artifactId");
  }
}

/**
 * A body-bearing create may only reach the Volume after its root-owned
 * staging row has been durably created for the exact input being persisted.
 * The row is deliberately checked again inside the caller transaction so a
 * recovery worker cannot race the body write out from underneath it.
 */
async function assertStagingOwnership(
  transaction: Prisma.TransactionClient,
  prepared: PreparedArtifactCreate,
): Promise<void> {
  await lockCleanupRow(transaction, prepared.projectId, prepared.artifactId);
  const record = await readCleanupInTransaction(
    transaction,
    prepared.projectId,
    prepared.artifactId,
  );
  if (record === null) return failInvariant();
  requireDurableCleanupRecord(record);
  if (record.cleanupState !== "STAGING") return failLifecycle("artifactId");
  if (
    record.artifactKind !== prepared.artifactKind ||
    record.contentDigest !== prepared.contentDigest ||
    record.byteSize !== prepared.byteSize ||
    record.createdByUserId !== prepared.createdByUserId ||
    record.restoreGeneration !== prepared.restoreGeneration ||
    record.artifactCreatedAt.getTime() !== prepared.createdAt.getTime()
  ) {
    return failInvariant();
  }
}

async function commitStagingOwnershipInTransaction(
  transaction: Prisma.TransactionClient,
  prepared: PreparedArtifactCreate,
  committedAt: Date,
): Promise<void> {
  await lockCleanupRow(transaction, prepared.projectId, prepared.artifactId);
  const record = await readCleanupInTransaction(
    transaction,
    prepared.projectId,
    prepared.artifactId,
  );
  if (record === null) return failInvariant();
  requireDurableCleanupRecord(record);
  if (record.cleanupState !== "STAGING") return failInvariant();
  if (
    record.artifactKind !== prepared.artifactKind ||
    record.contentDigest !== prepared.contentDigest ||
    record.byteSize !== prepared.byteSize ||
    record.createdByUserId !== prepared.createdByUserId ||
    record.restoreGeneration !== prepared.restoreGeneration ||
    record.artifactCreatedAt.getTime() !== prepared.createdAt.getTime()
  ) {
    return failInvariant();
  }
  const committed = await updateCleanupInTransaction(
    transaction,
    prepared.projectId,
    prepared.artifactId,
    {
      cleanupState: "COMMITTED",
      lastAttemptAt: null,
      retryAt: null,
      completedAt: new Date(committedAt.getTime()),
      failureReason: null,
      updatedAt: new Date(committedAt.getTime()),
      version: { increment: 1 },
    },
  );
  requireDurableCleanupRecord(committed);
}

async function updateCleanupInTransaction(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
  artifactId: ArtifactId,
  data: Prisma.ArtifactCleanupRecoveryUncheckedUpdateInput,
): Promise<ArtifactCleanupRecoveryRecord> {
  let row: ArtifactCleanupRecoveryRow;
  try {
    row = await transaction.artifactCleanupRecovery.update({
      where: { projectId_artifactId: { projectId, artifactId } },
      data,
      select: ARTIFACT_CLEANUP_RECOVERY_SELECT,
    });
  } catch {
    return failStore();
  }
  return mapping.toArtifactCleanupRecoveryRecord(row, projectId);
}

function requireDurableCleanupRecord(
  record: ArtifactCleanupRecoveryRecord,
): void {
  if (record.byteSize < 0 || record.createdByUserId.length === 0) {
    return failInvariant();
  }
  if (record.cleanupState === "STAGING") {
    if (
      record.lastAttemptAt !== null ||
      record.retryAt !== null ||
      record.completedAt !== null ||
      record.failureReason !== null ||
      record.auditRecorded
    ) {
      return failInvariant();
    }
    return;
  }
  if (record.cleanupState === "COMMITTED") {
    if (
      record.lastAttemptAt !== null ||
      record.retryAt !== null ||
      record.completedAt === null ||
      record.failureReason !== null ||
      record.auditRecorded
    ) {
      return failInvariant();
    }
    return;
  }
  if (record.cleanupState === "COMPLETED") {
    if (record.completedAt === null || record.retryAt !== null) {
      return failInvariant();
    }
    return;
  }
  if (
    record.completedAt !== null ||
    record.retryAt === null ||
    record.lastAttemptAt === null
  ) {
    return failInvariant();
  }
}

function parseCleanupCreator(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f\\/]/u.test(value)
  ) {
    return failInput("createdByUserId");
  }
  return value;
}

function readCompensationField(
  input: ArtifactCreateCompensationInput,
  field: keyof ArtifactCreateCompensationInput,
  errorField: ArtifactRepositoryField,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(input, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(errorField);
    }
    if (descriptor.value === undefined) return failInput(errorField);
    return descriptor.value;
  } catch (error: unknown) {
    if (error instanceof ArtifactRepositoryError) throw error;
    return failInput(errorField);
  }
}

function prepareCleanupDraft(
  input: ArtifactCreateCompensationInput,
  scheduledAt: Date,
): ArtifactCleanupRecoveryDraft {
  const projectContext = readCompensationField(
    input,
    "projectContext",
    "projectContext",
  );
  const artifactId = readCompensationField(input, "artifactId", "artifactId");
  const preparedRead = inputParser.prepareReadInput({
    projectContext,
    artifactId,
  });
  const artifactKind = readCompensationField(
    input,
    "artifactKind",
    "artifactKind",
  );
  if (
    typeof artifactKind !== "string" ||
    !ARTIFACT_KINDS.some((candidate) => candidate === artifactKind)
  ) {
    return failInput("artifactKind");
  }

  let contentDigest: PayloadDigest;
  try {
    contentDigest = parsePayloadDigest(
      readCompensationField(input, "contentDigest", "contentDigest"),
    );
  } catch {
    return failInput("contentDigest");
  }

  const byteSize = readCompensationField(input, "byteSize", "byteSize");
  if (
    typeof byteSize !== "number" ||
    !Number.isSafeInteger(byteSize) ||
    byteSize < 0
  ) {
    return failInput("byteSize");
  }

  let restoreGeneration: RestoreGeneration;
  try {
    restoreGeneration = parseRestoreGeneration(
      readCompensationField(input, "restoreGeneration", "restoreGeneration"),
    );
  } catch {
    return failInput("restoreGeneration");
  }

  const createdAt = readCompensationField(input, "createdAt", "createdAt");
  if (!(createdAt instanceof Date)) return failInput("createdAt");
  let createdAtTime: number;
  try {
    createdAtTime = Date.prototype.getTime.call(createdAt);
  } catch {
    return failInput("createdAt");
  }
  if (!Number.isFinite(createdAtTime)) return failInput("createdAt");

  return Object.freeze({
    projectId: preparedRead.projectId,
    artifactId: preparedRead.artifactId,
    artifactKind: artifactKind as ArtifactKind,
    contentDigest,
    byteSize,
    createdByUserId: parseCleanupCreator(
      readCompensationField(input, "createdByUserId", "createdByUserId"),
    ),
    restoreGeneration,
    artifactCreatedAt: new Date(createdAtTime),
    cleanupState: "DELETE_FAILED",
    scheduledAt: new Date(scheduledAt.getTime()),
    lastAttemptAt: new Date(scheduledAt.getTime()),
    retryAt: new Date(
      scheduledAt.getTime() +
        retentionDaysToMilliseconds(ARTIFACT_RETRY_INTERVAL_DAYS),
    ),
    completedAt: null,
    failureReason: ARTIFACT_CLEANUP_FAILURE_REASONS.COMPENSATION_DELETE_FAILED,
    auditRecorded: false,
    version: 0,
    createdAt: new Date(scheduledAt.getTime()),
    updatedAt: new Date(scheduledAt.getTime()),
  });
}

function prepareStagingDraft(
  prepared: PreparedArtifactCreate,
  stagedAt: Date,
): ArtifactCleanupRecoveryDraft {
  return Object.freeze({
    projectId: prepared.projectId,
    artifactId: prepared.artifactId,
    artifactKind: prepared.artifactKind,
    contentDigest: prepared.contentDigest,
    byteSize: prepared.byteSize,
    createdByUserId: prepared.createdByUserId ?? UNKNOWN_ARTIFACT_CREATOR,
    restoreGeneration: prepared.restoreGeneration,
    artifactCreatedAt: new Date(prepared.createdAt.getTime()),
    cleanupState: "STAGING",
    scheduledAt: new Date(stagedAt.getTime()),
    lastAttemptAt: null,
    retryAt: null,
    completedAt: null,
    failureReason: null,
    auditRecorded: false,
    version: 0,
    createdAt: new Date(stagedAt.getTime()),
    updatedAt: new Date(stagedAt.getTime()),
  });
}

function prepareCleanupProject(value: ArtifactCleanupListInput): ProjectId {
  try {
    return requireProjectContext(value.projectContext).projectId;
  } catch {
    return failProjectScope("projectContext");
  }
}

function compensationInputFromPrepared(
  prepared: PreparedArtifactCreate,
): ArtifactCreateCompensationInput {
  return Object.freeze({
    projectContext: createProjectContext(prepared.projectId),
    artifactId: prepared.artifactId,
    artifactKind: prepared.artifactKind,
    contentDigest: prepared.contentDigest,
    byteSize: prepared.byteSize,
    createdByUserId: prepared.createdByUserId ?? UNKNOWN_ARTIFACT_CREATOR,
    restoreGeneration: prepared.restoreGeneration,
    createdAt: new Date(prepared.createdAt.getTime()),
  });
}

const CLEANUP_AUDIT_SOURCE = "rollback-compensation" as const;
const CLEANUP_AUDIT_ACTOR_ID = "artifact-cleanup-recovery" as const;
const CLEANUP_DELETION_REASON = "ROLLBACK_COMPENSATION" as const;
const UNKNOWN_ARTIFACT_CREATOR = "UNATTRIBUTED" as const;

function cleanupAuditMetadata(
  record: ArtifactCleanupRecoveryRecord,
  bodyState: ArtifactLifecycleBodyState,
  deletionReason: string | undefined,
  cleanupState: ArtifactCleanupAuditState = requireCleanupAuditState(
    record.cleanupState,
  ),
): ArtifactCleanupAuditMetadata {
  const metadata: Record<string, string | number> = {
    source: CLEANUP_AUDIT_SOURCE,
    cleanupState,
    artifactId: record.artifactId,
    bodyState,
    scheduledAt: record.scheduledAt.toISOString(),
    ...(record.lastAttemptAt === null
      ? {}
      : { lastAttemptAt: record.lastAttemptAt.toISOString() }),
    ...(record.retryAt === null
      ? {}
      : { retryAt: record.retryAt.toISOString() }),
    ...(record.failureReason === null
      ? {}
      : { failureReason: record.failureReason }),
    ...(deletionReason === undefined ? {} : { deletionReason }),
  };
  if (bodyState === "DELETED") {
    metadata.artifactKind = record.artifactKind;
    metadata.byteSize = record.byteSize;
    metadata.contentDigest = record.contentDigest;
    metadata.createdByUserId = record.createdByUserId;
    metadata.createdAt = record.artifactCreatedAt.toISOString();
    if (record.completedAt !== null) {
      metadata.deletedAt = record.completedAt.toISOString();
    }
  }
  return Object.freeze(metadata) as ArtifactCleanupAuditMetadata;
}

function makeCleanupAuditIntent(
  record: ArtifactCleanupRecoveryRecord,
  eventKind: ArtifactLifecycleAuditEventKind,
  bodyState: ArtifactLifecycleBodyState,
  deletionReason?: string,
): ArtifactLifecycleAuditIntent {
  return Object.freeze({
    projectId: record.projectId,
    artifactId: record.artifactId,
    eventKind,
    safeMetadata: cleanupAuditMetadata(record, bodyState, deletionReason),
  });
}

function makeCleanupAuditAppendInput(
  record: ArtifactCleanupRecoveryRecord,
  eventKind: ArtifactLifecycleAuditEventKind,
  bodyState: ArtifactLifecycleBodyState,
  createdAt: Date,
  deletionReason?: string,
  cleanupState?: ArtifactCleanupAuditState,
): AuditEventAppendInput {
  const input: AuditEventAppendInput = {
    auditEventId: randomUUID(),
    projectContext: createProjectContext(record.projectId),
    actorKind: "SYSTEM",
    actorId: CLEANUP_AUDIT_ACTOR_ID,
    subjectKind: "ARTIFACT",
    subjectId: record.artifactId,
    eventKind,
    outcome:
      eventKind === "ARTIFACT_DELETION_FAILED" ? "FAILED" : "ACCEPTED",
    payloadDigest: record.contentDigest,
    safeMetadata: cleanupAuditMetadata(
      record,
      bodyState,
      deletionReason,
      cleanupState,
    ),
    restoreGeneration: record.restoreGeneration,
    createdAt: new Date(createdAt.getTime()),
  };
  return input;
}

function requireCleanupAuditState(
  state: ArtifactCleanupRecoveryState,
): ArtifactCleanupAuditState {
  if (state === "STAGING" || state === "COMMITTED") return failInvariant();
  return state;
}

async function persistCreate(
  transaction: Prisma.TransactionClient,
  prepared: PreparedArtifactCreate,
  volume: ArtifactVolume,
  artifactKey: ArtifactEncryptionKey,
  committedAt: Date,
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
  if (prepared.body === null) {
    await assertNoActiveCleanupRecovery(
      transaction,
      prepared.projectId,
      prepared.artifactId,
    );
  } else {
    await assertStagingOwnership(transaction, prepared);
  }

  if (prepared.body !== null) {
    try {
      await volume.put(
        prepared.artifactId,
        encryptArtifactBody(prepared.body, artifactKey),
      );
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
  const metadata = mapping.toArtifactMetadataRecord(row, prepared.projectId);
  if (prepared.body !== null) {
    await commitStagingOwnershipInTransaction(
      transaction,
      prepared,
      committedAt,
    );
  }
  return metadata;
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

function deletionFailureResult(
  metadata: ArtifactMetadataRecord,
): ArtifactLifecycleResult {
  if (metadata.bodyState === "DELETED") {
    return lifecycleResult(metadata, "DELETED", {
      changed: false,
      eligibleForDeletion: false,
      deletedAt: metadata.deletedAt,
      deletionReason: metadata.deletionReason,
    });
  }
  if (metadata.bodyState !== "DELETE_FAILED") return failInvariant();
  const audit = makeAuditIntent(
    metadata,
    "ARTIFACT_DELETION_FAILED",
    "DELETE_FAILED",
    null,
    metadata.deletionReason,
  );
  return lifecycleResult(metadata, "DELETE_FAILED", {
    changed: true,
    eligibleForDeletion: false,
    retryAt: metadata.retryAt,
    deletionReason: metadata.deletionReason,
    audit,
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

function hasCleanupRecoveryCapability(
  value: unknown,
): value is ArtifactTransactionBoundRepositoryOptions {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    const cleanupClient = Reflect.get(value, "cleanupClient");
    const cleanupAuditAppendPort = Reflect.get(
      value,
      "cleanupAuditAppendPort",
    );
    return (
      typeof cleanupClient === "object" &&
      cleanupClient !== null &&
      typeof Reflect.get(cleanupClient, "$transaction") === "function" &&
      typeof cleanupAuditAppendPort === "object" &&
      cleanupAuditAppendPort !== null &&
      typeof Reflect.get(cleanupAuditAppendPort, "append") === "function"
    );
  } catch {
    return false;
  }
}

function requireCleanupRecoveryCapability(
  value: unknown,
): asserts value is ArtifactTransactionBoundRepositoryOptions {
  if (!hasCleanupRecoveryCapability(value)) return failInvariant();
}

export class ArtifactRepository implements ArtifactRepositoryPort {
  private readonly runInTransaction!: ArtifactTransactionRunner;
  private readonly now!: () => Date;
  private readonly transactionBound!: boolean;
  private readonly cleanupClient: PrismaClient | undefined;
  private readonly cleanupAuditAppendPort: AuditEventAppendPort | undefined;

  constructor(
    client: PrismaClient | Prisma.TransactionClient,
    private readonly options: ArtifactRepositoryOptions,
    transactionRunner?: ArtifactTransactionRunner,
  ) {
    if (transactionRunner !== undefined) {
      requireCleanupRecoveryCapability(options);
    }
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
      if (
        options.cleanupClient !== undefined &&
        typeof options.cleanupClient.$transaction !== "function"
      ) {
        return failInvariant();
      }
      if (
        options.cleanupAuditAppendPort !== undefined &&
        typeof options.cleanupAuditAppendPort.append !== "function"
      ) {
        return failInvariant();
      }
    } catch {
      return failInvariant();
    }
    const candidateClient = client as unknown as {
      $transaction?: unknown;
    };
    this.cleanupClient =
      options.cleanupClient ??
      (typeof candidateClient.$transaction === "function"
        ? (client as PrismaClient)
        : undefined);
    this.transactionBound = transactionRunner !== undefined;
    this.cleanupAuditAppendPort = options.cleanupAuditAppendPort;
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

  private async runInCleanupTransaction<T>(
    operation: ArtifactTransactionOperation<T>,
  ): Promise<T> {
    const client = this.cleanupClient;
    if (client === undefined) return failStore();
    return client.$transaction((transaction: Prisma.TransactionClient) =>
      operation(transaction),
    );
  }

  /**
   * Establish the external body owner in a root transaction before the
   * caller-owned Metadata transaction can write the Volume.  A pre-existing
   * completed owner may be reused only after the committed Metadata row is
   * confirmed absent; active owners remain an Artifact ID fence.
   */
  private async persistStagingOwnership(
    prepared: PreparedArtifactCreate,
    stagedAt: Date,
  ): Promise<ArtifactCleanupRecoveryRecord> {
    const draft = prepareStagingDraft(prepared, stagedAt);
    try {
      return await this.runInCleanupTransaction(async (transaction) => {
        await assertTaskInProject(transaction, prepared.projectId, prepared.taskId);
        if (prepared.executionId !== null) {
          await assertExecutionInProject(
            transaction,
            prepared.projectId,
            prepared.executionId,
            prepared.taskId,
          );
        }
        // A transaction-bound share appends its Audit event after create, but
        // the caller transaction may still own the Project row by the time a
        // root retry or compensation path runs.  The caller transaction
        // repeats this quota check before Volume.put; taking the root Project
        // lock here would deadlock against that outer transaction.
        if (!this.transactionBound) {
          await assertQuotaAvailable(
            transaction,
            prepared.projectId,
            prepared.byteSize,
          );
        }
        await assertNoActiveCleanupRecovery(
          transaction,
          prepared.projectId,
          prepared.artifactId,
        );

        const existing = await readCleanupInTransaction(
          transaction,
          prepared.projectId,
          prepared.artifactId,
        );
        if (existing !== null) {
          requireDurableCleanupRecord(existing);
          const metadata = await readMetadataInTransaction(transaction, {
            projectId: prepared.projectId,
            artifactId: prepared.artifactId,
          });
          if (metadata !== null) return failLifecycle("artifactId");
          if (
            existing.cleanupState !== "COMMITTED" &&
            existing.cleanupState !== "COMPLETED"
          ) {
            return failInvariant();
          }
          const staged = await updateCleanupInTransaction(
            transaction,
            prepared.projectId,
            prepared.artifactId,
            {
              artifactKind: draft.artifactKind,
              contentDigest: draft.contentDigest,
              byteSize: BigInt(draft.byteSize),
              createdByUserId: draft.createdByUserId,
              restoreGeneration: BigInt(draft.restoreGeneration),
              artifactCreatedAt: new Date(draft.artifactCreatedAt.getTime()),
              cleanupState: "STAGING",
              scheduledAt: new Date(draft.scheduledAt.getTime()),
              lastAttemptAt: null,
              retryAt: null,
              completedAt: null,
              failureReason: null,
              auditRecorded: false,
              updatedAt: new Date(draft.updatedAt.getTime()),
              version: { increment: 1 },
            },
          );
          requireDurableCleanupRecord(staged);
          return staged;
        }

        let row: ArtifactCleanupRecoveryRow;
        try {
          row = await transaction.artifactCleanupRecovery.create({
            data: mapping.toCleanupRecoveryCreateData(draft),
            select: ARTIFACT_CLEANUP_RECOVERY_SELECT,
          });
        } catch {
          return failStore();
        }
        const staged = mapping.toArtifactCleanupRecoveryRecord(
          row,
          prepared.projectId,
        );
        requireDurableCleanupRecord(staged);
        return staged;
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  /**
   * Verify the cleanup owner still has no committed Artifact Metadata.  This
   * check deliberately runs through the root cleanup client so it is also
   * durable for repositories bound to a caller-owned transaction.
   */
  private async hasCommittedArtifactMetadata(
    projectId: ProjectId,
    artifactId: ArtifactId,
  ): Promise<boolean> {
    try {
      return await this.runInCleanupTransaction(async (transaction) => {
        await lockProjectRow(transaction, projectId);
        await lockCleanupRow(transaction, projectId, artifactId);
        const metadata = await readMetadataInTransaction(transaction, {
          projectId,
          artifactId,
        });
        return metadata !== null;
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  /** Mark a staged owner as committed when recovery finds its Metadata. */
  private async markStagingCommitted(
    projectId: ProjectId,
    artifactId: ArtifactId,
    now: Date,
  ): Promise<ArtifactCleanupRecoveryRecord | null> {
    try {
      return await this.runInCleanupTransaction(async (transaction) => {
        await lockProjectRow(transaction, projectId);
        await lockCleanupRow(transaction, projectId, artifactId);
        const current = await readCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
        );
        if (current === null) return null;
        requireDurableCleanupRecord(current);
        if (current.cleanupState === "COMMITTED") return current;
        if (current.cleanupState !== "STAGING") return failInvariant();

        const metadata = await readMetadataInTransaction(transaction, {
          projectId,
          artifactId,
        });
        if (metadata === null) return null;
        requireDurableLifecycleMetadata(metadata);
        const committed = await updateCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
          {
            cleanupState: "COMMITTED",
            lastAttemptAt: null,
            retryAt: null,
            completedAt: new Date(now.getTime()),
            failureReason: null,
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableCleanupRecord(committed);
        return committed;
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  /**
   * Turn an abandoned staged owner into a normal cleanup attempt only after
   * the same locked transaction confirms that committed Metadata is absent.
   */
  private async transitionStagingToPending(
    projectId: ProjectId,
    artifactId: ArtifactId,
    now: Date,
  ): Promise<ArtifactCleanupRecoveryRecord | null> {
    try {
      return await this.runInCleanupTransaction(async (transaction) => {
        await lockProjectRow(transaction, projectId);
        await lockCleanupRow(transaction, projectId, artifactId);
        const current = await readCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
        );
        if (current === null) return null;
        requireDurableCleanupRecord(current);
        if (current.cleanupState !== "STAGING") return current;

        const metadata = await readMetadataInTransaction(transaction, {
          projectId,
          artifactId,
        });
        if (metadata !== null) {
          requireDurableLifecycleMetadata(metadata);
          const committed = await updateCleanupInTransaction(
            transaction,
            projectId,
            artifactId,
            {
              cleanupState: "COMMITTED",
              lastAttemptAt: null,
              retryAt: null,
              completedAt: new Date(now.getTime()),
              failureReason: null,
              updatedAt: new Date(now.getTime()),
              version: { increment: 1 },
            },
          );
          requireDurableCleanupRecord(committed);
          return committed;
        }

        const pending = await updateCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
          {
            cleanupState: "PENDING",
            lastAttemptAt: new Date(now.getTime()),
            retryAt: new Date(now.getTime()),
            completedAt: null,
            failureReason: null,
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableCleanupRecord(pending);
        return pending;
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  /** Retire a staged owner after compensation positively confirms no body. */
  private async completeStagingOwnership(
    projectId: ProjectId,
    artifactId: ArtifactId,
    completedAt: Date,
  ): Promise<void> {
    try {
      await this.runInCleanupTransaction(async (transaction) => {
        if (this.transactionBound) {
          // create() can catch a Volume/Metadata failure before the caller
          // transaction has unwound.  Do not wait on its Project or cleanup
          // locks; the durable STAGING row remains for restart recovery.
          if (!(await tryLockProjectRow(transaction, projectId))) return;
          if (!(await tryLockCleanupRow(transaction, projectId, artifactId))) {
            return;
          }
        } else {
          await lockProjectRow(transaction, projectId);
          await lockCleanupRow(transaction, projectId, artifactId);
        }
        const current = await readCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
        );
        if (current === null) return;
        requireDurableCleanupRecord(current);
        if (
          current.cleanupState === "COMMITTED" ||
          current.cleanupState === "COMPLETED" ||
          current.cleanupState === "DELETE_FAILED" ||
          current.cleanupState === "PENDING"
        ) {
          return;
        }
        const completed = await updateCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
          {
            cleanupState: "COMPLETED",
            lastAttemptAt: null,
            retryAt: null,
            completedAt: new Date(completedAt.getTime()),
            failureReason: null,
            updatedAt: new Date(completedAt.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableCleanupRecord(completed);
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  private async markDeletionFailed(
    projectId: ProjectId,
    artifactId: ArtifactId,
    now: Date,
  ): Promise<ArtifactMetadataRecord> {
    try {
      return await this.runInTransaction(async (transaction) => {
        await lockArtifactRow(transaction, projectId, artifactId);
        const metadata = await readMetadataInTransaction(transaction, {
          projectId,
          artifactId,
        });
        if (metadata === null) return failInvariant();
        requireDurableLifecycleMetadata(metadata);
        if (metadata.bodyState === "DELETED") return metadata;
        if (
          metadata.bodyState !== "PENDING_DELETION" &&
          metadata.bodyState !== "DELETE_FAILED"
        ) {
          return failInvariant();
        }
        if (metadata.deletionReason === null) return failInvariant();
        const failed = await updateMetadataInTransaction(
          transaction,
          projectId,
          artifactId,
          {
            bodyState: "DELETE_FAILED",
            lastAttemptAt: new Date(now.getTime()),
            retryAt: new Date(
              now.getTime() +
                retentionDaysToMilliseconds(ARTIFACT_RETRY_INTERVAL_DAYS),
            ),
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
  }

  private async persistCleanupDraft(
    draft: ArtifactCleanupRecoveryDraft,
  ): Promise<ArtifactCleanupRecoveryRecord | null> {
    try {
      return await this.runInCleanupTransaction(async (transaction) => {
        if (this.transactionBound) {
          // A transaction-bound create may still be holding the Project lock
          // while its Volume compensation is being attempted.  Leaving
          // STAGING in place is safe and lets restart recovery retry the
          // cleanup.  Once the Project is available, the cleanup row can be
          // absent (an uncertain body must be given a new durable owner).
          if (!(await tryLockProjectRow(transaction, draft.projectId))) {
            return null;
          }
        } else {
          await lockProjectRow(transaction, draft.projectId);
        }
        await lockCleanupRow(transaction, draft.projectId, draft.artifactId);
        const existing = await readCleanupInTransaction(
          transaction,
          draft.projectId,
          draft.artifactId,
        );
        if (existing !== null) {
          requireDurableCleanupRecord(existing);
          if (existing.cleanupState === "COMPLETED") return existing;
          const refreshed = await updateCleanupInTransaction(
            transaction,
            draft.projectId,
            draft.artifactId,
            {
              cleanupState: "DELETE_FAILED",
              lastAttemptAt: new Date(draft.lastAttemptAt?.getTime() ?? draft.scheduledAt.getTime()),
              retryAt: new Date(draft.retryAt?.getTime() ?? draft.scheduledAt.getTime()),
              completedAt: null,
              failureReason: draft.failureReason,
              updatedAt: new Date(draft.updatedAt.getTime()),
              version: { increment: 1 },
            },
          );
          requireDurableCleanupRecord(refreshed);
          return refreshed;
        }

        let row: ArtifactCleanupRecoveryRow;
        try {
          row = await transaction.artifactCleanupRecovery.create({
            data: mapping.toCleanupRecoveryCreateData(draft),
            select: ARTIFACT_CLEANUP_RECOVERY_SELECT,
          });
        } catch {
          return failStore();
        }
        const created = mapping.toArtifactCleanupRecoveryRecord(
          row,
          draft.projectId,
        );
        requireDurableCleanupRecord(created);
        return created;
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  private async recordInitialCleanupAudit(
    projectId: ProjectId,
    artifactId: ArtifactId,
  ): Promise<void> {
    const auditPort = this.cleanupAuditAppendPort;
    if (auditPort === undefined) return;
    try {
      await this.runInCleanupTransaction(async (transaction) => {
        if (this.transactionBound) {
          // The failed outer transaction may still own these rows.  Audit is
          // retriable from the durable cleanup record, so skip this attempt
          // instead of waiting or creating a partial append.
          if (!(await tryLockProjectRow(transaction, projectId))) return;
          if (!(await tryLockCleanupRow(transaction, projectId, artifactId))) {
            return;
          }
        } else {
          await lockProjectRow(transaction, projectId);
          await lockCleanupRow(transaction, projectId, artifactId);
        }
        const record = await readCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
        );
        if (record === null) return failInvariant();
        requireDurableCleanupRecord(record);
        if (record.auditRecorded) return;

        const plannedInput = makeCleanupAuditAppendInput(
          record,
          "ARTIFACT_DELETION_PLANNED",
          "PENDING_DELETION",
          record.scheduledAt,
          record.failureReason ?? undefined,
          "PENDING",
        );
        const failedInput = makeCleanupAuditAppendInput(
          record,
          "ARTIFACT_DELETION_FAILED",
          "DELETE_FAILED",
          record.scheduledAt,
          record.failureReason ?? undefined,
        );
        try {
          await auditPort.append(transaction, plannedInput);
          await auditPort.append(transaction, failedInput);
        } catch {
          return failStore();
        }
        const recorded = await updateCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
          {
            auditRecorded: true,
            updatedAt: new Date(record.scheduledAt.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableCleanupRecord(recorded);
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  private async scheduleCleanup(
    input: ArtifactCreateCompensationInput,
    scheduledAt: Date,
  ): Promise<never> {
    const draft = prepareCleanupDraft(input, scheduledAt);
    const persisted = await this.persistCleanupDraft(draft);
    if (persisted === null) return failStore();
    await this.recordInitialCleanupAudit(draft.projectId, draft.artifactId);
    return failStore();
  }

  /**
   * Recheck durable ownership before a caller-transaction compensation can
   * touch the external Volume.  Only an owner that is still STAGING, with no
   * committed Metadata, proves the ordinary rollback case.  Every other
   * result preserves the body; an absent owner is recorded as a new durable
   * cleanup record instead of being deleted on an uncertain result.
   */
  private async reconcileCompensation(
    projectId: ProjectId,
    artifactId: ArtifactId,
    now: Date,
  ): Promise<ArtifactCompensationReconciliation> {
    try {
      return await this.runInCleanupTransaction(async (transaction) => {
        if (this.transactionBound) {
          // Internal create failures can reach compensation while the caller
          // transaction still owns Project.  Do not wait on that lock or
          // infer rollback from a promise rejection alone.
          if (!(await tryLockProjectRow(transaction, projectId))) {
            return { kind: "PRESERVE" };
          }
        } else {
          await lockProjectRow(transaction, projectId);
        }
        await lockCleanupRow(transaction, projectId, artifactId);

        const ownership = await readCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
        );
        if (ownership !== null) requireDurableCleanupRecord(ownership);

        const metadata = await readMetadataInTransaction(transaction, {
          projectId,
          artifactId,
        });
        if (metadata !== null) {
          requireDurableLifecycleMetadata(metadata);
          if (ownership?.cleanupState === "STAGING") {
            const committed = await updateCleanupInTransaction(
              transaction,
              projectId,
              artifactId,
              {
                cleanupState: "COMMITTED",
                lastAttemptAt: null,
                retryAt: null,
                completedAt: new Date(now.getTime()),
                failureReason: null,
                updatedAt: new Date(now.getTime()),
                version: { increment: 1 },
              },
            );
            requireDurableCleanupRecord(committed);
          }
          return { kind: "PRESERVE" };
        }

        if (ownership === null) return { kind: "SCHEDULE" };
        if (ownership.cleanupState === "STAGING") {
          return { kind: "DELETE" };
        }
        return { kind: "PRESERVE" };
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  private async markCleanupFailed(
    projectId: ProjectId,
    artifactId: ArtifactId,
    now: Date,
    failureReason: string =
      ARTIFACT_CLEANUP_FAILURE_REASONS.VOLUME_DELETE_FAILED,
  ): Promise<ArtifactCleanupRecoveryRecord> {
    try {
      return await this.runInCleanupTransaction(async (transaction) => {
        await lockProjectRow(transaction, projectId);
        await lockCleanupRow(transaction, projectId, artifactId);
        const record = await readCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
        );
        if (record === null) return failInvariant();
        requireDurableCleanupRecord(record);
        if (record.cleanupState === "COMPLETED") return record;
        if (record.cleanupState !== "PENDING") return failInvariant();
        const failed = await updateCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
          {
            cleanupState: "DELETE_FAILED",
            lastAttemptAt: new Date(now.getTime()),
            retryAt: new Date(
              now.getTime() +
                retentionDaysToMilliseconds(ARTIFACT_RETRY_INTERVAL_DAYS),
            ),
            completedAt: null,
            failureReason,
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableCleanupRecord(failed);
        let durableFailed = failed;
        if (this.cleanupAuditAppendPort !== undefined) {
          try {
            if (!failed.auditRecorded) {
              await this.cleanupAuditAppendPort.append(
                transaction,
                makeCleanupAuditAppendInput(
                  failed,
                  "ARTIFACT_DELETION_PLANNED",
                  "PENDING_DELETION",
                  now,
                  failed.failureReason ?? undefined,
                  "PENDING",
                ),
              );
            }
            await this.cleanupAuditAppendPort.append(
              transaction,
              makeCleanupAuditAppendInput(
                failed,
                "ARTIFACT_DELETION_FAILED",
                "DELETE_FAILED",
                now,
                failed.failureReason ?? undefined,
              ),
            );
            if (!failed.auditRecorded) {
              durableFailed = await updateCleanupInTransaction(
                transaction,
                projectId,
                artifactId,
                {
                  auditRecorded: true,
                  updatedAt: new Date(now.getTime()),
                  version: { increment: 1 },
                },
              );
              requireDurableCleanupRecord(durableFailed);
            }
          } catch {
            return failStore();
          }
        }
        return durableFailed;
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  private async finalizeCleanup(
    projectId: ProjectId,
    artifactId: ArtifactId,
    now: Date,
  ): Promise<{ record: ArtifactCleanupRecoveryRecord; changed: boolean }> {
    let changed = true;
    try {
      const record = await this.runInCleanupTransaction(async (transaction) => {
        await lockProjectRow(transaction, projectId);
        await lockCleanupRow(transaction, projectId, artifactId);
        const current = await readCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
        );
        if (current === null) return failInvariant();
        requireDurableCleanupRecord(current);
        if (current.cleanupState === "COMPLETED") {
          changed = false;
          return current;
        }
        if (current.cleanupState !== "PENDING") return failInvariant();
        const completed = await updateCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
          {
            cleanupState: "COMPLETED",
            retryAt: null,
            completedAt: new Date(now.getTime()),
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableCleanupRecord(completed);
        if (this.cleanupAuditAppendPort !== undefined) {
          try {
            await this.cleanupAuditAppendPort.append(
              transaction,
              makeCleanupAuditAppendInput(
                completed,
                "ARTIFACT_DELETION_SUCCEEDED",
                "DELETED",
                now,
                CLEANUP_DELETION_REASON,
              ),
            );
          } catch {
            return failStore();
          }
        }
        return completed;
      });
      return { record, changed };
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  private async transitionCleanupToPending(
    projectId: ProjectId,
    artifactId: ArtifactId,
    now: Date,
  ): Promise<{
    record: ArtifactCleanupRecoveryRecord;
    audit: ArtifactLifecycleAuditIntent | null;
  } | null> {
    try {
      return await this.runInCleanupTransaction(async (transaction) => {
        await lockProjectRow(transaction, projectId);
        await lockCleanupRow(transaction, projectId, artifactId);
        const current = await readCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
        );
        if (current === null) return null;
        requireDurableCleanupRecord(current);
        if (
          current.cleanupState === "STAGING" ||
          current.cleanupState === "COMMITTED" ||
          current.cleanupState === "COMPLETED"
        ) {
          return { record: current, audit: null };
        }
        if (current.retryAt === null || now.getTime() < current.retryAt.getTime()) {
          return failRetry();
        }
        const pending = await updateCleanupInTransaction(
          transaction,
          projectId,
          artifactId,
          {
            cleanupState: "PENDING",
            lastAttemptAt: new Date(now.getTime()),
            retryAt: new Date(now.getTime()),
            completedAt: null,
            updatedAt: new Date(now.getTime()),
            version: { increment: 1 },
          },
        );
        requireDurableCleanupRecord(pending);
        let audit: ArtifactLifecycleAuditIntent | null = null;
        if (this.cleanupAuditAppendPort !== undefined) {
          if (!pending.auditRecorded) {
            try {
              await this.cleanupAuditAppendPort.append(
                transaction,
                makeCleanupAuditAppendInput(
                  pending,
                  "ARTIFACT_DELETION_PLANNED",
                  "PENDING_DELETION",
                  now,
                  pending.failureReason ?? undefined,
                ),
              );
              await this.cleanupAuditAppendPort.append(
                transaction,
                makeCleanupAuditAppendInput(
                  pending,
                  "ARTIFACT_DELETION_FAILED",
                  "DELETE_FAILED",
                  now,
                  pending.failureReason ?? undefined,
                ),
              );
              await updateCleanupInTransaction(
                transaction,
                projectId,
                artifactId,
                {
                  auditRecorded: true,
                  updatedAt: new Date(now.getTime()),
                  version: { increment: 1 },
                },
              );
            } catch {
              return failStore();
            }
          }
          try {
            await this.cleanupAuditAppendPort.append(
              transaction,
              makeCleanupAuditAppendInput(
                pending,
                "ARTIFACT_DELETION_RETRIED",
                "PENDING_DELETION",
                now,
                pending.failureReason ?? undefined,
              ),
            );
          } catch {
            return failStore();
          }
          audit = makeCleanupAuditIntent(
            pending,
            "ARTIFACT_DELETION_RETRIED",
            "PENDING_DELETION",
            pending.failureReason ?? undefined,
          );
        }
        return { record: pending, audit };
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }
  }

  async create(input: ArtifactCreateInput): Promise<ArtifactRecord> {
    const prepared = inputParser.prepareCreateInput(input);
    assertPreparedSize(prepared);
    const now = readRepositoryClock(this.now);
    let stagingCreated = false;
    try {
      if (prepared.body !== null) {
        await this.persistStagingOwnership(prepared, now);
        stagingCreated = true;
      }
      const metadata = await this.runInTransaction((transaction) =>
        persistCreate(
          transaction,
          prepared,
          this.options.volume,
          this.options.artifactKey,
          now,
        ),
      );
      return Object.freeze({ metadata, body: cloneBody(prepared.body) });
    } catch (error: unknown) {
      if (stagingCreated) {
        try {
          await this.compensateCreate(
            compensationInputFromPrepared(prepared),
          );
        } catch (compensationError: unknown) {
          return rethrowKnown(compensationError);
        }
      }
      return rethrowKnown(error);
    }
  }

  /**
   * Remove a body whose surrounding caller-owned transaction did not commit.
   * Committed ArtifactMetadata is never recreated here.  If the external
   * delete is not confirmed, the root cleanup transaction records recovery
   * ownership separately from normal ArtifactMetadata.
   */
  async compensateCreate(
    input: ArtifactCreateCompensationInput,
  ): Promise<void> {
    const now = readRepositoryClock(this.now);
    const draft = prepareCleanupDraft(input, now);

    const reconciliation = await this.reconcileCompensation(
      draft.projectId,
      draft.artifactId,
      now,
    );
    if (reconciliation.kind === "PRESERVE") return;
    if (reconciliation.kind === "SCHEDULE") {
      return this.scheduleCleanup(input, now);
    }

    try {
      await this.options.volume.delete(draft.artifactId);
      if (await this.options.volume.read(draft.artifactId) === null) {
        await this.completeStagingOwnership(
          draft.projectId,
          draft.artifactId,
          now,
        );
        return;
      }
    } catch {
      // The draft is already validated; every failure here is a Volume
      // boundary failure and must retain durable cleanup ownership.
    }
    return this.scheduleCleanup(input, now);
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

    let cancelCandidate: ArtifactMetadataRecord | null;
    try {
      cancelCandidate = await this.runInTransaction(async (transaction) => {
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
        return metadata;
      });
    } catch (error: unknown) {
      return rethrowKnown(error);
    }

    if (cancelCandidate === null) return null;

    let bodyExists: boolean;
    try {
      bodyExists = (await this.options.volume.read(cancelCandidate.artifactId)) !== null;
    } catch {
      return failStore();
    }
    if (!bodyExists) return failLifecycle("lifecycleState");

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
      const failed = await this.markDeletionFailed(
        prepared.projectId,
        prepared.artifactId,
        now,
      );
      return deletionFailureResult(failed);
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

    let encrypted: ArtifactEncryptedBody | null;
    try {
      encrypted = await this.options.volume.read(attemptMetadata.artifactId);
    } catch {
      const failed = await this.markDeletionFailed(
        prepared.projectId,
        prepared.artifactId,
        now,
      );
      return deletionFailureResult(failed);
    }

    if (encrypted !== null) {
      try {
        await this.options.volume.delete(attemptMetadata.artifactId);
      } catch {
        const failed = await this.markDeletionFailed(
          prepared.projectId,
          prepared.artifactId,
          now,
        );
        return deletionFailureResult(failed);
      }

      try {
        if (await this.options.volume.read(attemptMetadata.artifactId) !== null) {
          const failed = await this.markDeletionFailed(
            prepared.projectId,
            prepared.artifactId,
            now,
          );
          return deletionFailureResult(failed);
        }
      } catch {
        const failed = await this.markDeletionFailed(
          prepared.projectId,
          prepared.artifactId,
          now,
        );
        return deletionFailureResult(failed);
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

  async listCleanup(
    input: ArtifactCleanupListInput,
  ): Promise<readonly ArtifactCleanupRecoveryRecord[]> {
    const projectId = prepareCleanupProject(input);
    const client = this.cleanupClient;
    if (client === undefined) return failStore();

    let rows: ArtifactCleanupRecoveryRow[];
    try {
      rows = await client.artifactCleanupRecovery.findMany({
        where: {
          projectId,
          cleanupState: { in: ["STAGING", "DELETE_FAILED", "PENDING"] },
        },
        orderBy: [{ retryAt: "asc" }, { artifactId: "asc" }],
        select: ARTIFACT_CLEANUP_RECOVERY_SELECT,
      });
    } catch {
      return failStore();
    }

    return Object.freeze(
      rows.map((row) => {
        const record = mapping.toArtifactCleanupRecoveryRecord(
          row,
          projectId,
        );
        requireDurableCleanupRecord(record);
        if (
          record.cleanupState === "COMMITTED" ||
          record.cleanupState === "COMPLETED"
        ) {
          return failInvariant();
        }
        return record;
      }),
    );
  }

  async retryCleanup(
    input: ArtifactCleanupRetryInput,
  ): Promise<ArtifactCleanupResult | null> {
    const prepared = inputParser.prepareReadInput({
      projectContext: input.projectContext,
      artifactId: input.artifactId,
    });
    const now = readRepositoryClock(this.now);
    let transitioned = await this.transitionCleanupToPending(
      prepared.projectId,
      prepared.artifactId,
      now,
    );
    if (transitioned === null) return null;
    if (
      transitioned.record.cleanupState === "COMMITTED" ||
      transitioned.record.cleanupState === "COMPLETED"
    ) {
      return Object.freeze({
        record: transitioned.record,
        cleanupState: transitioned.record.cleanupState,
        changed: false,
        audit: null,
      });
    }

    if (transitioned.record.cleanupState === "STAGING") {
      const committed = await this.markStagingCommitted(
        prepared.projectId,
        prepared.artifactId,
        now,
      );
      if (committed !== null) {
        return Object.freeze({
          record: committed,
          cleanupState: committed.cleanupState,
          changed: true,
          audit: null,
        });
      }
      const pending = await this.transitionStagingToPending(
        prepared.projectId,
        prepared.artifactId,
        now,
      );
      if (pending === null) return null;
      if (pending.cleanupState === "COMMITTED") {
        return Object.freeze({
          record: pending,
          cleanupState: pending.cleanupState,
          changed: true,
          audit: null,
        });
      }
      if (pending.cleanupState !== "PENDING") return failInvariant();
      transitioned = { record: pending, audit: null };
    }

    let bodyExists: boolean;
    try {
      bodyExists =
        (await this.options.volume.read(transitioned.record.artifactId)) !==
        null;
    } catch {
      const failed = await this.markCleanupFailed(
        prepared.projectId,
        prepared.artifactId,
        now,
      );
      if (failed.cleanupState === "COMPLETED") {
        return Object.freeze({
          record: failed,
          cleanupState: failed.cleanupState,
          changed: false,
          audit: null,
        });
      }
      return Object.freeze({
        record: failed,
        cleanupState: failed.cleanupState,
        changed: true,
        audit: makeCleanupAuditIntent(
          failed,
          "ARTIFACT_DELETION_FAILED",
          "DELETE_FAILED",
          failed.failureReason ?? undefined,
        ),
      });
    }

    const committedMetadataPresent =
      await this.hasCommittedArtifactMetadata(
        prepared.projectId,
        prepared.artifactId,
      );
    if (committedMetadataPresent) {
      const failed = await this.markCleanupFailed(
        prepared.projectId,
        prepared.artifactId,
        now,
        ARTIFACT_CLEANUP_FAILURE_REASONS.COMMITTED_ARTIFACT_METADATA_PRESENT,
      );
      if (failed.cleanupState === "COMPLETED") {
        return Object.freeze({
          record: failed,
          cleanupState: failed.cleanupState,
          changed: false,
          audit: null,
        });
      }
      return Object.freeze({
        record: failed,
        cleanupState: failed.cleanupState,
        changed: true,
        audit: makeCleanupAuditIntent(
          failed,
          "ARTIFACT_DELETION_FAILED",
          "DELETE_FAILED",
          failed.failureReason ?? undefined,
        ),
      });
    }

    if (bodyExists) {
      try {
        await this.options.volume.delete(transitioned.record.artifactId);
        if (
          (await this.options.volume.read(transitioned.record.artifactId)) !==
          null
        ) {
          throw new Error("artifact body remains after cleanup");
        }
      } catch {
        const failed = await this.markCleanupFailed(
          prepared.projectId,
          prepared.artifactId,
          now,
        );
        if (failed.cleanupState === "COMPLETED") {
          return Object.freeze({
            record: failed,
            cleanupState: failed.cleanupState,
            changed: false,
            audit: null,
          });
        }
        return Object.freeze({
          record: failed,
          cleanupState: failed.cleanupState,
          changed: true,
          audit: makeCleanupAuditIntent(
            failed,
            "ARTIFACT_DELETION_FAILED",
            "DELETE_FAILED",
            failed.failureReason ?? undefined,
          ),
        });
      }
    }

    const finalized = await this.finalizeCleanup(
      prepared.projectId,
      prepared.artifactId,
      now,
    );
    return Object.freeze({
      record: finalized.record,
      cleanupState: finalized.record.cleanupState,
      changed: finalized.changed,
      audit:
        finalized.changed && this.cleanupAuditAppendPort !== undefined
          ? makeCleanupAuditIntent(
              finalized.record,
              "ARTIFACT_DELETION_SUCCEEDED",
              "DELETED",
              CLEANUP_DELETION_REASON,
            )
          : null,
    });
  }

  async recoverPendingCleanup(
    input: ArtifactCleanupListInput,
  ): Promise<readonly ArtifactCleanupResult[]> {
    prepareCleanupProject(input);
    const now = readRepositoryClock(this.now);
    const records = await this.listCleanup(input);
    const results: ArtifactCleanupResult[] = [];
    for (const record of records) {
      if (
        record.cleanupState !== "STAGING" &&
        (record.retryAt === null || record.retryAt.getTime() > now.getTime())
      ) {
        continue;
      }
      const result = await this.retryCleanup({
        projectContext: input.projectContext,
        artifactId: record.artifactId,
      });
      if (result !== null) results.push(result);
    }
    return Object.freeze(results);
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
  options: ArtifactTransactionBoundRepositoryOptions,
): ArtifactRepository {
  requireCleanupRecoveryCapability(options);
  const runInTransaction: ArtifactTransactionRunner = async <T>(
    operation: ArtifactTransactionOperation<T>,
  ): Promise<T> => operation(transaction);
  return new ArtifactRepository(transaction, options, runInTransaction);
}
