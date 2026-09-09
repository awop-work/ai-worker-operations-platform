import { createHash } from "node:crypto";

import {
  assertBackupExternalWriteApproved,
  BACKUP_DESTINATION,
  BACKUP_EXTERNAL_DATA_SCOPE,
  encryptBackupGenerationForExternalTransfer,
  isBackupRestoreCandidate,
  type BackupGenerationRecord,
  type EncryptedBackupPayload,
  type PreparedBackupGeneration,
} from "./backup-generation.js";
import {
  BackupRestoreError,
  restoreBackupGenerationManually as restoreBackupGenerationWithPort,
  type BackupRestorePort,
} from "./backup-restore.js";
import {
  parseArtifactId,
  parsePayloadDigest,
  type ArtifactId,
  type PayloadDigest,
} from "@/src/awop-protocol/contracts";

export const BACKUP_RETENTION_SUCCESS_GENERATION_COUNT = 3 as const;
export const BACKUP_DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000;

export const BACKUP_RETENTION_INPUT_INVALID_CODE =
  "BACKUP_RETENTION_INPUT_INVALID" as const;
export const BACKUP_RETENTION_INTEGRITY_FAILED_CODE =
  "BACKUP_RETENTION_INTEGRITY_FAILED" as const;
export const BACKUP_RETENTION_MANUAL_RESTORE_REQUIRED_CODE =
  "BACKUP_RETENTION_MANUAL_RESTORE_REQUIRED" as const;
export const BACKUP_RETENTION_DELETION_REPLAY_FAILED_CODE =
  "BACKUP_RETENTION_DELETION_REPLAY_FAILED" as const;
export const BACKUP_RETENTION_GENERATION_DELETE_FAILED_CODE =
  "BACKUP_RETENTION_GENERATION_DELETE_FAILED" as const;

export type BackupRetentionErrorCode =
  | typeof BACKUP_RETENTION_INPUT_INVALID_CODE
  | typeof BACKUP_RETENTION_INTEGRITY_FAILED_CODE
  | typeof BACKUP_RETENTION_MANUAL_RESTORE_REQUIRED_CODE
  | typeof BACKUP_RETENTION_DELETION_REPLAY_FAILED_CODE
  | typeof BACKUP_RETENTION_GENERATION_DELETE_FAILED_CODE;

export class BackupRetentionError extends Error {
  constructor(readonly code: BackupRetentionErrorCode) {
    const message =
      code === BACKUP_RETENTION_INPUT_INVALID_CODE
        ? "Invalid backup retention input."
        : code === BACKUP_RETENTION_INTEGRITY_FAILED_CODE
          ? "Backup integrity verification failed."
          : code === BACKUP_RETENTION_MANUAL_RESTORE_REQUIRED_CODE
            ? "Backup restore requires an operator-initiated request."
            : code === BACKUP_RETENTION_DELETION_REPLAY_FAILED_CODE
              ? "Backup deletion record replay failed."
              : "Backup generation deletion failed.";
    super(message);
    this.name = "BackupRetentionError";
  }
}

export type BackupRetentionGeneration =
  | PreparedBackupGeneration
  | BackupGenerationRecord;

export type BackupRetentionPlanInput = Readonly<{
  generations: readonly BackupRetentionGeneration[];
  outcome?: "SUCCEEDED" | "FAILED";
  newlySucceededGeneration?: BackupRetentionGeneration;
}>;

export type BackupRetentionPlan = Readonly<{
  outcome: "SUCCEEDED" | "FAILED";
  successfulGenerations: readonly BackupRetentionGeneration[];
  retainedGenerations: readonly BackupRetentionGeneration[];
  deletionCandidates: readonly BackupRetentionGeneration[];
}>;

export type BackupGenerationDeletion = (
  generation: BackupRetentionGeneration,
) => Promise<void> | void;

export type BackupRetentionExecutionInput = Readonly<
  BackupRetentionPlanInput & {
    deleteGeneration: BackupGenerationDeletion;
  }
>;

export type BackupRetentionExecutionResult = Readonly<{
  status: "SUCCEEDED" | "FAILED";
  plan: BackupRetentionPlan;
  deletedGenerationIds: readonly string[];
  preservedLastSuccessfulGenerationId: string | null;
  failureCode?:
    | typeof BACKUP_RETENTION_INTEGRITY_FAILED_CODE
    | typeof BACKUP_RETENTION_GENERATION_DELETE_FAILED_CODE;
}>;

export type BackupDailyRetentionInput = Readonly<{
  now: unknown;
  lastAttemptAt?: unknown;
  existingGenerations: readonly BackupRetentionGeneration[];
  createGeneration: () => Promise<BackupRetentionGeneration>;
  deleteGeneration: BackupGenerationDeletion;
}>;

export type BackupDailyRetentionResult = Readonly<{
  status: "SKIPPED" | "SUCCEEDED" | "FAILED";
  reason?:
    | "NOT_DUE"
    | "BACKUP_GENERATION_FAILED"
    | "RETENTION_DELETE_FAILED";
  plan?: BackupRetentionPlan;
  deletedGenerationIds: readonly string[];
  preservedLastSuccessfulGenerationId: string | null;
}>;

export type BackupIntegrityIssueCode =
  | "GENERATION_CHECKSUM_MISMATCH"
  | "DB_SNAPSHOT_MISSING"
  | "DB_SNAPSHOT_CHECKSUM_MISMATCH"
  | "DB_SNAPSHOT_ID_MISMATCH"
  | "DB_SNAPSHOT_INCOMPLETE"
  | "ARTIFACT_MISSING"
  | "ARTIFACT_CHECKSUM_MISMATCH"
  | "ARTIFACT_DUPLICATE"
  | "ARTIFACT_UNEXPECTED"
  | "DELETED_ARTIFACT_PRESENT"
  | "INVALID_OBSERVATION"
  | "OBSERVATION_UNAVAILABLE";

export type BackupIntegrityIssue = Readonly<{
  code: BackupIntegrityIssueCode;
  artifactId?: ArtifactId;
}>;

export type BackupIntegrityCheckInput = Readonly<{
  generation: BackupRetentionGeneration;
  dbSnapshot: unknown;
  artifacts: unknown;
}>;

export type BackupIntegrityCheckResult = Readonly<{
  backupGenerationId: string;
  passed: boolean;
  issues: readonly BackupIntegrityIssue[];
}>;

export type BackupIntegrityObservation = Readonly<{
  dbSnapshot: unknown;
  artifacts: unknown;
}>;

export type BackupIntegrityObservationLoader = (
  generation: BackupRetentionGeneration,
) => Promise<BackupIntegrityObservation>;

export type BackupIntegritySweepResult = Readonly<{
  passed: boolean;
  checkedGenerationIds: readonly string[];
  failedGenerationIds: readonly string[];
  results: readonly BackupIntegrityCheckResult[];
}>;

export type BackupDeletionReplayPort = BackupRestorePort;

export type BackupDeletionReplayInput = Readonly<{
  generation: BackupRetentionGeneration;
  projectContext: unknown;
  manual: unknown;
  restoreGeneration?: unknown;
  port: BackupDeletionReplayPort;
}>;

export type BackupDeletionReplayResult = Readonly<{
  status: "SUCCEEDED";
  backupGenerationId: string;
  reappliedDeletionRecordIds: readonly ArtifactId[];
  providedArtifactIds: readonly ArtifactId[];
}>;

export type PreparedBackupExternalTransfer = Readonly<{
  backupGenerationId: string;
  destination: typeof BACKUP_DESTINATION;
  dataScope: typeof BACKUP_EXTERNAL_DATA_SCOPE;
  encryptedPayload: EncryptedBackupPayload;
}>;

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

function hasOwn(value: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function parseDate(value: unknown): Date {
  const parsed =
    value instanceof Date
      ? new Date(value.getTime())
      : typeof value === "string"
        ? new Date(value)
        : null;
  if (parsed === null || !Number.isFinite(parsed.getTime())) {
    throw new BackupRetentionError(BACKUP_RETENTION_INPUT_INVALID_CODE);
  }
  return parsed;
}

function compareNewestFirst(
  left: BackupRetentionGeneration,
  right: BackupRetentionGeneration,
): number {
  const byTime = right.capturedAt.getTime() - left.capturedAt.getTime();
  if (byTime !== 0) return byTime;
  return right.backupGenerationId.localeCompare(left.backupGenerationId);
}

function isSuccessfulGeneration(
  generation: BackupRetentionGeneration,
): boolean {
  return (
    generation.status === "SUCCEEDED" &&
    generation.verificationResult === "PASSED" &&
    isBackupRestoreCandidate(generation)
  );
}

function uniqueGenerations(
  input: BackupRetentionPlanInput,
): readonly BackupRetentionGeneration[] {
  if (!Array.isArray(input.generations)) {
    throw new BackupRetentionError(BACKUP_RETENTION_INPUT_INVALID_CODE);
  }

  const byId = new Map<string, BackupRetentionGeneration>();
  const values = [...input.generations];
  if (
    input.outcome !== "FAILED" &&
    input.newlySucceededGeneration !== undefined
  ) {
    values.push(input.newlySucceededGeneration);
  }

  for (const generation of values) {
    const rawGeneration: unknown = generation;
    if (
      !isRecord(rawGeneration) ||
      typeof rawGeneration.backupGenerationId !== "string"
    ) {
      throw new BackupRetentionError(BACKUP_RETENTION_INPUT_INVALID_CODE);
    }
    const current = byId.get(generation.backupGenerationId);
    if (current === undefined) {
      byId.set(generation.backupGenerationId, generation);
      continue;
    }
    if (current.backupChecksum !== generation.backupChecksum) {
      throw new BackupRetentionError(BACKUP_RETENTION_INPUT_INVALID_CODE);
    }
  }
  return Object.freeze([...byId.values()]);
}

function planForFailure(
  generations: readonly BackupRetentionGeneration[],
): BackupRetentionPlan {
  const successfulGenerations = [...generations]
    .filter(isSuccessfulGeneration)
    .sort(compareNewestFirst);
  return Object.freeze({
    outcome: "FAILED" as const,
    successfulGenerations: Object.freeze(successfulGenerations),
    retainedGenerations: Object.freeze(successfulGenerations),
    deletionCandidates: Object.freeze([]),
  });
}

export function planBackupRetention(
  input: BackupRetentionPlanInput,
): BackupRetentionPlan {
  const generations = uniqueGenerations(input);
  const outcome = input.outcome ?? "SUCCEEDED";
  if (outcome === "FAILED") return planForFailure(generations);

  const successfulGenerations = [...generations]
    .filter(isSuccessfulGeneration)
    .sort(compareNewestFirst);
  const retainedGenerations = successfulGenerations.slice(
    0,
    BACKUP_RETENTION_SUCCESS_GENERATION_COUNT,
  );
  const deletionCandidates = successfulGenerations.slice(
    BACKUP_RETENTION_SUCCESS_GENERATION_COUNT,
  );
  return Object.freeze({
    outcome: "SUCCEEDED" as const,
    successfulGenerations: Object.freeze(successfulGenerations),
    retainedGenerations: Object.freeze(retainedGenerations),
    deletionCandidates: Object.freeze(deletionCandidates),
  });
}

export function isDailyBackupDue(
  now: unknown,
  lastAttemptAt?: unknown,
): boolean {
  const current = parseDate(now);
  if (lastAttemptAt === undefined) return true;
  const previous = parseDate(lastAttemptAt);
  return current.getTime() >= previous.getTime() + BACKUP_DAILY_INTERVAL_MS;
}

export function nextDailyBackupAt(lastAttemptAt: unknown): Date {
  return new Date(parseDate(lastAttemptAt).getTime() + BACKUP_DAILY_INTERVAL_MS);
}

export async function executeBackupRetention(
  input: BackupRetentionExecutionInput,
): Promise<BackupRetentionExecutionResult> {
  const plan = planBackupRetention(input);
  const lastSuccessful = plan.successfulGenerations[0]?.backupGenerationId ?? null;
  if (plan.outcome === "FAILED") {
    return Object.freeze({
      status: "FAILED" as const,
      plan,
      deletedGenerationIds: Object.freeze([]),
      preservedLastSuccessfulGenerationId: lastSuccessful,
      failureCode: BACKUP_RETENTION_INTEGRITY_FAILED_CODE,
    });
  }

  const deletedGenerationIds: string[] = [];
  try {
    for (const generation of plan.deletionCandidates) {
      await input.deleteGeneration(generation);
      deletedGenerationIds.push(generation.backupGenerationId);
    }
  } catch {
    return Object.freeze({
      status: "FAILED" as const,
      plan,
      deletedGenerationIds: Object.freeze(deletedGenerationIds),
      preservedLastSuccessfulGenerationId: lastSuccessful,
      failureCode: BACKUP_RETENTION_GENERATION_DELETE_FAILED_CODE,
    });
  }

  return Object.freeze({
    status: "SUCCEEDED" as const,
    plan,
    deletedGenerationIds: Object.freeze(deletedGenerationIds),
    preservedLastSuccessfulGenerationId: lastSuccessful,
  });
}

export async function runDailyBackupRetention(
  input: BackupDailyRetentionInput,
): Promise<BackupDailyRetentionResult> {
  if (!isDailyBackupDue(input.now, input.lastAttemptAt)) {
    return Object.freeze({
      status: "SKIPPED" as const,
      reason: "NOT_DUE" as const,
      deletedGenerationIds: Object.freeze([]),
      preservedLastSuccessfulGenerationId:
        planForFailure(input.existingGenerations).successfulGenerations[0]
          ?.backupGenerationId ?? null,
    });
  }

  let newlySucceededGeneration: BackupRetentionGeneration;
  try {
    newlySucceededGeneration = await input.createGeneration();
    if (!isSuccessfulGeneration(newlySucceededGeneration)) {
      const plan = planForFailure(input.existingGenerations);
      return Object.freeze({
        status: "FAILED" as const,
        reason: "BACKUP_GENERATION_FAILED" as const,
        plan,
        deletedGenerationIds: Object.freeze([]),
        preservedLastSuccessfulGenerationId:
          plan.successfulGenerations[0]?.backupGenerationId ?? null,
      });
    }
  } catch {
    const plan = planForFailure(input.existingGenerations);
    return Object.freeze({
      status: "FAILED" as const,
      reason: "BACKUP_GENERATION_FAILED" as const,
      plan,
      deletedGenerationIds: Object.freeze([]),
      preservedLastSuccessfulGenerationId:
        plan.successfulGenerations[0]?.backupGenerationId ?? null,
    });
  }

  const result = await executeBackupRetention({
    generations: input.existingGenerations,
    newlySucceededGeneration,
    outcome: "SUCCEEDED",
    deleteGeneration: input.deleteGeneration,
  });
  if (result.status === "FAILED") {
    return Object.freeze({
      status: "FAILED" as const,
      reason: "RETENTION_DELETE_FAILED" as const,
      plan: result.plan,
      deletedGenerationIds: result.deletedGenerationIds,
      preservedLastSuccessfulGenerationId:
        result.preservedLastSuccessfulGenerationId,
    });
  }
  return Object.freeze({
    status: "SUCCEEDED" as const,
    plan: result.plan,
    deletedGenerationIds: result.deletedGenerationIds,
    preservedLastSuccessfulGenerationId:
      result.preservedLastSuccessfulGenerationId,
  });
}

export function calculateBackupPayloadChecksum(
  payload: string | Uint8Array,
): PayloadDigest {
  if (typeof payload !== "string" && !(payload instanceof Uint8Array)) {
    throw new BackupRetentionError(BACKUP_RETENTION_INPUT_INVALID_CODE);
  }
  const digest = createHash("sha256")
    .update(typeof payload === "string" ? payload : Buffer.from(payload))
    .digest("hex");
  return parsePayloadDigest(`sha256:${digest}`);
}

type ObservedDbSnapshot = Readonly<{
  snapshotId: string;
  checksum: PayloadDigest;
  bytes: Uint8Array;
  complete: boolean;
}>;

type ObservedArtifact = Readonly<{
  artifactId: ArtifactId;
  contentDigest: PayloadDigest;
  body: Uint8Array;
  byteSize: number;
}>;

function parseObservedDbSnapshot(value: unknown): ObservedDbSnapshot | null {
  if (!isRecord(value)) return null;
  if (
    !hasOwn(value, "snapshotId") ||
    typeof value.snapshotId !== "string" ||
    !hasOwn(value, "bytes") ||
    !(value.bytes instanceof Uint8Array)
  ) {
    return null;
  }
  try {
    const bytes = new Uint8Array(value.bytes);
    const checksum = calculateBackupPayloadChecksum(bytes);
    if (
      hasOwn(value, "checksum") &&
      parsePayloadDigest(value.checksum) !== checksum
    ) {
      return null;
    }
    if (hasOwn(value, "complete") && typeof value.complete !== "boolean") {
      return null;
    }
    return Object.freeze({
      snapshotId: value.snapshotId,
      checksum,
      bytes,
      complete: hasOwn(value, "complete") ? value.complete === true : true,
    });
  } catch {
    return null;
  }
}

function parseObservedArtifacts(value: unknown): readonly ObservedArtifact[] | null {
  if (!Array.isArray(value)) return null;
  const artifacts: ObservedArtifact[] = [];
  for (const entry of value) {
    if (
      !isRecord(entry) ||
      !hasOwn(entry, "artifactId") ||
      !hasOwn(entry, "body") ||
      !(entry.body instanceof Uint8Array)
    ) {
      return null;
    }
    try {
      const body = new Uint8Array(entry.body);
      const contentDigest = calculateBackupPayloadChecksum(body);
      if (
        hasOwn(entry, "contentDigest") &&
        parsePayloadDigest(entry.contentDigest) !== contentDigest
      ) {
        return null;
      }
      const byteSize = body.byteLength;
      if (
        hasOwn(entry, "byteSize") &&
        (typeof entry.byteSize !== "number" || entry.byteSize !== byteSize)
      ) {
        return null;
      }
      artifacts.push(
        Object.freeze({
          artifactId: parseArtifactId(entry.artifactId),
          contentDigest,
          body,
          byteSize,
        }),
      );
    } catch {
      return null;
    }
  }
  return Object.freeze(artifacts);
}

function integrityIssue(
  code: BackupIntegrityIssueCode,
  artifactId?: ArtifactId,
): BackupIntegrityIssue {
  return Object.freeze({
    code,
    ...(artifactId === undefined ? {} : { artifactId }),
  });
}

function failedIntegrityResult(
  generation: BackupRetentionGeneration,
  code: BackupIntegrityIssueCode,
): BackupIntegrityCheckResult {
  return Object.freeze({
    backupGenerationId: generation.backupGenerationId,
    passed: false,
    issues: Object.freeze([integrityIssue(code)]),
  });
}

export function verifyBackupIntegrity(
  input: BackupIntegrityCheckInput,
): BackupIntegrityCheckResult {
  const issues: BackupIntegrityIssue[] = [];
  if (!isBackupRestoreCandidate(input.generation)) {
    return failedIntegrityResult(
      input.generation,
      "GENERATION_CHECKSUM_MISMATCH",
    );
  }

  const observedDb = parseObservedDbSnapshot(input.dbSnapshot);
  if (observedDb === null) {
    issues.push(
      input.dbSnapshot === undefined
        ? integrityIssue("DB_SNAPSHOT_MISSING")
        : integrityIssue("INVALID_OBSERVATION"),
    );
  } else {
    const expectedDb = input.generation.dbSnapshot;
    if (expectedDb === null) {
      issues.push(integrityIssue("DB_SNAPSHOT_MISSING"));
    } else {
      if (observedDb.snapshotId !== expectedDb.snapshotId) {
        issues.push(integrityIssue("DB_SNAPSHOT_ID_MISMATCH"));
      }
      if (observedDb.checksum !== expectedDb.checksum) {
        issues.push(integrityIssue("DB_SNAPSHOT_CHECKSUM_MISMATCH"));
      }
      if (
        input.generation.dbSnapshotPayload !== null &&
        observedDb.bytes.byteLength !== input.generation.dbSnapshotPayload.byteSize
      ) {
        issues.push(integrityIssue("DB_SNAPSHOT_CHECKSUM_MISMATCH"));
      }
      if (!observedDb.complete) {
        issues.push(integrityIssue("DB_SNAPSHOT_INCOMPLETE"));
      }
    }
  }

  const observedArtifacts = parseObservedArtifacts(input.artifacts);
  if (observedArtifacts === null) {
    if (input.artifacts === undefined) {
      for (const expected of input.generation.artifactManifest) {
        issues.push(integrityIssue("ARTIFACT_MISSING", expected.artifactId));
      }
    } else {
      issues.push(integrityIssue("INVALID_OBSERVATION"));
    }
  } else {
    const expectedById = new Map(
      input.generation.artifactManifest.map((artifact) => [
        artifact.artifactId,
        artifact,
      ]),
    );
    const deletedIds = new Set(
      input.generation.deletionRecords.map((record) => record.artifactId),
    );
    const observedById = new Map<string, ObservedArtifact>();
    for (const artifact of observedArtifacts) {
      if (observedById.has(artifact.artifactId)) {
        issues.push(integrityIssue("ARTIFACT_DUPLICATE", artifact.artifactId));
        continue;
      }
      observedById.set(artifact.artifactId, artifact);
      if (deletedIds.has(artifact.artifactId)) {
        issues.push(
          integrityIssue("DELETED_ARTIFACT_PRESENT", artifact.artifactId),
        );
        continue;
      }
      const expected = expectedById.get(artifact.artifactId);
      if (expected === undefined) {
        issues.push(integrityIssue("ARTIFACT_UNEXPECTED", artifact.artifactId));
        continue;
      }
      if (artifact.contentDigest !== expected.contentDigest) {
        issues.push(
          integrityIssue(
            "ARTIFACT_CHECKSUM_MISMATCH",
            artifact.artifactId,
          ),
        );
      }
      if (
        input.generation.artifactPayloads.length > 0 &&
        artifact.byteSize !== expected.byteSize
      ) {
        issues.push(
          integrityIssue("ARTIFACT_CHECKSUM_MISMATCH", artifact.artifactId),
        );
      }
    }
    for (const expected of input.generation.artifactManifest) {
      if (!observedById.has(expected.artifactId)) {
        issues.push(integrityIssue("ARTIFACT_MISSING", expected.artifactId));
      }
    }
  }

  return Object.freeze({
    backupGenerationId: input.generation.backupGenerationId,
    passed: issues.length === 0,
    issues: Object.freeze(issues),
  });
}

export const checkBackupIntegrity = verifyBackupIntegrity;

export async function inspectBackupGenerations(
  input: Readonly<{
    generations: readonly BackupRetentionGeneration[];
    loadObservation: BackupIntegrityObservationLoader;
  }>,
): Promise<BackupIntegritySweepResult> {
  const candidates = input.generations.filter(
    (generation) =>
      generation.status === "SUCCEEDED" &&
      generation.verificationResult === "PASSED",
  );
  const results: BackupIntegrityCheckResult[] = [];
  for (const generation of candidates) {
    if (!isBackupRestoreCandidate(generation)) {
      results.push(failedIntegrityResult(generation, "GENERATION_CHECKSUM_MISMATCH"));
      continue;
    }
    try {
      const observation = await input.loadObservation(generation);
      results.push(
        verifyBackupIntegrity({
          generation,
          dbSnapshot: observation.dbSnapshot,
          artifacts: observation.artifacts,
        }),
      );
    } catch {
      results.push(failedIntegrityResult(generation, "OBSERVATION_UNAVAILABLE"));
    }
  }
  const failedGenerationIds = results
    .filter((result) => !result.passed)
    .map((result) => result.backupGenerationId);
  return Object.freeze({
    passed: failedGenerationIds.length === 0,
    checkedGenerationIds: Object.freeze(
      results.map((result) => result.backupGenerationId),
    ),
    failedGenerationIds: Object.freeze(failedGenerationIds),
    results: Object.freeze(results),
  });
}

export async function reapplyBackupDeletionRecords(
  input: BackupDeletionReplayInput,
): Promise<BackupDeletionReplayResult> {
  if (input.manual !== true) {
    throw new BackupRetentionError(
      BACKUP_RETENTION_MANUAL_RESTORE_REQUIRED_CODE,
    );
  }
  try {
    const result = await restoreBackupGenerationWithPort({
      projectContext: input.projectContext,
      generation: input.generation,
      manual: true,
      restoreGeneration: input.restoreGeneration,
      port: input.port,
    });
    return Object.freeze({
      status: result.status,
      backupGenerationId: result.backupGenerationId,
      reappliedDeletionRecordIds: result.reappliedDeletionRecordIds,
      providedArtifactIds: result.providedArtifactIds,
    });
  } catch (error: unknown) {
    if (
      error instanceof BackupRestoreError &&
      error.code === "BACKUP_RESTORE_MANUAL_RESTORE_REQUIRED"
    ) {
      throw new BackupRetentionError(
        BACKUP_RETENTION_MANUAL_RESTORE_REQUIRED_CODE,
      );
    }
    if (
      error instanceof BackupRestoreError &&
      (error.code === "BACKUP_RESTORE_INTEGRITY_FAILED" ||
        error.code === "BACKUP_RESTORE_PROJECT_SCOPE_VIOLATION" ||
        error.code === "BACKUP_RESTORE_GENERATION_MISMATCH")
    ) {
      throw new BackupRetentionError(BACKUP_RETENTION_INTEGRITY_FAILED_CODE);
    }
    throw new BackupRetentionError(BACKUP_RETENTION_DELETION_REPLAY_FAILED_CODE);
  }
}

export const restoreBackupGenerationManually = reapplyBackupDeletionRecords;

export function prepareBackupExternalTransfer(input: Readonly<{
  generation: PreparedBackupGeneration;
  artifactKey: unknown;
  backupKey: unknown;
  approval: unknown;
}>): PreparedBackupExternalTransfer {
  assertBackupExternalWriteApproved(input.approval);
  const encryptedPayload = encryptBackupGenerationForExternalTransfer(input);
  return Object.freeze({
    backupGenerationId: input.generation.backupGenerationId,
    destination: BACKUP_DESTINATION,
    dataScope: BACKUP_EXTERNAL_DATA_SCOPE,
    encryptedPayload,
  });
}
