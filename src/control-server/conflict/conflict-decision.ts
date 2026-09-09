import {
  createConflictDecisionIdentity,
  validateConflictInputScope,
  type ConflictDecisionId,
  type ConflictInputHash,
  type JsonValue,
} from "./conflict-input.js";
import type { ConflictSnapshot } from "./conflict-snapshot.js";
import {
  parseProjectId,
  parseTaskId,
  type ProjectId,
  type TaskId,
} from "@/src/awop-protocol/contracts";

export const CONFLICT_DECISION_SCHEMA_VERSION = 1 as const;
export const CONFLICT_DECISION_RESULTS = Object.freeze([
  "NO_CONFLICT",
  "DEPENDENCY",
  "WAITING_FOR_TURN",
  "CONFIRMED_CONFLICT",
  "NEEDS_HUMAN_DECISION",
] as const);
export const CONFLICT_DECISION_RESULT_VALUES = CONFLICT_DECISION_RESULTS;

export type ConflictDecisionResult = (typeof CONFLICT_DECISION_RESULTS)[number];

export const NO_CONFLICT = "NO_CONFLICT" as const;
export const DEPENDENCY = "DEPENDENCY" as const;
export const WAITING_FOR_TURN = "WAITING_FOR_TURN" as const;
export const CONFIRMED_CONFLICT = "CONFIRMED_CONFLICT" as const;
export const NEEDS_HUMAN_DECISION = "NEEDS_HUMAN_DECISION" as const;

export const CONFLICT_DECISION_MISSING_FIELD_CODE = "MISSING_FIELD" as const;
export const CONFLICT_DECISION_INVALID_FIELD_CODE = "INVALID_FIELD" as const;
export const CONFLICT_DECISION_PROJECT_SCOPE_CODE =
  "PROJECT_SCOPE_VIOLATION" as const;
export const CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE =
  "SNAPSHOT_MISMATCH" as const;
export const CONFLICT_DECISION_INCOMPLETE_REASON_CODE =
  "INCOMPLETE_REASON" as const;
export const CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE =
  "INCOMPLETE_REFERENCE" as const;

export type ConflictDecisionErrorCode =
  | typeof CONFLICT_DECISION_MISSING_FIELD_CODE
  | typeof CONFLICT_DECISION_INVALID_FIELD_CODE
  | typeof CONFLICT_DECISION_PROJECT_SCOPE_CODE
  | typeof CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE
  | typeof CONFLICT_DECISION_INCOMPLETE_REASON_CODE
  | typeof CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE;

export type ConflictDecisionField =
  | "schemaVersion"
  | "conflictDecisionId"
  | "projectId"
  | "result"
  | "reason"
  | "releaseCondition"
  | "evidence"
  | "conflictingTaskIds"
  | "targetNodeIds"
  | "decidedBy"
  | "decidedAt"
  | "inputSnapshotId"
  | "inputSnapshotHash"
  | "inputSnapshot"
  | "version"
  | "restoreGeneration";

const ERROR_MESSAGES: Readonly<Record<ConflictDecisionErrorCode, string>> = {
  [CONFLICT_DECISION_MISSING_FIELD_CODE]: "Conflict decision field is missing.",
  [CONFLICT_DECISION_INVALID_FIELD_CODE]: "Conflict decision field is invalid.",
  [CONFLICT_DECISION_PROJECT_SCOPE_CODE]: "Conflict decision project scope is invalid.",
  [CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE]: "Conflict decision snapshot is inconsistent.",
  [CONFLICT_DECISION_INCOMPLETE_REASON_CODE]: "Conflict decision reason is incomplete.",
  [CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE]: "Conflict decision references are incomplete or inconsistent.",
};

export class ConflictDecisionValidationError extends Error {
  constructor(
    readonly code: ConflictDecisionErrorCode,
    readonly field?: ConflictDecisionField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ConflictDecisionValidationError";
  }
}

export type ConflictDecision = Readonly<{
  schemaVersion: typeof CONFLICT_DECISION_SCHEMA_VERSION;
  conflictDecisionId: ConflictDecisionId;
  projectId: ProjectId;
  result: ConflictDecisionResult;
  reason: string;
  releaseCondition: string;
  evidence: JsonValue;
  conflictingTaskIds: readonly TaskId[];
  targetNodeIds: readonly string[];
  decidedBy: string;
  decidedAt: Date;
  inputSnapshotId: string;
  inputSnapshotHash: ConflictInputHash;
  version: number;
}>;

export type ConflictDecisionInput = Readonly<{
  schemaVersion?: unknown;
  conflictDecisionId?: unknown;
  projectId: unknown;
  result: unknown;
  reason: unknown;
  releaseCondition: unknown;
  evidence?: unknown;
  /** Alias accepted at the boundary for callers using the requirement term. */
  basis?: unknown;
  conflictingTaskIds?: unknown;
  conflictTaskIds?: unknown;
  targetNodeIds?: unknown;
  decidedBy: unknown;
  decidedAt: unknown;
  inputSnapshotId: unknown;
  inputSnapshotHash: unknown;
  version?: unknown;
}>;

type RecordValue = Record<string, unknown>;

function fail(
  code: ConflictDecisionErrorCode = CONFLICT_DECISION_INVALID_FIELD_CODE,
  field?: ConflictDecisionField,
): never {
  throw new ConflictDecisionValidationError(code, field);
}

function isRecord(value: unknown): value is RecordValue {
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

function hasOwn(record: RecordValue, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

function required(record: RecordValue, field: ConflictDecisionField): unknown {
  if (!hasOwn(record, field)) return fail(CONFLICT_DECISION_MISSING_FIELD_CODE, field);
  return record[field];
}

function opaque(value: unknown, field: ConflictDecisionField): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, field);
  }
  return value;
}

function nonEmptyText(value: unknown, field: ConflictDecisionField): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, field);
  }
  return value;
}

function integer(value: unknown, field: ConflictDecisionField): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, field);
  }
  return value;
}

function jsonValue(value: unknown, field: ConflictDecisionField): JsonValue {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return Number.isFinite(value)
      ? value
      : fail(CONFLICT_DECISION_INVALID_FIELD_CODE, field);
  }
  if (Array.isArray(value)) {
    return Object.freeze(value.map((item) => jsonValue(item, field)));
  }
  if (!isRecord(value)) return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, field);
  return Object.freeze(
    Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, jsonValue(item, field)]),
    ),
  );
}

function stringList(
  value: unknown,
  field: ConflictDecisionField,
  taskIds = false,
): readonly (string | TaskId)[] {
  if (!Array.isArray(value)) return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, field);
  const values = value.map((item) =>
    taskIds
      ? (() => {
          try {
            return parseTaskId(item);
          } catch {
            return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, field);
          }
        })()
      : opaque(item, field),
  );
  if (new Set(values).size !== values.length) {
    return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, field);
  }
  return Object.freeze(values);
}

function date(value: unknown): Date {
  const parsed = value instanceof Date ? new Date(value.getTime()) : new Date(value as string);
  if (!Number.isFinite(parsed.getTime())) return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, "decidedAt");
  return parsed;
}

function inputHash(value: unknown): ConflictInputHash {
  const hash = opaque(value, "inputSnapshotHash");
  if (!/^sha256:[0-9a-f]{64}$/u.test(hash)) {
    return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, "inputSnapshotHash");
  }
  return hash as ConflictInputHash;
}

function snapshotProject(snapshot: unknown): ProjectId {
  if (!isRecord(snapshot)) return fail(CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE, "inputSnapshot");
  try {
    return parseProjectId(snapshot.projectId);
  } catch {
    return fail(CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE, "inputSnapshot");
  }
}

function assertSnapshotShape(
  snapshot: unknown,
  projectId: ProjectId,
  snapshotId: string,
  snapshotHash: ConflictInputHash,
): asserts snapshot is ConflictSnapshot {
  if (!isRecord(snapshot)) return fail(CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE, "inputSnapshot");
  if (snapshotProject(snapshot) !== projectId) {
    return fail(CONFLICT_DECISION_PROJECT_SCOPE_CODE, "inputSnapshot");
  }
  let input: ReturnType<typeof validateConflictInputScope>;
  try {
    input = validateConflictInputScope(snapshot.input);
  } catch {
    return fail(CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE, "inputSnapshot");
  }
  if (
    input.projectId !== projectId ||
    input.taskContractVersion.taskId !== snapshot.taskId ||
    snapshot.inputHash !== snapshotHash
  ) {
    return fail(CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE, "inputSnapshotHash");
  }
  if (
    !isRecord(snapshot.decisionIdentity) ||
    snapshot.decisionIdentity.inputHash !== snapshotHash ||
    snapshot.decisionIdentity.conflictDecisionId !== snapshotId ||
    !Array.isArray(snapshot.references) ||
    snapshot.references.some(
      (reference) => !isRecord(reference) || reference.projectId !== projectId,
    )
  ) {
    return fail(CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE, "inputSnapshot");
  }
}

function normalize(value: unknown): RecordValue {
  if (!isRecord(value)) return fail(CONFLICT_DECISION_INVALID_FIELD_CODE);
  const record = value;
  const result = required(record, "result");
  if (!CONFLICT_DECISION_RESULTS.includes(result as ConflictDecisionResult)) {
    return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, "result");
  }
  const projectId = (() => {
    try {
      return parseProjectId(required(record, "projectId"));
    } catch {
      return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, "projectId");
    }
  })();
  const reason = nonEmptyText(required(record, "reason"), "reason");
  const releaseCondition = nonEmptyText(
    required(record, "releaseCondition"),
    "releaseCondition",
  );
  const evidence = hasOwn(record, "evidence")
    ? record.evidence
    : record.basis;
  if (evidence === undefined) return fail(CONFLICT_DECISION_MISSING_FIELD_CODE, "evidence");
  if (
    typeof evidence !== "object" ||
    evidence === null ||
    (!Array.isArray(evidence) && !isRecord(evidence))
  ) {
    return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, "evidence");
  }
  if (
    (Array.isArray(evidence) && evidence.length === 0) ||
    (isRecord(evidence) && Object.keys(evidence).length === 0)
  ) {
    return fail(CONFLICT_DECISION_INCOMPLETE_REASON_CODE, "evidence");
  }
  const taskIds = record.conflictingTaskIds ?? record.conflictTaskIds ?? [];
  const conflictingTaskIds = stringList(taskIds, "conflictingTaskIds", true);
  const targetNodeIds = stringList(record.targetNodeIds ?? [], "targetNodeIds");
  if (targetNodeIds.length === 0) {
    return fail(CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE, "targetNodeIds");
  }
  if (result === NO_CONFLICT) {
    if (conflictingTaskIds.length > 0) {
      return fail(CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE, "conflictingTaskIds");
    }
  } else if (conflictingTaskIds.length === 0) {
    return fail(CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE, "conflictingTaskIds");
  }
  return {
    schemaVersion: record.schemaVersion ?? CONFLICT_DECISION_SCHEMA_VERSION,
    conflictDecisionId: record.conflictDecisionId,
    projectId,
    result,
    reason,
    releaseCondition,
    evidence: jsonValue(evidence, "evidence"),
    conflictingTaskIds,
    targetNodeIds,
    decidedBy: opaque(required(record, "decidedBy"), "decidedBy"),
    decidedAt: date(required(record, "decidedAt")),
    inputSnapshotId: opaque(required(record, "inputSnapshotId"), "inputSnapshotId"),
    inputSnapshotHash: inputHash(required(record, "inputSnapshotHash")),
    version: record.version === undefined ? 0 : integer(record.version, "version"),
  };
}

/** Validate the durable decision fields without performing persistence. */
export function validateConflictDecision(value: unknown): ConflictDecision {
  const normalized = normalize(value);
  if (normalized.schemaVersion !== CONFLICT_DECISION_SCHEMA_VERSION) {
    return fail(CONFLICT_DECISION_INVALID_FIELD_CODE, "schemaVersion");
  }
  if (normalized.conflictDecisionId === undefined) {
    return fail(CONFLICT_DECISION_MISSING_FIELD_CODE, "conflictDecisionId");
  }
  const conflictDecisionId = opaque(
    normalized.conflictDecisionId,
    "conflictDecisionId",
  ) as ConflictDecisionId;
  return Object.freeze({
    schemaVersion: CONFLICT_DECISION_SCHEMA_VERSION,
    conflictDecisionId,
    projectId: normalized.projectId as ProjectId,
    result: normalized.result as ConflictDecisionResult,
    reason: normalized.reason as string,
    releaseCondition: normalized.releaseCondition as string,
    evidence: normalized.evidence as JsonValue,
    conflictingTaskIds: normalized.conflictingTaskIds as readonly TaskId[],
    targetNodeIds: normalized.targetNodeIds as readonly string[],
    decidedBy: normalized.decidedBy as string,
    decidedAt: normalized.decidedAt as Date,
    inputSnapshotId: normalized.inputSnapshotId as string,
    inputSnapshotHash: normalized.inputSnapshotHash as ConflictInputHash,
    version: normalized.version as number,
  });
}

/** Validate a decision and its immutable input Snapshot as one boundary. */
export function validateConflictDecisionWithSnapshot(
  value: unknown,
  snapshot: unknown,
): ConflictDecision {
  const decision = validateConflictDecision(value);
  assertSnapshotShape(
    snapshot,
    decision.projectId,
    decision.inputSnapshotId,
    decision.inputSnapshotHash,
  );
  if (decision.conflictDecisionId !== decision.inputSnapshotId) {
    return fail(CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE, "conflictDecisionId");
  }
  return decision;
}

/**
 * Recompute the immutable Snapshot identity before a persistence boundary.
 *
 * The synchronous validator remains available to the in-memory application
 * gate. Persistence callers must use this asynchronous variant because the
 * canonical input hash is produced by Web Crypto and must never be accepted
 * from the caller or from a durable row without recomputation.
 */
export async function validateConflictDecisionWithSnapshotIntegrity(
  value: unknown,
  snapshot: unknown,
): Promise<ConflictDecision> {
  const decision = validateConflictDecision(value);
  assertSnapshotShape(
    snapshot,
    decision.projectId,
    decision.inputSnapshotId,
    decision.inputSnapshotHash,
  );

  let identity: Awaited<ReturnType<typeof createConflictDecisionIdentity>>;
  try {
    identity = await createConflictDecisionIdentity(snapshot.input);
  } catch {
    return fail(CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE, "inputSnapshotHash");
  }

  if (
    identity.inputHash !== snapshot.inputHash ||
    identity.inputHash !== snapshot.decisionIdentity.inputHash ||
    identity.inputHash !== decision.inputSnapshotHash ||
    identity.conflictDecisionId !== snapshot.decisionIdentity.conflictDecisionId ||
    identity.conflictDecisionId !== decision.conflictDecisionId ||
    identity.conflictDecisionId !== decision.inputSnapshotId
  ) {
    return fail(CONFLICT_DECISION_SNAPSHOT_MISMATCH_CODE, "inputSnapshotHash");
  }

  return decision;
}

/** Create a deterministic decision identity from a validated ConflictSnapshot. */
export async function createConflictDecision(value: unknown): Promise<ConflictDecision> {
  if (!isRecord(value) || !isRecord(value.inputSnapshot)) {
    return fail(CONFLICT_DECISION_MISSING_FIELD_CODE, "inputSnapshot");
  }
  const identity = await createConflictDecisionIdentity(value.inputSnapshot.input);
  return validateConflictDecisionWithSnapshotIntegrity(
    {
      ...value,
      conflictDecisionId: value.conflictDecisionId ?? identity.conflictDecisionId,
      inputSnapshotHash: value.inputSnapshotHash ?? identity.inputHash,
      inputSnapshotId: value.inputSnapshotId ?? identity.conflictDecisionId,
    },
  value.inputSnapshot,
  );
}

export const parseConflictDecision = validateConflictDecision;
export const createConflictDecisionResult = createConflictDecision;

/** Test and persistence helper for the immutable Snapshot boundary. */
export function validateConflictDecisionSnapshot(
  value: unknown,
  snapshot: unknown,
): ConflictDecision {
  return validateConflictDecisionWithSnapshot(value, snapshot);
}
