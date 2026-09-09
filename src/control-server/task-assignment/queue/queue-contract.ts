import type {
  ConflictEligibilityReasonCode,
  ConflictEligibilityResult,
  ConflictEligibilityState,
} from "@/src/control-server/conflict/conflict-eligibility-contract.js";
import {
  parseProjectId,
  parseTaskId,
  type ProjectId,
  type TaskId,
} from "@/src/awop-protocol/contracts";

export const QUEUE_ENTRY_STATUSES = Object.freeze([
  "QUEUED",
  "DEQUEUED",
  "REMOVED",
  "INVALIDATED",
] as const);

export type QueueEntryStatus = (typeof QUEUE_ENTRY_STATUSES)[number];

export const QUEUE_TASK_STATES = Object.freeze([
  "READY",
  "IN_PROGRESS",
  "WAITING",
  "REVIEW",
  "CANCELING",
  "DONE",
  "CANCELED",
] as const);

export type QueueTaskState = (typeof QUEUE_TASK_STATES)[number];

export const QUEUE_ACCESS_MODES = Object.freeze(["READ", "WRITE"] as const);
export type QueueAccessMode = (typeof QUEUE_ACCESS_MODES)[number];

/** Internal reason codes. BLOCKED is never a public Task display state. */
export const QUEUE_WAITING_REASON_CODES = Object.freeze([
  "DEPENDENCY_INCOMPLETE",
  "DEPENDENCY_CANCELED",
  "WAITING_FOR_TURN",
  "MANUAL_HOLD",
  "BLOCKED_BEFORE_QUEUE",
  "NOT_ELIGIBLE_YET",
  "CONFLICT_BLOCKED",
  "CONFLICT_RECHECK_REQUIRED",
  "TASK_NOT_READY",
] as const);

export type QueueWaitingReasonCode =
  (typeof QUEUE_WAITING_REASON_CODES)[number];

export const QUEUE_INTERNAL_STATES = Object.freeze([
  "ELIGIBLE",
  "WAITING",
  "BLOCKED",
] as const);

export type QueueInternalState = (typeof QUEUE_INTERNAL_STATES)[number];

export const QUEUE_NEXT_OPERATORS = Object.freeze([
  "SYSTEM",
  "PROJECT_ADMIN_OR_MEMBER",
  "CONFLICT_REVIEWER",
] as const);

export type QueueNextOperator = (typeof QUEUE_NEXT_OPERATORS)[number];

export type QueueEntryProjection = Readonly<{
  projectId: ProjectId;
  queueEntryId: string;
  taskId: TaskId;
  queueSequence: bigint | number;
  status: QueueEntryStatus;
  eligibleAt: Date;
  enqueuedAt: Date;
  /** Set only by an adapter that retained the first queue timestamp. */
  originalEnqueuedAt?: Date;
  version: number;
}>;

export type QueueDependencyState = QueueTaskState;

export type QueueDependencyProjection = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  dependsOnTaskId: TaskId;
  displayState: QueueDependencyState;
  version?: number;
}>;

/**
 * This is a small read projection of the existing Conflict Eligibility
 * contract. Queue code consumes the result; it does not calculate conflicts.
 */
export type QueueConflictProjection = Readonly<{
  eligible: boolean;
  state: ConflictEligibilityState;
  reasonCode: ConflictEligibilityReasonCode;
  decisionResult: ConflictEligibilityResult["decisionResult"];
  conflictDecisionId: string;
  decisionVersion: number;
  targetNodeIds: readonly string[];
  conflictingTaskIds: readonly TaskId[];
  reason: string;
  releaseCondition: string;
}>;

export type QueueTaskProjection = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  displayState: QueueTaskState;
  accessMode: QueueAccessMode;
  targetIds: readonly string[];
  queueEntry: QueueEntryProjection | null;
  dependencies: readonly QueueDependencyProjection[];
  /** null is fail-closed: a Queue decision cannot be made without it. */
  conflict: QueueConflictProjection | null;
  manuallyHeld: boolean;
  /** A pre-Queue blocker is re-enqueued at the tail after recovery. */
  blockedBeforeQueue: boolean;
}>;

export type QueueWaitingReason = Readonly<{
  code: QueueWaitingReasonCode;
  reason: string;
  nextOperator: QueueNextOperator;
  releaseCondition: string;
  predecessorTaskId: TaskId | null;
  dependencyTaskIds: readonly TaskId[];
  conflictReasonCode?: ConflictEligibilityReasonCode;
}>;

export type QueueEntryReadModel = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  queueEntryId: string;
  queueSequence: bigint;
  enqueuedAt: Date;
  originalEnqueuedAt: Date;
  eligibleAt: Date;
  eligibleAtReached: boolean;
  version: number;
  internalState: QueueInternalState;
  /** The UI-facing state remains WAITING; BLOCKED is internal metadata. */
  displayState: "READY" | "WAITING";
  eligible: boolean;
  receivable: boolean;
  queuePosition: number | null;
  isNext: boolean;
  waitingReason: QueueWaitingReason | null;
}>;

export type QueueEvaluationInput = Readonly<{
  projectId: ProjectId;
  tasks: readonly QueueTaskProjection[];
  now?: Date;
}>;

export type QueueEvaluationResult = readonly QueueEntryReadModel[];

export class QueueValidationError extends Error {
  readonly code = "QUEUE_INPUT_INVALID" as const;

  constructor() {
    super("Queue input is invalid.");
    this.name = "QueueValidationError";
  }
}

export class QueueDependencyCycleError extends Error {
  readonly code = "QUEUE_DEPENDENCY_CYCLE" as const;

  constructor(readonly cycle: readonly TaskId[]) {
    super("Task dependency graph contains a cycle.");
    this.name = "QueueDependencyCycleError";
  }
}

export function projectConflictEligibility(
  value: ConflictEligibilityResult,
): QueueConflictProjection {
  if (typeof value !== "object" || value === null) {
    throw new QueueValidationError();
  }

  const decision = value.decision;
  if (
    typeof decision !== "object" ||
    decision === null ||
    !Array.isArray(decision.conflictingTaskIds)
  ) {
    throw new QueueValidationError();
  }
  const taskIds = decision.conflictingTaskIds.map((taskId) => {
    try {
      return parseTaskId(taskId);
    } catch {
      throw new QueueValidationError();
    }
  });

  if (
    typeof value.eligible !== "boolean" ||
    typeof value.conflictDecisionId !== "string" ||
    value.conflictDecisionId.length === 0 ||
    !Number.isSafeInteger(value.decisionVersion) ||
    value.decisionVersion < 0 ||
    !Array.isArray(value.targetNodeIds) ||
    value.targetNodeIds.some(
      (targetNodeId) =>
        typeof targetNodeId !== "string" || targetNodeId.trim().length === 0,
    ) ||
    typeof value.reason !== "string" ||
    value.reason.trim().length === 0 ||
    typeof value.releaseCondition !== "string" ||
    value.releaseCondition.trim().length === 0
  ) {
    throw new QueueValidationError();
  }

  return Object.freeze({
    eligible: value.eligible,
    state: value.state,
    reasonCode: value.reasonCode,
    decisionResult: value.decisionResult,
    conflictDecisionId: value.conflictDecisionId,
    decisionVersion: value.decisionVersion,
    targetNodeIds: Object.freeze([...value.targetNodeIds]),
    conflictingTaskIds: Object.freeze(taskIds),
    reason: value.reason,
    releaseCondition: value.releaseCondition,
  });
}

export function createQueueProjectId(value: unknown): ProjectId {
  try {
    return parseProjectId(value);
  } catch {
    throw new QueueValidationError();
  }
}
