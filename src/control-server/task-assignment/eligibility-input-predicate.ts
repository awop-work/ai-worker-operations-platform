import type { RunnerAvailabilitySnapshot } from "@/src/shared/runner-protocol-contract.js";
// @ts-expect-error TS5097 -- Web build resolves the source .ts module directly.
import type { RunnerSession } from "@/src/awop-protocol/runner-transport-contract.ts";
import type {
  ConflictEligibilityResult,
} from "@/src/control-server/conflict/conflict-eligibility-contract.js";
import type { MembershipRecord } from "@/src/control-server/persistence/membership-repository.js";
import type {
  RepositoryRunnerBindingRecord,
} from "@/src/control-server/persistence/repository-runner-binding.js";
import type {
  MapVersionInput,
} from "@/src/control-server/persistence/map-constraints.js";
import type {
  ProjectRolePermissionRecord,
} from "@/src/control-server/authorization/role-permissions-contract.js";
import type {
  ProjectId,
  RunnerId,
  TaskId,
} from "@/src/shared/contracts.js";

/**
 * The version vector is assembled by the owning read boundaries before this
 * predicate is called.  The predicate never reads a repository, clock, or
 * Runner; it only compares the supplied projections with this vector.
 */
export type EligibilityInputVersion = Readonly<{
  membership: number;
  permission: number;
  task: number;
  taskGroup: number | null;
  dependencies: number;
  conflictDecision: number;
  map: number;
  queue: number;
  runner: number;
  runnerSession: number;
  restoreGeneration: number;
  binding: number;
  adapter: number;
  executionLimits: number;
  executionSlots: number;
}>;

export type EligibilityMembership = Readonly<
  Pick<
    MembershipRecord,
    "projectId" | "userId" | "roleKey" | "status" | "leftAt" | "version"
  >
>;

export type EligibilityPermission = Readonly<
  Pick<
    ProjectRolePermissionRecord,
    "projectId" | "roleKey" | "operationKey" | "enabled" | "version"
  >
>;

export type EligibilityTask = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  displayState: "READY" | "IN_PROGRESS" | "WAITING" | "REVIEW" | "CANCELING" | "DONE" | "CANCELED";
  assigneeUserId: string | null;
  taskGroupId: string | null;
  version: number;
}>;

export type EligibilityDependency = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  dependencyTaskId: TaskId;
  displayState: "DONE" | "CANCELED" | "READY" | "IN_PROGRESS" | "WAITING" | "REVIEW" | "CANCELING";
  version: number;
}>;

export type EligibilityTaskGroup = Readonly<{
  projectId: ProjectId;
  taskGroupId: string;
  status: "READY" | "COMPLETED" | "PLANNED" | "CANCELED";
  version: number;
}>;

export type EligibilityMapVersion = Readonly<
  Pick<
    MapVersionInput,
    "mapVersionId" | "projectId" | "repositoryId" | "versionNumber" | "mapKind" | "status"
  > & {
    version: number;
  }
>;

export type EligibilityQueueEntry = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  status: "QUEUED" | "DEQUEUED" | "REMOVED" | "INVALIDATED";
  queueSequence: number;
  /** Position among the server-filtered, eligible Queue entries. */
  queuePosition: number;
  eligibleAtReached: boolean;
  isNext: boolean;
  version: number;
}>;

export type EligibilityRunnerSession = Readonly<
  Pick<RunnerSession, "runnerId" | "sessionId" | "restoreGeneration"> & {
    active: boolean;
    version: number;
  }
>;

export type EligibilityBinding = Readonly<
  Pick<
    RepositoryRunnerBindingRecord,
    | "projectId"
    | "repositoryId"
    | "runnerId"
    | "ownerUserId"
    | "status"
    | "repositoryStatus"
    | "runnerStatus"
    | "runnerBindingStatus"
    | "version"
  >
>;

export type EligibilityRepositoryAdapter = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  runnerId: RunnerId;
  available: boolean;
  version: number;
}>;

export type EligibilityExecutionLimits = Readonly<{
  allowed: boolean;
  maxConcurrentExecutions: number;
  version: number;
}>;

export type EligibilityExecutionSlots = Readonly<{
  capacity: number;
  inUse: number;
  version: number;
}>;

export type EligibilityRunner = Readonly<{
  runnerId: RunnerId;
  ownerUserId: string;
  availability: RunnerAvailabilitySnapshot;
  session: EligibilityRunnerSession;
  binding: EligibilityBinding;
  adapter: EligibilityRepositoryAdapter;
  executionLimits: EligibilityExecutionLimits;
  executionSlots: EligibilityExecutionSlots;
}>;

/** All data needed to decide receipt is fixed before entering this function. */
export type EligibilityInput = Readonly<{
  projectId: ProjectId;
  actorUserId: string;
  inputVersion: EligibilityInputVersion;
  task: EligibilityTask;
  membership: EligibilityMembership;
  permission: EligibilityPermission;
  dependencies: readonly EligibilityDependency[];
  taskGroup: EligibilityTaskGroup | null;
  conflict: ConflictEligibilityResult;
  map: EligibilityMapVersion;
  queue: EligibilityQueueEntry;
  repositoryId: string;
  runner: EligibilityRunner;
}>;

export type EligibleTaskReceipt = Readonly<{
  eligible: true;
  userId: string;
  runnerId: RunnerId;
  inputVersion: EligibilityInputVersion;
}>;

export type IneligibleTaskReceipt = Readonly<{
  eligible: false;
  userId: null;
  runnerId: null;
  inputVersion: EligibilityInputVersion;
}>;

export type TaskReceiptEligibility = EligibleTaskReceipt | IneligibleTaskReceipt;

function sameProject(input: EligibilityInput): boolean {
  const { projectId, task, membership, permission, map, queue, runner } = input;
  return (
    task.projectId === projectId &&
    membership.projectId === projectId &&
    permission.projectId === projectId &&
    map.projectId === projectId &&
    queue.projectId === projectId &&
    runner.binding.projectId === projectId &&
    runner.adapter.projectId === projectId
  );
}

function versionsMatch(input: EligibilityInput): boolean {
  const { inputVersion: version, membership, permission, task, taskGroup, conflict, map, queue, runner } = input;
  return (
    membership.version === version.membership &&
    permission.version === version.permission &&
    task.version === version.task &&
    (taskGroup === null
      ? version.taskGroup === null
      : taskGroup.version === version.taskGroup) &&
    input.dependencies.every((dependency) => dependency.version === version.dependencies) &&
    conflict.decisionVersion === version.conflictDecision &&
    map.version === version.map &&
    queue.version === version.queue &&
    runner.availability.version === version.runner &&
    runner.session.version === version.runnerSession &&
    runner.binding.version === version.binding &&
    runner.adapter.version === version.adapter &&
    runner.executionLimits.version === version.executionLimits &&
    runner.executionSlots.version === version.executionSlots
  );
}

function taskAndDependenciesAreReady(input: EligibilityInput): boolean {
  const { task, taskGroup, dependencies, queue } = input;
  return (
    task.displayState === "READY" &&
    (taskGroup === null || taskGroup.status === "READY") &&
    dependencies.every(
      (dependency) =>
        dependency.projectId === input.projectId &&
        dependency.taskId === task.taskId &&
        dependency.displayState === "DONE",
    ) &&
    queue.projectId === input.projectId &&
    queue.taskId === task.taskId &&
    queue.status === "QUEUED" &&
    queue.eligibleAtReached &&
    queue.isNext &&
    queue.queuePosition === 0
  );
}

function userIsAuthorized(input: EligibilityInput): boolean {
  const { actorUserId, membership, permission, task } = input;
  return (
    task.assigneeUserId === actorUserId &&
    membership.userId === actorUserId &&
    membership.status === "ACTIVE" &&
    membership.leftAt === null &&
    membership.roleKey !== "VIEWER" &&
    permission.roleKey === membership.roleKey &&
    permission.operationKey === "TASK_RECEIVE" &&
    permission.enabled
  );
}

function taskGroupIsBound(input: EligibilityInput): boolean {
  const { task, taskGroup } = input;
  return (
    (task.taskGroupId === null && taskGroup === null) ||
    (task.taskGroupId !== null &&
      taskGroup !== null &&
      task.taskGroupId === taskGroup.taskGroupId &&
      taskGroup.projectId === input.projectId)
  );
}

function conflictAndMapAreCurrent(input: EligibilityInput): boolean {
  const { conflict, map } = input;
  return (
    conflict.eligible &&
    conflict.state === "ELIGIBLE" &&
    conflict.reasonCode === "NO_CONFLICT" &&
    conflict.decision.projectId === input.projectId &&
    conflict.decision.result === conflict.decisionResult &&
    conflict.decision.version === conflict.decisionVersion &&
    conflict.decision.inputSnapshotId === conflict.inputSnapshotId &&
    map.projectId === input.projectId &&
    map.repositoryId === input.repositoryId &&
    map.status === "CURRENT" &&
    conflict.inputSnapshotHash === conflict.decision.inputSnapshotHash
  );
}

function runnerExecutionCapacityIsAvailable(input: EligibilityInput): boolean {
  const { maxConcurrentExecutions } = input.runner.executionLimits;
  const { capacity, inUse } = input.runner.executionSlots;
  return (
    Number.isSafeInteger(maxConcurrentExecutions) &&
    maxConcurrentExecutions > 0 &&
    Number.isSafeInteger(capacity) &&
    capacity > 0 &&
    capacity <= maxConcurrentExecutions &&
    Number.isSafeInteger(inUse) &&
    inUse >= 0 &&
    inUse < capacity &&
    inUse < maxConcurrentExecutions
  );
}

function runnerIsReady(input: EligibilityInput): boolean {
  const { runner, repositoryId, actorUserId, projectId } = input;
  return (
    runner.runnerId === runner.availability.runnerId &&
    runner.runnerId === runner.session.runnerId &&
    runner.runnerId === runner.binding.runnerId &&
    runner.runnerId === runner.adapter.runnerId &&
    runner.ownerUserId === actorUserId &&
    runner.availability.status === "AVAILABLE" &&
    runner.availability.taskReceiptAllowed &&
    runner.session.active &&
    runner.session.restoreGeneration === input.inputVersion.restoreGeneration &&
    runner.binding.projectId === projectId &&
    runner.binding.repositoryId === repositoryId &&
    runner.binding.ownerUserId === actorUserId &&
    runner.binding.status === "ALLOWED" &&
    runner.binding.repositoryStatus === "ACTIVE" &&
    runner.binding.runnerStatus === "AVAILABLE" &&
    runner.binding.runnerBindingStatus === "ACTIVE" &&
    runner.adapter.projectId === projectId &&
    runner.adapter.repositoryId === repositoryId &&
    runner.adapter.available &&
    runner.executionLimits.allowed &&
    runnerExecutionCapacityIsAvailable(input)
  );
}

function isInputEligible(input: EligibilityInput): boolean {
  return (
    sameProject(input) &&
    versionsMatch(input) &&
    userIsAuthorized(input) &&
    taskGroupIsBound(input) &&
    taskAndDependenciesAreReady(input) &&
    conflictAndMapAreCurrent(input) &&
    runnerIsReady(input)
  );
}

/**
 * Decide whether the authenticated User may receive the Task on this exact
 * Runner. This function is intentionally synchronous and side-effect free.
 */
export function evaluateTaskReceiptEligibility(
  input: EligibilityInput,
): TaskReceiptEligibility {
  const inputVersion = Object.freeze({ ...input.inputVersion });
  if (!isInputEligible(input)) {
    return Object.freeze({
      eligible: false as const,
      userId: null,
      runnerId: null,
      inputVersion,
    });
  }

  return Object.freeze({
    eligible: true as const,
    userId: input.actorUserId,
    runnerId: input.runner.runnerId,
    inputVersion,
  });
}

export const evaluateEligibility = evaluateTaskReceiptEligibility;

export function isTaskReceiptEligible(input: EligibilityInput): boolean {
  return evaluateTaskReceiptEligibility(input).eligible;
}
