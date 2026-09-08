import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

import type { Prisma } from "@prisma/client";

import {
  parseArtifactId,
  parseExecutionId,
  parsePayloadDigest,
  parseProjectId,
  parseRestoreGeneration,
  parseTaskId,
  type ArtifactId,
  type ExecutionId,
  type PayloadDigest,
  type ProjectId,
  type RestoreGeneration,
  type TaskId,
} from "@/src/shared/contracts.js";
import { requireProjectContext } from "@/src/control-server/persistence/project-context.js";

export const BACKUP_GENERATION_STATUSES = [
  "INCOMPLETE",
  "FAILED",
  "SUCCEEDED",
] as const;
export type BackupGenerationStatus =
  (typeof BACKUP_GENERATION_STATUSES)[number];

export const BACKUP_ARTIFACT_BODY_STATES = [
  "NOT_STORED",
  "ATTACHED",
  "PENDING_DELETION",
  "DELETE_FAILED",
  "DELETED",
] as const;
export type BackupArtifactBodyState =
  (typeof BACKUP_ARTIFACT_BODY_STATES)[number];

export const BACKUP_VERIFICATION_RESULTS = ["FAILED", "PASSED"] as const;
export type BackupVerificationResult =
  (typeof BACKUP_VERIFICATION_RESULTS)[number];

export const BACKUP_EXTERNAL_WRITE_STATUSES = [
  "NOT_APPROVED",
  "APPROVED",
] as const;
export type BackupExternalWriteStatus =
  (typeof BACKUP_EXTERNAL_WRITE_STATUSES)[number];

export const BACKUP_EXTERNAL_DATA_SCOPE =
  "DB_SNAPSHOT_ARTIFACT_MANIFEST_CHECKSUM_AND_DELETION_RECORDS" as const;

/** B-07's approved destination is metadata only; no client or bucket is kept. */
export const BACKUP_DESTINATION = Object.freeze({
  provider: "AMAZON_S3",
  storageClass: "STANDARD",
  location: "Asia Pacific (Tokyo)",
  region: "ap-northeast-1",
  publicAccess: false,
  storagePriceScopeTb: 50,
  storagePriceUsdPerGbMonth: 0.025,
  writeRequestPriceUsdPerThousand: 0.0047,
  readRequestPriceUsdPerTenThousand: 0.0037,
} as const);

export type BackupDestinationMetadata = typeof BACKUP_DESTINATION;

export const BACKUP_ENCRYPTION_ALGORITHM = "AES-256-GCM" as const;
export const BACKUP_ENCRYPTION_KEY_BYTES = 32;
export const BACKUP_ENCRYPTION_IV_BYTES = 12;
export const BACKUP_ENCRYPTION_TAG_BYTES = 16;

export const BACKUP_GENERATION_INPUT_INVALID_CODE =
  "BACKUP_GENERATION_INPUT_INVALID" as const;
export const BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION_CODE =
  "BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION" as const;
export const BACKUP_GENERATION_INVARIANT_VIOLATION_CODE =
  "BACKUP_GENERATION_INVARIANT_VIOLATION" as const;
export const BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE =
  "BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED" as const;
export const BACKUP_GENERATION_ENCRYPTION_KEY_INVALID_CODE =
  "BACKUP_GENERATION_ENCRYPTION_KEY_INVALID" as const;
export const BACKUP_GENERATION_ENCRYPTION_KEY_NOT_SEPARATE_CODE =
  "BACKUP_GENERATION_ENCRYPTION_KEY_NOT_SEPARATE" as const;
export const BACKUP_GENERATION_NOT_RESTORABLE_CODE =
  "BACKUP_GENERATION_NOT_RESTORABLE" as const;

export type BackupGenerationErrorCode =
  | typeof BACKUP_GENERATION_INPUT_INVALID_CODE
  | typeof BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION_CODE
  | typeof BACKUP_GENERATION_INVARIANT_VIOLATION_CODE
  | typeof BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE
  | typeof BACKUP_GENERATION_ENCRYPTION_KEY_INVALID_CODE
  | typeof BACKUP_GENERATION_ENCRYPTION_KEY_NOT_SEPARATE_CODE
  | typeof BACKUP_GENERATION_NOT_RESTORABLE_CODE;

export type BackupGenerationField =
  | "projectContext"
  | "backupGenerationId"
  | "restoreGeneration"
  | "consistencyPoint"
  | "targetVersion"
  | "capturedAt"
  | "dbSnapshot"
  | "artifacts"
  | "snapshotId"
  | "checksum"
  | "version"
  | "artifactId"
  | "artifactKind"
  | "contentDigest"
  | "byteSize"
  | "bodyState"
  | "projectId"
  | "taskId"
  | "executionId"
  | "deletedAt"
  | "deletionReason"
  | "approval"
  | "destination";

const ERROR_MESSAGES: Readonly<
  Record<
    Exclude<
      BackupGenerationErrorCode,
      | typeof BACKUP_GENERATION_INPUT_INVALID_CODE
      | typeof BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE
      | typeof BACKUP_GENERATION_ENCRYPTION_KEY_INVALID_CODE
      | typeof BACKUP_GENERATION_ENCRYPTION_KEY_NOT_SEPARATE_CODE
      | typeof BACKUP_GENERATION_NOT_RESTORABLE_CODE
    >,
    string
  >
> = {
  [BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION_CODE]:
    "Backup generation project scope rejected.",
  [BACKUP_GENERATION_INVARIANT_VIOLATION_CODE]:
    "Backup generation persistence invariant violated.",
};

export class BackupGenerationError extends Error {
  constructor(
    readonly code: BackupGenerationErrorCode,
    readonly field?: BackupGenerationField,
  ) {
    const message =
      code === BACKUP_GENERATION_INPUT_INVALID_CODE
        ? field === undefined
          ? "Invalid backup generation input."
          : `Invalid backup generation input field: ${field}`
        : code === BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE
          ? "External backup write is not approved."
          : code === BACKUP_GENERATION_ENCRYPTION_KEY_INVALID_CODE
            ? "Backup encryption key is invalid."
            : code === BACKUP_GENERATION_ENCRYPTION_KEY_NOT_SEPARATE_CODE
              ? "Backup encryption keys must be separate."
              : code === BACKUP_GENERATION_NOT_RESTORABLE_CODE
                ? "Backup generation is not a restorable candidate."
                : ERROR_MESSAGES[
                    code as Exclude<
                      BackupGenerationErrorCode,
                      | typeof BACKUP_GENERATION_INPUT_INVALID_CODE
                      | typeof BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE
                      | typeof BACKUP_GENERATION_ENCRYPTION_KEY_INVALID_CODE
                      | typeof BACKUP_GENERATION_ENCRYPTION_KEY_NOT_SEPARATE_CODE
                      | typeof BACKUP_GENERATION_NOT_RESTORABLE_CODE
                    >
                  ];
    super(message);
    this.name = "BackupGenerationError";
  }
}

export type DbSnapshotInput = Readonly<{
  snapshotId: unknown;
  checksum: unknown;
  version: unknown;
  consistencyPoint?: unknown;
  complete?: unknown;
  projectId?: unknown;
}>;

export type BackupArtifactInput = Readonly<{
  artifactId: unknown;
  artifactKind?: unknown;
  contentDigest?: unknown;
  byteSize?: unknown;
  bodyState: unknown;
  version?: unknown;
  createdAt?: unknown;
  deletedAt?: unknown;
  deletionReason?: unknown;
  projectId?: unknown;
  taskId?: unknown;
  executionId?: unknown;
  restoreGeneration?: unknown;
  consistencyPoint?: unknown;
  targetVersion?: unknown;
}>;

export type BackupGenerationInput = Readonly<{
  projectContext: unknown;
  backupGenerationId: unknown;
  restoreGeneration: unknown;
  consistencyPoint: unknown;
  targetVersion: unknown;
  capturedAt: unknown;
  dbSnapshot?: unknown;
  artifacts?: unknown;
}>;

export type BackupArtifactManifestEntry = Readonly<{
  artifactId: ArtifactId;
  artifactKind: string;
  contentDigest: PayloadDigest;
  byteSize: number;
  bodyState: BackupArtifactBodyState;
  version: number;
  createdAt: string;
  taskId?: TaskId;
  executionId?: ExecutionId;
  restoreGeneration?: RestoreGeneration;
  consistencyPoint?: string;
  targetVersion?: string;
}>;

export type BackupArtifactDeletionRecord = Readonly<{
  artifactId: ArtifactId;
  artifactKind?: string;
  contentDigest?: PayloadDigest;
  byteSize?: number;
  bodyState: "DELETED";
  version?: number;
  createdAt?: string;
  deletedAt: string;
  deletionReason: string;
  taskId?: TaskId;
  executionId?: ExecutionId;
  restoreGeneration?: RestoreGeneration;
  consistencyPoint?: string;
  targetVersion?: string;
}>;

type ParsedDbSnapshot = Readonly<{
  snapshotId: string;
  checksum: PayloadDigest;
  version: string;
  consistencyPoint?: string;
  complete: boolean;
}>;

type BackupGenerationCore = Readonly<{
  projectId: ProjectId;
  restoreGeneration: RestoreGeneration;
  consistencyPoint: string;
  targetVersion: string;
  capturedAt: Date;
  dbSnapshotPresent: boolean;
  dbSnapshot: ParsedDbSnapshot | null;
  artifactManifestPresent: boolean;
  artifactManifest: readonly BackupArtifactManifestEntry[];
  deletionRecords: readonly BackupArtifactDeletionRecord[];
}>;

export type PreparedBackupGeneration = Readonly<
  BackupGenerationCore & {
    backupGenerationId: string;
    dbSnapshotId: string | null;
    dbSnapshotChecksum: PayloadDigest | null;
    dbSnapshotVersion: string | null;
    artifactManifestChecksum: PayloadDigest | null;
    artifactManifestVersion: string | null;
    backupChecksum: PayloadDigest;
    verificationResult: BackupVerificationResult;
    status: BackupGenerationStatus;
    destination: BackupDestinationMetadata;
    backupEncryptionAlgorithm: typeof BACKUP_ENCRYPTION_ALGORITHM;
    backupEncryptionRequired: true;
    externalWriteStatus: BackupExternalWriteStatus;
  }
>;

export type BackupGenerationRecord = Readonly<
  PreparedBackupGeneration & {
    version: number;
    createdAt: Date;
    updatedAt: Date;
  }
>;

export type BackupGenerationRow = Readonly<{
  backupGenerationId: string;
  projectId: string;
  restoreGeneration: bigint;
  consistencyPoint: string;
  targetVersion: string;
  capturedAt: Date;
  dbSnapshotPresent: boolean;
  dbSnapshotId: string | null;
  dbSnapshotChecksum: string | null;
  dbSnapshotVersion: string | null;
  dbSnapshotConsistencyPoint: string | null;
  dbSnapshotComplete: boolean | null;
  artifactManifestPresent: boolean;
  artifactManifestChecksum: string | null;
  artifactManifestVersion: string | null;
  artifactManifest: Prisma.JsonValue;
  deletionRecords: Prisma.JsonValue;
  backupChecksum: string;
  verificationResult: string;
  status: string;
  destinationProvider: string;
  destinationRegion: string;
  destinationStorageClass: string;
  destinationPublic: boolean;
  destinationMetadata: Prisma.JsonValue;
  backupEncryptionAlgorithm: string;
  backupEncryptionRequired: boolean;
  externalWriteStatus: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type BackupEncryptionKey = Readonly<{
  /** Supplied by an external key boundary; never persisted or returned. */
  key: Uint8Array;
  /** Used by the key boundary only; never persisted in backup metadata. */
  version: string;
}>;

export type EncryptedBackupPayload = Readonly<{
  algorithm: typeof BACKUP_ENCRYPTION_ALGORITHM;
  iv: Uint8Array;
  authTag: Uint8Array;
  ciphertext: Uint8Array;
}>;

export type BackupExternalWriteApproval = Readonly<{
  approved: boolean;
  destinationProvider: typeof BACKUP_DESTINATION.provider;
  destinationRegion: typeof BACKUP_DESTINATION.region;
  destinationStorageClass: typeof BACKUP_DESTINATION.storageClass;
  dataScope: typeof BACKUP_EXTERNAL_DATA_SCOPE;
  feeAcknowledged: boolean;
  sideEffectsAcknowledged: boolean;
}>;

export type BackupGenerationModelDelegate = Readonly<{
  create(args: Readonly<{
    data: Readonly<Record<string, unknown>>;
    select: typeof BACKUP_GENERATION_SELECT;
  }>): PromiseLike<unknown>;
  findUnique(args: Readonly<{
    where: Readonly<Record<string, unknown>>;
    select: typeof BACKUP_GENERATION_SELECT;
  }>): PromiseLike<unknown>;
  findMany(args: Readonly<{
    where: Readonly<Record<string, unknown>>;
    orderBy: Readonly<Record<string, unknown>>;
    select: typeof BACKUP_GENERATION_SELECT;
  }>): PromiseLike<unknown>;
}>;

export type BackupGenerationDatabaseClient = Readonly<{
  readonly backupGeneration: BackupGenerationModelDelegate;
}>;

const BACKUP_GENERATION_SELECT = {
  backupGenerationId: true,
  projectId: true,
  restoreGeneration: true,
  consistencyPoint: true,
  targetVersion: true,
  capturedAt: true,
  dbSnapshotPresent: true,
  dbSnapshotId: true,
  dbSnapshotChecksum: true,
  dbSnapshotVersion: true,
  dbSnapshotConsistencyPoint: true,
  dbSnapshotComplete: true,
  artifactManifestPresent: true,
  artifactManifestChecksum: true,
  artifactManifestVersion: true,
  artifactManifest: true,
  deletionRecords: true,
  backupChecksum: true,
  verificationResult: true,
  status: true,
  destinationProvider: true,
  destinationRegion: true,
  destinationStorageClass: true,
  destinationPublic: true,
  destinationMetadata: true,
  backupEncryptionAlgorithm: true,
  backupEncryptionRequired: true,
  externalWriteStatus: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} as const;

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

function failInput(field?: BackupGenerationField): never {
  throw new BackupGenerationError(BACKUP_GENERATION_INPUT_INVALID_CODE, field);
}

function failScope(): never {
  throw new BackupGenerationError(
    BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION_CODE,
  );
}

function failInvariant(): never {
  throw new BackupGenerationError(BACKUP_GENERATION_INVARIANT_VIOLATION_CODE);
}

function readRecord(
  value: unknown,
  fields: readonly string[],
  optionalFields: ReadonlySet<string> = new Set(),
  field?: BackupGenerationField,
): Record<string, unknown> {
  if (!isPlainRecord(value)) return failInput(field);

  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return failInput(field);
  }

  const knownFields = new Set(fields);
  if (
    ownKeys.some(
      (key) => typeof key !== "string" || !knownFields.has(key),
    )
  ) {
    return failInput(field);
  }

  for (const key of fields) {
    if (!hasOwn(value, key)) {
      if (optionalFields.has(key)) continue;
      return failInput(key as BackupGenerationField);
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      return failInput(key as BackupGenerationField);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(key as BackupGenerationField);
    }
  }

  return value;
}

function readOptionalField(
  record: Record<string, unknown>,
  field: string,
): unknown {
  if (!hasOwn(record, field)) return undefined;
  return record[field] === undefined ? undefined : record[field];
}

function parseSafeString(
  value: unknown,
  field: BackupGenerationField,
  maxLength = 256,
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

function parseVersion(value: unknown, field: BackupGenerationField): string {
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value < 0) return failInput(field);
    return String(value);
  }
  return parseSafeString(value, field, 128);
}

function parseArtifactBodyState(value: unknown): BackupArtifactBodyState {
  const bodyState = parseSafeString(value, "bodyState", 64);
  if (!BACKUP_ARTIFACT_BODY_STATES.some((candidate) => candidate === bodyState)) {
    return failInput("bodyState");
  }
  return bodyState as BackupArtifactBodyState;
}

function parseDate(value: unknown, field: BackupGenerationField): Date {
  const date =
    value instanceof Date
      ? new Date(value.getTime())
      : typeof value === "string"
        ? new Date(value)
        : null;
  if (date === null || !Number.isFinite(date.getTime())) return failInput(field);
  return date;
}

function parseOptionalDate(
  value: unknown,
  field: BackupGenerationField,
): Date | undefined {
  return value === undefined ? undefined : parseDate(value, field);
}

function parseByteSize(value: unknown, field: BackupGenerationField): number {
  if (typeof value === "bigint") {
    if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
      return failInput(field);
    }
    return Number(value);
  }
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return failInput(field);
  }
  return value;
}

function parseNonNegativeInteger(
  value: unknown,
  field: BackupGenerationField,
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failInput(field);
  }
  return value;
}

function parseProjectReference(value: unknown): ProjectId {
  try {
    return parseProjectId(value);
  } catch {
    return failInput("projectId");
  }
}

function assertSameProject(
  projectId: ProjectId,
  referencedProjectId: unknown,
): void {
  if (parseProjectReference(referencedProjectId) !== projectId) return failScope();
}

function parseOptionalTaskId(value: unknown): TaskId | undefined {
  if (value === undefined) return undefined;
  try {
    return parseTaskId(value);
  } catch {
    return failInput("taskId");
  }
}

function parseOptionalExecutionId(value: unknown): ExecutionId | undefined {
  if (value === undefined) return undefined;
  try {
    return parseExecutionId(value);
  } catch {
    return failInput("executionId");
  }
}

function parseOptionalRestoreGeneration(
  value: unknown,
): RestoreGeneration | undefined {
  if (value === undefined) return undefined;
  try {
    if (typeof value === "bigint") {
      if (value > BigInt(Number.MAX_SAFE_INTEGER)) return failInput("restoreGeneration");
      return parseRestoreGeneration(Number(value));
    }
    return parseRestoreGeneration(value);
  } catch {
    return failInput("restoreGeneration");
  }
}

function parseDigest(value: unknown, field: BackupGenerationField): PayloadDigest {
  try {
    return parsePayloadDigest(value);
  } catch {
    return failInput(field);
  }
}

function digestText(value: string): PayloadDigest {
  return parsePayloadDigest(
    `sha256:${createHash("sha256").update(value, "utf8").digest("hex")}`,
  );
}

function stableJson(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return failInvariant();
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableJson(entry)).join(",")}]`;
  }
  if (!isPlainRecord(value)) return failInvariant();

  const keys = Object.keys(value).sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`)
    .join(",")}}`;
}

function isDeletedArtifact(bodyState: string, deletedAt: Date | undefined): boolean {
  return bodyState === "DELETED" || deletedAt !== undefined;
}

function parseDbSnapshot(
  value: unknown,
  projectId: ProjectId,
): ParsedDbSnapshot {
  const record = readRecord(
    value,
    ["snapshotId", "checksum", "version", "consistencyPoint", "complete", "projectId"],
    new Set(["consistencyPoint", "complete", "projectId"]),
    "dbSnapshot",
  );
  const referencedProjectId = readOptionalField(record, "projectId");
  if (referencedProjectId !== undefined) {
    assertSameProject(projectId, referencedProjectId);
  }

  const complete = readOptionalField(record, "complete");
  if (complete !== undefined && typeof complete !== "boolean") {
    return failInput("dbSnapshot");
  }

  const consistencyPoint = readOptionalField(record, "consistencyPoint");
  return Object.freeze({
    snapshotId: parseSafeString(record.snapshotId, "snapshotId"),
    checksum: parseDigest(record.checksum, "checksum"),
    version: parseVersion(record.version, "version"),
    ...(consistencyPoint === undefined
      ? {}
      : { consistencyPoint: parseSafeString(consistencyPoint, "consistencyPoint") }),
    complete: complete ?? true,
  });
}

function parseArtifact(
  value: unknown,
  projectId: ProjectId,
  restoreGeneration: RestoreGeneration,
  capturedAt: Date,
):
  | { kind: "manifest"; value: BackupArtifactManifestEntry }
  | { kind: "deletion"; value: BackupArtifactDeletionRecord } {
  const record = readRecord(
    value,
    [
      "artifactId",
      "artifactKind",
      "contentDigest",
      "byteSize",
      "bodyState",
      "version",
      "createdAt",
      "deletedAt",
      "deletionReason",
      "projectId",
      "taskId",
      "executionId",
      "restoreGeneration",
      "consistencyPoint",
      "targetVersion",
    ],
    new Set([
      "artifactKind",
      "contentDigest",
      "byteSize",
      "version",
      "createdAt",
      "deletedAt",
      "deletionReason",
      "projectId",
      "taskId",
      "executionId",
      "restoreGeneration",
      "consistencyPoint",
      "targetVersion",
    ]),
    "artifacts",
  );

  const referencedProjectId = readOptionalField(record, "projectId");
  if (referencedProjectId !== undefined) {
    assertSameProject(projectId, referencedProjectId);
  }

  const referencedRestoreGeneration = parseOptionalRestoreGeneration(
    readOptionalField(record, "restoreGeneration"),
  );
  if (
    referencedRestoreGeneration !== undefined &&
    referencedRestoreGeneration !== restoreGeneration
  ) {
    return failInvariant();
  }

  const bodyState = parseArtifactBodyState(record.bodyState);
  const createdAt = parseOptionalDate(
    readOptionalField(record, "createdAt"),
    "capturedAt",
  );
  const deletedAt = parseOptionalDate(
    readOptionalField(record, "deletedAt"),
    "deletedAt",
  );
  const taskId = parseOptionalTaskId(readOptionalField(record, "taskId"));
  const executionId = parseOptionalExecutionId(
    readOptionalField(record, "executionId"),
  );
  const consistencyPoint = readOptionalField(record, "consistencyPoint");
  const targetVersion = readOptionalField(record, "targetVersion");
  const parsedConsistencyPoint =
    consistencyPoint === undefined
      ? undefined
      : parseSafeString(consistencyPoint, "consistencyPoint");
  const parsedTargetVersion =
    targetVersion === undefined
      ? undefined
      : parseVersion(targetVersion, "targetVersion");
  const artifactId = (() => {
    try {
      return parseArtifactId(record.artifactId);
    } catch {
      return failInput("artifactId");
    }
  })();

  if (isDeletedArtifact(bodyState, deletedAt)) {
    const artifactKind = readOptionalField(record, "artifactKind");
    const contentDigest = readOptionalField(record, "contentDigest");
    const byteSize = readOptionalField(record, "byteSize");
    const version = readOptionalField(record, "version");
    const deletionReason = readOptionalField(record, "deletionReason");
    const parsedDeletionReason =
      deletionReason === undefined
        ? "ARTIFACT_DELETED"
        : parseSafeString(deletionReason, "deletionReason");
    return {
      kind: "deletion",
      value: Object.freeze({
        artifactId,
        ...(artifactKind === undefined
          ? {}
          : { artifactKind: parseSafeString(artifactKind, "artifactKind", 128) }),
        ...(contentDigest === undefined
          ? {}
          : { contentDigest: parseDigest(contentDigest, "contentDigest") }),
        ...(byteSize === undefined
          ? {}
          : { byteSize: parseByteSize(byteSize, "byteSize") }),
        bodyState: "DELETED" as const,
        ...(version === undefined
          ? {}
          : { version: parseNonNegativeInteger(version, "version") }),
        ...(createdAt === undefined
          ? {}
          : { createdAt: createdAt.toISOString() }),
        deletedAt: (deletedAt ?? capturedAt).toISOString(),
        deletionReason: parsedDeletionReason,
        ...(taskId === undefined ? {} : { taskId }),
        ...(executionId === undefined ? {} : { executionId }),
        ...(referencedRestoreGeneration === undefined
          ? {}
          : { restoreGeneration: referencedRestoreGeneration }),
        ...(parsedConsistencyPoint === undefined
          ? {}
          : { consistencyPoint: parsedConsistencyPoint }),
        ...(parsedTargetVersion === undefined
          ? {}
          : { targetVersion: parsedTargetVersion }),
      }),
    };
  }

  const artifactKind = readOptionalField(record, "artifactKind");
  const contentDigest = readOptionalField(record, "contentDigest");
  const byteSize = readOptionalField(record, "byteSize");
  const version = readOptionalField(record, "version");
  if (
    artifactKind === undefined ||
    contentDigest === undefined ||
    byteSize === undefined ||
    version === undefined
  ) {
    return failInput("artifactId");
  }

  return {
    kind: "manifest",
    value: Object.freeze({
      artifactId,
      artifactKind: parseSafeString(artifactKind, "artifactKind", 128),
      contentDigest: parseDigest(contentDigest, "contentDigest"),
      byteSize: parseByteSize(byteSize, "byteSize"),
      bodyState,
      version: parseNonNegativeInteger(version, "version"),
      createdAt: (createdAt ?? capturedAt).toISOString(),
      ...(taskId === undefined ? {} : { taskId }),
      ...(executionId === undefined ? {} : { executionId }),
      ...(referencedRestoreGeneration === undefined
        ? {}
        : { restoreGeneration: referencedRestoreGeneration }),
      ...(parsedConsistencyPoint === undefined
        ? {}
        : { consistencyPoint: parsedConsistencyPoint }),
      ...(parsedTargetVersion === undefined
        ? {}
        : { targetVersion: parsedTargetVersion }),
    }),
  };
}

function calculateBackupChecksum(
  core: BackupGenerationCore,
  backupGenerationId: string,
): PayloadDigest {
  return digestText(
    stableJson({
      backupGenerationId,
      projectId: core.projectId,
      restoreGeneration: core.restoreGeneration,
      consistencyPoint: core.consistencyPoint,
      targetVersion: core.targetVersion,
      capturedAt: core.capturedAt.toISOString(),
      dbSnapshotPresent: core.dbSnapshotPresent,
      dbSnapshot:
        core.dbSnapshot === null
          ? null
          : {
              snapshotId: core.dbSnapshot.snapshotId,
              checksum: core.dbSnapshot.checksum,
              version: core.dbSnapshot.version,
              ...(core.dbSnapshot.consistencyPoint === undefined
                ? {}
                : { consistencyPoint: core.dbSnapshot.consistencyPoint }),
              complete: core.dbSnapshot.complete,
            },
      artifactManifestPresent: core.artifactManifestPresent,
      artifactManifest: core.artifactManifest,
      deletionRecords: core.deletionRecords,
      destination: BACKUP_DESTINATION,
      backupEncryption: {
        algorithm: BACKUP_ENCRYPTION_ALGORITHM,
        required: true,
      },
    }),
  );
}

function isCompleteCore(
  core: BackupGenerationCore,
  artifactConsistencyPoints: readonly (string | undefined)[],
  artifactTargetVersions: readonly (string | undefined)[],
): boolean {
  if (!core.dbSnapshotPresent || core.dbSnapshot === null) return false;
  if (!core.artifactManifestPresent) return false;
  if (!core.dbSnapshot.complete) return false;
  if (
    core.dbSnapshot.consistencyPoint !== undefined &&
    core.dbSnapshot.consistencyPoint !== core.consistencyPoint
  ) {
    return false;
  }
  if (core.dbSnapshot.version !== core.targetVersion) return false;
  if (
    artifactConsistencyPoints.some(
      (point) => point !== undefined && point !== core.consistencyPoint,
    )
  ) {
    return false;
  }
  if (
    artifactTargetVersions.some(
      (version) => version !== undefined && version !== core.targetVersion,
    )
  ) {
    return false;
  }
  return true;
}

function expectedStatusForCore(core: BackupGenerationCore): BackupGenerationStatus {
  const artifactConsistencyPoints = [
    ...core.artifactManifest.map((artifact) => artifact.consistencyPoint),
    ...core.deletionRecords.map((record) => record.consistencyPoint),
  ];
  const artifactTargetVersions = [
    ...core.artifactManifest.map((artifact) => artifact.targetVersion),
    ...core.deletionRecords.map((record) => record.targetVersion),
  ];
  if (!core.dbSnapshotPresent || !core.artifactManifestPresent) {
    return "INCOMPLETE";
  }
  return isCompleteCore(core, artifactConsistencyPoints, artifactTargetVersions)
    ? "SUCCEEDED"
    : "FAILED";
}

export function prepareBackupGeneration(
  input: BackupGenerationInput,
): PreparedBackupGeneration {
  if (!isPlainRecord(input)) return failInput();
  const record = readRecord(
    input,
    [
      "projectContext",
      "backupGenerationId",
      "restoreGeneration",
      "consistencyPoint",
      "targetVersion",
      "capturedAt",
      "dbSnapshot",
      "artifacts",
    ],
    new Set(["dbSnapshot", "artifacts"]),
  );

  const projectContext = requireProjectContext(record.projectContext);
  const projectId = projectContext.projectId;
  const backupGenerationId = parseSafeString(
    record.backupGenerationId,
    "backupGenerationId",
    128,
  );
  let restoreGeneration: RestoreGeneration;
  try {
    if (typeof record.restoreGeneration === "bigint") {
      if (record.restoreGeneration > BigInt(Number.MAX_SAFE_INTEGER)) {
        return failInput("restoreGeneration");
      }
      restoreGeneration = parseRestoreGeneration(
        Number(record.restoreGeneration),
      );
    } else {
      restoreGeneration = parseRestoreGeneration(record.restoreGeneration);
    }
  } catch {
    return failInput("restoreGeneration");
  }
  const consistencyPoint = parseSafeString(
    record.consistencyPoint,
    "consistencyPoint",
    128,
  );
  const targetVersion = parseVersion(record.targetVersion, "targetVersion");
  const capturedAt = parseDate(record.capturedAt, "capturedAt");

  const rawDbSnapshot = readOptionalField(record, "dbSnapshot");
  const dbSnapshot =
    rawDbSnapshot === undefined
      ? null
      : parseDbSnapshot(rawDbSnapshot, projectId);
  const rawArtifacts = readOptionalField(record, "artifacts");
  if (rawArtifacts !== undefined && !Array.isArray(rawArtifacts)) {
    return failInput("artifacts");
  }
  const artifactManifestPresent = rawArtifacts !== undefined;
  const artifactManifest: BackupArtifactManifestEntry[] = [];
  const deletionRecords: BackupArtifactDeletionRecord[] = [];
  const seenArtifactIds = new Set<string>();

  for (const rawArtifact of rawArtifacts ?? []) {
    const parsed = parseArtifact(
      rawArtifact,
      projectId,
      restoreGeneration,
      capturedAt,
    );
    if (seenArtifactIds.has(parsed.value.artifactId)) {
      return failInvariant();
    }
    seenArtifactIds.add(parsed.value.artifactId);
    if (parsed.kind === "manifest") {
      artifactManifest.push(parsed.value);
    } else {
      deletionRecords.push(parsed.value);
    }
  }

  artifactManifest.sort((left, right) =>
    left.artifactId.localeCompare(right.artifactId),
  );
  deletionRecords.sort((left, right) =>
    left.artifactId.localeCompare(right.artifactId),
  );

  const core: BackupGenerationCore = Object.freeze({
    projectId,
    restoreGeneration,
    consistencyPoint,
    targetVersion,
    capturedAt,
    dbSnapshotPresent: dbSnapshot !== null,
    dbSnapshot,
    artifactManifestPresent,
    artifactManifest: Object.freeze(artifactManifest),
    deletionRecords: Object.freeze(deletionRecords),
  });
  const status = expectedStatusForCore(core);
  const verificationResult: BackupVerificationResult =
    status === "SUCCEEDED" ? "PASSED" : "FAILED";
  const artifactManifestChecksum = artifactManifestPresent
    ? digestText(stableJson(core.artifactManifest))
    : null;
  const backupChecksum = calculateBackupChecksum(core, backupGenerationId);

  return Object.freeze({
    backupGenerationId,
    ...core,
    dbSnapshotId: dbSnapshot?.snapshotId ?? null,
    dbSnapshotChecksum: dbSnapshot?.checksum ?? null,
    dbSnapshotVersion: dbSnapshot?.version ?? null,
    artifactManifestChecksum,
    artifactManifestVersion: artifactManifestPresent ? targetVersion : null,
    backupChecksum,
    verificationResult,
    status,
    destination: BACKUP_DESTINATION,
    backupEncryptionAlgorithm: BACKUP_ENCRYPTION_ALGORITHM,
    backupEncryptionRequired: true,
    externalWriteStatus: "NOT_APPROVED" as const,
  });
}

export const createBackupGeneration = prepareBackupGeneration;

function isConsistentPreparedGeneration(
  generation: PreparedBackupGeneration,
): boolean {
  try {
    if (!isPlainRecord(generation)) return false;
    if (
      !BACKUP_EXTERNAL_WRITE_STATUSES.some(
        (status) => status === generation.externalWriteStatus,
      ) ||
      generation.backupEncryptionAlgorithm !== BACKUP_ENCRYPTION_ALGORITHM ||
      generation.backupEncryptionRequired !== true ||
      stableJson(generation.destination) !== stableJson(BACKUP_DESTINATION)
    ) {
      return false;
    }

    const core: BackupGenerationCore = {
      projectId: generation.projectId,
      restoreGeneration: generation.restoreGeneration,
      consistencyPoint: generation.consistencyPoint,
      targetVersion: generation.targetVersion,
      capturedAt: generation.capturedAt,
      dbSnapshotPresent: generation.dbSnapshotPresent,
      dbSnapshot: generation.dbSnapshot,
      artifactManifestPresent: generation.artifactManifestPresent,
      artifactManifest: generation.artifactManifest,
      deletionRecords: generation.deletionRecords,
    };
    if (generation.dbSnapshotPresent !== (generation.dbSnapshot !== null)) {
      return false;
    }
    if (
      generation.dbSnapshotId !==
        (generation.dbSnapshot?.snapshotId ?? null) ||
      generation.dbSnapshotChecksum !==
        (generation.dbSnapshot?.checksum ?? null) ||
      generation.dbSnapshotVersion !==
        (generation.dbSnapshot?.version ?? null)
    ) {
      return false;
    }
    if (
      generation.artifactManifestPresent !==
      (generation.artifactManifestChecksum !== null &&
        generation.artifactManifestVersion !== null)
    ) {
      return false;
    }
    if (
      generation.artifactManifestVersion !==
      (generation.artifactManifestPresent ? generation.targetVersion : null)
    ) {
      return false;
    }

    const artifactIds = new Set<string>();
    for (const artifact of generation.artifactManifest) {
      if (
        artifact.bodyState === "DELETED" ||
        artifactIds.has(artifact.artifactId)
      ) {
        return false;
      }
      artifactIds.add(artifact.artifactId);
    }
    for (const deletionRecord of generation.deletionRecords) {
      if (
        deletionRecord.bodyState !== "DELETED" ||
        artifactIds.has(deletionRecord.artifactId)
      ) {
        return false;
      }
      artifactIds.add(deletionRecord.artifactId);
    }
    if (
      !generation.artifactManifestPresent &&
      (generation.artifactManifest.length > 0 ||
        generation.deletionRecords.length > 0)
    ) {
      return false;
    }

    const expectedArtifactManifestChecksum =
      generation.artifactManifestPresent
        ? digestText(stableJson(generation.artifactManifest))
        : null;
    if (
      generation.artifactManifestChecksum !==
      expectedArtifactManifestChecksum
    ) {
      return false;
    }
    if (
      generation.backupChecksum !==
      calculateBackupChecksum(core, generation.backupGenerationId)
    ) {
      return false;
    }
    const expectedStatus = expectedStatusForCore(core);
    return (
      expectedStatus === "SUCCEEDED" &&
      generation.status === expectedStatus &&
      generation.verificationResult === "PASSED"
    );
  } catch {
    return false;
  }
}

export function isBackupRestoreCandidate(
  generation: PreparedBackupGeneration,
): boolean {
  return isConsistentPreparedGeneration(generation);
}

function jsonInput(value: unknown): Prisma.InputJsonValue {
  // These values have already passed the strict parser above. This is the
  // single ORM JSON boundary; no raw body, key, or credential enters it.
  return value as Prisma.InputJsonValue;
}

function toCreateData(
  prepared: PreparedBackupGeneration,
): Readonly<Record<string, unknown>> {
  return {
    backupGenerationId: prepared.backupGenerationId,
    projectId: prepared.projectId,
    restoreGeneration: BigInt(prepared.restoreGeneration),
    consistencyPoint: prepared.consistencyPoint,
    targetVersion: prepared.targetVersion,
    capturedAt: prepared.capturedAt,
    dbSnapshotPresent: prepared.dbSnapshotPresent,
    dbSnapshotId: prepared.dbSnapshotId,
    dbSnapshotChecksum: prepared.dbSnapshotChecksum,
    dbSnapshotVersion: prepared.dbSnapshotVersion,
    dbSnapshotConsistencyPoint: prepared.dbSnapshot?.consistencyPoint ?? null,
    dbSnapshotComplete: prepared.dbSnapshot?.complete ?? null,
    artifactManifestPresent: prepared.artifactManifestPresent,
    artifactManifestChecksum: prepared.artifactManifestChecksum,
    artifactManifestVersion: prepared.artifactManifestVersion,
    artifactManifest: jsonInput(prepared.artifactManifest),
    deletionRecords: jsonInput(prepared.deletionRecords),
    backupChecksum: prepared.backupChecksum,
    verificationResult: prepared.verificationResult,
    status: prepared.status,
    destinationProvider: prepared.destination.provider,
    destinationRegion: prepared.destination.region,
    destinationStorageClass: prepared.destination.storageClass,
    destinationPublic: prepared.destination.publicAccess,
    destinationMetadata: jsonInput(prepared.destination),
    backupEncryptionAlgorithm: prepared.backupEncryptionAlgorithm,
    backupEncryptionRequired: prepared.backupEncryptionRequired,
    externalWriteStatus: prepared.externalWriteStatus,
  };
}

function parseStoredManifestEntry(
  value: unknown,
): BackupArtifactManifestEntry {
  const record = readRecord(
    value,
    [
      "artifactId",
      "artifactKind",
      "contentDigest",
      "byteSize",
      "bodyState",
      "version",
      "createdAt",
      "taskId",
      "executionId",
      "restoreGeneration",
      "consistencyPoint",
      "targetVersion",
    ],
    new Set([
      "taskId",
      "executionId",
      "restoreGeneration",
      "consistencyPoint",
      "targetVersion",
    ]),
  );
  let artifactId: ArtifactId;
  try {
    artifactId = parseArtifactId(record.artifactId);
  } catch {
    return failInvariant();
  }
  const taskId = parseOptionalTaskId(readOptionalField(record, "taskId"));
  const executionId = parseOptionalExecutionId(
    readOptionalField(record, "executionId"),
  );
  const restoreGeneration = parseOptionalRestoreGeneration(
    readOptionalField(record, "restoreGeneration"),
  );
  const consistencyPoint = readOptionalField(record, "consistencyPoint");
  const targetVersion = readOptionalField(record, "targetVersion");
  const bodyState = parseArtifactBodyState(record.bodyState);
  if (bodyState === "DELETED") return failInvariant();
  return Object.freeze({
    artifactId,
    artifactKind: parseSafeString(record.artifactKind, "artifactKind", 128),
    contentDigest: parseDigest(record.contentDigest, "contentDigest"),
    byteSize: parseByteSize(record.byteSize, "byteSize"),
    bodyState,
    version: parseNonNegativeInteger(record.version, "version"),
    createdAt: parseSafeString(record.createdAt, "capturedAt", 64),
    ...(taskId === undefined ? {} : { taskId }),
    ...(executionId === undefined ? {} : { executionId }),
    ...(restoreGeneration === undefined ? {} : { restoreGeneration }),
    ...(consistencyPoint === undefined
      ? {}
      : {
          consistencyPoint: parseSafeString(
            consistencyPoint,
            "consistencyPoint",
            128,
          ),
        }),
    ...(targetVersion === undefined
      ? {}
      : { targetVersion: parseVersion(targetVersion, "targetVersion") }),
  });
}

function parseStoredDeletionRecord(
  value: unknown,
): BackupArtifactDeletionRecord {
  const record = readRecord(
    value,
    [
      "artifactId",
      "artifactKind",
      "contentDigest",
      "byteSize",
      "bodyState",
      "version",
      "createdAt",
      "deletedAt",
      "deletionReason",
      "taskId",
      "executionId",
      "restoreGeneration",
      "consistencyPoint",
      "targetVersion",
    ],
    new Set([
      "artifactKind",
      "contentDigest",
      "byteSize",
      "version",
      "createdAt",
      "taskId",
      "executionId",
      "restoreGeneration",
      "consistencyPoint",
      "targetVersion",
    ]),
  );
  let artifactId: ArtifactId;
  try {
    artifactId = parseArtifactId(record.artifactId);
  } catch {
    return failInvariant();
  }
  const taskId = parseOptionalTaskId(readOptionalField(record, "taskId"));
  const executionId = parseOptionalExecutionId(
    readOptionalField(record, "executionId"),
  );
  const restoreGeneration = parseOptionalRestoreGeneration(
    readOptionalField(record, "restoreGeneration"),
  );
  const consistencyPoint = readOptionalField(record, "consistencyPoint");
  const targetVersion = readOptionalField(record, "targetVersion");
  const bodyState = parseArtifactBodyState(record.bodyState);
  if (bodyState !== "DELETED") return failInvariant();
  const contentDigest = readOptionalField(record, "contentDigest");
  const byteSize = readOptionalField(record, "byteSize");
  const version = readOptionalField(record, "version");
  const artifactKind = readOptionalField(record, "artifactKind");
  const createdAt = readOptionalField(record, "createdAt");
  return Object.freeze({
    artifactId,
    ...(artifactKind === undefined
      ? {}
      : { artifactKind: parseSafeString(artifactKind, "artifactKind", 128) }),
    ...(contentDigest === undefined
      ? {}
      : { contentDigest: parseDigest(contentDigest, "contentDigest") }),
    ...(byteSize === undefined
      ? {}
      : { byteSize: parseByteSize(byteSize, "byteSize") }),
    bodyState: "DELETED" as const,
    ...(version === undefined
      ? {}
      : { version: parseNonNegativeInteger(version, "version") }),
    ...(createdAt === undefined
      ? {}
      : { createdAt: parseSafeString(createdAt, "capturedAt", 64) }),
    deletedAt: parseSafeString(record.deletedAt, "deletedAt", 64),
    deletionReason: parseSafeString(record.deletionReason, "deletionReason", 256),
    ...(taskId === undefined ? {} : { taskId }),
    ...(executionId === undefined ? {} : { executionId }),
    ...(restoreGeneration === undefined ? {} : { restoreGeneration }),
    ...(consistencyPoint === undefined
      ? {}
      : {
          consistencyPoint: parseSafeString(
            consistencyPoint,
            "consistencyPoint",
            128,
          ),
        }),
    ...(targetVersion === undefined
      ? {}
      : { targetVersion: parseVersion(targetVersion, "targetVersion") }),
  });
}

function parseStoredManifestArray(
  value: unknown,
): readonly BackupArtifactManifestEntry[] {
  if (!Array.isArray(value)) return failInvariant();
  return Object.freeze(
    value.map((entry) => parseStoredManifestEntry(entry)),
  );
}

function parseStoredDeletionArray(
  value: unknown,
): readonly BackupArtifactDeletionRecord[] {
  if (!Array.isArray(value)) return failInvariant();
  return Object.freeze(value.map((entry) => parseStoredDeletionRecord(entry)));
}

function parseStoredStatus(value: unknown): BackupGenerationStatus {
  if (
    typeof value !== "string" ||
    !BACKUP_GENERATION_STATUSES.some((status) => status === value)
  ) {
    return failInvariant();
  }
  return value as BackupGenerationStatus;
}

function parseStoredVerificationResult(value: unknown): BackupVerificationResult {
  if (
    typeof value !== "string" ||
    !BACKUP_VERIFICATION_RESULTS.some((result) => result === value)
  ) {
    return failInvariant();
  }
  return value as BackupVerificationResult;
}

function parseStoredExternalWriteStatus(value: unknown): BackupExternalWriteStatus {
  if (
    typeof value !== "string" ||
    !BACKUP_EXTERNAL_WRITE_STATUSES.some((status) => status === value)
  ) {
    return failInvariant();
  }
  return value as BackupExternalWriteStatus;
}

function parseStoredRestoreGeneration(value: unknown): RestoreGeneration {
  try {
    if (typeof value === "bigint") {
      if (value > BigInt(Number.MAX_SAFE_INTEGER)) return failInvariant();
      return parseRestoreGeneration(Number(value));
    }
    return parseRestoreGeneration(value);
  } catch {
    return failInvariant();
  }
}

function parseStoredDate(value: unknown): Date {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    return failInvariant();
  }
  return new Date(value.getTime());
}

function toPreparedCoreFromRow(
  row: BackupGenerationRow,
  expectedProjectId: ProjectId,
): {
  core: BackupGenerationCore;
  artifactManifestChecksum: PayloadDigest | null;
  backupChecksum: PayloadDigest;
  status: BackupGenerationStatus;
  verificationResult: BackupVerificationResult;
} {
  if (row.projectId !== expectedProjectId) return failScope();
  if (
    row.destinationProvider !== BACKUP_DESTINATION.provider ||
    row.destinationRegion !== BACKUP_DESTINATION.region ||
    row.destinationStorageClass !== BACKUP_DESTINATION.storageClass ||
    row.destinationPublic !== BACKUP_DESTINATION.publicAccess ||
    stableJson(row.destinationMetadata) !== stableJson(BACKUP_DESTINATION) ||
    row.backupEncryptionAlgorithm !== BACKUP_ENCRYPTION_ALGORITHM ||
    row.backupEncryptionRequired !== true
  ) {
    return failInvariant();
  }

  const backupGenerationId = parseSafeString(
    row.backupGenerationId,
    "backupGenerationId",
    128,
  );
  const projectId = parseProjectReference(row.projectId);
  const restoreGeneration = parseStoredRestoreGeneration(row.restoreGeneration);
  const capturedAt = parseStoredDate(row.capturedAt);
  const artifactManifest = parseStoredManifestArray(row.artifactManifest);
  const deletionRecords = parseStoredDeletionArray(row.deletionRecords);
  const storedArtifactIds = new Set<string>();
  for (const artifact of [...artifactManifest, ...deletionRecords]) {
    if (storedArtifactIds.has(artifact.artifactId)) return failInvariant();
    if (
      artifact.restoreGeneration !== undefined &&
      artifact.restoreGeneration !== restoreGeneration
    ) {
      return failInvariant();
    }
    storedArtifactIds.add(artifact.artifactId);
  }
  const dbSnapshotPresent = row.dbSnapshotPresent;
  const dbSnapshot =
    dbSnapshotPresent
      ? row.dbSnapshotId !== null &&
        row.dbSnapshotChecksum !== null &&
        row.dbSnapshotVersion !== null &&
        row.dbSnapshotComplete !== null
        ? Object.freeze({
            snapshotId: parseSafeString(row.dbSnapshotId, "snapshotId"),
            checksum: parseDigest(row.dbSnapshotChecksum, "checksum"),
            version: parseVersion(row.dbSnapshotVersion, "version"),
            ...(row.dbSnapshotConsistencyPoint === null
              ? {}
              : {
                  consistencyPoint: parseSafeString(
                    row.dbSnapshotConsistencyPoint,
                    "consistencyPoint",
                    128,
                  ),
                }),
            complete: row.dbSnapshotComplete,
          })
        : failInvariant()
      : null;
  if (
    !dbSnapshotPresent &&
    (row.dbSnapshotId !== null ||
      row.dbSnapshotChecksum !== null ||
      row.dbSnapshotVersion !== null ||
      row.dbSnapshotConsistencyPoint !== null ||
      row.dbSnapshotComplete !== null)
  ) {
    return failInvariant();
  }
  if (
    row.artifactManifestPresent !==
    (row.artifactManifestChecksum !== null && row.artifactManifestVersion !== null)
  ) {
    return failInvariant();
  }
  if (
    !row.artifactManifestPresent &&
    (artifactManifest.length > 0 || deletionRecords.length > 0)
  ) {
    return failInvariant();
  }

  const core: BackupGenerationCore = Object.freeze({
    projectId,
    restoreGeneration,
    consistencyPoint: parseSafeString(row.consistencyPoint, "consistencyPoint", 128),
    targetVersion: parseVersion(row.targetVersion, "targetVersion"),
    capturedAt,
    dbSnapshotPresent,
    dbSnapshot,
    artifactManifestPresent: row.artifactManifestPresent,
    artifactManifest,
    deletionRecords,
  });
  const artifactManifestChecksum =
    row.artifactManifestChecksum === null
      ? null
      : parseDigest(row.artifactManifestChecksum, "checksum");
  const artifactManifestVersion =
    row.artifactManifestVersion === null
      ? null
      : parseVersion(row.artifactManifestVersion, "version");
  if (
    artifactManifestVersion !== null &&
    artifactManifestVersion !== core.targetVersion
  ) {
    return failInvariant();
  }
  const backupChecksum = parseDigest(row.backupChecksum, "checksum");
  if (
    artifactManifestChecksum !== null &&
    artifactManifestChecksum !== digestText(stableJson(artifactManifest))
  ) {
    return failInvariant();
  }
  if (calculateBackupChecksum(core, backupGenerationId) !== backupChecksum) {
    return failInvariant();
  }

  const status = parseStoredStatus(row.status);
  const verificationResult = parseStoredVerificationResult(
    row.verificationResult,
  );

  return {
    core,
    artifactManifestChecksum,
    backupChecksum,
    status,
    verificationResult,
  };
}

function toRecord(
  row: BackupGenerationRow,
  expectedProjectId: ProjectId,
): BackupGenerationRecord {
  const mapped = toPreparedCoreFromRow(row, expectedProjectId);
  const backupGenerationId = parseSafeString(
    row.backupGenerationId,
    "backupGenerationId",
    128,
  );
  const expectedStatus = expectedStatusForCore(mapped.core);
  if (
    mapped.status !== expectedStatus ||
    mapped.verificationResult !==
      (expectedStatus === "SUCCEEDED" ? "PASSED" : "FAILED")
  ) {
    return failInvariant();
  }
  return Object.freeze({
    backupGenerationId,
    ...mapped.core,
    dbSnapshotId: mapped.core.dbSnapshot?.snapshotId ?? null,
    dbSnapshotChecksum: mapped.core.dbSnapshot?.checksum ?? null,
    dbSnapshotVersion: mapped.core.dbSnapshot?.version ?? null,
    artifactManifestChecksum: mapped.artifactManifestChecksum,
    artifactManifestVersion:
      row.artifactManifestVersion === null
        ? null
        : parseVersion(row.artifactManifestVersion, "version"),
    backupChecksum: mapped.backupChecksum,
    verificationResult: mapped.verificationResult,
    status: mapped.status,
    destination: BACKUP_DESTINATION,
    backupEncryptionAlgorithm: BACKUP_ENCRYPTION_ALGORITHM,
    backupEncryptionRequired: true,
    externalWriteStatus: parseStoredExternalWriteStatus(row.externalWriteStatus),
    version: parseNonNegativeInteger(row.version, "version"),
    createdAt: parseStoredDate(row.createdAt),
    updatedAt: parseStoredDate(row.updatedAt),
  });
}

export class BackupGenerationRepository {
  constructor(private readonly client: BackupGenerationDatabaseClient) {}

  async create(input: BackupGenerationInput): Promise<BackupGenerationRecord> {
    const prepared = prepareBackupGeneration(input);
    let row: BackupGenerationRow;
    try {
      row = (await this.client.backupGeneration.create({
        data: toCreateData(prepared),
        select: BACKUP_GENERATION_SELECT,
      })) as BackupGenerationRow;
    } catch {
      return failInvariant();
    }
    return toRecord(row, prepared.projectId);
  }

  async findById(input: Readonly<{
    projectContext: unknown;
    backupGenerationId: unknown;
  }>): Promise<BackupGenerationRecord | null> {
    const projectContext = requireProjectContext(input.projectContext);
    const backupGenerationId = parseSafeString(
      input.backupGenerationId,
      "backupGenerationId",
      128,
    );
    let row: BackupGenerationRow | null;
    try {
      row = (await this.client.backupGeneration.findUnique({
        where: { backupGenerationId },
        select: BACKUP_GENERATION_SELECT,
      })) as BackupGenerationRow | null;
    } catch {
      return failInvariant();
    }
    if (row === null) return null;
    if (row.projectId !== projectContext.projectId) return failScope();
    return toRecord(row, projectContext.projectId);
  }

  async listRestoreCandidates(
    projectContextInput: unknown,
  ): Promise<readonly BackupGenerationRecord[]> {
    const projectContext = requireProjectContext(projectContextInput);
    let rows: readonly BackupGenerationRow[];
    try {
      rows = (await this.client.backupGeneration.findMany({
        where: {
          projectId: projectContext.projectId,
          status: "SUCCEEDED",
          verificationResult: "PASSED",
          dbSnapshotPresent: true,
          artifactManifestPresent: true,
          dbSnapshotChecksum: { not: null },
          artifactManifestChecksum: { not: null },
        },
        orderBy: { capturedAt: "desc" },
        select: BACKUP_GENERATION_SELECT,
      })) as readonly BackupGenerationRow[];
    } catch {
      return failInvariant();
    }
    const candidates: BackupGenerationRecord[] = [];
    for (const row of rows) {
      if (row.projectId !== projectContext.projectId) return failScope();
      const record = toRecord(row, projectContext.projectId);
      if (isBackupRestoreCandidate(record)) candidates.push(record);
    }
    return Object.freeze(candidates);
  }
}

export function createBackupGenerationRepository(
  client: BackupGenerationDatabaseClient,
): BackupGenerationRepository {
  return new BackupGenerationRepository(client);
}

function assertEncryptionKey(value: unknown): asserts value is BackupEncryptionKey {
  if (!isPlainRecord(value)) {
    throw new BackupGenerationError(BACKUP_GENERATION_ENCRYPTION_KEY_INVALID_CODE);
  }
  if (
    !hasOwn(value, "key") ||
    !hasOwn(value, "version") ||
    !(value.key instanceof Uint8Array) ||
    value.key.byteLength !== BACKUP_ENCRYPTION_KEY_BYTES
  ) {
    throw new BackupGenerationError(BACKUP_GENERATION_ENCRYPTION_KEY_INVALID_CODE);
  }
  parseSafeString(value.version, "version", 128);
}

export function assertBackupEncryptionKey(
  value: unknown,
): asserts value is BackupEncryptionKey {
  assertEncryptionKey(value);
}

export function assertBackupEncryptionKeysAreSeparate(
  artifactKey: unknown,
  backupKey: unknown,
): void {
  assertEncryptionKey(artifactKey);
  assertEncryptionKey(backupKey);
  if (
    timingSafeEqual(
      Buffer.from(artifactKey.key),
      Buffer.from(backupKey.key),
    )
  ) {
    throw new BackupGenerationError(
      BACKUP_GENERATION_ENCRYPTION_KEY_NOT_SEPARATE_CODE,
    );
  }
}

function cloneBytes(value: Uint8Array): Uint8Array {
  return new Uint8Array(value);
}

export function encryptBackupPayload(
  payload: Uint8Array,
  backupKey: unknown,
  artifactKey?: unknown,
): EncryptedBackupPayload {
  if (!(payload instanceof Uint8Array)) {
    throw new BackupGenerationError(BACKUP_GENERATION_INPUT_INVALID_CODE, "artifacts");
  }
  assertEncryptionKey(backupKey);
  if (artifactKey !== undefined) {
    assertBackupEncryptionKeysAreSeparate(artifactKey, backupKey);
  }
  const iv = randomBytes(BACKUP_ENCRYPTION_IV_BYTES);
  const cipher = createCipheriv(
    "aes-256-gcm",
    Buffer.from(backupKey.key),
    iv,
  );
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.from(payload)),
    cipher.final(),
  ]);
  return Object.freeze({
    algorithm: BACKUP_ENCRYPTION_ALGORITHM,
    iv: cloneBytes(iv),
    authTag: cloneBytes(cipher.getAuthTag()),
    ciphertext: cloneBytes(ciphertext),
  });
}

export function decryptBackupPayload(
  encrypted: EncryptedBackupPayload,
  backupKey: unknown,
): Uint8Array {
  assertEncryptionKey(backupKey);
  if (
    !isPlainRecord(encrypted) ||
    encrypted.algorithm !== BACKUP_ENCRYPTION_ALGORITHM ||
    !(encrypted.iv instanceof Uint8Array) ||
    encrypted.iv.byteLength !== BACKUP_ENCRYPTION_IV_BYTES ||
    !(encrypted.authTag instanceof Uint8Array) ||
    encrypted.authTag.byteLength !== BACKUP_ENCRYPTION_TAG_BYTES ||
    !(encrypted.ciphertext instanceof Uint8Array)
  ) {
    throw new BackupGenerationError(BACKUP_GENERATION_INPUT_INVALID_CODE, "artifacts");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(backupKey.key),
    Buffer.from(encrypted.iv),
  );
  decipher.setAuthTag(Buffer.from(encrypted.authTag));
  try {
    return cloneBytes(
      Buffer.concat([
        decipher.update(Buffer.from(encrypted.ciphertext)),
        decipher.final(),
      ]),
    );
  } catch {
    throw new BackupGenerationError(BACKUP_GENERATION_INVARIANT_VIOLATION_CODE);
  }
}

export function serializeBackupGeneration(
  generation: Pick<
    PreparedBackupGeneration,
    | "backupGenerationId"
    | "restoreGeneration"
    | "consistencyPoint"
    | "targetVersion"
    | "capturedAt"
    | "dbSnapshotPresent"
    | "dbSnapshotId"
    | "dbSnapshotChecksum"
    | "dbSnapshotVersion"
    | "artifactManifestPresent"
    | "artifactManifestChecksum"
    | "artifactManifestVersion"
    | "artifactManifest"
    | "deletionRecords"
    | "backupChecksum"
    | "verificationResult"
    | "status"
    | "destination"
    | "backupEncryptionAlgorithm"
    | "backupEncryptionRequired"
  >,
): Uint8Array {
  const json = stableJson({
    backupGenerationId: generation.backupGenerationId,
    restoreGeneration: generation.restoreGeneration,
    consistencyPoint: generation.consistencyPoint,
    targetVersion: generation.targetVersion,
    capturedAt: generation.capturedAt.toISOString(),
    dbSnapshotPresent: generation.dbSnapshotPresent,
    dbSnapshotId: generation.dbSnapshotId,
    dbSnapshotChecksum: generation.dbSnapshotChecksum,
    dbSnapshotVersion: generation.dbSnapshotVersion,
    artifactManifestPresent: generation.artifactManifestPresent,
    artifactManifestChecksum: generation.artifactManifestChecksum,
    artifactManifestVersion: generation.artifactManifestVersion,
    artifactManifest: generation.artifactManifest,
    deletionRecords: generation.deletionRecords,
    backupChecksum: generation.backupChecksum,
    verificationResult: generation.verificationResult,
    status: generation.status,
    destination: generation.destination,
    backupEncryptionAlgorithm: generation.backupEncryptionAlgorithm,
    backupEncryptionRequired: generation.backupEncryptionRequired,
  });
  return new Uint8Array(Buffer.from(json, "utf8"));
}

function parseExternalApproval(value: unknown): BackupExternalWriteApproval {
  const record = readRecord(
    value,
    [
      "approved",
      "destinationProvider",
      "destinationRegion",
      "destinationStorageClass",
      "dataScope",
      "feeAcknowledged",
      "sideEffectsAcknowledged",
    ],
    new Set(),
    "approval",
  );
  if (
    record.approved !== true ||
    record.destinationProvider !== BACKUP_DESTINATION.provider ||
    record.destinationRegion !== BACKUP_DESTINATION.region ||
    record.destinationStorageClass !== BACKUP_DESTINATION.storageClass ||
    record.dataScope !== BACKUP_EXTERNAL_DATA_SCOPE ||
    record.feeAcknowledged !== true ||
    record.sideEffectsAcknowledged !== true
  ) {
    throw new BackupGenerationError(
      BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE,
      "approval",
    );
  }
  return Object.freeze({
    approved: true,
    destinationProvider: BACKUP_DESTINATION.provider,
    destinationRegion: BACKUP_DESTINATION.region,
    destinationStorageClass: BACKUP_DESTINATION.storageClass,
    dataScope: BACKUP_EXTERNAL_DATA_SCOPE,
    feeAcknowledged: true,
    sideEffectsAcknowledged: true,
  });
}

export function assertBackupExternalWriteApproved(value: unknown): void {
  parseExternalApproval(value);
}

export function encryptBackupGenerationForExternalTransfer(input: Readonly<{
  generation: PreparedBackupGeneration;
  artifactKey: unknown;
  backupKey: unknown;
  approval: unknown;
}>): EncryptedBackupPayload {
  if (!isBackupRestoreCandidate(input.generation)) {
    throw new BackupGenerationError(BACKUP_GENERATION_NOT_RESTORABLE_CODE);
  }
  parseExternalApproval(input.approval);
  const payload = serializeBackupGeneration(input.generation);
  return encryptBackupPayload(payload, input.backupKey, input.artifactKey);
}
