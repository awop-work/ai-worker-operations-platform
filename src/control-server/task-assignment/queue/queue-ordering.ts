import type { ConflictEligibilityReasonCode } from "@/src/control-server/conflict/conflict-eligibility-contract.js";
import {
  QUEUE_ACCESS_MODES,
  QUEUE_ENTRY_STATUSES,
  QUEUE_TASK_STATES,
  QueueDependencyCycleError,
  QueueValidationError,
  type QueueDependencyProjection,
  type QueueEntryProjection,
  type QueueEntryReadModel,
  type QueueEvaluationInput,
  type QueueEvaluationResult,
  type QueueInternalState,
  type QueueNextOperator,
  type QueueTaskProjection,
  type QueueWaitingReason,
  type QueueWaitingReasonCode,
} from "./queue-contract.js";
import { parseProjectId, parseTaskId, type ProjectId, type TaskId } from "@/src/shared/contracts.js";

const ACTIVE_QUEUE_STATUS = "QUEUED" as const;

type NormalizedQueueEntry = Omit<QueueEntryProjection, "queueSequence" | "originalEnqueuedAt"> & Readonly<{
  queueSequence: bigint;
  sequence: bigint;
  originalEnqueuedAt: Date;
}>;

type NormalizedTask = QueueTaskProjection & Readonly<{
  queueEntry: NormalizedQueueEntry;
  normalizedDependencies: readonly QueueDependencyProjection[];
  targetIds: readonly string[];
}>;

function invalid(): never {
  throw new QueueValidationError();
}

function normalizeSequence(value: bigint | number): bigint {
  if (typeof value === "bigint") {
    if (value < 0n) return invalid();
    return value;
  }
  if (!Number.isSafeInteger(value) || value < 0) return invalid();
  return BigInt(value);
}

function validDate(value: Date): Date {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return invalid();
  return new Date(value.getTime());
}

function validVersion(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) return invalid();
  return value;
}

function opaqueTargetId(value: string): string {
  if (typeof value !== "string" || value.trim().length === 0 || value !== value.trim()) {
    return invalid();
  }
  return value;
}

function normalizeTask(
  projectId: ProjectId,
  task: QueueTaskProjection,
): NormalizedTask | null {
  if (
    parseProjectId(task.projectId) !== projectId ||
    parseTaskId(task.taskId) !== task.taskId ||
    !QUEUE_TASK_STATES.includes(task.displayState) ||
    !QUEUE_ACCESS_MODES.includes(task.accessMode) ||
    typeof task.manuallyHeld !== "boolean" ||
    typeof task.blockedBeforeQueue !== "boolean" ||
    !Array.isArray(task.targetIds) ||
    !Array.isArray(task.dependencies)
  ) {
    return invalid();
  }

  const targetIds = Object.freeze(task.targetIds.map(opaqueTargetId));
  const normalizedDependencies = Object.freeze(
    task.dependencies.map((dependency) => normalizeDependency(projectId, task.taskId, dependency)),
  );

  if (task.queueEntry === null) return null;
  const entry = normalizeQueueEntry(projectId, task.taskId, task.queueEntry);
  if (entry.status !== ACTIVE_QUEUE_STATUS) return null;
  return Object.freeze({
    ...task,
    projectId,
    taskId: parseTaskId(task.taskId),
    targetIds,
    queueEntry: Object.freeze({
      ...entry,
      originalEnqueuedAt: validDate(task.queueEntry.originalEnqueuedAt ?? task.queueEntry.enqueuedAt),
    }),
    normalizedDependencies,
  });
}

function normalizeQueueEntry(
  projectId: ProjectId,
  taskId: TaskId,
  entry: QueueEntryProjection,
): NormalizedQueueEntry {
  if (
    parseProjectId(entry.projectId) !== projectId ||
    parseTaskId(entry.taskId) !== taskId ||
    typeof entry.queueEntryId !== "string" ||
    entry.queueEntryId.trim().length === 0 ||
    !QUEUE_ENTRY_STATUSES.includes(entry.status) ||
    !Number.isSafeInteger(entry.version) ||
    entry.version < 0
  ) {
    return invalid();
  }

  return Object.freeze({
    ...entry,
    projectId,
    taskId,
    sequence: normalizeSequence(entry.queueSequence),
    queueSequence: normalizeSequence(entry.queueSequence),
    eligibleAt: validDate(entry.eligibleAt),
    enqueuedAt: validDate(entry.enqueuedAt),
    originalEnqueuedAt: validDate(entry.originalEnqueuedAt ?? entry.enqueuedAt),
    version: validVersion(entry.version),
  });
}

function normalizeDependency(
  projectId: ProjectId,
  taskId: TaskId,
  dependency: QueueDependencyProjection,
): QueueDependencyProjection {
  if (
    parseProjectId(dependency.projectId) !== projectId ||
    parseTaskId(dependency.taskId) !== taskId ||
    parseTaskId(dependency.dependsOnTaskId) === taskId ||
    !QUEUE_TASK_STATES.includes(dependency.displayState) ||
    (dependency.version !== undefined &&
      (!Number.isSafeInteger(dependency.version) || dependency.version < 0))
  ) {
    return invalid();
  }
  return Object.freeze({
    ...dependency,
    projectId,
    taskId,
    dependsOnTaskId: parseTaskId(dependency.dependsOnTaskId),
  });
}

function compareDate(left: Date, right: Date): number {
  return left.getTime() - right.getTime();
}

/** Queue insertion time is authoritative; sequence and Task ID make ties deterministic. */
export function compareQueueOrder(
  left: Pick<NormalizedTask, "taskId" | "queueEntry">,
  right: Pick<NormalizedTask, "taskId" | "queueEntry">,
): number {
  const byTime = compareDate(left.queueEntry.enqueuedAt, right.queueEntry.enqueuedAt);
  if (byTime !== 0) return byTime;
  if (left.queueEntry.queueSequence < right.queueEntry.queueSequence) return -1;
  if (left.queueEntry.queueSequence > right.queueEntry.queueSequence) return 1;
  return left.taskId.localeCompare(right.taskId);
}

function sortTasks(tasks: readonly NormalizedTask[]): readonly NormalizedTask[] {
  return Object.freeze([...tasks].sort(compareQueueOrder));
}

function visitDependency(
  taskId: TaskId,
  dependenciesByTask: ReadonlyMap<TaskId, readonly QueueDependencyProjection[]>,
  visiting: Set<TaskId>,
  visited: Set<TaskId>,
  path: TaskId[],
): void {
  if (visited.has(taskId)) return;
  if (visiting.has(taskId)) {
    const start = path.indexOf(taskId);
    throw new QueueDependencyCycleError(
      Object.freeze([...(start < 0 ? path : path.slice(start)), taskId]),
    );
  }

  visiting.add(taskId);
  path.push(taskId);
  for (const dependency of dependenciesByTask.get(taskId) ?? []) {
    visitDependency(dependency.dependsOnTaskId, dependenciesByTask, visiting, visited, path);
  }
  path.pop();
  visiting.delete(taskId);
  visited.add(taskId);
}

export function assertDependencyGraphAcyclic(
  projectId: ProjectId,
  tasks: readonly QueueTaskProjection[],
): void {
  const dependenciesByTask = new Map<TaskId, readonly QueueDependencyProjection[]>();
  for (const task of tasks) {
    if (parseProjectId(task.projectId) !== projectId) return invalid();
    const taskId = parseTaskId(task.taskId);
    if (dependenciesByTask.has(taskId)) return invalid();
    const dependencies = task.dependencies.map((dependency) =>
      normalizeDependency(projectId, taskId, dependency),
    );
    dependenciesByTask.set(taskId, dependencies);
  }

  const visiting = new Set<TaskId>();
  const visited = new Set<TaskId>();
  for (const taskId of dependenciesByTask.keys()) {
    visitDependency(taskId, dependenciesByTask, visiting, visited, []);
  }
}

function intersect(left: readonly string[], right: readonly string[]): boolean {
  const rightSet = new Set(right);
  return left.some((value) => rightSet.has(value));
}

function priorTaskCanBlock(task: NormalizedTask): boolean {
  return (
    task.queueEntry.status === ACTIVE_QUEUE_STATUS &&
    task.displayState !== "DONE" &&
    task.displayState !== "CANCELED" &&
    !task.manuallyHeld &&
    !task.blockedBeforeQueue
  );
}

function fifoPredecessor(
  candidate: NormalizedTask,
  contentionSet: readonly NormalizedTask[],
): NormalizedTask | null {
  const candidateIndex = contentionSet.indexOf(candidate);
  if (candidateIndex <= 0) return null;
  return contentionSet[candidateIndex - 1] ?? null;
}

function explicitlyContends(left: NormalizedTask, right: NormalizedTask): boolean {
  if (left.conflict?.conflictingTaskIds.includes(right.taskId) === true) return true;
  return right.conflict?.conflictingTaskIds.includes(left.taskId) === true;
}

function tasksContend(left: NormalizedTask, right: NormalizedTask): boolean {
  if (left.accessMode === "READ" && right.accessMode === "READ") return false;
  if (intersect(left.targetIds, right.targetIds)) return true;
  return explicitlyContends(left, right);
}

function contentionSets(
  orderedTasks: readonly NormalizedTask[],
): ReadonlyMap<TaskId, readonly NormalizedTask[]> {
  const participants = orderedTasks.filter(priorTaskCanBlock);
  const parent = new Map<TaskId, TaskId>(participants.map((task) => [task.taskId, task.taskId]));

  function find(taskId: TaskId): TaskId {
    const current = parent.get(taskId);
    if (current === undefined) return taskId;
    if (current === taskId) return current;
    const root = find(current);
    parent.set(taskId, root);
    return root;
  }

  function union(left: TaskId, right: TaskId): void {
    const leftRoot = find(left);
    const rightRoot = find(right);
    if (leftRoot !== rightRoot) parent.set(rightRoot, leftRoot);
  }

  for (let leftIndex = 0; leftIndex < participants.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < participants.length; rightIndex += 1) {
      const left = participants[leftIndex];
      const right = participants[rightIndex];
      if (left !== undefined && right !== undefined && tasksContend(left, right)) {
        union(left.taskId, right.taskId);
      }
    }
  }

  const setsByRoot = new Map<TaskId, NormalizedTask[]>();
  for (const task of participants) {
    const root = find(task.taskId);
    const set = setsByRoot.get(root);
    if (set === undefined) {
      setsByRoot.set(root, [task]);
    } else {
      set.push(task);
    }
  }

  const byTaskId = new Map<TaskId, readonly NormalizedTask[]>();
  for (const set of setsByRoot.values()) {
    const frozenSet = Object.freeze(set.slice());
    for (const task of frozenSet) byTaskId.set(task.taskId, frozenSet);
  }
  return byTaskId;
}

function contentionPosition(
  task: NormalizedTask,
  contentionSetByTaskId: ReadonlyMap<TaskId, readonly NormalizedTask[]>,
): number | null {
  const contentionSet = contentionSetByTaskId.get(task.taskId);
  if (contentionSet === undefined) return null;
  const position = contentionSet.indexOf(task);
  if (position < 0) return null;
  return position;
}

function contentionSetFor(
  task: NormalizedTask,
  contentionSetByTaskId: ReadonlyMap<TaskId, readonly NormalizedTask[]>,
): readonly NormalizedTask[] {
  return contentionSetByTaskId.get(task.taskId) ?? Object.freeze([task]);
}

function waitingForTurnReason(task: NormalizedTask): QueueWaitingReason {
  const conflict = task.conflict;
  return waitingReason(
    "WAITING_FOR_TURN",
    conflict?.reason ?? "An earlier Task in the same contention set has the turn.",
    conflict?.releaseCondition ??
      "The predecessor must finish or be reevaluated; then reread Queue and Conflict Decision state before receipt.",
    "SYSTEM",
    {
      predecessorTaskId: conflict?.conflictingTaskIds[0] ?? null,
      conflictReasonCode: "WAITING_FOR_TURN",
    },
  );
}

function ensureQueueHead(
  task: NormalizedTask,
  contentionSetByTaskId: ReadonlyMap<TaskId, readonly NormalizedTask[]>,
): QueueWaitingReason | null {
  const predecessor = fifoPredecessor(task, contentionSetFor(task, contentionSetByTaskId));
  if (predecessor === null) return null;
  return waitingReason(
    "WAITING_FOR_TURN",
    "An earlier Task in the same contention set has the turn.",
    "The predecessor must finish or be reevaluated; then reread Queue and Conflict Decision state before receipt.",
    "SYSTEM",
    { predecessorTaskId: predecessor.taskId },
  );
}

function waitingReason(
  code: QueueWaitingReasonCode,
  reason: string,
  releaseCondition: string,
  nextOperator: QueueNextOperator,
  options: Readonly<{
    predecessorTaskId?: TaskId | null;
    dependencyTaskIds?: readonly TaskId[];
    conflictReasonCode?: ConflictEligibilityReasonCode;
  }> = {},
): QueueWaitingReason {
  return Object.freeze({
    code,
    reason,
    nextOperator,
    releaseCondition,
    predecessorTaskId: options.predecessorTaskId ?? null,
    dependencyTaskIds: Object.freeze([...(options.dependencyTaskIds ?? [])]),
    ...(options.conflictReasonCode === undefined
      ? {}
      : { conflictReasonCode: options.conflictReasonCode }),
  });
}

function dependencyReason(task: NormalizedTask): QueueWaitingReason | null {
  const incomplete = task.normalizedDependencies.filter(
    (dependency) => dependency.displayState !== "DONE",
  );
  if (incomplete.length === 0) return null;
  const dependencyTaskIds = Object.freeze(
    incomplete.map((dependency) => dependency.dependsOnTaskId),
  );
  const canceled = incomplete.some((dependency) => dependency.displayState === "CANCELED");
  return waitingReason(
    canceled ? "DEPENDENCY_CANCELED" : "DEPENDENCY_INCOMPLETE",
    canceled
      ? "A prerequisite Task was canceled and cannot satisfy the dependency."
      : "A prerequisite Task has not completed.",
    canceled
      ? "A replacement prerequisite must be established, or the dependency must be resolved, then Queue state must be reevaluated."
      : "Every prerequisite Task must be DONE; then reread the Task, Queue, and Conflict Decision state.",
    "SYSTEM",
    { dependencyTaskIds, predecessorTaskId: dependencyTaskIds[0] ?? null },
  );
}

function conflictReason(task: NormalizedTask): {
  state: QueueInternalState;
  reason: QueueWaitingReason | null;
} {
  const conflict = task.conflict;
  if (conflict === null) {
    return {
      state: "BLOCKED",
      reason: waitingReason(
        "CONFLICT_RECHECK_REQUIRED",
        "The current Conflict Eligibility result is missing.",
        "Read the current Conflict Decision and re-evaluate this Queue entry before receipt.",
        "SYSTEM",
      ),
    };
  }

  if (
    (conflict.state === "ELIGIBLE" && !conflict.eligible) ||
    (conflict.state !== "ELIGIBLE" && conflict.eligible)
  ) {
    return {
      state: "BLOCKED",
      reason: waitingReason(
        "CONFLICT_RECHECK_REQUIRED",
        "The Conflict Eligibility projection is inconsistent.",
        "Read the current Conflict Decision and re-evaluate this Queue entry before receipt.",
        "SYSTEM",
      ),
    };
  }

  if (
    conflict.state === "RECHECK_REQUIRED" ||
    conflict.reasonCode === "STALE_CONFLICT_DECISION" ||
    conflict.reasonCode === "RESERVATION_REQUIRED"
  ) {
    return {
      state: "BLOCKED",
      reason: waitingReason(
        "CONFLICT_RECHECK_REQUIRED",
        conflict.reason,
        conflict.releaseCondition,
        "SYSTEM",
        { conflictReasonCode: conflict.reasonCode },
      ),
    };
  }

  if (
    conflict.state === "WAITING" &&
    conflict.reasonCode === "WAITING_FOR_TURN" &&
    conflict.decisionResult === "WAITING_FOR_TURN"
  ) {
    return { state: "WAITING", reason: waitingForTurnReason(task) };
  }

  if (
    conflict.state === "BLOCKED" ||
    conflict.reasonCode === "CONFIRMED_CONFLICT" ||
    conflict.reasonCode === "NEEDS_HUMAN_DECISION" ||
    conflict.reasonCode === "DECISION_NOT_APPLICABLE"
  ) {
    return {
      state: "BLOCKED",
      reason: waitingReason(
        "CONFLICT_BLOCKED",
        conflict.reason,
        conflict.releaseCondition,
        "CONFLICT_REVIEWER",
        { conflictReasonCode: conflict.reasonCode },
      ),
    };
  }

  if (conflict.reasonCode === "DEPENDENCY" || conflict.decisionResult === "DEPENDENCY") {
    return {
      state: "WAITING",
      reason: waitingReason(
        "DEPENDENCY_INCOMPLETE",
        conflict.reason,
        conflict.releaseCondition,
        "SYSTEM",
        {
          dependencyTaskIds: conflict.conflictingTaskIds,
          predecessorTaskId: conflict.conflictingTaskIds[0] ?? null,
          conflictReasonCode: conflict.reasonCode,
        },
      ),
    };
  }

  return { state: "ELIGIBLE", reason: null };
}

function evaluateTask(
  task: NormalizedTask,
  contentionSetByTaskId: ReadonlyMap<TaskId, readonly NormalizedTask[]>,
  now: Date,
): { state: QueueInternalState; reason: QueueWaitingReason | null } {
  if (task.manuallyHeld) {
    return {
      state: "WAITING",
      reason: waitingReason(
        "MANUAL_HOLD",
        "The Queue entry is held by an authorized user.",
        "An authorized user removes the hold; this Task is re-enqueued at the Queue tail with a new Queue timestamp.",
        "PROJECT_ADMIN_OR_MEMBER",
      ),
    };
  }

  if (task.blockedBeforeQueue) {
    return {
      state: "WAITING",
      reason: waitingReason(
        "BLOCKED_BEFORE_QUEUE",
        "The Task was blocked before it became executable.",
        "Resolve the blocking condition, then re-enqueue the Task at the Queue tail with a new Queue timestamp.",
        "SYSTEM",
      ),
    };
  }

  if (task.displayState !== "READY") {
    return {
      state: "BLOCKED",
      reason: waitingReason(
        "TASK_NOT_READY",
        "The Task is not in the READY state for receipt.",
        "The Task must return to READY and the latest Queue and Conflict state must be reevaluated.",
        "SYSTEM",
      ),
    };
  }

  if (now.getTime() < task.queueEntry.eligibleAt.getTime()) {
    return {
      state: "WAITING",
      reason: waitingReason(
        "NOT_ELIGIBLE_YET",
        "The Queue entry has not reached its eligible time.",
        "Reevaluate after the eligible time; the original Queue timestamp remains unchanged.",
        "SYSTEM",
      ),
    };
  }

  const dependency = dependencyReason(task);
  if (dependency !== null) return { state: "WAITING", reason: dependency };

  const conflict = conflictReason(task);
  if (conflict.reason !== null) return conflict;

  const queueHeadReason = ensureQueueHead(task, contentionSetByTaskId);
  if (queueHeadReason !== null) return { state: "WAITING", reason: queueHeadReason };

  return { state: "ELIGIBLE", reason: null };
}

function readModel(
  task: NormalizedTask,
  state: QueueInternalState,
  reason: QueueWaitingReason | null,
  position: number | null,
  isNext: boolean,
  now: Date,
): QueueEntryReadModel {
  const eligible = state === "ELIGIBLE";
  return Object.freeze({
    projectId: task.projectId,
    taskId: task.taskId,
    queueEntryId: task.queueEntry.queueEntryId,
    queueSequence: task.queueEntry.queueSequence,
    enqueuedAt: task.queueEntry.enqueuedAt,
    originalEnqueuedAt: task.queueEntry.originalEnqueuedAt,
    eligibleAt: task.queueEntry.eligibleAt,
    eligibleAtReached: now.getTime() >= task.queueEntry.eligibleAt.getTime(),
    version: task.queueEntry.version,
    internalState: state,
    displayState: eligible ? "READY" : "WAITING",
    eligible,
    receivable: eligible && isNext,
    queuePosition: position,
    isNext: eligible && isNext,
    waitingReason: reason,
  });
}

function validateInput(input: QueueEvaluationInput): {
  projectId: ProjectId;
  tasks: readonly NormalizedTask[];
  now: Date;
} {
  let projectId: ProjectId;
  try {
    projectId = parseProjectId(input.projectId);
  } catch {
    return invalid();
  }
  if (!Array.isArray(input.tasks)) return invalid();
  const now = input.now === undefined ? new Date() : validDate(input.now);
  const parsed = input.tasks.map((task) => normalizeTask(projectId, task));
  assertDependencyGraphAcyclic(projectId, input.tasks);
  const normalized = parsed.filter((task): task is NormalizedTask => task !== null);
  const taskIds = new Set<TaskId>();
  const queueEntryIds = new Set<string>();
  const sequences = new Set<bigint>();
  for (const task of normalized) {
    if (taskIds.has(task.taskId) || queueEntryIds.has(task.queueEntry.queueEntryId) || sequences.has(task.queueEntry.queueSequence)) {
      return invalid();
    }
    taskIds.add(task.taskId);
    queueEntryIds.add(task.queueEntry.queueEntryId);
    sequences.add(task.queueEntry.queueSequence);
  }
  return { projectId, tasks: Object.freeze(normalized), now };
}

export function evaluateQueue(input: QueueEvaluationInput): QueueEvaluationResult {
  const { tasks, now } = validateInput(input);
  const orderedTasks = sortTasks(tasks);
  const contentionSetByTaskId = contentionSets(orderedTasks);
  const evaluated = orderedTasks.map((task) => ({
    task,
    ...evaluateTask(task, contentionSetByTaskId, now),
  }));
  return Object.freeze(
    evaluated.map((entry) => {
      const position = contentionPosition(entry.task, contentionSetByTaskId);
      return readModel(entry.task, entry.state, entry.reason, position, position === 0, now);
    }),
  );
}

export const evaluateQueueOrdering = evaluateQueue;
export const reevaluateQueue = evaluateQueue;
