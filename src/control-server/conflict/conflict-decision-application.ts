import { Prisma, type PrismaClient } from "@prisma/client";

import {
  computeConflictInputHash,
  validateConflictInputScope,
  type ConflictInput,
} from "./conflict-input.js";
import {
  CONFIRMED_CONFLICT,
  validateConflictDecisionWithSnapshot,
  type ConflictDecision,
} from "./conflict-decision.js";
import {
  compareConflictSnapshots,
  readConflictSnapshotInTransaction,
  type ConflictSnapshot,
  type ConflictSnapshotComparison,
  type ConflictSnapshotReferenceKind,
} from "./conflict-snapshot.js";
import { parseProjectId, parseTaskId, type ProjectId, type TaskId } from "@/src/shared/contracts.js";

export const CONFLICT_DECISION_APPLICATION_STALE_CODE =
  "STALE_CONFLICT_DECISION" as const;
export const CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE =
  "RESERVATION_REQUIRED" as const;
export const CONFLICT_DECISION_APPLICATION_CONFLICT_CODE =
  "CONFIRMED_CONFLICT" as const;
export const CONFLICT_DECISION_APPLICATION_NOT_APPLICABLE_CODE =
  "DECISION_NOT_APPLICABLE" as const;
export const CONFLICT_DECISION_APPLICATION_INVALID_CODE =
  "INVALID_APPLICATION_INPUT" as const;

export type ConflictDecisionApplicationCode =
  | typeof CONFLICT_DECISION_APPLICATION_STALE_CODE
  | typeof CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE
  | typeof CONFLICT_DECISION_APPLICATION_CONFLICT_CODE
  | typeof CONFLICT_DECISION_APPLICATION_NOT_APPLICABLE_CODE
  | typeof CONFLICT_DECISION_APPLICATION_INVALID_CODE;

export type ConflictDecisionApplicationRecheckReason =
  | "CONFLICT_INPUT_CHANGED"
  | "RESERVATION_NOT_AVAILABLE";

export type ConflictDecisionApplicationRecheck = Readonly<{
  requested: true;
  reason: ConflictDecisionApplicationRecheckReason;
  changedReferenceKinds: readonly ConflictSnapshotReferenceKind[];
}>;

export type ConflictDecisionApplicationResult =
  | Readonly<{
      status: "allowed";
      eligible: true;
      decision: ConflictDecision;
      currentSnapshot: ConflictSnapshot;
      comparison: ConflictSnapshotComparison;
      reservationRechecked: true;
    }>
  | Readonly<{
      status: "rejected";
      eligible: false;
      code: ConflictDecisionApplicationCode;
      decision: ConflictDecision;
      currentSnapshot: ConflictSnapshot;
      comparison: ConflictSnapshotComparison;
      requiresReevaluation: boolean;
      recheck?: ConflictDecisionApplicationRecheck;
    }>;

export type ConflictDecisionApplicationInput = Readonly<{
  decision: unknown;
  /** Persisted C0 records carry this Snapshot next to the Decision. */
  inputSnapshot?: unknown;
  currentSnapshot: unknown;
  /**
   * Reservation state is deliberately read at the application boundary. It
   * is not part of the immutable Conflict Input hash, so a revision match by
   * itself must never be treated as proof that a Reservation is still held.
   */
  reservationStatuses?: unknown;
}>;

export type ConflictDecisionSnapshotReadInput = Readonly<{
  decision: unknown;
  inputSnapshot?: unknown;
  projectId: unknown;
  taskId: unknown;
}>;

type RecordValue = Record<string, unknown>;

export class ConflictDecisionApplicationValidationError extends Error {
  readonly code = CONFLICT_DECISION_APPLICATION_INVALID_CODE;

  constructor() {
    super("Conflict Decision application input is invalid.");
    this.name = "ConflictDecisionApplicationValidationError";
  }
}

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readField(record: RecordValue, field: string): unknown {
  return Object.prototype.hasOwnProperty.call(record, field) ? record[field] : undefined;
}

function parseIds(value: unknown): { projectId: ProjectId; taskId: TaskId } {
  if (!isRecord(value)) throw new ConflictDecisionApplicationValidationError();
  try {
    return { projectId: parseProjectId(value.projectId), taskId: parseTaskId(value.taskId) };
  } catch {
    throw new ConflictDecisionApplicationValidationError();
  }
}

function validReferenceKind(value: unknown): value is ConflictSnapshotReferenceKind {
  return typeof value === "string" && [
    "PROJECT",
    "TASK",
    "TASK_DEPENDENCY",
    "QUEUE_ENTRY",
    "CLAIM",
    "RESERVATION",
    "REPOSITORY",
    "CONTRACT_VERSION",
    "MAP_VERSION",
    "TASK_IMPACT",
    "EVIDENCE",
  ].includes(value);
}

function validateReference(value: unknown, projectId: ProjectId): void {
  if (!isRecord(value) || value.projectId !== projectId || !validReferenceKind(value.kind)) {
    throw new ConflictDecisionApplicationValidationError();
  }
  if (
    typeof value.referenceId !== "string" ||
    value.referenceId.length === 0 ||
    !Number.isSafeInteger(value.revision) ||
    (value.revision as number) < 0
  ) {
    throw new ConflictDecisionApplicationValidationError();
  }
}

/** Validate a Snapshot supplied by an application caller before comparison. */
async function validateApplicationSnapshot(value: unknown): Promise<ConflictSnapshot> {
  const { projectId, taskId } = parseIds(value);
  if (!isRecord(value) || !Array.isArray(value.references)) {
    throw new ConflictDecisionApplicationValidationError();
  }
  let input: ConflictInput;
  try {
    input = validateConflictInputScope(value.input);
    const expectedHash = await computeConflictInputHash(input);
    if (value.inputHash !== expectedHash) {
      throw new ConflictDecisionApplicationValidationError();
    }
  } catch (error: unknown) {
    if (error instanceof ConflictDecisionApplicationValidationError) throw error;
    throw new ConflictDecisionApplicationValidationError();
  }
  if (input.projectId !== projectId || input.taskContractVersion.taskId !== taskId) {
    throw new ConflictDecisionApplicationValidationError();
  }
  for (const reference of value.references) validateReference(reference, projectId);
  if (
    !isRecord(value.decisionIdentity) ||
    value.decisionIdentity.inputHash !== value.inputHash ||
    value.decisionIdentity.conflictDecisionId !== `conflict-decision:${value.inputHash}`
  ) {
    throw new ConflictDecisionApplicationValidationError();
  }
  return value as unknown as ConflictSnapshot;
}

function changedKinds(comparison: ConflictSnapshotComparison): readonly ConflictSnapshotReferenceKind[] {
  const kinds = new Set<ConflictSnapshotReferenceKind>();
  for (const reference of [...comparison.changedReferences, ...comparison.missingReferences]) {
    kinds.add(reference.kind);
  }
  return Object.freeze([...kinds]);
}

type ReservationStatus = Readonly<{
  reservationId: string;
  revision: number;
  status: string;
}>;

function validateReservationStatuses(value: unknown): readonly ReservationStatus[] {
  if (!Array.isArray(value)) return Object.freeze([]);
  const seen = new Set<string>();
  const statuses = value.map((candidate): ReservationStatus => {
    const revision = isRecord(candidate) && typeof candidate.revision === "number"
      ? candidate.revision
      : undefined;
    if (!isRecord(candidate) ||
      typeof candidate.reservationId !== "string" ||
      candidate.reservationId.length === 0 ||
      revision === undefined ||
      !Number.isSafeInteger(revision) ||
      revision < 0 ||
      typeof candidate.status !== "string" ||
      candidate.status.length === 0 ||
      seen.has(candidate.reservationId)) {
      throw new ConflictDecisionApplicationValidationError();
    }
    seen.add(candidate.reservationId);
    return Object.freeze({
      reservationId: candidate.reservationId,
      revision,
      status: candidate.status,
    });
  });
  return Object.freeze(statuses);
}

function hasCurrentReservation(
  snapshot: ConflictSnapshot,
  statuses: readonly ReservationStatus[],
): boolean {
  const reservationReferences = new Map(
    snapshot.references
      .filter((reference) => reference.kind === "RESERVATION")
      .map((reference) => [reference.referenceId, reference.revision]),
  );
  const statusById = new Map(statuses.map((status) => [status.reservationId, status]));
  return snapshot.input.reservations.some(
    (reservation) => {
      const status = statusById.get(reservation.reservationId);
      return reservation.taskId === snapshot.taskId &&
        status !== undefined &&
        reservationReferences.get(reservation.reservationId) === status.revision &&
        status.status === "HELD";
    },
  );
}

type RawQueryTransaction = Pick<Prisma.TransactionClient, "$queryRaw">;

/**
 * Lock the project and every project-scoped input used by the Snapshot before
 * reading it. The Project lock also serializes FK inserts; child row locks
 * make an already-held Reservation (or another rechecked input) wait until
 * the caller's apply mutation commits.
 */
async function lockConflictDecisionApplicationInputs(
  transaction: RawQueryTransaction,
  projectId: string,
): Promise<void> {
  const statements = [
    Prisma.sql`SELECT "project_id" FROM "projects" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "task_id" FROM "tasks" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "task_plan_id" FROM "task_plans" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "contract_version_id" FROM "contract_versions" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "repository_id" FROM "repositories" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "task_id", "repository_id" FROM "task_repositories" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "map_version_id" FROM "map_versions" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "map_node_id" FROM "map_nodes" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "map_version_node_id" FROM "map_version_nodes" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "task_impact_id" FROM "task_impacts" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "task_id", "depends_on_task_id" FROM "task_dependencies" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "queue_entry_id" FROM "task_queue_entries" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "claim_id" FROM "claims" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "change_reservation_id" FROM "change_reservations" WHERE "project_id" = ${projectId} FOR UPDATE`,
    Prisma.sql`SELECT "evidence_id" FROM "evidence" WHERE "project_id" = ${projectId} FOR UPDATE`,
  ];
  for (const statement of statements) await transaction.$queryRaw(statement);
}

async function readReservationStatuses(
  transaction: Prisma.TransactionClient,
  projectId: ProjectId,
): Promise<readonly ReservationStatus[]> {
  const rows = await transaction.changeReservation.findMany({
    where: { projectId },
    select: { changeReservationId: true, version: true, status: true },
    orderBy: { changeReservationId: "asc" },
  });
  return validateReservationStatuses(rows.map((row) => ({
    reservationId: row.changeReservationId,
    revision: row.version,
    status: row.status,
  })));
}

function rejected(
  decision: ConflictDecision,
  currentSnapshot: ConflictSnapshot,
  comparison: ConflictSnapshotComparison,
  code: ConflictDecisionApplicationCode,
  requiresReevaluation: boolean,
  recheck?: ConflictDecisionApplicationRecheck,
): ConflictDecisionApplicationResult {
  return Object.freeze({
    status: "rejected" as const,
    eligible: false as const,
    code,
    decision,
    currentSnapshot,
    comparison,
    requiresReevaluation,
    ...(recheck === undefined ? {} : { recheck }),
  });
}

/**
 * Apply only the C1 gate. This function never changes Queue, Claim,
 * Reservation, or Task state; callers own that mutation after receiving the
 * `allowed` result in their own optimistic transaction.
 */
export async function evaluateConflictDecisionApplication(
  application: ConflictDecisionApplicationInput,
): Promise<ConflictDecisionApplicationResult> {
  if (!isRecord(application)) throw new ConflictDecisionApplicationValidationError();
  const decisionValue = application.decision;
  const decisionRecord = isRecord(decisionValue) ? decisionValue : undefined;
  const baselineValue = application.inputSnapshot ?? readField(decisionRecord ?? {}, "inputSnapshot");
  if (baselineValue === undefined) throw new ConflictDecisionApplicationValidationError();

  const baselineSnapshot = await validateApplicationSnapshot(baselineValue);
  const currentSnapshot = await validateApplicationSnapshot(application.currentSnapshot);
  const reservationStatuses = validateReservationStatuses(application.reservationStatuses);
  let decision: ConflictDecision;
  try {
    decision = validateConflictDecisionWithSnapshot(decisionValue, baselineSnapshot);
  } catch {
    throw new ConflictDecisionApplicationValidationError();
  }
  if (
    currentSnapshot.projectId !== decision.projectId ||
    currentSnapshot.taskId !== baselineSnapshot.taskId ||
    (decisionRecord !== undefined &&
      readField(decisionRecord, "taskId") !== undefined &&
      readField(decisionRecord, "taskId") !== baselineSnapshot.taskId)
  ) {
    throw new ConflictDecisionApplicationValidationError();
  }

  const comparison = compareConflictSnapshots(baselineSnapshot, currentSnapshot);
  if (decision.result === "NO_CONFLICT" && !hasCurrentReservation(currentSnapshot, reservationStatuses)) {
    return rejected(
      decision,
      currentSnapshot,
      comparison,
      CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE,
      true,
      Object.freeze({
        requested: true,
        reason: "RESERVATION_NOT_AVAILABLE",
        changedReferenceKinds: Object.freeze(["RESERVATION"] as const),
      }),
    );
  }
  if (comparison.changed) {
    const kinds = changedKinds(comparison);
    return rejected(
      decision,
      currentSnapshot,
      comparison,
      CONFLICT_DECISION_APPLICATION_STALE_CODE,
      true,
      Object.freeze({
        requested: true,
        reason: "CONFLICT_INPUT_CHANGED",
        changedReferenceKinds: kinds,
      }),
    );
  }
  if (decision.result === CONFIRMED_CONFLICT) {
    return rejected(
      decision,
      currentSnapshot,
      comparison,
      CONFLICT_DECISION_APPLICATION_CONFLICT_CODE,
      false,
    );
  }
  if (decision.result !== "NO_CONFLICT") {
    return rejected(
      decision,
      currentSnapshot,
      comparison,
      CONFLICT_DECISION_APPLICATION_NOT_APPLICABLE_CODE,
      false,
    );
  }
  return Object.freeze({
    status: "allowed" as const,
    eligible: true as const,
    decision,
    currentSnapshot,
    comparison,
    reservationRechecked: true as const,
  });
}

/** Re-read all C1 inputs from the database immediately before the caller's mutation. */
export async function recheckConflictDecisionApplication(
  database: PrismaClient,
  input: ConflictDecisionSnapshotReadInput,
): Promise<ConflictDecisionApplicationResult> {
  const { projectId, taskId } = parseIds({ projectId: input.projectId, taskId: input.taskId });
  return database.$transaction(async (transaction) => {
    await lockConflictDecisionApplicationInputs(transaction, projectId);
    const currentSnapshot = await readConflictSnapshotInTransaction(transaction, { projectId, taskId });
    const reservationStatuses = await readReservationStatuses(transaction, projectId);
    return evaluateConflictDecisionApplication({ ...input, currentSnapshot, reservationStatuses });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

/**
 * Transaction-bound variant for optimistic apply flows. The caller should
 * perform its state mutation in this same Serializable transaction so a
 * concurrent revision update aborts the transaction instead of applying a
 * stale Decision.
 */
export async function recheckConflictDecisionApplicationInTransaction(
  transaction: Prisma.TransactionClient,
  input: ConflictDecisionSnapshotReadInput,
): Promise<ConflictDecisionApplicationResult> {
  const { projectId, taskId } = parseIds({ projectId: input.projectId, taskId: input.taskId });
  await lockConflictDecisionApplicationInputs(transaction, projectId);
  const currentSnapshot = await readConflictSnapshotInTransaction(transaction, { projectId, taskId });
  const reservationStatuses = await readReservationStatuses(transaction, projectId);
  return evaluateConflictDecisionApplication({ ...input, currentSnapshot, reservationStatuses });
}

export const applyConflictDecision = evaluateConflictDecisionApplication;
export const checkConflictDecisionApplication = evaluateConflictDecisionApplication;
export { ConflictDecisionApplicationValidationError as ConflictDecisionApplicationError };
