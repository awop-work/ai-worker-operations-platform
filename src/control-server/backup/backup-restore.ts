import { createHash } from "node:crypto";

import {
  parsePayloadDigest,
  parseRestoreGeneration,
  type PayloadDigest,
} from "@/src/awop-protocol/contracts";
import { requireProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  isBackupRestoreCandidate,
  type BackupArtifactDeletionRecord,
  type BackupArtifactManifestEntry,
  type BackupDatabasePayload,
  type BackupGenerationRecord,
  type BackupGenerationPayload,
  type PreparedBackupGeneration,
} from "./backup-generation.js";

export const BACKUP_RESTORE_INPUT_INVALID_CODE =
  "BACKUP_RESTORE_INPUT_INVALID" as const;
export const BACKUP_RESTORE_MANUAL_RESTORE_REQUIRED_CODE =
  "BACKUP_RESTORE_MANUAL_RESTORE_REQUIRED" as const;
export const BACKUP_RESTORE_PROJECT_SCOPE_VIOLATION_CODE =
  "BACKUP_RESTORE_PROJECT_SCOPE_VIOLATION" as const;
export const BACKUP_RESTORE_GENERATION_MISMATCH_CODE =
  "BACKUP_RESTORE_GENERATION_MISMATCH" as const;
export const BACKUP_RESTORE_INTEGRITY_FAILED_CODE =
  "BACKUP_RESTORE_INTEGRITY_FAILED" as const;
export const BACKUP_RESTORE_OPERATION_FAILED_CODE =
  "BACKUP_RESTORE_OPERATION_FAILED" as const;

export type BackupRestoreErrorCode =
  | typeof BACKUP_RESTORE_INPUT_INVALID_CODE
  | typeof BACKUP_RESTORE_MANUAL_RESTORE_REQUIRED_CODE
  | typeof BACKUP_RESTORE_PROJECT_SCOPE_VIOLATION_CODE
  | typeof BACKUP_RESTORE_GENERATION_MISMATCH_CODE
  | typeof BACKUP_RESTORE_INTEGRITY_FAILED_CODE
  | typeof BACKUP_RESTORE_OPERATION_FAILED_CODE;

export class BackupRestoreError extends Error {
  constructor(readonly code: BackupRestoreErrorCode) {
    const message =
      code === BACKUP_RESTORE_MANUAL_RESTORE_REQUIRED_CODE
        ? "Backup restore requires an operator-initiated request."
        : code === BACKUP_RESTORE_PROJECT_SCOPE_VIOLATION_CODE
          ? "Backup restore project scope rejected."
          : code === BACKUP_RESTORE_GENERATION_MISMATCH_CODE
            ? "Backup restore generation does not match the request."
            : code === BACKUP_RESTORE_INTEGRITY_FAILED_CODE
              ? "Backup restore payload integrity verification failed."
              : code === BACKUP_RESTORE_OPERATION_FAILED_CODE
                ? "Backup restore operation failed."
                : "Invalid backup restore input.";
    super(message);
    this.name = "BackupRestoreError";
  }
}

export type BackupRestorePort = Readonly<{
  restoreDatabase: (
    snapshot: BackupDatabasePayload,
  ) => Promise<void> | void;
  deleteArtifact: (
    record: BackupArtifactDeletionRecord,
  ) => Promise<void> | void;
  provideArtifact: (
    entry: BackupArtifactManifestEntry,
    body: Uint8Array,
  ) => Promise<void> | void;
}>;

export type BackupRestoreInput = Readonly<{
  projectContext: unknown;
  generation: unknown;
  port: unknown;
  /** Exactly true is required for an operator-initiated request. */
  manual?: unknown;
  operatorConfirmed?: unknown;
  /** Optional second boundary check for the generation being restored. */
  restoreGeneration?: unknown;
}>;

export type BackupRestoreResult = Readonly<{
  status: "SUCCEEDED";
  backupGenerationId: string;
  restoredDatabase: true;
  reappliedDeletionRecordIds: readonly BackupArtifactDeletionRecord["artifactId"][];
  providedArtifactIds: readonly BackupArtifactManifestEntry["artifactId"][];
}>;

type RestoreGeneration = PreparedBackupGeneration | BackupGenerationRecord;

function isRecord(value: unknown): value is Record<string, unknown> {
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

function assertPort(value: unknown): asserts value is BackupRestorePort {
  if (
    !isRecord(value) ||
    typeof value.restoreDatabase !== "function" ||
    typeof value.deleteArtifact !== "function" ||
    typeof value.provideArtifact !== "function"
  ) {
    throw new BackupRestoreError(BACKUP_RESTORE_INPUT_INVALID_CODE);
  }
}

function digestBytes(value: Uint8Array): PayloadDigest {
  return parsePayloadDigest(
    `sha256:${createHash("sha256").update(value).digest("hex")}`,
  );
}

function parseRequestedRestoreGeneration(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  try {
    if (typeof value === "bigint") {
      if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
        throw new Error("invalid restore generation");
      }
      return Number(parseRestoreGeneration(Number(value)));
    }
    return Number(parseRestoreGeneration(value));
  } catch {
    throw new BackupRestoreError(BACKUP_RESTORE_GENERATION_MISMATCH_CODE);
  }
}

function requireManualRequest(input: BackupRestoreInput): void {
  if (input.manual !== true && input.operatorConfirmed !== true) {
    throw new BackupRestoreError(
      BACKUP_RESTORE_MANUAL_RESTORE_REQUIRED_CODE,
    );
  }
}

function requireScopedCandidate(
  input: BackupRestoreInput,
): RestoreGeneration {
  let candidate: RestoreGeneration;
  try {
    candidate = input.generation as RestoreGeneration;
    if (!isBackupRestoreCandidate(candidate)) {
      throw new BackupRestoreError(BACKUP_RESTORE_INTEGRITY_FAILED_CODE);
    }
  } catch (error: unknown) {
    if (error instanceof BackupRestoreError) throw error;
    throw new BackupRestoreError(BACKUP_RESTORE_INTEGRITY_FAILED_CODE);
  }

  let projectId: string;
  try {
    projectId = requireProjectContext(input.projectContext).projectId;
  } catch {
    throw new BackupRestoreError(
      BACKUP_RESTORE_PROJECT_SCOPE_VIOLATION_CODE,
    );
  }
  if (candidate.projectId !== projectId) {
    throw new BackupRestoreError(
      BACKUP_RESTORE_PROJECT_SCOPE_VIOLATION_CODE,
    );
  }

  const requestedGeneration = parseRequestedRestoreGeneration(
    input.restoreGeneration,
  );
  if (
    requestedGeneration !== undefined &&
    requestedGeneration !== candidate.restoreGeneration
  ) {
    throw new BackupRestoreError(BACKUP_RESTORE_GENERATION_MISMATCH_CODE);
  }
  return candidate;
}

function cloneAndValidatePayload(
  generation: RestoreGeneration,
): BackupGenerationPayload {
  if (
    generation.captureBoundary !== "CAPTURED" ||
    generation.dbSnapshotPayload === null ||
    generation.dbSnapshot === null ||
    generation.dbSnapshotPayload.checksum !==
      digestBytes(generation.dbSnapshotPayload.bytes) ||
    generation.dbSnapshotPayload.byteSize !==
      generation.dbSnapshotPayload.bytes.byteLength ||
    generation.dbSnapshotPayload.checksum !== generation.dbSnapshot.checksum ||
    generation.dbSnapshotPayload.snapshotId !== generation.dbSnapshot.snapshotId ||
    generation.dbSnapshotPayload.version !== generation.dbSnapshot.version ||
    generation.dbSnapshotPayload.consistencyPoint !== generation.consistencyPoint
  ) {
    throw new BackupRestoreError(BACKUP_RESTORE_INTEGRITY_FAILED_CODE);
  }

  const payloadById = new Map(
    generation.artifactPayloads.map((payload) => [payload.artifactId, payload]),
  );
  if (payloadById.size !== generation.artifactPayloads.length) {
    throw new BackupRestoreError(BACKUP_RESTORE_INTEGRITY_FAILED_CODE);
  }
  if (payloadById.size !== generation.artifactManifest.length) {
    throw new BackupRestoreError(BACKUP_RESTORE_INTEGRITY_FAILED_CODE);
  }
  const artifacts = generation.artifactManifest.map((entry) => {
    const payload = payloadById.get(entry.artifactId);
    if (
      payload === undefined ||
      payload.version !== entry.version ||
      payload.checksum !== digestBytes(payload.body) ||
      payload.byteSize !== payload.body.byteLength ||
      payload.checksum !== entry.contentDigest ||
      payload.byteSize !== entry.byteSize
    ) {
      throw new BackupRestoreError(BACKUP_RESTORE_INTEGRITY_FAILED_CODE);
    }
    return Object.freeze({
      ...payload,
      body: new Uint8Array(payload.body),
    });
  });
  return Object.freeze({
    dbSnapshot: Object.freeze({
      ...generation.dbSnapshotPayload,
      bytes: new Uint8Array(generation.dbSnapshotPayload.bytes),
    }),
    artifacts: Object.freeze(artifacts),
  });
}

/**
 * Restore one complete backup generation. All validation occurs before the
 * first port call, and the only allowed side-effect order is DB, deletions,
 * then active Artifact bodies.
 */
export async function restoreBackupGenerationManually(
  input: BackupRestoreInput,
): Promise<BackupRestoreResult> {
  requireManualRequest(input);
  assertPort(input.port);
  const generation = requireScopedCandidate(input);
  const payload = cloneAndValidatePayload(generation);
  try {
    await input.port.restoreDatabase(payload.dbSnapshot);
    const reappliedDeletionRecordIds: BackupArtifactDeletionRecord["artifactId"][] = [];
    for (const record of generation.deletionRecords) {
      await input.port.deleteArtifact(record);
      reappliedDeletionRecordIds.push(record.artifactId);
    }
    const providedArtifactIds: BackupArtifactManifestEntry["artifactId"][] = [];
    for (const entry of generation.artifactManifest) {
      const artifact = payload.artifacts.find(
        (candidate) => candidate.artifactId === entry.artifactId,
      );
      if (artifact === undefined) {
        throw new BackupRestoreError(BACKUP_RESTORE_INTEGRITY_FAILED_CODE);
      }
      await input.port.provideArtifact(entry, new Uint8Array(artifact.body));
      providedArtifactIds.push(entry.artifactId);
    }
    return Object.freeze({
      status: "SUCCEEDED" as const,
      backupGenerationId: generation.backupGenerationId,
      restoredDatabase: true as const,
      reappliedDeletionRecordIds: Object.freeze(reappliedDeletionRecordIds),
      providedArtifactIds: Object.freeze(providedArtifactIds),
    });
  } catch (error: unknown) {
    if (error instanceof BackupRestoreError) throw error;
    throw new BackupRestoreError(BACKUP_RESTORE_OPERATION_FAILED_CODE);
  }
}

export const manualRestoreBackupGeneration = restoreBackupGenerationManually;
export const restoreBackupGeneration = restoreBackupGenerationManually;
