import { createHash } from "node:crypto";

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
} from "@/src/awop-protocol/contracts";
import { requireProjectContext } from "@/src/control-server/persistence/project-context.js";

export const BACKUP_CAPTURE_INPUT_INVALID_CODE =
  "BACKUP_CAPTURE_INPUT_INVALID" as const;
export const BACKUP_CAPTURE_PROJECT_SCOPE_VIOLATION_CODE =
  "BACKUP_CAPTURE_PROJECT_SCOPE_VIOLATION" as const;
export const BACKUP_CAPTURE_INCONSISTENT_CODE =
  "BACKUP_CAPTURE_INCONSISTENT" as const;
export const BACKUP_CAPTURE_INCOMPLETE_CODE =
  "BACKUP_CAPTURE_INCOMPLETE" as const;
export const BACKUP_CAPTURE_UNAVAILABLE_CODE =
  "BACKUP_CAPTURE_UNAVAILABLE" as const;

export type BackupCaptureErrorCode =
  | typeof BACKUP_CAPTURE_INPUT_INVALID_CODE
  | typeof BACKUP_CAPTURE_PROJECT_SCOPE_VIOLATION_CODE
  | typeof BACKUP_CAPTURE_INCONSISTENT_CODE
  | typeof BACKUP_CAPTURE_INCOMPLETE_CODE
  | typeof BACKUP_CAPTURE_UNAVAILABLE_CODE;

export type BackupCaptureField =
  | "capturePort"
  | "projectContext"
  | "projectId"
  | "restoreGeneration"
  | "targetVersion"
  | "consistencyPoint"
  | "dbSnapshot"
  | "snapshotId"
  | "version"
  | "complete"
  | "bytes"
  | "artifacts"
  | "artifactId"
  | "artifactKind"
  | "body"
  | "bodyState"
  | "createdAt"
  | "deletedAt"
  | "deletionReason"
  | "taskId"
  | "executionId"
  | "checksum"
  | "contentDigest"
  | "byteSize";

const ERROR_MESSAGES: Readonly<Record<BackupCaptureErrorCode, string>> = {
  [BACKUP_CAPTURE_INPUT_INVALID_CODE]: "Invalid backup capture input.",
  [BACKUP_CAPTURE_PROJECT_SCOPE_VIOLATION_CODE]:
    "Backup capture project scope rejected.",
  [BACKUP_CAPTURE_INCONSISTENT_CODE]:
    "Backup capture consistency could not be established.",
  [BACKUP_CAPTURE_INCOMPLETE_CODE]:
    "Backup capture did not contain complete restorable data.",
  [BACKUP_CAPTURE_UNAVAILABLE_CODE]: "Backup capture source is unavailable.",
};

export class BackupCaptureError extends Error {
  constructor(
    readonly code: BackupCaptureErrorCode,
    readonly field?: BackupCaptureField,
  ) {
    super(field === undefined ? ERROR_MESSAGES[code] : `${ERROR_MESSAGES[code]} Field: ${field}`);
    this.name = "BackupCaptureError";
  }
}

export type BackupCaptureRequest = Readonly<{
  projectId: ProjectId;
  restoreGeneration: RestoreGeneration;
  targetVersion: string;
}>;

export type BackupDatabaseCaptureRequest = BackupCaptureRequest &
  Readonly<{
    consistencyPoint?: string;
  }>;

export type BackupArtifactCaptureRequest = BackupCaptureRequest &
  Readonly<{
    consistencyPoint: string;
  }>;

export interface BackupDatabaseCapturePort {
  capture(request: BackupDatabaseCaptureRequest): Promise<unknown>;
}

export interface BackupArtifactCapturePort {
  capture(request: BackupArtifactCaptureRequest): Promise<unknown>;
}

export interface BackupCapturePort {
  /** The returned value is normalized and checksum-bound by captureBackupData. */
  capture(request: BackupCaptureRequest): Promise<unknown>;
}

export type CapturedDatabaseSnapshot = Readonly<{
  projectId: ProjectId;
  snapshotId: string;
  version: string;
  consistencyPoint: string;
  complete: boolean;
  bytes: Uint8Array;
  checksum: PayloadDigest;
  byteSize: number;
}>;

export const BACKUP_CAPTURE_ARTIFACT_BODY_STATES = [
  "ATTACHED",
  "PENDING_DELETION",
  "DELETE_FAILED",
  "DELETED",
] as const;
export type BackupCaptureArtifactBodyState =
  (typeof BACKUP_CAPTURE_ARTIFACT_BODY_STATES)[number];

export type CapturedArtifact = Readonly<{
  projectId: ProjectId;
  artifactId: ArtifactId;
  artifactKind: string;
  bodyState: BackupCaptureArtifactBodyState;
  version: number;
  createdAt: Date;
  body: Uint8Array | null;
  checksum: PayloadDigest | null;
  byteSize: number | null;
  deletedAt?: Date;
  deletionReason?: string;
  taskId?: TaskId;
  executionId?: ExecutionId;
  restoreGeneration: RestoreGeneration;
  consistencyPoint: string;
  targetVersion: string;
}>;

export type BackupCaptureResult = Readonly<{
  projectId: ProjectId;
  restoreGeneration: RestoreGeneration;
  consistencyPoint: string;
  targetVersion: string;
  dbSnapshot: CapturedDatabaseSnapshot;
  artifacts: readonly CapturedArtifact[];
}>;

// Capture provenance is intentionally kept outside the returned data shape.
// A structural copy of a capture result must not be able to cross the
// persistence boundary as if it came from the Capture module.
const TRUSTED_CAPTURE_PORTS = new WeakSet<object>();
const ISSUED_CAPTURE_SNAPSHOTS = new WeakMap<object, BackupCaptureResult>();
const CONSUMED_CAPTURES = new WeakSet<object>();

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

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(value: Record<string, unknown>, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function failInput(field?: BackupCaptureField): never {
  throw new BackupCaptureError(BACKUP_CAPTURE_INPUT_INVALID_CODE, field);
}

function failScope(): never {
  throw new BackupCaptureError(BACKUP_CAPTURE_PROJECT_SCOPE_VIOLATION_CODE);
}

function failInconsistent(): never {
  throw new BackupCaptureError(BACKUP_CAPTURE_INCONSISTENT_CODE);
}

function failIncomplete(field?: BackupCaptureField): never {
  throw new BackupCaptureError(BACKUP_CAPTURE_INCOMPLETE_CODE, field);
}

function failUnavailable(): never {
  throw new BackupCaptureError(BACKUP_CAPTURE_UNAVAILABLE_CODE);
}

function readRecord(
  value: unknown,
  fields: readonly string[],
  optionalFields: ReadonlySet<string> = new Set(),
  field?: BackupCaptureField,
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
      return failInput(key as BackupCaptureField);
    }
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      return failInput(key as BackupCaptureField);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(key as BackupCaptureField);
    }
  }
  return value;
}

function readOptionalField(
  value: Record<string, unknown>,
  field: string,
): unknown {
  return hasOwn(value, field) && value[field] !== undefined
    ? value[field]
    : undefined;
}

function parseSafeString(
  value: unknown,
  field: BackupCaptureField,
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

function parseVersion(value: unknown, field: BackupCaptureField): string {
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value < 0) return failInput(field);
    return String(value);
  }
  return parseSafeString(value, field, 128);
}

function parseRestoreGenerationValue(
  value: unknown,
  field: BackupCaptureField,
): RestoreGeneration {
  try {
    if (typeof value === "bigint") {
      if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
        return failInput(field);
      }
      return parseRestoreGeneration(Number(value));
    }
    return parseRestoreGeneration(value);
  } catch {
    return failInput(field);
  }
}

function parseProjectReference(value: unknown, field: BackupCaptureField): ProjectId {
  try {
    return parseProjectId(value);
  } catch {
    return failInput(field);
  }
}

function parseArtifactReference(value: unknown): ArtifactId {
  try {
    return parseArtifactId(value);
  } catch {
    return failInput("artifactId");
  }
}

function parseDigest(value: unknown): PayloadDigest {
  try {
    return parsePayloadDigest(value);
  } catch {
    return failInput("checksum");
  }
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

function parseByteSize(value: unknown): number {
  if (typeof value === "bigint") {
    if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
      return failInput("byteSize");
    }
    return Number(value);
  }
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return failInput("byteSize");
  }
  return value;
}

function parseNonNegativeInteger(value: unknown, field: BackupCaptureField): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failInput(field);
  }
  return value;
}

function parseDate(value: unknown, field: BackupCaptureField): Date {
  const date =
    value instanceof Date
      ? new Date(value.getTime())
      : typeof value === "string"
        ? new Date(value)
        : null;
  if (date === null || !Number.isFinite(date.getTime())) return failInput(field);
  return date;
}

function parseBytes(value: unknown): Uint8Array {
  if (!(value instanceof Uint8Array)) return failInput("bytes");
  return new Uint8Array(value);
}

function digestBytes(value: Uint8Array): PayloadDigest {
  return parsePayloadDigest(
    `sha256:${createHash("sha256").update(value).digest("hex")}`,
  );
}

function parseBodyState(value: unknown): BackupCaptureArtifactBodyState {
  const bodyState = parseSafeString(value, "bodyState", 64);
  if (
    !BACKUP_CAPTURE_ARTIFACT_BODY_STATES.some(
      (candidate) => candidate === bodyState,
    )
  ) {
    return failInput("bodyState");
  }
  return bodyState as BackupCaptureArtifactBodyState;
}

function isExcludedArtifactKind(value: string): boolean {
  const normalized = value.toUpperCase().replace(/[\s-]+/gu, "_");
  return new Set([
    "RAW_LOG",
    "FULL_DIFF",
    "BUILD_ARTIFACT",
    "UNPROCESSED_SESSION",
    "SESSION",
    "KEY",
    "CREDENTIAL",
  ]).has(normalized);
}

type CaptureExpectation = Readonly<{
  projectId: ProjectId;
  restoreGeneration: RestoreGeneration;
  targetVersion: string;
  consistencyPoint?: string;
}>;

function assertExpectedProject(
  expectedProjectId: ProjectId,
  value: unknown,
): void {
  const projectId = parseProjectReference(value, "projectId");
  if (projectId !== expectedProjectId) return failScope();
}

function parseCapturedDatabaseSnapshot(
  value: unknown,
  expectation: CaptureExpectation,
): CapturedDatabaseSnapshot {
  const record = readRecord(
    value,
    [
      "projectId",
      "snapshotId",
      "version",
      "consistencyPoint",
      "complete",
      "bytes",
      "checksum",
      "byteSize",
    ],
    new Set(["checksum", "byteSize"]),
    "dbSnapshot",
  );
  assertExpectedProject(expectation.projectId, record.projectId);
  const consistencyPoint = parseSafeString(
    record.consistencyPoint,
    "consistencyPoint",
    128,
  );
  if (
    expectation.consistencyPoint !== undefined &&
    consistencyPoint !== expectation.consistencyPoint
  ) {
    return failInconsistent();
  }
  const targetVersion = parseVersion(record.version, "version");
  if (targetVersion !== expectation.targetVersion) return failInconsistent();
  if (typeof record.complete !== "boolean") return failInput("complete");
  const bytes = parseBytes(record.bytes);
  return Object.freeze({
    projectId: expectation.projectId,
    snapshotId: parseSafeString(record.snapshotId, "snapshotId", 128),
    version: targetVersion,
    consistencyPoint,
    complete: record.complete,
    bytes,
    checksum: digestBytes(bytes),
    byteSize: bytes.byteLength,
  });
}

function parseCapturedArtifact(
  value: unknown,
  expectation: CaptureExpectation,
): CapturedArtifact {
  const record = readRecord(
    value,
    [
      "projectId",
      "artifactId",
      "artifactKind",
      "bodyState",
      "version",
      "createdAt",
      "body",
      "checksum",
      "contentDigest",
      "byteSize",
      "deletedAt",
      "deletionReason",
      "taskId",
      "executionId",
      "restoreGeneration",
      "consistencyPoint",
      "targetVersion",
    ],
    new Set([
      "body",
      "checksum",
      "contentDigest",
      "byteSize",
      "deletedAt",
      "deletionReason",
      "taskId",
      "executionId",
    ]),
    "artifacts",
  );
  assertExpectedProject(expectation.projectId, record.projectId);
  const restoreGeneration = parseRestoreGenerationValue(
    record.restoreGeneration,
    "restoreGeneration",
  );
  if (restoreGeneration !== expectation.restoreGeneration) return failInconsistent();
  const consistencyPoint = parseSafeString(
    record.consistencyPoint,
    "consistencyPoint",
    128,
  );
  if (consistencyPoint !== expectation.consistencyPoint) return failInconsistent();
  const targetVersion = parseVersion(record.targetVersion, "targetVersion");
  if (targetVersion !== expectation.targetVersion) return failInconsistent();

  const artifactKind = parseSafeString(record.artifactKind, "artifactKind", 128);
  if (isExcludedArtifactKind(artifactKind)) return failInput("artifactKind");
  const bodyState = parseBodyState(record.bodyState);
  const version = parseNonNegativeInteger(record.version, "version");
  const createdAt = parseDate(record.createdAt, "createdAt");
  const taskId = parseOptionalTaskId(readOptionalField(record, "taskId"));
  const executionId = parseOptionalExecutionId(
    readOptionalField(record, "executionId"),
  );
  const artifactId = parseArtifactReference(record.artifactId);
  const rawDeletedAt = readOptionalField(record, "deletedAt");
  const rawDeletionReason = readOptionalField(record, "deletionReason");
  const deletedAt =
    rawDeletedAt === undefined ? undefined : parseDate(rawDeletedAt, "deletedAt");
  const deletionReason =
    rawDeletionReason === undefined
      ? bodyState === "DELETED"
        ? "ARTIFACT_DELETED"
        : undefined
      : parseSafeString(rawDeletionReason, "deletionReason", 256);
  const rawBody = readOptionalField(record, "body");

  if (bodyState === "DELETED") {
    if (rawBody !== undefined && rawBody !== null) return failIncomplete("body");
    const rawChecksum =
      readOptionalField(record, "checksum") ??
      readOptionalField(record, "contentDigest");
    const rawByteSize = readOptionalField(record, "byteSize");
    return Object.freeze({
      projectId: expectation.projectId,
      artifactId,
      artifactKind,
      bodyState,
      version,
      createdAt,
      body: null,
      checksum:
        rawChecksum === undefined ? null : parseDigest(rawChecksum),
      byteSize: rawByteSize === undefined ? null : parseByteSize(rawByteSize),
      ...(deletedAt === undefined ? {} : { deletedAt }),
      ...(deletionReason === undefined ? {} : { deletionReason }),
      ...(taskId === undefined ? {} : { taskId }),
      ...(executionId === undefined ? {} : { executionId }),
      restoreGeneration,
      consistencyPoint,
      targetVersion,
    });
  }

  if (rawBody === undefined || !(rawBody instanceof Uint8Array)) {
    return failIncomplete("body");
  }
  const body = new Uint8Array(rawBody);
  return Object.freeze({
    projectId: expectation.projectId,
    artifactId,
    artifactKind,
    bodyState,
    version,
    createdAt,
    body,
    checksum: digestBytes(body),
    byteSize: body.byteLength,
    ...(taskId === undefined ? {} : { taskId }),
    ...(executionId === undefined ? {} : { executionId }),
    restoreGeneration,
    consistencyPoint,
    targetVersion,
  });
}

function normalizeCaptureResult(
  value: unknown,
  expectation: Readonly<{
    projectId: ProjectId;
    restoreGeneration: RestoreGeneration;
    targetVersion: string;
    consistencyPoint?: string;
  }>,
): BackupCaptureResult {
  const record = readRecord(
    value,
    [
      "projectId",
      "restoreGeneration",
      "consistencyPoint",
      "targetVersion",
      "dbSnapshot",
      "artifacts",
    ],
    new Set(),
  );
  assertExpectedProject(expectation.projectId, record.projectId);
  const restoreGeneration = parseRestoreGenerationValue(
    record.restoreGeneration,
    "restoreGeneration",
  );
  if (restoreGeneration !== expectation.restoreGeneration) return failInconsistent();
  const consistencyPoint = parseSafeString(
    record.consistencyPoint,
    "consistencyPoint",
    128,
  );
  if (
    expectation.consistencyPoint !== undefined &&
    consistencyPoint !== expectation.consistencyPoint
  ) {
    return failInconsistent();
  }
  const targetVersion = parseVersion(record.targetVersion, "targetVersion");
  if (targetVersion !== expectation.targetVersion) return failInconsistent();
  const dbSnapshot = parseCapturedDatabaseSnapshot(record.dbSnapshot, {
    ...expectation,
    targetVersion,
    consistencyPoint,
  });
  if (!Array.isArray(record.artifacts)) return failInput("artifacts");
  const artifacts = record.artifacts.map((artifact) =>
    parseCapturedArtifact(artifact, {
      ...expectation,
      targetVersion,
      consistencyPoint,
    }),
  );
  const seenIds = new Set<string>();
  for (const artifact of artifacts) {
    if (seenIds.has(artifact.artifactId)) return failInconsistent();
    seenIds.add(artifact.artifactId);
  }
  artifacts.sort((left, right) => left.artifactId.localeCompare(right.artifactId));
  return Object.freeze({
    projectId: expectation.projectId,
    restoreGeneration,
    consistencyPoint,
    targetVersion,
    dbSnapshot,
    artifacts: Object.freeze(artifacts),
  });
}

export function normalizeBackupCapture(
  value: unknown,
  expectation: Readonly<{
    projectId: ProjectId;
    restoreGeneration: RestoreGeneration;
    targetVersion: string;
    consistencyPoint?: string;
  }>,
): BackupCaptureResult {
  return normalizeCaptureResult(value, expectation);
}

function normalizeCaptureRequest(value: unknown): BackupCaptureRequest {
  const record = readRecord(
    value,
    ["projectId", "restoreGeneration", "targetVersion"],
  );
  return Object.freeze({
    projectId: parseProjectReference(record.projectId, "projectId"),
    restoreGeneration: parseRestoreGenerationValue(
      record.restoreGeneration,
      "restoreGeneration",
    ),
    targetVersion: parseVersion(record.targetVersion, "targetVersion"),
  });
}

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) return false;
  for (let index = 0; index < left.byteLength; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

function sameOptionalDate(left: Date | undefined, right: Date | undefined): boolean {
  return left?.getTime() === right?.getTime();
}

function sameCapture(left: BackupCaptureResult, right: BackupCaptureResult): boolean {
  if (
    left.projectId !== right.projectId ||
    left.restoreGeneration !== right.restoreGeneration ||
    left.consistencyPoint !== right.consistencyPoint ||
    left.targetVersion !== right.targetVersion ||
    left.dbSnapshot.snapshotId !== right.dbSnapshot.snapshotId ||
    left.dbSnapshot.version !== right.dbSnapshot.version ||
    left.dbSnapshot.complete !== right.dbSnapshot.complete ||
    !sameBytes(left.dbSnapshot.bytes, right.dbSnapshot.bytes) ||
    left.artifacts.length !== right.artifacts.length
  ) {
    return false;
  }
  return left.artifacts.every((artifact, index) => {
    const other = right.artifacts[index];
    if (other === undefined) return false;
    return (
      artifact.projectId === other.projectId &&
      artifact.artifactId === other.artifactId &&
      artifact.artifactKind === other.artifactKind &&
      artifact.bodyState === other.bodyState &&
      artifact.version === other.version &&
      artifact.checksum === other.checksum &&
      artifact.byteSize === other.byteSize &&
      sameOptionalDate(artifact.createdAt, other.createdAt) &&
      sameOptionalDate(artifact.deletedAt, other.deletedAt) &&
      artifact.deletionReason === other.deletionReason &&
      artifact.taskId === other.taskId &&
      artifact.executionId === other.executionId &&
      artifact.restoreGeneration === other.restoreGeneration &&
      artifact.consistencyPoint === other.consistencyPoint &&
      artifact.targetVersion === other.targetVersion &&
      (artifact.body === null && other.body === null
        ? true
        : artifact.body !== null &&
          other.body !== null &&
          sameBytes(artifact.body, other.body))
    );
  });
}

function cloneCaptureResult(value: BackupCaptureResult): BackupCaptureResult {
  return Object.freeze({
    projectId: value.projectId,
    restoreGeneration: value.restoreGeneration,
    consistencyPoint: value.consistencyPoint,
    targetVersion: value.targetVersion,
    dbSnapshot: Object.freeze({
      projectId: value.dbSnapshot.projectId,
      snapshotId: value.dbSnapshot.snapshotId,
      version: value.dbSnapshot.version,
      consistencyPoint: value.dbSnapshot.consistencyPoint,
      complete: value.dbSnapshot.complete,
      bytes: new Uint8Array(value.dbSnapshot.bytes),
      checksum: value.dbSnapshot.checksum,
      byteSize: value.dbSnapshot.byteSize,
    }),
    artifacts: Object.freeze(
      value.artifacts.map((artifact) =>
        Object.freeze({
          ...artifact,
          createdAt: new Date(artifact.createdAt.getTime()),
          ...(artifact.deletedAt === undefined
            ? {}
            : { deletedAt: new Date(artifact.deletedAt.getTime()) }),
          body: artifact.body === null ? null : new Uint8Array(artifact.body),
        }),
      ),
    ),
  });
}

function issueCaptureProvenance(value: BackupCaptureResult): BackupCaptureResult {
  ISSUED_CAPTURE_SNAPSHOTS.set(value, cloneCaptureResult(value));
  return value;
}

/** True only for an object issued by this Capture module, including consumed objects. */
export function isIssuedBackupCapture(value: unknown): boolean {
  return typeof value === "object" && value !== null
    ? ISSUED_CAPTURE_SNAPSHOTS.has(value)
    : false;
}

/** True only while an issued capture remains untampered and available for persistence. */
export function isTrustedBackupCapture(
  value: unknown,
): value is BackupCaptureResult {
  if (
    typeof value !== "object" ||
    value === null ||
    CONSUMED_CAPTURES.has(value)
  ) {
    return false;
  }
  const snapshot = ISSUED_CAPTURE_SNAPSHOTS.get(value);
  return snapshot !== undefined && sameCapture(value as BackupCaptureResult, snapshot);
}

/** Consume a capture provenance exactly once after the generation is prepared. */
export function consumeBackupCaptureProvenance(value: unknown): boolean {
  if (!isTrustedBackupCapture(value)) return false;
  CONSUMED_CAPTURES.add(value as object);
  return true;
}

async function captureFromSource<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error: unknown) {
    if (error instanceof BackupCaptureError) throw error;
    return failUnavailable();
  }
}

export function createBackupCapturePort(input: Readonly<{
  database: BackupDatabaseCapturePort;
  artifacts: BackupArtifactCapturePort;
}>): BackupCapturePort {
  const record = readRecord(input, ["database", "artifacts"]);
  if (
    !isObjectRecord(record.database) ||
    typeof record.database.capture !== "function" ||
    !isObjectRecord(record.artifacts) ||
    typeof record.artifacts.capture !== "function"
  ) {
    return failInput("capturePort");
  }

  const database = record.database as unknown as BackupDatabaseCapturePort;
  const artifacts = record.artifacts as unknown as BackupArtifactCapturePort;
  const capturePort = Object.freeze({
    async capture(rawRequest: BackupCaptureRequest): Promise<unknown> {
      const request = normalizeCaptureRequest(rawRequest);
      const firstDb = await captureFromSource(() =>
        database.capture(request),
      );
      const firstDbSnapshot = parseCapturedDatabaseSnapshot(firstDb, {
        ...request,
      });
      const firstArtifacts = await captureFromSource(() =>
        artifacts.capture({
          ...request,
          consistencyPoint: firstDbSnapshot.consistencyPoint,
        }),
      );
      const first = normalizeCaptureResult(
        {
          projectId: request.projectId,
          restoreGeneration: request.restoreGeneration,
          consistencyPoint: firstDbSnapshot.consistencyPoint,
          targetVersion: request.targetVersion,
          dbSnapshot: firstDb,
          artifacts: firstArtifacts,
        },
        request,
      );

      const secondDb = await captureFromSource(() =>
        database.capture({
          ...request,
          consistencyPoint: first.consistencyPoint,
        }),
      );
      const secondArtifacts = await captureFromSource(() =>
        artifacts.capture({
          ...request,
          consistencyPoint: first.consistencyPoint,
        }),
      );
      const second = normalizeCaptureResult(
        {
          projectId: request.projectId,
          restoreGeneration: request.restoreGeneration,
          consistencyPoint: first.consistencyPoint,
          targetVersion: request.targetVersion,
          dbSnapshot: secondDb,
          artifacts: secondArtifacts,
        },
        { ...request, consistencyPoint: first.consistencyPoint },
      );
      if (!sameCapture(first, second)) return failInconsistent();
      return first;
    },
  });
  TRUSTED_CAPTURE_PORTS.add(capturePort);
  return capturePort;
}

export async function captureBackupData(input: Readonly<{
  projectContext: unknown;
  restoreGeneration: unknown;
  targetVersion: unknown;
  capturePort: BackupCapturePort;
}>): Promise<BackupCaptureResult> {
  const record = readRecord(input, [
    "projectContext",
    "restoreGeneration",
    "targetVersion",
    "capturePort",
  ]);
  const projectContext = requireProjectContext(record.projectContext);
  if (
    !isObjectRecord(record.capturePort) ||
    typeof record.capturePort.capture !== "function" ||
    !TRUSTED_CAPTURE_PORTS.has(record.capturePort)
  ) {
    return failInput("capturePort");
  }
  const request: BackupCaptureRequest = Object.freeze({
    projectId: projectContext.projectId,
    restoreGeneration: parseRestoreGenerationValue(
      record.restoreGeneration,
      "restoreGeneration",
    ),
    targetVersion: parseVersion(record.targetVersion, "targetVersion"),
  });
  let captured: unknown;
  try {
    captured = await record.capturePort.capture(request);
  } catch (error: unknown) {
    if (error instanceof BackupCaptureError) throw error;
    return failUnavailable();
  }
  return issueCaptureProvenance(normalizeCaptureResult(captured, request));
}
