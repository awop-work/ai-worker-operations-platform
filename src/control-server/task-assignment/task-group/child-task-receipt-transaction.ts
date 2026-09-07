import {
  claimTaskInTransaction,
  ClaimReservationError,
  CLAIM_RESERVATION_INELIGIBLE_CODE,
  type ClaimReservationEligibilityReader,
  type ClaimReservationErrorCode,
  type ClaimReservationInput,
  type ClaimReservationOptions,
  type ClaimReservationResult,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import {
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  evaluateTaskReceiptEligibilityReasons,
  type EligibilityReason,
} from "@/src/control-server/task-assignment/eligibility-reasons-contract.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import {
  parseProjectId,
  parseTaskId,
  type ProjectId,
  type TaskId,
} from "@/src/shared/contracts.js";
import type { PrismaClient } from "@prisma/client";

export const CHILD_TASK_RECEIPT_INVALID_INPUT_CODE =
  "CHILD_TASK_RECEIPT_INVALID_INPUT" as const;
export const CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE =
  "CHILD_TASK_RECEIPT_PROJECT_SCOPE" as const;
export const CHILD_TASK_RECEIPT_PERSISTENCE_ERROR_CODE =
  "CHILD_TASK_RECEIPT_PERSISTENCE_ERROR" as const;

export type ChildTaskReceiptErrorCode =
  | ClaimReservationErrorCode
  | typeof CHILD_TASK_RECEIPT_INVALID_INPUT_CODE
  | typeof CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE
  | typeof CHILD_TASK_RECEIPT_PERSISTENCE_ERROR_CODE;

const ERROR_MESSAGES: Readonly<
  Record<
    | typeof CHILD_TASK_RECEIPT_INVALID_INPUT_CODE
    | typeof CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE,
    string
  >
> = {
  [CHILD_TASK_RECEIPT_INVALID_INPUT_CODE]:
    "Child Task receipt input is invalid.",
  [CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE]:
    "Child Task receipt project scope is invalid.",
};

export class ChildTaskReceiptTransactionError extends Error {
  constructor(
    readonly code:
      | typeof CHILD_TASK_RECEIPT_INVALID_INPUT_CODE
      | typeof CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE,
    readonly field?: string,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ChildTaskReceiptTransactionError";
  }
}

class ChildTaskReceiptEligibilityError extends ClaimReservationError {
  constructor(
    readonly reasons: readonly EligibilityReason[],
    readonly currentAssigneeUserId: string | null,
  ) {
    super(CLAIM_RESERVATION_INELIGIBLE_CODE);
    this.name = "ChildTaskReceiptEligibilityError";
  }
}

/** One explicit child request. The child owns its actor and Runner binding. */
export type TaskGroupChildReceiptInput = ClaimReservationInput;

export type TaskGroupReceiptInput = Readonly<{
  projectContext: unknown;
  taskGroupId: unknown;
  children: readonly TaskGroupChildReceiptInput[];
}>;

export type TaskGroupReceiptOptions = Readonly<{
  readEligibility: ClaimReservationEligibilityReader;
  now?: ClaimReservationOptions["now"];
  leaseDurationMs?: ClaimReservationOptions["leaseDurationMs"];
}>;

export type ChildTaskReceiptAccepted = Readonly<{
  outcome: "RECEIVED";
  childIndex: number;
  taskId: TaskId;
  assigneeUserId: string;
  receipt: ClaimReservationResult;
}>;

export type ChildTaskReceiptRejected = Readonly<{
  outcome: "REJECTED";
  childIndex: number;
  taskId: TaskId | null;
  assigneeUserId: string | null;
  code: ChildTaskReceiptErrorCode;
  reason: string;
  reasons: readonly EligibilityReason[];
  /** No durable effect from this child transaction remains. */
  rolledBack: true;
}>;

export type ChildTaskReceiptResult =
  | ChildTaskReceiptAccepted
  | ChildTaskReceiptRejected;

export type TaskGroupReceiptResult = Readonly<{
  projectId: ProjectId;
  taskGroupId: string;
  children: readonly ChildTaskReceiptResult[];
  receivedCount: number;
  rejectedCount: number;
}>;

type PreparedChild = Readonly<{
  input: ClaimReservationInput;
  childIndex: number;
  taskId: TaskId | null;
  assigneeUserId: string;
}>;

type InvalidChild = Readonly<{
  childIndex: number;
  taskId: TaskId | null;
  assigneeUserId: string | null;
  code:
    | typeof CHILD_TASK_RECEIPT_INVALID_INPUT_CODE
    | typeof CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE;
  reason: string;
}>;

type PreparedGroup = Readonly<{
  context: ProjectContext;
  projectId: ProjectId;
  taskGroupId: string;
  children: readonly (PreparedChild | InvalidChild)[];
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(field: string): never {
  throw new ChildTaskReceiptTransactionError(
    CHILD_TASK_RECEIPT_INVALID_INPUT_CODE,
    field,
  );
}

function opaque(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return invalid(field);
  }
  return value;
}

function safeTaskId(value: unknown): TaskId | null {
  if (!isRecord(value)) return null;
  try {
    return parseTaskId(value.taskId);
  } catch {
    return null;
  }
}

function safeAssigneeUserId(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return null;
  }
  return value;
}

function invalidChild(
  childIndex: number,
  taskId: TaskId | null,
  assigneeUserId: string | null,
): InvalidChild {
  return Object.freeze({
    childIndex,
    taskId,
    assigneeUserId,
    code: CHILD_TASK_RECEIPT_INVALID_INPUT_CODE,
    reason: ERROR_MESSAGES[CHILD_TASK_RECEIPT_INVALID_INPUT_CODE],
  });
}

function prepareChild(
  value: unknown,
  childIndex: number,
  context: ProjectContext,
): PreparedChild | InvalidChild {
  const taskId = isRecord(value) ? safeTaskId(value.runnerSelectionBinding) : null;
  const assigneeUserId = isRecord(value)
    ? safeAssigneeUserId(value.actorUserId)
    : null;
  if (!isRecord(value)) return invalidChild(childIndex, taskId, null);
  if (assigneeUserId === null) {
    return invalidChild(childIndex, taskId, null);
  }

  let childContext: ProjectContext;
  try {
    childContext = requireProjectContext(value.projectContext);
  } catch {
    return invalidChild(childIndex, taskId, assigneeUserId);
  }
  if (childContext.projectId !== context.projectId) {
    return Object.freeze({
      childIndex,
      taskId,
      assigneeUserId: null,
      code: CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE,
      reason: ERROR_MESSAGES[CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE],
    });
  }

  return Object.freeze({
    input: Object.freeze({
      ...(value as unknown as ClaimReservationInput),
      projectContext: context,
    }),
    childIndex,
    taskId,
    assigneeUserId,
  });
}

function prepareGroup(value: unknown): PreparedGroup {
  if (!isRecord(value)) return invalid("input");

  let context: ProjectContext;
  try {
    context = requireProjectContext(value.projectContext);
  } catch {
    return invalid("projectContext");
  }

  let projectId: ProjectId;
  try {
    projectId = parseProjectId(context.projectId);
  } catch {
    return invalid("projectContext");
  }

  const taskGroupId = opaque(value.taskGroupId, "taskGroupId");
  if (!Array.isArray(value.children) || value.children.length === 0) {
    return invalid("children");
  }

  return Object.freeze({
    context,
    projectId,
    taskGroupId,
    children: Object.freeze(
      value.children.map((child, childIndex) =>
        prepareChild(child, childIndex, context),
      ),
    ),
  });
}

function groupBoundEligibility(
  value: unknown,
  projectId: ProjectId,
  taskGroupId: string,
): boolean {
  if (!isRecord(value) || !isRecord(value.task) || !isRecord(value.taskGroup)) {
    return false;
  }
  return (
    value.projectId === projectId &&
    value.task.projectId === projectId &&
    value.task.taskGroupId === taskGroupId &&
    value.taskGroup.projectId === projectId &&
    value.taskGroup.taskGroupId === taskGroupId
  );
}

function isEligibilityInput(value: unknown): value is EligibilityInput {
  if (!isRecord(value)) return false;
  if (
    typeof value.projectId !== "string" ||
    typeof value.actorUserId !== "string" ||
    !isRecord(value.inputVersion) ||
    !isRecord(value.task) ||
    !isRecord(value.membership) ||
    !isRecord(value.permission) ||
    !Array.isArray(value.dependencies) ||
    (value.taskGroup !== null && !isRecord(value.taskGroup)) ||
    !isRecord(value.conflict) ||
    !isRecord(value.map) ||
    !isRecord(value.queue) ||
    typeof value.repositoryId !== "string" ||
    !isRecord(value.runner)
  ) {
    return false;
  }
  const runner = value.runner;
  if (!isRecord(runner)) return false;
  return [
    "availability",
    "session",
    "binding",
    "adapter",
    "executionLimits",
    "executionSlots",
  ].every((field) => isRecord(runner[field]));
}

function eligibilityReasons(value: unknown): readonly EligibilityReason[] {
  if (!isEligibilityInput(value)) return [];
  try {
    return evaluateTaskReceiptEligibilityReasons(value).reasons;
  } catch {
    return [];
  }
}

function withCurrentTaskAssignee(
  value: unknown,
  assigneeUserId: string | null,
): unknown {
  if (!isRecord(value) || !isRecord(value.task)) return value;
  return {
    ...value,
    task: {
      ...value.task,
      assigneeUserId,
    },
  };
}

function reportedTaskAssignee(value: unknown): unknown {
  return isRecord(value) && isRecord(value.task)
    ? value.task.assigneeUserId
    : undefined;
}

function rejected(
  child: InvalidChild | PreparedChild,
  code: ChildTaskReceiptErrorCode,
  reason: string,
  reasons: readonly EligibilityReason[] = [],
  assigneeUserId: string | null = child.assigneeUserId,
): ChildTaskReceiptRejected {
  return Object.freeze({
    outcome: "REJECTED" as const,
    childIndex: child.childIndex,
    taskId: child.taskId,
    assigneeUserId,
    code,
    reason,
    reasons: Object.freeze([...reasons]),
    rolledBack: true as const,
  });
}

function errorCode(value: unknown): ChildTaskReceiptErrorCode {
  if (value instanceof ClaimReservationError) return value.code;
  if (value instanceof ChildTaskReceiptTransactionError) return value.code;
  return CHILD_TASK_RECEIPT_PERSISTENCE_ERROR_CODE;
}

function errorReason(value: unknown, code: ChildTaskReceiptErrorCode): string {
  if (value instanceof ClaimReservationError) return value.message;
  if (value instanceof ChildTaskReceiptTransactionError) return value.message;
  if (code === CHILD_TASK_RECEIPT_PERSISTENCE_ERROR_CODE) {
    return "Child Task receipt persistence failed.";
  }
  return "Child Task receipt was rejected.";
}

function errorReasons(value: unknown): readonly EligibilityReason[] {
  return value instanceof ChildTaskReceiptEligibilityError ? value.reasons : [];
}

function currentAssigneeUserId(value: unknown): string | null | undefined {
  return value instanceof ChildTaskReceiptEligibilityError
    ? value.currentAssigneeUserId
    : undefined;
}

function childOptions(
  group: PreparedGroup,
  options: TaskGroupReceiptOptions,
  currentAssignees: Map<string, string | null | undefined>,
): ClaimReservationOptions {
  if (!isRecord(options) || typeof options.readEligibility !== "function") {
    return invalid("readEligibility");
  }

  const readEligibility: ClaimReservationEligibilityReader = async (
    transaction,
    context,
  ) => {
    currentAssignees.set(context.taskId, undefined);
    const currentTask = await transaction.task.findUnique({
      where: {
        projectId_taskId: {
          projectId: group.projectId,
          taskId: context.taskId,
        },
      },
      select: {
        projectId: true,
        taskId: true,
        taskGroupId: true,
        assigneeUserId: true,
      },
    });
    const currentAssignee = currentTask?.assigneeUserId ?? null;
    currentAssignees.set(context.taskId, currentAssignee);
    const value = await options.readEligibility(transaction, context);
    const reasons = eligibilityReasons(
      withCurrentTaskAssignee(value, currentAssignee),
    );
    const reportedReasons = eligibilityReasons(value);
    const effectiveReasons = reasons.length > 0 ? reasons : reportedReasons;
    const taskBelongsToGroup =
      currentTask !== null &&
      currentTask.projectId === group.projectId &&
      currentTask.taskId === context.taskId &&
      currentTask.taskGroupId === group.taskGroupId;
    if (
      !groupBoundEligibility(value, group.projectId, group.taskGroupId) ||
      !taskBelongsToGroup ||
      reportedTaskAssignee(value) !== currentAssignee ||
      currentAssignee !== context.actorUserId ||
      effectiveReasons.length > 0
    ) {
      throw new ChildTaskReceiptEligibilityError(
        effectiveReasons,
        currentAssignee,
      );
    }
    return value;
  };

  return {
    readEligibility,
    ...(options.now === undefined ? {} : { now: options.now }),
    ...(options.leaseDurationMs === undefined
      ? {}
      : { leaseDurationMs: options.leaseDurationMs }),
  };
}

/**
 * Receive each explicit child independently. The existing single-Task
 * transaction owns the Claim/Lease/Reservation/Execution/outbox writes and
 * rolls back that child on failure; siblings are never implicitly assigned or
 * rolled back by a different child's result.
 */
export async function receiveTaskGroupChildrenInTransaction(
  client: PrismaClient,
  input: TaskGroupReceiptInput,
  options: TaskGroupReceiptOptions,
): Promise<TaskGroupReceiptResult> {
  const group = prepareGroup(input);
  const currentAssignees = new Map<string, string | null | undefined>();
  const transactionOptions = childOptions(group, options, currentAssignees);
  const results: ChildTaskReceiptResult[] = [];

  for (const child of group.children) {
    if (!("input" in child)) {
      results.push(rejected(child, child.code, child.reason));
      continue;
    }

    try {
      if (child.taskId !== null) {
        currentAssignees.set(child.taskId, undefined);
      }
      const receipt = await claimTaskInTransaction(
        client,
        child.input,
        transactionOptions,
      );
      results.push(
        Object.freeze({
          outcome: "RECEIVED" as const,
          childIndex: child.childIndex,
          taskId: receipt.taskId,
          assigneeUserId: child.assigneeUserId,
          receipt,
        }),
      );
    } catch (error: unknown) {
      const code = errorCode(error);
      const eligibilityAssignee = currentAssigneeUserId(error);
      const trackedAssignee =
        child.taskId === null ? undefined : currentAssignees.get(child.taskId);
      results.push(
        rejected(
          child,
          code,
          errorReason(error, code),
          errorReasons(error),
          eligibilityAssignee === undefined
            ? trackedAssignee ?? null
            : eligibilityAssignee,
        ),
      );
    }
  }

  const frozenResults = Object.freeze(results);
  const receivedCount = frozenResults.filter(
    (result) => result.outcome === "RECEIVED",
  ).length;
  return Object.freeze({
    projectId: group.projectId,
    taskGroupId: group.taskGroupId,
    children: frozenResults,
    receivedCount,
    rejectedCount: frozenResults.length - receivedCount,
  });
}
