import {
  evaluateTaskReceiptEligibility,
  type EligibilityInput,
  type EligibilityInputVersion,
  type TaskReceiptEligibility,
} from "./eligibility-input-predicate.js";
import type {
  ConflictEligibilityReasonCode,
  ConflictEligibilityResult,
} from "@/src/control-server/conflict/conflict-eligibility-contract.js";

/** The reason codes are the stable boundary consumed by the disabled state. */
export const ELIGIBILITY_REASON_CODES = Object.freeze([
  "PROJECT_SCOPE_MISMATCH",
  "ASSIGNEE_REQUIRED",
  "ASSIGNEE_MISMATCH",
  "MEMBERSHIP_INVALID",
  "PERMISSION_DISABLED",
  "TASK_NOT_READY",
  "TASK_GROUP_MISMATCH",
  "TASK_GROUP_NOT_READY",
  "DEPENDENCY_INCOMPLETE",
  "CONFLICT_NOT_ELIGIBLE",
  "MAP_NOT_CURRENT",
  "QUEUE_NOT_NEXT",
  "RUNNER_OWNER_MISMATCH",
  "RUNNER_UNAVAILABLE",
  "RUNNER_SESSION_INVALID",
  "RUNNER_BINDING_MISMATCH",
  "REPOSITORY_ADAPTER_UNAVAILABLE",
  "EXECUTION_LIMIT_DENIED",
  "EXECUTION_SLOT_UNAVAILABLE",
  "STALE_VERSION",
] as const);

export type EligibilityReasonCode =
  (typeof ELIGIBILITY_REASON_CODES)[number];

/** A role is intentionally a responsibility, not an account identifier. */
export const ELIGIBILITY_NEXT_OPERATORS = Object.freeze([
  "PROJECT_ADMIN",
  "PROJECT_ADMIN_OR_MEMBER",
  "SUPERVISOR",
  "CONFLICT_REVIEWER",
  "RUNNER_OWNER",
  "SYSTEM",
] as const);

export type EligibilityNextOperator =
  (typeof ELIGIBILITY_NEXT_OPERATORS)[number];

export type EligibilityVersionField = keyof EligibilityInputVersion;

export type EligibilityReason = Readonly<{
  code: EligibilityReasonCode;
  reason: string;
  nextOperator: EligibilityNextOperator;
  releaseCondition: string;
  resolutionSteps: readonly string[];
  conflictReasonCode?: ConflictEligibilityReasonCode;
  versionField?: EligibilityVersionField;
}>;

export type TaskReceiptEligibilityReasons = Readonly<
  TaskReceiptEligibility & {
    reasons: readonly EligibilityReason[];
  }
>;

type ReasonInput = Readonly<{
  code: EligibilityReasonCode;
  reason: string;
  nextOperator: EligibilityNextOperator;
  releaseCondition: string;
  resolutionSteps: readonly string[];
  conflictReasonCode?: ConflictEligibilityReasonCode;
  versionField?: EligibilityVersionField;
}>;

function reason(input: ReasonInput): EligibilityReason {
  return Object.freeze({
    ...input,
    resolutionSteps: Object.freeze([...input.resolutionSteps]),
  });
}

const VERSION_FIELDS: readonly EligibilityVersionField[] = Object.freeze([
  "membership",
  "permission",
  "task",
  "taskGroup",
  "dependencies",
  "conflictDecision",
  "map",
  "queue",
  "runner",
  "runnerSession",
  "restoreGeneration",
  "binding",
  "adapter",
  "executionLimits",
  "executionSlots",
]);

function versionsMatch(input: EligibilityInput): boolean {
  const { inputVersion: version, membership, permission, task, taskGroup } = input;
  return (
    membership.version === version.membership &&
    permission.version === version.permission &&
    task.version === version.task &&
    (taskGroup === null
      ? version.taskGroup === null
      : taskGroup.version === version.taskGroup) &&
    input.dependencies.every(
      (dependency) => dependency.version === version.dependencies,
    ) &&
    input.conflict.decisionVersion === version.conflictDecision &&
    input.map.version === version.map &&
    input.queue.version === version.queue &&
    input.runner.availability.version === version.runner &&
    input.runner.session.version === version.runnerSession &&
    input.runner.binding.version === version.binding &&
    input.runner.adapter.version === version.adapter &&
    input.runner.executionLimits.version === version.executionLimits &&
    input.runner.executionSlots.version === version.executionSlots &&
    input.runner.session.restoreGeneration === version.restoreGeneration
  );
}

function versionFieldMatches(
  input: EligibilityInput,
  field: EligibilityVersionField,
): boolean {
  const version = input.inputVersion[field];
  switch (field) {
    case "membership":
      return input.membership.version === version;
    case "permission":
      return input.permission.version === version;
    case "task":
      return input.task.version === version;
    case "taskGroup":
      return input.taskGroup === null
        ? version === null
        : input.taskGroup.version === version;
    case "dependencies":
      return input.dependencies.every(
        (dependency) => dependency.version === version,
      );
    case "conflictDecision":
      return input.conflict.decisionVersion === version;
    case "map":
      return input.map.version === version;
    case "queue":
      return input.queue.version === version;
    case "runner":
      return input.runner.availability.version === version;
    case "runnerSession":
      return input.runner.session.version === version;
    case "restoreGeneration":
      return input.runner.session.restoreGeneration === version;
    case "binding":
      return input.runner.binding.version === version;
    case "adapter":
      return input.runner.adapter.version === version;
    case "executionLimits":
      return input.runner.executionLimits.version === version;
    case "executionSlots":
      return input.runner.executionSlots.version === version;
  }
}

function addVersionReasons(
  input: EligibilityInput,
  reasons: EligibilityReason[],
): void {
  for (const field of VERSION_FIELDS) {
    if (versionFieldMatches(input, field)) continue;
    reasons.push(
      reason({
        code: "STALE_VERSION",
        reason: `The ${field} input version is stale.`,
        nextOperator: "SYSTEM",
        releaseCondition: `The ${field} projection is reread and matches the supplied input version.`,
        resolutionSteps: [
          "Discard this eligibility result.",
          `Reread the ${field} projection and its current version.`,
          "Run eligibility again before attempting receipt.",
        ],
        versionField: field,
      }),
    );
  }
}

function addPredicateReasons(
  input: EligibilityInput,
  reasons: EligibilityReason[],
): void {
  const { projectId, actorUserId, task, membership, permission, taskGroup } = input;
  const runner = input.runner;

  if (
    task.projectId !== projectId ||
    membership.projectId !== projectId ||
    permission.projectId !== projectId ||
    input.map.projectId !== projectId ||
    input.queue.projectId !== projectId ||
    runner.binding.projectId !== projectId ||
    runner.adapter.projectId !== projectId
  ) {
    reasons.push(
      reason({
        code: "PROJECT_SCOPE_MISMATCH",
        reason: "At least one eligibility projection belongs to another project.",
        nextOperator: "SYSTEM",
        releaseCondition: "Every eligibility projection belongs to the requested project.",
        resolutionSteps: [
          "Discard the cross-project projection.",
          "Load all projections within the requested project scope.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (task.assigneeUserId === null) {
    reasons.push(
      reason({
        code: "ASSIGNEE_REQUIRED",
        reason: "The Task has no explicit Assignee.",
        nextOperator: "PROJECT_ADMIN_OR_MEMBER",
        releaseCondition: "The requested actor is explicitly assigned to the Task.",
        resolutionSteps: [
          "Open the Task assignment control.",
          "Assign the requested actor explicitly.",
          "Run eligibility again.",
        ],
      }),
    );
  } else if (task.assigneeUserId !== actorUserId) {
    reasons.push(
      reason({
        code: "ASSIGNEE_MISMATCH",
        reason: "The requested actor is not the explicit Task Assignee.",
        nextOperator: "PROJECT_ADMIN_OR_MEMBER",
        releaseCondition: "The Task Assignee is changed to the requested actor or that actor receives the Task.",
        resolutionSteps: [
          "Review the explicit Task Assignee.",
          "Assign the requested actor or use the assigned actor to receive the Task.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (
    membership.projectId !== projectId ||
    membership.userId !== actorUserId ||
    membership.status !== "ACTIVE" ||
    membership.leftAt !== null
  ) {
    reasons.push(
      reason({
        code: "MEMBERSHIP_INVALID",
        reason: "The actor does not have an active Project Membership.",
        nextOperator: "PROJECT_ADMIN",
        releaseCondition: "The actor has an active Membership in the requested Project.",
        resolutionSteps: [
          "Review the actor's Project Membership.",
          "Restore or grant an active Membership through the Project Admin boundary.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (
    permission.projectId !== projectId ||
    permission.roleKey !== membership.roleKey ||
    permission.operationKey !== "TASK_RECEIVE" ||
    membership.roleKey === "VIEWER" ||
    !permission.enabled
  ) {
    reasons.push(
      reason({
        code: "PERMISSION_DISABLED",
        reason: "The actor's current Role does not allow Task receipt.",
        nextOperator: "PROJECT_ADMIN",
        releaseCondition:
          "The actor has an active Member or Project Admin Role with enabled TASK_RECEIVE permission.",
        resolutionSteps: [
          "Review the actor's Project Role and TASK_RECEIVE permission.",
          "Grant an eligible Role or enable the permission through the Project Admin authorization boundary.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (task.displayState !== "READY") {
    reasons.push(
      reason({
        code: "TASK_NOT_READY",
        reason: "The Task is not in READY state.",
        nextOperator: "SUPERVISOR",
        releaseCondition: "The Task is returned to READY by the owning workflow.",
        resolutionSteps: [
          "Review the current Task state and its workflow transition.",
          "Complete or clear the blocking workflow step.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (
    (task.taskGroupId === null && taskGroup !== null) ||
    (task.taskGroupId !== null &&
      (taskGroup === null ||
        task.taskGroupId !== taskGroup.taskGroupId ||
        taskGroup.projectId !== projectId))
  ) {
    reasons.push(
      reason({
        code: "TASK_GROUP_MISMATCH",
        reason: "The Task Group projection does not match the Task.",
        nextOperator: "SYSTEM",
        releaseCondition: "The Task and Task Group references describe the same project-scoped Group.",
        resolutionSteps: [
          "Discard the mismatched Task Group projection.",
          "Load the Task and its Group from the same project-scoped snapshot.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (taskGroup !== null && taskGroup.status !== "READY") {
    reasons.push(
      reason({
        code: "TASK_GROUP_NOT_READY",
        reason: "The Task Group is not ready for receipt.",
        nextOperator: "SUPERVISOR",
        releaseCondition: "The Task Group returns to READY without implicitly assigning its child Tasks.",
        resolutionSteps: [
          "Review the Task Group state.",
          "Resolve its workflow blocker without adding implicit assignment.",
          "Run eligibility again for this child Task.",
        ],
      }),
    );
  }

  if (
    input.dependencies.some(
      (dependency) =>
        dependency.projectId !== projectId ||
        dependency.taskId !== task.taskId ||
        dependency.displayState !== "DONE",
    )
  ) {
    reasons.push(
      reason({
        code: "DEPENDENCY_INCOMPLETE",
        reason: "At least one Task dependency is not complete.",
        nextOperator: "SYSTEM",
        releaseCondition: "Every dependency is DONE in the same project-scoped snapshot.",
        resolutionSteps: [
          "Review the incomplete dependency Task.",
          "Wait for or complete the dependency through its normal workflow.",
          "Run eligibility again after the dependency version advances.",
        ],
      }),
    );
  }

  addConflictReason(input.conflict, reasons);

  if (
    input.map.projectId !== projectId ||
    input.map.repositoryId !== input.repositoryId ||
    input.map.status !== "CURRENT"
  ) {
    reasons.push(
      reason({
        code: "MAP_NOT_CURRENT",
        reason: "The File Map is not the current Map for the requested Repository.",
        nextOperator: "SYSTEM",
        releaseCondition: "A current, project-scoped Map for the requested Repository is available.",
        resolutionSteps: [
          "Discard the stale or foreign Map projection.",
          "Load the current IP-08A Map version for the Repository.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (
    input.queue.projectId !== projectId ||
    input.queue.taskId !== task.taskId ||
    input.queue.status !== "QUEUED" ||
    !input.queue.eligibleAtReached ||
    !input.queue.isNext ||
    input.queue.queuePosition !== 0
  ) {
    reasons.push(
      reason({
        code: "QUEUE_NOT_NEXT",
        reason: "The Task is not the next eligible Queue entry.",
        nextOperator: "SYSTEM",
        releaseCondition: "The Task reaches the head of the server-filtered eligible Queue.",
        resolutionSteps: [
          "Refresh the Queue projection.",
          "Wait for earlier eligible entries or resolve their blockers.",
          "Run eligibility again when this Task is next.",
        ],
      }),
    );
  }

  if (runner.ownerUserId !== actorUserId) {
    reasons.push(
      reason({
        code: "RUNNER_OWNER_MISMATCH",
        reason: "The selected Runner is not owned by the Task Assignee.",
        nextOperator: "RUNNER_OWNER",
        releaseCondition: "The Task Assignee has a Runner that can receive the Task.",
        resolutionSteps: [
          "Review the Runner selected for the Task Assignee.",
          "Select an eligible Runner owned by the Assignee.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (
    runner.availability.runnerId !== runner.runnerId ||
    runner.availability.status !== "AVAILABLE" ||
    !runner.availability.taskReceiptAllowed
  ) {
    reasons.push(
      reason({
        code: "RUNNER_UNAVAILABLE",
        reason: "The Runner is not available for Task receipt.",
        nextOperator: "RUNNER_OWNER",
        releaseCondition: "The Runner is AVAILABLE and allows Task receipt.",
        resolutionSteps: [
          "Review the Runner availability state.",
          "Restore availability through the Runner control boundary.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (
    runner.session.runnerId !== runner.runnerId ||
    !runner.session.active ||
    runner.session.restoreGeneration !== input.inputVersion.restoreGeneration
  ) {
    reasons.push(
      reason({
        code: "RUNNER_SESSION_INVALID",
        reason: "The Runner session is inactive or from another restore generation.",
        nextOperator: "SYSTEM",
        releaseCondition: "An active Runner session matches the current restore generation.",
        resolutionSteps: [
          "Discard the old Runner session projection.",
          "Wait for the Runner to reconnect and establish a current session.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (
    runner.binding.projectId !== projectId ||
    runner.binding.repositoryId !== input.repositoryId ||
    runner.binding.runnerId !== runner.runnerId ||
    runner.binding.ownerUserId !== actorUserId ||
    runner.binding.status !== "ALLOWED" ||
    runner.binding.repositoryStatus !== "ACTIVE" ||
    runner.binding.runnerStatus !== "AVAILABLE" ||
    runner.binding.runnerBindingStatus !== "ACTIVE"
  ) {
    reasons.push(
      reason({
        code: "RUNNER_BINDING_MISMATCH",
        reason: "The Repository and Runner Binding does not match the receipt request.",
        nextOperator: "PROJECT_ADMIN_OR_MEMBER",
        releaseCondition: "An active, allowed Binding matches the Project, Repository, Runner, and Assignee.",
        resolutionSteps: [
          "Review the project-scoped Repository and Runner Binding.",
          "Repair or authorize the Binding through its owning boundary.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (
    runner.adapter.projectId !== projectId ||
    runner.adapter.repositoryId !== input.repositoryId ||
    runner.adapter.runnerId !== runner.runnerId ||
    !runner.adapter.available
  ) {
    reasons.push(
      reason({
        code: "REPOSITORY_ADAPTER_UNAVAILABLE",
        reason: "The Repository adapter is unavailable for this Runner.",
        nextOperator: "SYSTEM",
        releaseCondition: "The current Repository adapter is available for the bound Runner.",
        resolutionSteps: [
          "Refresh the Repository adapter projection.",
          "Restore the adapter through the Runner boundary if it is unavailable.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  if (
    !runner.executionLimits.allowed ||
    !Number.isSafeInteger(runner.executionLimits.maxConcurrentExecutions) ||
    runner.executionLimits.maxConcurrentExecutions <= 0
  ) {
    reasons.push(
      reason({
        code: "EXECUTION_LIMIT_DENIED",
        reason: "The Runner execution limit does not allow receipt.",
        nextOperator: "RUNNER_OWNER",
        releaseCondition: "The Runner has a positive allowed concurrent execution limit.",
        resolutionSteps: [
          "Review the Runner execution limit policy.",
          "Enable a valid limit through the Runner Owner configuration boundary.",
          "Run eligibility again.",
        ],
      }),
    );
  }

  const { capacity, inUse } = runner.executionSlots;
  const { maxConcurrentExecutions } = runner.executionLimits;
  if (
    Number.isSafeInteger(maxConcurrentExecutions) &&
    maxConcurrentExecutions > 0 &&
    (!Number.isSafeInteger(capacity) ||
      capacity <= 0 ||
      !Number.isSafeInteger(inUse) ||
      inUse < 0 ||
      capacity > maxConcurrentExecutions ||
      inUse >= capacity ||
      inUse >= maxConcurrentExecutions)
  ) {
    reasons.push(
      reason({
        code: "EXECUTION_SLOT_UNAVAILABLE",
        reason: "The Runner has no available execution slot.",
        nextOperator: "SYSTEM",
        releaseCondition: "The Runner has an unused execution slot in the current snapshot.",
        resolutionSteps: [
          "Refresh the Runner execution slot projection.",
          "Wait for an execution to release a slot or choose another eligible Runner.",
          "Run eligibility again.",
        ],
      }),
    );
  }
}

function addConflictReason(
  conflict: ConflictEligibilityResult,
  reasons: EligibilityReason[],
): void {
  if (conflict.eligible && conflict.state === "ELIGIBLE") return;

  const nextOperator: EligibilityNextOperator =
    conflict.state === "BLOCKED" ? "CONFLICT_REVIEWER" : "SYSTEM";
  reasons.push(
    reason({
      code: "CONFLICT_NOT_ELIGIBLE",
      reason: conflict.reason,
      nextOperator,
      releaseCondition: conflict.releaseCondition,
      resolutionSteps: [
        "Review the IP-07A Conflict Eligibility result.",
        "Resolve the recorded condition or complete the required reevaluation.",
        "Run eligibility again against the current Conflict Decision.",
      ],
      conflictReasonCode: conflict.reasonCode,
    }),
  );
}

/**
 * Enrich the C0 pure predicate with deterministic, actionable failure reasons.
 * This function only reads the supplied snapshot and never changes state.
 */
export function evaluateTaskReceiptEligibilityReasons(
  input: EligibilityInput,
): TaskReceiptEligibilityReasons {
  const eligibility = evaluateTaskReceiptEligibility(input);
  const reasons: EligibilityReason[] = [];

  if (!versionsMatch(input)) addVersionReasons(input, reasons);
  addPredicateReasons(input, reasons);

  const frozenReasons = Object.freeze(reasons);
  return Object.freeze({
    ...eligibility,
    reasons: frozenReasons,
  });
}

export const evaluateEligibilityReasons =
  evaluateTaskReceiptEligibilityReasons;
