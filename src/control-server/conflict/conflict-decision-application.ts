import { Prisma } from "@prisma/client";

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
import {
  assertCurrentGeneration,
  GenerationFenceError,
} from "@/src/control-server/persistence/generation-fence.js";
import {
  createTransactionBoundConflictDecisionRepository,
} from "@/src/control-server/persistence/conflict-decision-repository.js";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import { parseProjectId, parseTaskId, type ProjectId, type TaskId } from "@/src/awop-protocol/contracts";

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

export const INITIAL_QUEUE_OR_RECEIPT = "INITIAL_QUEUE_OR_RECEIPT" as const;
export const WAITING_RESUME = "WAITING_RESUME" as const;
export const CONFLICT_DECISION_APPLICATION_PHASES = Object.freeze([
  INITIAL_QUEUE_OR_RECEIPT,
  WAITING_RESUME,
] as const);

export type ConflictDecisionApplicationPhase =
  (typeof CONFLICT_DECISION_APPLICATION_PHASES)[number];

export type ConflictDecisionApplicationCode =
  | typeof CONFLICT_DECISION_APPLICATION_STALE_CODE
  | typeof CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE
  | typeof CONFLICT_DECISION_APPLICATION_CONFLICT_CODE
  | typeof CONFLICT_DECISION_APPLICATION_NOT_APPLICABLE_CODE
  | typeof CONFLICT_DECISION_APPLICATION_INVALID_CODE;

export type ConflictDecisionApplicationRecheckReason =
  | "CONFLICT_INPUT_CHANGED"
  | "RESERVATION_NOT_AVAILABLE"
  | "RESTORE_GENERATION_CHANGED";

export type ConflictDecisionApplicationRecheck = Readonly<{
  requested: true;
  reason: ConflictDecisionApplicationRecheckReason;
  changedReferenceKinds: readonly ConflictSnapshotReferenceKind[];
}>;

type ConflictDecisionApplicationEvaluationResult =
  | Readonly<{
      status: "allowed";
      eligible: true;
      phase: ConflictDecisionApplicationPhase;
      decision: ConflictDecision;
      currentSnapshot: ConflictSnapshot;
      comparison: ConflictSnapshotComparison;
      reservationRechecked: true;
    }>
  | Readonly<{
      status: "rejected";
      eligible: false;
      phase: ConflictDecisionApplicationPhase;
      code: ConflictDecisionApplicationCode;
      decision: ConflictDecision;
      currentSnapshot: ConflictSnapshot;
      comparison: ConflictSnapshotComparison;
      requiresReevaluation: boolean;
      recheck?: ConflictDecisionApplicationRecheck;
    }>;

const conflictDecisionApplicationBrand: unique symbol = Symbol("ConflictDecisionApplicationResult");
type ConflictDecisionApplicationBrand = Readonly<{
  readonly [conflictDecisionApplicationBrand]: true;
}>;

/** Only the transaction-bound gate can produce a result accepted by Eligibility. */
export type ConflictDecisionApplicationResult =
  ConflictDecisionApplicationEvaluationResult & ConflictDecisionApplicationBrand;

/** @internal Test-only result from the pure evaluator; it is not Eligibility input. */
export type ConflictDecisionApplicationTestResult =
  ConflictDecisionApplicationEvaluationResult;

const trustedApplicationResults = new WeakSet<object>();

function trustApplicationResult(
  result: ConflictDecisionApplicationEvaluationResult,
): ConflictDecisionApplicationResult {
  const trusted = Object.freeze({
    ...result,
    [conflictDecisionApplicationBrand]: true as const,
  });
  trustedApplicationResults.add(trusted);
  return trusted;
}

export function isConflictDecisionApplicationResult(
  value: unknown,
): value is ConflictDecisionApplicationResult {
  return typeof value === "object" && value !== null && trustedApplicationResults.has(value);
}

export type ConflictDecisionApplicationInput = Readonly<{
  /** Pure evaluation may infer the legacy phase; transaction-bound callers must provide it. */
  phase?: unknown;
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
  /** Required at the transaction-bound application boundary. */
  phase: unknown;
  projectContext: unknown;
  conflictDecisionId: unknown;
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

function parseProjectContext(value: unknown): ProjectContext {
  try {
    return requireProjectContext(value);
  } catch {
    throw new ConflictDecisionApplicationValidationError();
  }
}

function parseTaskIdInput(value: unknown): TaskId {
  try {
    return parseTaskId(value);
  } catch {
    throw new ConflictDecisionApplicationValidationError();
  }
}

function parseConflictDecisionId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value)
  ) {
    throw new ConflictDecisionApplicationValidationError();
  }
  return value;
}

function parseApplicationPhase(
  value: unknown,
): ConflictDecisionApplicationPhase | undefined {
  if (value === undefined) return undefined;
  if (value === INITIAL_QUEUE_OR_RECEIPT || value === WAITING_RESUME) return value;
  throw new ConflictDecisionApplicationValidationError();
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
  const reservationReferences = new Map<string, number>();
  for (const reference of value.references) {
    if (reference.kind !== "RESERVATION") continue;
    if (reservationReferences.has(reference.referenceId)) {
      throw new ConflictDecisionApplicationValidationError();
    }
    reservationReferences.set(reference.referenceId, reference.revision);
  }
  for (const reservation of input.reservations) {
    if (!reservationReferences.has(reservation.reservationId)) {
      throw new ConflictDecisionApplicationValidationError();
    }
  }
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

/** Confirm that every Reservation represented by the current Snapshot was re-read. */
function hasRecheckedReservations(
  snapshot: ConflictSnapshot,
  statuses: readonly ReservationStatus[],
): boolean {
  const reservationReferences = new Map(
    snapshot.references
      .filter((reference) => reference.kind === "RESERVATION")
      .map((reference) => [reference.referenceId, reference.revision]),
  );
  const statusById = new Map(statuses.map((status) => [status.reservationId, status]));
  return snapshot.input.reservations.every((reservation) => {
    const status = statusById.get(reservation.reservationId);
    return status !== undefined &&
      reservationReferences.get(reservation.reservationId) === status.revision;
  });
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
    Prisma.sql`SELECT "conflict_decision_id" FROM "conflict_decisions" WHERE "project_id" = ${projectId} FOR UPDATE`,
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
  phase: ConflictDecisionApplicationPhase,
  decision: ConflictDecision,
  currentSnapshot: ConflictSnapshot,
  comparison: ConflictSnapshotComparison,
  code: ConflictDecisionApplicationCode,
  requiresReevaluation: boolean,
  recheck?: ConflictDecisionApplicationRecheck,
): ConflictDecisionApplicationEvaluationResult {
  return Object.freeze({
    status: "rejected" as const,
    eligible: false as const,
    phase,
    code,
    decision,
    currentSnapshot,
    comparison,
    requiresReevaluation,
    ...(recheck === undefined ? {} : { recheck }),
  });
}

function rejectRestoreGeneration(
  result: ConflictDecisionApplicationEvaluationResult,
): ConflictDecisionApplicationEvaluationResult {
  return rejected(
    result.phase,
    result.decision,
    result.currentSnapshot,
    result.comparison,
    CONFLICT_DECISION_APPLICATION_STALE_CODE,
    true,
    Object.freeze({
      requested: true,
      reason: "RESTORE_GENERATION_CHANGED",
      changedReferenceKinds: Object.freeze([] as const),
    }),
  );
}

/**
 * Apply only the C1 gate. This function never changes Queue, Claim,
 * Reservation, or Task state; callers own that mutation after receiving the
 * `allowed` result in their own optimistic transaction.
 */
async function evaluateConflictDecisionApplication(
  application: ConflictDecisionApplicationInput,
): Promise<ConflictDecisionApplicationEvaluationResult> {
  if (!isRecord(application)) throw new ConflictDecisionApplicationValidationError();
  const requestedPhase = parseApplicationPhase(application.phase);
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

  // The pure IP-06 projection predates the explicit receipt phase. Preserve
  // its side-effect-free call shape while making a real transaction-bound
  // application require the phase at its own boundary.
  const phase = requestedPhase ?? (
    currentSnapshot.input.reservations.some(
      (reservation) => reservation.taskId === currentSnapshot.taskId,
    )
      ? WAITING_RESUME
      : INITIAL_QUEUE_OR_RECEIPT
  );
  const comparison = compareConflictSnapshots(baselineSnapshot, currentSnapshot);
  if (
    phase === WAITING_RESUME &&
    decision.result === "NO_CONFLICT" &&
    !hasCurrentReservation(currentSnapshot, reservationStatuses)
  ) {
    return rejected(
      phase,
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
      phase,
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
  if (
    phase === INITIAL_QUEUE_OR_RECEIPT &&
    decision.result === "NO_CONFLICT" &&
    !hasRecheckedReservations(currentSnapshot, reservationStatuses)
  ) {
    return rejected(
      phase,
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
  if (decision.result === CONFIRMED_CONFLICT) {
    return rejected(
      phase,
      decision,
      currentSnapshot,
      comparison,
      CONFLICT_DECISION_APPLICATION_CONFLICT_CODE,
      false,
    );
  }
  if (decision.result !== "NO_CONFLICT") {
    return rejected(
      phase,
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
    phase,
    decision,
    currentSnapshot,
    comparison,
    reservationRechecked: true as const,
  });
}

/**
 * @internal
 * Test-only access to the pure evaluator. Its result is deliberately not
 * branded and cannot be passed to the real Eligibility contract.
 */
export async function evaluateConflictDecisionApplicationForTesting(
  application: ConflictDecisionApplicationInput,
): Promise<ConflictDecisionApplicationTestResult> {
  return evaluateConflictDecisionApplication(application);
}

/**
 * Re-read the application inputs inside the caller-owned Serializable
 * transaction. The caller must keep its Queue, Claim, Reservation, or Task
 * mutation in this same transaction; this function never starts or commits a
 * transaction and never performs that mutation itself.
 */
export async function recheckConflictDecisionApplicationInTransaction(
  transaction: Prisma.TransactionClient,
  input: ConflictDecisionSnapshotReadInput,
): Promise<ConflictDecisionApplicationResult> {
  const phase = parseApplicationPhase(input.phase);
  if (phase === undefined) throw new ConflictDecisionApplicationValidationError();
  const projectContext = parseProjectContext(input.projectContext);
  const projectId = projectContext.projectId;
  const taskId = parseTaskIdInput(input.taskId);
  const conflictDecisionId = parseConflictDecisionId(input.conflictDecisionId);
  await lockConflictDecisionApplicationInputs(transaction, projectId);
  const persistedDecision = await createTransactionBoundConflictDecisionRepository(transaction).read({
    projectContext,
    conflictDecisionId,
  });
  if (
    persistedDecision === null ||
    persistedDecision.projectId !== projectId ||
    persistedDecision.taskId !== taskId
  ) {
    throw new ConflictDecisionApplicationValidationError();
  }
  const currentSnapshot = await readConflictSnapshotInTransaction(transaction, { projectId, taskId });
  const reservationStatuses = await readReservationStatuses(transaction, projectId);
  const result = await evaluateConflictDecisionApplication({
    phase,
    decision: persistedDecision,
    inputSnapshot: persistedDecision.inputSnapshot,
    currentSnapshot,
    reservationStatuses,
  });
  try {
    await assertCurrentGeneration(
      transaction,
      persistedDecision.restoreGeneration,
    );
  } catch (error: unknown) {
    if (!(error instanceof GenerationFenceError)) throw error;
    return trustApplicationResult(rejectRestoreGeneration(result));
  }
  return trustApplicationResult(result);
}

export { ConflictDecisionApplicationValidationError as ConflictDecisionApplicationError };
