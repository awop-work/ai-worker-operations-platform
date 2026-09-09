import { randomUUID } from "node:crypto";

import {
  parseCommandId,
  parseExecutionId,
  parseOperationId,
  parsePayloadDigest,
  parseRestoreGeneration,
  parseRunnerId,
  parseTaskId,
  type ExecutionId,
  type RestoreGeneration,
  type RunnerId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import {
  CheckpointError,
  validateCheckpointRecord,
  type CheckpointCommand,
  type CheckpointCommands,
  type CheckpointGitState,
  type CheckpointRecord,
  type CheckpointStore,
} from "./checkpoint.js";
import {
  OPERATION_JOURNAL_OPERATION_KINDS,
  OPERATION_JOURNAL_STATUSES,
  type OperationJournal,
  type OperationJournalOperationKind,
  type OperationJournalRecord,
  type OperationJournalStatus,
} from "./operation-journal.js";
import type { RunnerTransportSession } from "./transport-session.js";
import type { RunnerTaskIngressReconciliationPort } from "./runner-task-ingress.js";
import type {
  TaskWorktreeLifecycle,
  TaskWorktreeRecord,
} from "./task-worktree-lifecycle.js";

/** B-03 requires one immediate cleanup attempt plus three fixed retries. */
export const CANCEL_CLEANUP_MAX_ATTEMPTS = 4 as const;
export const CANCEL_CLEANUP_RETRY_INTERVAL_MS = 5_000 as const;
export const CANCEL_CLEANUP_FAILED_REASON = "CANCEL_CLEANUP_FAILED" as const;

export const RUNNER_RECONNECT_RECONCILE_WAITING_REASONS = [
  "CHECKPOINT_NOT_FOUND",
  "CHECKPOINT_INVALID",
  "CHECKPOINT_CHECKSUM_MISMATCH",
  "RUNNER_MISMATCH",
  "TASK_MISMATCH",
  "SESSION_NOT_ROTATED",
  "STALE_SESSION",
  "STALE_EXECUTION",
  "RESTORE_GENERATION_MISMATCH",
  "OLD_RESTORE_GENERATION",
  "CHECKPOINT_GIT_STATE_UNKNOWN",
  "WORKTREE_MISMATCH",
  "GIT_STATE_MISMATCH",
  "JOURNAL_MISMATCH",
  "JOURNAL_INVALID",
  "OLD_EXECUTION_NOT_STOPPED",
  "REMOTE_OPERATION_UNCONFIRMED",
  "REMOTE_OBSERVATION_UNAVAILABLE",
  "EXECUTION_ID_UNAVAILABLE",
  "DEPENDENCY_UNAVAILABLE",
] as const;
export type RunnerReconnectReconcileWaitingReason =
  (typeof RUNNER_RECONNECT_RECONCILE_WAITING_REASONS)[number];

export const RUNNER_RECONNECT_RECOVERY_STEP_CODES = [
  "KEEP_RUNNER_PAUSED",
  "RESTORE_LAST_KNOWN_GOOD_CHECKPOINT",
  "VERIFY_CHECKPOINT_INTEGRITY",
  "VERIFY_LOCAL_GIT_AND_WORKTREE",
  "RETRY_RECONNECT_AFTER_VERIFICATION",
] as const;
export type RunnerReconnectRecoveryStepCode =
  (typeof RUNNER_RECONNECT_RECOVERY_STEP_CODES)[number];

/** Recovery guidance is static and safe to display outside the Runner. */
export type RunnerReconnectRecoveryStep = Readonly<{
  code: RunnerReconnectRecoveryStepCode;
  label: string;
}>;

export const RUNNER_RECONNECT_RECONCILE_ERROR_CODES = [
  "RECONNECT_RECONCILE_INPUT_INVALID",
  "RECONNECT_RECONCILE_NOT_RESUMED",
  "RECONNECT_RECONCILE_STALE_RESULT",
  "RECONNECT_RECONCILE_CANCELED_TASK",
  "RECONNECT_RECONCILE_CLEANUP_IN_PROGRESS",
  "RECONNECT_RECONCILE_CLEANUP_FAILED",
  "RECONNECT_RECONCILE_AVAILABILITY_BLOCKED",
  "RECONNECT_RECONCILE_AVAILABILITY_FAILED",
  "RECONNECT_RECONCILE_TRANSPORT_FAILED",
] as const;
export type RunnerReconnectReconcileErrorCode =
  (typeof RUNNER_RECONNECT_RECONCILE_ERROR_CODES)[number];

export type RunnerReconnectReconcileField =
  | "taskId"
  | "runnerId"
  | "sessionId"
  | "executionId"
  | "restoreGeneration"
  | "checkpoint"
  | "worktree"
  | "gitState"
  | "journal"
  | "result"
  | "availability";

const ERROR_MESSAGES: Readonly<
  Record<RunnerReconnectReconcileErrorCode, string>
> = {
  RECONNECT_RECONCILE_INPUT_INVALID:
    "Reconnect reconciliation input is invalid.",
  RECONNECT_RECONCILE_NOT_RESUMED:
    "The Runner has no accepted resumed Execution.",
  RECONNECT_RECONCILE_STALE_RESULT:
    "The Result belongs to an old Runner Execution.",
  RECONNECT_RECONCILE_CANCELED_TASK:
    "A canceled Task cannot be resumed.",
  RECONNECT_RECONCILE_CLEANUP_IN_PROGRESS:
    "Cancel cleanup is still in progress.",
  RECONNECT_RECONCILE_CLEANUP_FAILED:
    "Cancel cleanup failed and the Runner remains paused.",
  RECONNECT_RECONCILE_AVAILABILITY_BLOCKED:
    "Runner availability is blocked by cancel cleanup.",
  RECONNECT_RECONCILE_AVAILABILITY_FAILED:
    "Runner availability could not be changed safely.",
  RECONNECT_RECONCILE_TRANSPORT_FAILED:
    "Runner reconnect could not establish a new Session.",
};

/** Errors expose only a stable code and safe field name. */
export class RunnerReconnectReconcileError extends Error {
  constructor(
    readonly code: RunnerReconnectReconcileErrorCode,
    readonly field?: RunnerReconnectReconcileField,
  ) {
    super(
      field === undefined
        ? ERROR_MESSAGES[code]
        : `${ERROR_MESSAGES[code]} Field: ${field}.`,
    );
    this.name = "RunnerReconnectReconcileError";
  }
}

export type RunnerReconnectSession = Readonly<{
  runnerId: RunnerId;
  sessionId: string;
  restoreGeneration: RestoreGeneration;
}>;

/** The exact existing Transport Session surface used by reconciliation. */
export type RunnerReconnectTransportPort = Pick<
  RunnerTransportSession,
  "runnerId" | "currentSession" | "connect"
>;

/** The exact existing Checkpoint Store operation used by reconciliation. */
export type RunnerReconnectCheckpointPort = Pick<CheckpointStore, "read">;

/** The exact existing Operation Journal operation used by reconciliation. */
export type RunnerReconnectJournalPort = Pick<OperationJournal, "list">;

/** The exact existing Task Worktree lifecycle operations used by reconciliation. */
export type RunnerReconnectWorktreePort = Pick<
  TaskWorktreeLifecycle,
  "get" | "cancel"
>;

export type RunnerReconnectLocalGitPort = Readonly<{
  observe: (
    input: Readonly<{
      taskId: TaskId;
      runnerId: RunnerId;
      checkpoint: CheckpointGitState;
    }>,
  ) => unknown | PromiseLike<unknown>;
}>;

export type RunnerReconnectExecutionStopPort = Readonly<{
  stopAndConfirm: (
    input: Readonly<{
      taskId: TaskId;
      executionId: ExecutionId;
      sessionId: string;
      restoreGeneration: RestoreGeneration;
      runnerId: RunnerId;
    }>,
  ) => unknown | PromiseLike<unknown>;
}>;

export type RunnerReconnectCancelCleanupPort = Readonly<{
  stopAndConfirm: RunnerReconnectExecutionStopPort["stopAndConfirm"];
  recordFailure?: (
    input: Readonly<{
      taskId: TaskId;
      runnerId: RunnerId;
      sessionId: string;
      executionId: ExecutionId;
      attempts: number;
      maxAttempts: typeof CANCEL_CLEANUP_MAX_ATTEMPTS;
      retryIntervalMs: typeof CANCEL_CLEANUP_RETRY_INTERVAL_MS;
      reasonCode: typeof CANCEL_CLEANUP_FAILED_REASON;
      failureStage: RunnerCancelCleanupFailureStage;
    }>,
  ) => unknown | PromiseLike<unknown>;
}>;

export type RunnerReconnectAvailabilityPort = Readonly<{
  setAvailability: (
    status: "PAUSED" | "AVAILABLE",
  ) => void | PromiseLike<void>;
}>;

export type RunnerReconnectClock = Readonly<{
  sleep: (delayMs: number) => void | PromiseLike<void>;
}>;

export type RunnerReconnectRemoteOperationPort = Readonly<{
  observe: (
    input: Readonly<{
      taskId: TaskId;
      runnerId: RunnerId;
      operations: readonly RunnerReconnectUnconfirmedExternalOperation[];
    }>,
  ) => RunnerReconnectRemoteObservation | PromiseLike<RunnerReconnectRemoteObservation>;
}>;

export type RunnerReconnectRequest = Readonly<{
  taskId?: unknown;
  runnerId?: unknown;
  previousSessionId?: unknown;
  previousExecutionId?: unknown;
  restoreGeneration?: unknown;
  newExecutionId?: unknown;
  canceled?: unknown;
}>;

export type RunnerReconnectReconcileOptions = Readonly<{
  transport: RunnerReconnectTransportPort;
  taskIngress: RunnerTaskIngressReconciliationPort;
  checkpointStore?: RunnerReconnectCheckpointPort;
  worktree?: RunnerReconnectWorktreePort;
  localGit?: RunnerReconnectLocalGitPort;
  operationJournal?: RunnerReconnectJournalPort;
  remoteOperations?: RunnerReconnectRemoteOperationPort;
  executionStopper?: RunnerReconnectExecutionStopPort;
  cancelCleanup?: RunnerReconnectCancelCleanupPort;
  availability?: RunnerReconnectAvailabilityPort;
  clock?: RunnerReconnectClock;
  createExecutionId?: (
    input: Readonly<{
      taskId: TaskId;
      previousExecutionId: ExecutionId;
      runnerId: RunnerId;
      sessionId: string;
      restoreGeneration: RestoreGeneration;
    }>,
  ) => unknown | PromiseLike<unknown>;
}>;

export type RunnerReconnectRerunKind = "COMMAND" | "TEST";

/** A candidate is a reference; command text and local paths stay local. */
export type RunnerReconnectRerunCandidate = Readonly<{
  index: number;
  kind: RunnerReconnectRerunKind;
  source: "CHECKPOINT_PENDING" | "JOURNAL_STARTED";
  operationId?: string;
  commandId?: string;
}>;

export type RunnerReconnectUnconfirmedExternalOperation = Readonly<{
  index: number;
  status: "UNCONFIRMED";
  operationId?: string;
  commandId?: string;
}>;

export type RunnerReconnectRemoteObservation = Readonly<{
  status: "OBSERVED" | "UNCONFIRMED";
}>;

export type RunnerReconnectObservationSummary = Readonly<{
  checkpoint: "VALID";
  worktree: "MATCH";
  localGit: "MATCH";
  journal: "MATCH" | "EMPTY";
  oldExecution: "STOPPED";
  remote: "OBSERVED" | "NONE";
}>;

export type RunnerReconnectWaitingResult = Readonly<{
  outcome: "WAITING";
  state: "WAITING";
  reason: RunnerReconnectReconcileWaitingReason;
  reasonCode: RunnerReconnectReconcileWaitingReason;
  recoverySteps?: readonly RunnerReconnectRecoveryStep[];
  runnerId?: RunnerId;
  sessionId?: string;
  previousSessionId?: string;
  taskId?: TaskId;
  restoreGeneration?: RestoreGeneration;
  taskReceiptAllowed: false;
}>;

export type RunnerReconnectResumedResult = Readonly<{
  outcome: "RESUMED";
  state: "RESUMED";
  runnerId: RunnerId;
  previousSessionId: string;
  sessionId: string;
  previousExecutionId: ExecutionId;
  executionId: ExecutionId;
  taskId: TaskId;
  restoreGeneration: RestoreGeneration;
  observations: RunnerReconnectObservationSummary;
  rerunCandidates: readonly RunnerReconnectRerunCandidate[];
  commandCandidates: readonly RunnerReconnectRerunCandidate[];
  testCandidates: readonly RunnerReconnectRerunCandidate[];
  unconfirmedExternalOperations: readonly RunnerReconnectUnconfirmedExternalOperation[];
  taskReceiptAllowed: boolean;
}>;

export type RunnerCancelCleanupState =
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED";

export type RunnerCancelCleanupFailureStage =
  | "AVAILABILITY_PAUSE"
  | "STOP"
  | "WORKTREE_DISCARD"
  | "RETRY_INTERVAL";

export type RunnerCancelCleanupFailure = Readonly<{
  stage: RunnerCancelCleanupFailureStage;
  observed: "FAILED";
  safeState: "PAUSED";
}>;

export type RunnerCancelCleanupSummary = Readonly<{
  state: RunnerCancelCleanupState;
  attempts: number;
  maxAttempts: typeof CANCEL_CLEANUP_MAX_ATTEMPTS;
  retryIntervalMs: typeof CANCEL_CLEANUP_RETRY_INTERVAL_MS;
  reasonCode?: typeof CANCEL_CLEANUP_FAILED_REASON;
  manualRetryAllowed: boolean;
  availableTransitionAllowed: boolean;
  failure?: RunnerCancelCleanupFailure;
  failureRecordStatus: "RECORDED" | "FAILED" | "NOT_CONFIGURED";
}>;

export type RunnerCanceledResult = Readonly<{
  outcome: "CANCELED";
  state: "PAUSED";
  runnerId: RunnerId;
  previousSessionId: string;
  sessionId: string;
  taskId: TaskId;
  restoreGeneration: RestoreGeneration;
  executionId: null;
  cleanup: RunnerCancelCleanupSummary;
  staleResults: "REJECTED";
  discardTargetRecorded: boolean;
  taskReceiptAllowed: false;
}>;

export type RunnerCancelCleanupFailedResult = Readonly<{
  outcome: "PAUSED";
  state: "PAUSED";
  reason: typeof CANCEL_CLEANUP_FAILED_REASON;
  reasonCode: typeof CANCEL_CLEANUP_FAILED_REASON;
  runnerId: RunnerId;
  previousSessionId: string;
  sessionId: string;
  taskId: TaskId;
  restoreGeneration: RestoreGeneration;
  executionId: null;
  cleanup: RunnerCancelCleanupSummary;
  staleResults: "REJECTED";
  discardTargetRecorded: false;
  taskReceiptAllowed: false;
}>;

export type RunnerReconnectResult =
  | RunnerReconnectWaitingResult
  | RunnerReconnectResumedResult
  | RunnerCanceledResult
  | RunnerCancelCleanupFailedResult;

export type RunnerResultIdentityInput = Readonly<{
  taskId: unknown;
  executionId: unknown;
  sessionId: unknown;
  restoreGeneration: unknown;
}>;

export type RunnerAcceptedResult = Readonly<{
  outcome: "ACCEPTED";
  taskId: TaskId;
  executionId: ExecutionId;
  sessionId: string;
  restoreGeneration: RestoreGeneration;
}>;

type DataRecord = Record<string, unknown>;

type ParsedReconnectRequest = Readonly<{
  taskId?: TaskId;
  runnerId?: RunnerId;
  previousSessionId?: string;
  previousExecutionId?: ExecutionId;
  restoreGeneration?: RestoreGeneration;
  newExecutionId?: ExecutionId;
  canceled: boolean;
}>;

type LoadedCheckpoint =
  | Readonly<{ state: "VALID"; checkpoint: CheckpointRecord }>
  | Readonly<{
      state: "WAITING";
      reason:
        | "CHECKPOINT_NOT_FOUND"
        | "CHECKPOINT_INVALID"
        | "CHECKPOINT_CHECKSUM_MISMATCH"
        | "DEPENDENCY_UNAVAILABLE";
    }>;

type ConnectionContext = Readonly<{
  previousSession?: RunnerReconnectSession;
  session: RunnerReconnectSession;
}>;

type CleanupContext = Readonly<{
  taskId: TaskId;
  oldExecutionId: ExecutionId;
  oldSessionId: string;
  restoreGeneration: RestoreGeneration;
  runnerId: RunnerId;
  checkpoint: CheckpointRecord;
  session: RunnerReconnectSession;
  previousSessionId: string;
}>;

type MutableCleanupState = {
  context: CleanupContext;
  state: RunnerCancelCleanupState;
  attempts: number;
  discardTargetRecorded: boolean;
  availableTransitionAllowed: boolean;
  manualRetryAllowed: boolean;
  failure?: RunnerCancelCleanupFailure;
  failureRecordStatus: RunnerCancelCleanupSummary["failureRecordStatus"];
};

type ObservationResult = Readonly<{
  ok: boolean;
  reason?: RunnerReconnectReconcileWaitingReason;
  value?: unknown;
}>;

type JournalObservation = Readonly<{
  state: "EMPTY" | "MATCH";
  rerunCandidates: readonly RunnerReconnectRerunCandidate[];
  externalCandidates: readonly RunnerReconnectUnconfirmedExternalOperation[];
}>;

const REQUEST_FIELDS = [
  "taskId",
  "runnerId",
  "previousSessionId",
  "previousExecutionId",
  "restoreGeneration",
  "newExecutionId",
  "canceled",
] as const;

const JOURNAL_RECORD_FIELDS = [
  "operationId",
  "payloadDigest",
  "taskId",
  "executionId",
  "sessionId",
  "restoreGeneration",
  "status",
  "operationKind",
  "intent",
  "preState",
  "result",
  "postState",
  "notificationStatus",
  "createdAt",
  "updatedAt",
] as const;

const WORKTREE_BINDING_FIELDS = [
  "repositoryRunnerBindingId",
  "projectId",
  "repositoryId",
  "runnerId",
  "ownerUserId",
  "normalizedRemote",
  "baseBranch",
] as const;

function fail(
  code: RunnerReconnectReconcileErrorCode = "RECONNECT_RECONCILE_INPUT_INVALID",
  field?: RunnerReconnectReconcileField,
): never {
  throw new RunnerReconnectReconcileError(code, field);
}

function isPlainRecord(value: unknown): value is DataRecord {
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

function isObject(value: unknown): value is object {
  return (typeof value === "object" && value !== null) || typeof value === "function";
}

function readOwn(
  value: DataRecord,
  field: string,
): { present: boolean; value?: unknown } {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined) return { present: false };
    if (!("value" in descriptor)) return { present: true };
    return { present: true, value: descriptor.value };
  } catch {
    return { present: true };
  }
}

function hasOnlyFields(value: DataRecord, fields: readonly string[]): boolean {
  try {
    const keys: readonly (string | symbol)[] = [
      ...Object.getOwnPropertyNames(value),
      ...Object.getOwnPropertySymbols(value),
    ];
    return keys.every(
      (key) => typeof key === "string" && fields.includes(key),
    );
  } catch {
    return false;
  }
}

function isTransportPort(value: unknown): value is RunnerReconnectTransportPort {
  if (!isObject(value)) return false;
  try {
    return typeof (value as { connect?: unknown }).connect === "function";
  } catch {
    return false;
  }
}

function isTaskIngressPort(value: unknown): value is RunnerTaskIngressReconciliationPort {
  if (!isObject(value)) return false;
  try {
    const candidate = value as Partial<RunnerTaskIngressReconciliationPort>;
    return typeof candidate.blockTaskReceipt === "function" &&
      typeof candidate.allowTaskReceipt === "function" &&
      typeof candidate.isTaskReceiptAllowed === "function";
  } catch {
    return false;
  }
}

function parseSafeSessionId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return fail("RECONNECT_RECONCILE_INPUT_INVALID", "sessionId");
  }
  return value;
}

function parseSafeTaskId(value: unknown): TaskId {
  try {
    return parseTaskId(value);
  } catch {
    return fail("RECONNECT_RECONCILE_INPUT_INVALID", "taskId");
  }
}

function parseSafeRunnerId(value: unknown): RunnerId {
  try {
    return parseRunnerId(value);
  } catch {
    return fail("RECONNECT_RECONCILE_INPUT_INVALID", "runnerId");
  }
}

function parseSafeExecutionId(value: unknown): ExecutionId {
  try {
    return parseExecutionId(value);
  } catch {
    return fail("RECONNECT_RECONCILE_INPUT_INVALID", "executionId");
  }
}

function parseSafeRestoreGeneration(value: unknown): RestoreGeneration {
  try {
    return parseRestoreGeneration(value);
  } catch {
    return fail("RECONNECT_RECONCILE_INPUT_INVALID", "restoreGeneration");
  }
}

function parseReconnectRequest(value: unknown): ParsedReconnectRequest {
  if (value === undefined || value === null) {
    return Object.freeze({ canceled: false });
  }
  if (!isPlainRecord(value) || !hasOnlyFields(value, REQUEST_FIELDS)) {
    return fail();
  }

  const taskIdValue = readOwn(value, "taskId");
  const runnerIdValue = readOwn(value, "runnerId");
  const previousSessionValue = readOwn(value, "previousSessionId");
  const previousExecutionValue = readOwn(value, "previousExecutionId");
  const restoreGenerationValue = readOwn(value, "restoreGeneration");
  const newExecutionValue = readOwn(value, "newExecutionId");
  const canceledValue = readOwn(value, "canceled");

  if (canceledValue.present && typeof canceledValue.value !== "boolean") {
    return fail("RECONNECT_RECONCILE_INPUT_INVALID", "taskId");
  }

  return Object.freeze({
    ...(taskIdValue.present ? { taskId: parseSafeTaskId(taskIdValue.value) } : {}),
    ...(runnerIdValue.present ? { runnerId: parseSafeRunnerId(runnerIdValue.value) } : {}),
    ...(previousSessionValue.present
      ? { previousSessionId: parseSafeSessionId(previousSessionValue.value) }
      : {}),
    ...(previousExecutionValue.present
      ? { previousExecutionId: parseSafeExecutionId(previousExecutionValue.value) }
      : {}),
    ...(restoreGenerationValue.present
      ? { restoreGeneration: parseSafeRestoreGeneration(restoreGenerationValue.value) }
      : {}),
    ...(newExecutionValue.present
      ? { newExecutionId: parseSafeExecutionId(newExecutionValue.value) }
      : {}),
    canceled: canceledValue.present ? canceledValue.value === true : false,
  });
}

function parseSession(value: unknown): RunnerReconnectSession | undefined {
  if (!isPlainRecord(value)) return undefined;
  const runnerId = readOwn(value, "runnerId");
  const sessionId = readOwn(value, "sessionId");
  const restoreGeneration = readOwn(value, "restoreGeneration");
  if (!runnerId.present || !sessionId.present || !restoreGeneration.present) {
    return undefined;
  }
  try {
    return Object.freeze({
      runnerId: parseRunnerId(runnerId.value),
      sessionId: parseSafeSessionId(sessionId.value),
      restoreGeneration: parseRestoreGeneration(restoreGeneration.value),
    });
  } catch {
    return undefined;
  }
}

const CHECKPOINT_RECOVERY_STEPS: readonly RunnerReconnectRecoveryStep[] = Object.freeze([
  Object.freeze({
    code: "KEEP_RUNNER_PAUSED" as const,
    label: "Keep the Runner PAUSED and do not resume the Task.",
  }),
  Object.freeze({
    code: "RESTORE_LAST_KNOWN_GOOD_CHECKPOINT" as const,
    label: "Restore the last known-good Checkpoint through the approved local recovery path.",
  }),
  Object.freeze({
    code: "VERIFY_CHECKPOINT_INTEGRITY" as const,
    label: "Verify the Checkpoint integrity before retrying reconnect.",
  }),
  Object.freeze({
    code: "RETRY_RECONNECT_AFTER_VERIFICATION" as const,
    label: "Retry reconnect only after the Checkpoint is verified.",
  }),
]);

const UNKNOWN_GIT_RECOVERY_STEPS: readonly RunnerReconnectRecoveryStep[] = Object.freeze([
  Object.freeze({
    code: "KEEP_RUNNER_PAUSED" as const,
    label: "Keep the Runner PAUSED and do not resume the Task.",
  }),
  Object.freeze({
    code: "VERIFY_LOCAL_GIT_AND_WORKTREE" as const,
    label: "Verify the local Git state and Task Worktree with the Owner.",
  }),
  Object.freeze({
    code: "RETRY_RECONNECT_AFTER_VERIFICATION" as const,
    label: "Retry reconnect only after the local state is confirmed.",
  }),
]);

function recoveryStepsForReason(
  reason: RunnerReconnectReconcileWaitingReason,
): readonly RunnerReconnectRecoveryStep[] | undefined {
  switch (reason) {
    case "CHECKPOINT_INVALID":
    case "CHECKPOINT_CHECKSUM_MISMATCH":
      return CHECKPOINT_RECOVERY_STEPS;
    case "CHECKPOINT_GIT_STATE_UNKNOWN":
      return UNKNOWN_GIT_RECOVERY_STEPS;
    default:
      return undefined;
  }
}

function waitingResult(
  reason: RunnerReconnectReconcileWaitingReason,
  context: Readonly<{
    runnerId?: RunnerId;
    session?: RunnerReconnectSession;
    previousSession?: RunnerReconnectSession;
    taskId?: TaskId;
  }>,
): RunnerReconnectWaitingResult {
  const recoverySteps = recoveryStepsForReason(reason);
  return Object.freeze({
    outcome: "WAITING" as const,
    state: "WAITING" as const,
    reason,
    reasonCode: reason,
    ...(recoverySteps === undefined ? {} : { recoverySteps }),
    ...(context.runnerId === undefined ? {} : { runnerId: context.runnerId }),
    ...(context.session === undefined
      ? {}
      : {
          sessionId: context.session.sessionId,
          restoreGeneration: context.session.restoreGeneration,
        }),
    ...(context.previousSession === undefined
      ? {}
      : { previousSessionId: context.previousSession.sessionId }),
    ...(context.taskId === undefined ? {} : { taskId: context.taskId }),
    taskReceiptAllowed: false as const,
  });
}

function isKnownGitState(state: CheckpointGitState): boolean {
  return (
    state.status !== "UNKNOWN" &&
    state.baseCommit !== "UNKNOWN" &&
    state.branch !== "UNKNOWN" &&
    state.worktree !== "UNKNOWN"
  );
}

function parseGitState(value: unknown): CheckpointGitState | undefined {
  if (!isPlainRecord(value)) return undefined;
  const baseCommit = readOwn(value, "baseCommit");
  const branch = readOwn(value, "branch");
  const worktree = readOwn(value, "worktree");
  const status = readOwn(value, "status");
  if (
    !baseCommit.present ||
    !branch.present ||
    !worktree.present ||
    !status.present ||
    typeof baseCommit.value !== "string" ||
    typeof branch.value !== "string" ||
    typeof worktree.value !== "string" ||
    (status.value !== "CLEAN" && status.value !== "DIRTY" && status.value !== "UNKNOWN")
  ) {
    return undefined;
  }
  return Object.freeze({
    baseCommit: baseCommit.value,
    branch: branch.value,
    worktree: worktree.value,
    status: status.value,
  });
}

function gitObservationMatches(
  value: unknown,
  expected: CheckpointGitState,
): boolean {
  const observed = parseGitState(value);
  return observed !== undefined &&
    observed.baseCommit === expected.baseCommit &&
    observed.branch === expected.branch &&
    observed.worktree === expected.worktree &&
    observed.status === expected.status;
}

function safeText(value: unknown, allowSlash = false): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 4096 &&
    value === value.trim() &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    (allowSlash || !/\s/u.test(value))
  );
}

function isDiscardTarget(value: unknown, taskId: TaskId): boolean {
  if (!isPlainRecord(value)) return false;
  const targetTaskId = readOwn(value, "taskId");
  const worktreeId = readOwn(value, "worktreeId");
  const branchName = readOwn(value, "branchName");
  const worktreePath = readOwn(value, "worktreePath");
  return (
    targetTaskId.value === taskId &&
    safeText(worktreeId.value) &&
    safeText(branchName.value) &&
    safeText(worktreePath.value, true)
  );
}

function isTaskWorktreeBinding(value: unknown): boolean {
  if (!isPlainRecord(value) || !hasOnlyFields(value, WORKTREE_BINDING_FIELDS)) {
    return false;
  }
  const repositoryRunnerBindingId = readOwn(value, "repositoryRunnerBindingId");
  const projectId = readOwn(value, "projectId");
  const repositoryId = readOwn(value, "repositoryId");
  const runnerId = readOwn(value, "runnerId");
  const ownerUserId = readOwn(value, "ownerUserId");
  const normalizedRemote = readOwn(value, "normalizedRemote");
  const baseBranch = readOwn(value, "baseBranch");
  if (
    !projectId.present ||
    !repositoryId.present ||
    !runnerId.present ||
    !ownerUserId.present ||
    !normalizedRemote.present ||
    !baseBranch.present ||
    !safeText(projectId.value) ||
    !safeText(repositoryId.value) ||
    !safeText(runnerId.value) ||
    !safeText(ownerUserId.value) ||
    !safeText(normalizedRemote.value, true) ||
    !safeText(baseBranch.value, true)
  ) {
    return false;
  }
  try {
    parseRunnerId(runnerId.value);
  } catch {
    return false;
  }
  return (
    !repositoryRunnerBindingId.present ||
    safeText(repositoryRunnerBindingId.value)
  );
}

function isTaskWorktreeRecord(value: unknown): value is TaskWorktreeRecord {
  if (!isPlainRecord(value)) return false;
  const taskId = readOwn(value, "taskId");
  const binding = readOwn(value, "binding");
  const repositoryRunnerBindingId = readOwn(value, "repositoryRunnerBindingId");
  const projectId = readOwn(value, "projectId");
  const repositoryId = readOwn(value, "repositoryId");
  const runnerId = readOwn(value, "runnerId");
  const ownerUserId = readOwn(value, "ownerUserId");
  const normalizedRemote = readOwn(value, "normalizedRemote");
  const baseBranch = readOwn(value, "baseBranch");
  const worktreeId = readOwn(value, "worktreeId");
  const branchName = readOwn(value, "branchName");
  const worktreeRoot = readOwn(value, "worktreeRoot");
  const worktreePath = readOwn(value, "worktreePath");
  const baseCommit = readOwn(value, "baseCommit");
  const status = readOwn(value, "status");
  const discardStatus = readOwn(value, "discardStatus");
  const discardTarget = readOwn(value, "discardTarget");
  const automaticDeletion = readOwn(value, "automaticDeletion");
  const reuseCount = readOwn(value, "reuseCount");

  if (
    !taskId.present ||
    !binding.present ||
    !projectId.present ||
    !repositoryId.present ||
    !runnerId.present ||
    !ownerUserId.present ||
    !normalizedRemote.present ||
    !baseBranch.present ||
    !worktreeId.present ||
    !branchName.present ||
    !worktreeRoot.present ||
    !worktreePath.present ||
    !baseCommit.present ||
    !status.present ||
    !discardStatus.present ||
    !discardTarget.present ||
    !automaticDeletion.present ||
    !reuseCount.present ||
    !isTaskWorktreeBinding(binding.value) ||
    !safeText(taskId.value) ||
    !safeText(runnerId.value) ||
    !safeText(projectId.value) ||
    !safeText(repositoryId.value) ||
    !safeText(ownerUserId.value) ||
    !safeText(normalizedRemote.value, true) ||
    !safeText(baseBranch.value, true) ||
    !safeText(worktreeId.value) ||
    !safeText(branchName.value, true) ||
    !safeText(worktreeRoot.value, true) ||
    !safeText(worktreePath.value, true) ||
    !safeText(baseCommit.value) ||
    automaticDeletion.value !== false ||
    typeof reuseCount.value !== "number" ||
    !Number.isSafeInteger(reuseCount.value) ||
    reuseCount.value < 0
  ) {
    return false;
  }
  try {
    parseTaskId(taskId.value);
    parseRunnerId(runnerId.value);
  } catch {
    return false;
  }
  const bindingRecord = binding.value as DataRecord;
  const bindingRunnerId = readOwn(bindingRecord, "runnerId");
  const bindingProjectId = readOwn(bindingRecord, "projectId");
  const bindingRepositoryId = readOwn(bindingRecord, "repositoryId");
  const bindingOwnerUserId = readOwn(bindingRecord, "ownerUserId");
  const bindingNormalizedRemote = readOwn(bindingRecord, "normalizedRemote");
  const bindingBaseBranch = readOwn(bindingRecord, "baseBranch");
  const bindingRepositoryRunnerBindingId = readOwn(
    bindingRecord,
    "repositoryRunnerBindingId",
  );
  if (
    bindingRunnerId.value !== runnerId.value ||
    bindingProjectId.value !== projectId.value ||
    bindingRepositoryId.value !== repositoryId.value ||
    bindingOwnerUserId.value !== ownerUserId.value ||
    bindingNormalizedRemote.value !== normalizedRemote.value ||
    bindingBaseBranch.value !== baseBranch.value ||
    bindingRepositoryRunnerBindingId.present !== repositoryRunnerBindingId.present ||
    (bindingRepositoryRunnerBindingId.present &&
      bindingRepositoryRunnerBindingId.value !== repositoryRunnerBindingId.value)
  ) {
    return false;
  }
  if (
    status.value !== "ACTIVE" &&
    status.value !== "COMPLETED" &&
    status.value !== "CANCELED"
  ) {
    return false;
  }
  if (
    discardStatus.value !== "NOT_TARGETED" &&
    discardStatus.value !== "DISCARD_PENDING"
  ) {
    return false;
  }
  if (discardTarget.value !== null &&
      !isDiscardTarget(discardTarget.value, parseTaskId(taskId.value))) {
    return false;
  }
  return true;
}

function worktreeMatchesCheckpoint(
  value: TaskWorktreeRecord,
  checkpoint: CheckpointRecord,
): boolean {
  return (
    value.status === "ACTIVE" &&
    value.discardStatus === "NOT_TARGETED" &&
    value.discardTarget === null &&
    value.taskId === checkpoint.taskId &&
    value.runnerId === checkpoint.runnerId &&
    value.branchName === checkpoint.gitState.branch &&
    value.baseCommit === checkpoint.gitState.baseCommit &&
    value.worktreePath === checkpoint.gitState.worktree
  );
}

function operationKind(value: unknown): RunnerReconnectRerunKind {
  if (!isPlainRecord(value)) return "COMMAND";
  return readOwn(value, "kind").value === "TEST" ? "TEST" : "COMMAND";
}

function optionalOperationId(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  try {
    return parseOperationId(value);
  } catch {
    return undefined;
  }
}

function optionalCommandId(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  try {
    return parseCommandId(value);
  } catch {
    return undefined;
  }
}

function candidateFromCheckpoint(
  command: CheckpointCommand,
  index: number,
): RunnerReconnectRerunCandidate {
  const record = isPlainRecord(command) ? command : undefined;
  const operationId = record === undefined
    ? undefined
    : optionalOperationId(readOwn(record, "operationId").value);
  const commandId = record === undefined
    ? undefined
    : optionalCommandId(readOwn(record, "commandId").value);
  return Object.freeze({
    index,
    kind: operationKind(command),
    source: "CHECKPOINT_PENDING" as const,
    ...(operationId === undefined ? {} : { operationId }),
    ...(commandId === undefined ? {} : { commandId }),
  });
}

function externalCandidateFromCheckpoint(
  command: CheckpointCommand,
  index: number,
): RunnerReconnectUnconfirmedExternalOperation {
  const record = isPlainRecord(command) ? command : undefined;
  const operationId = record === undefined
    ? undefined
    : optionalOperationId(readOwn(record, "operationId").value);
  const commandId = record === undefined
    ? undefined
    : optionalCommandId(readOwn(record, "commandId").value);
  return Object.freeze({
    index,
    status: "UNCONFIRMED" as const,
    ...(operationId === undefined ? {} : { operationId }),
    ...(commandId === undefined ? {} : { commandId }),
  });
}

function checkpointCandidates(
  commands: CheckpointCommands,
): Readonly<{
  rerunCandidates: readonly RunnerReconnectRerunCandidate[];
  externalCandidates: readonly RunnerReconnectUnconfirmedExternalOperation[];
}> {
  return Object.freeze({
    rerunCandidates: Object.freeze(
      commands.pending.map((command, index) => candidateFromCheckpoint(command, index)),
    ),
    externalCandidates: Object.freeze(
      commands.unconfirmedExternal.map((command, index) =>
        externalCandidateFromCheckpoint(command, index),
      ),
    ),
  });
}

function candidateKey(value: Readonly<{
  operationId?: string;
  commandId?: string;
  index: number;
  source?: string;
}>): string {
  if (value.operationId !== undefined) return `operation:${value.operationId}`;
  if (value.commandId !== undefined) return `command:${value.commandId}`;
  return `${value.source ?? "unknown"}:${value.index}`;
}

function mergeRerunCandidates(
  checkpoint: readonly RunnerReconnectRerunCandidate[],
  journal: readonly RunnerReconnectRerunCandidate[],
): readonly RunnerReconnectRerunCandidate[] {
  const merged: RunnerReconnectRerunCandidate[] = [];
  const seen = new Set<string>();
  for (const candidate of [...checkpoint, ...journal]) {
    const key = candidateKey(candidate);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(Object.freeze({ ...candidate, index: merged.length }));
  }
  return Object.freeze(merged);
}

function mergeExternalCandidates(
  checkpoint: readonly RunnerReconnectUnconfirmedExternalOperation[],
  journal: readonly RunnerReconnectUnconfirmedExternalOperation[],
): readonly RunnerReconnectUnconfirmedExternalOperation[] {
  const merged: RunnerReconnectUnconfirmedExternalOperation[] = [];
  const seen = new Set<string>();
  for (const candidate of [...checkpoint, ...journal]) {
    const key = candidateKey(candidate);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(Object.freeze({ ...candidate, index: merged.length }));
  }
  return Object.freeze(merged);
}

function isJournalStatus(value: unknown): value is OperationJournalStatus {
  return (
    typeof value === "string" &&
    (OPERATION_JOURNAL_STATUSES as readonly string[]).includes(value)
  );
}

function isJournalOperationKind(
  value: unknown,
): value is OperationJournalOperationKind {
  return (
    typeof value === "string" &&
    (OPERATION_JOURNAL_OPERATION_KINDS as readonly string[]).includes(value)
  );
}

function isTerminalJournalStatus(status: OperationJournalStatus): boolean {
  return status === "SUCCEEDED" || status === "FAILED" || status === "UNKNOWN";
}

function parseJournalTimestamp(value: unknown): number | undefined {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;
}

/** Validate every Journal identity field before filtering by Task. */
function parseJournalRecord(value: unknown): OperationJournalRecord | undefined {
  if (!isPlainRecord(value) || !hasOnlyFields(value, JOURNAL_RECORD_FIELDS)) {
    return undefined;
  }
  const operationId = readOwn(value, "operationId");
  const payloadDigest = readOwn(value, "payloadDigest");
  const taskId = readOwn(value, "taskId");
  const executionId = readOwn(value, "executionId");
  const sessionId = readOwn(value, "sessionId");
  const restoreGeneration = readOwn(value, "restoreGeneration");
  const status = readOwn(value, "status");
  const operationKind = readOwn(value, "operationKind");
  const createdAt = readOwn(value, "createdAt");
  const updatedAt = readOwn(value, "updatedAt");
  if (
    !operationId.present ||
    !payloadDigest.present ||
    !taskId.present ||
    !executionId.present ||
    !sessionId.present ||
    !restoreGeneration.present ||
    !status.present ||
    !createdAt.present ||
    !updatedAt.present ||
    !isJournalStatus(status.value)
  ) {
    return undefined;
  }
  try {
    const parsedOperationId = parseOperationId(operationId.value);
    const parsedPayloadDigest = parsePayloadDigest(payloadDigest.value);
    const parsedTaskId = parseTaskId(taskId.value);
    const parsedExecutionId = parseExecutionId(executionId.value);
    const parsedSessionId = parseSafeSessionId(sessionId.value);
    const parsedRestoreGeneration = parseRestoreGeneration(restoreGeneration.value);
    const parsedCreatedAt = parseJournalTimestamp(createdAt.value);
    const parsedUpdatedAt = parseJournalTimestamp(updatedAt.value);
    if (
      parsedCreatedAt === undefined ||
      parsedUpdatedAt === undefined ||
      parsedUpdatedAt < parsedCreatedAt
    ) {
      return undefined;
    }
    let parsedOperationKind: OperationJournalOperationKind | undefined;
    if (operationKind.present) {
      if (!isJournalOperationKind(operationKind.value)) return undefined;
      parsedOperationKind = operationKind.value;
    }
    if (
      (status.value === "STARTED" || status.value === "UNKNOWN") &&
      parsedOperationKind === undefined
    ) {
      return undefined;
    }
    return Object.freeze({
      operationId: parsedOperationId,
      payloadDigest: parsedPayloadDigest,
      taskId: parsedTaskId,
      executionId: parsedExecutionId,
      sessionId: parsedSessionId,
      restoreGeneration: parsedRestoreGeneration,
      status: status.value,
      ...(parsedOperationKind === undefined
        ? {}
        : { operationKind: parsedOperationKind }),
      createdAt: parsedCreatedAt,
      updatedAt: parsedUpdatedAt,
    });
  } catch {
    return undefined;
  }
}

function journalCandidate(
  record: OperationJournalRecord,
  index: number,
): RunnerReconnectRerunCandidate | RunnerReconnectUnconfirmedExternalOperation {
  if (record.operationKind === "GIT_EXTERNAL") {
    return Object.freeze({
      index,
      status: "UNCONFIRMED" as const,
      operationId: record.operationId,
    });
  }
  return Object.freeze({
    index,
    kind: record.operationKind === "TEST" ? "TEST" : "COMMAND",
    source: "JOURNAL_STARTED" as const,
    operationId: record.operationId,
  });
}

function resultContext(
  request: ParsedReconnectRequest,
  connection: ConnectionContext,
  taskId?: TaskId,
): Readonly<{
  runnerId?: RunnerId;
  session?: RunnerReconnectSession;
  previousSession?: RunnerReconnectSession;
  taskId?: TaskId;
}> {
  return {
    runnerId: request.runnerId ?? connection.session.runnerId,
    session: connection.session,
    previousSession: connection.previousSession,
    ...(taskId === undefined ? {} : { taskId }),
  };
}

function cleanupSummary(state: MutableCleanupState): RunnerCancelCleanupSummary {
  return Object.freeze({
    state: state.state,
    attempts: state.attempts,
    maxAttempts: CANCEL_CLEANUP_MAX_ATTEMPTS,
    retryIntervalMs: CANCEL_CLEANUP_RETRY_INTERVAL_MS,
    ...(state.state === "FAILED"
      ? { reasonCode: CANCEL_CLEANUP_FAILED_REASON }
      : {}),
    manualRetryAllowed: state.manualRetryAllowed,
    availableTransitionAllowed: state.availableTransitionAllowed,
    ...(state.failure === undefined ? {} : { failure: state.failure }),
    failureRecordStatus: state.failureRecordStatus,
  });
}

function cleanupFailure(
  stage: RunnerCancelCleanupFailureStage,
): RunnerCancelCleanupFailure {
  return Object.freeze({
    stage,
    observed: "FAILED" as const,
    safeState: "PAUSED" as const,
  });
}

function hasCleanupBlock(state: MutableCleanupState | undefined): boolean {
  return state !== undefined &&
    (state.state === "IN_PROGRESS" ||
      state.state === "FAILED" ||
      !state.availableTransitionAllowed);
}

function stoppedObservation(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  return readOwn(value, "stopped").value === true;
}

function isRemoteObservation(value: unknown): value is RunnerReconnectRemoteObservation {
  if (!isPlainRecord(value)) return false;
  const status = readOwn(value, "status");
  return status.value === "OBSERVED" || status.value === "UNCONFIRMED";
}

/**
 * Reconnect reconciliation is an orchestration boundary. It observes local
 * state and calls only exact injected ports; it never executes a Checkpoint
 * command or a Git external operation.
 */
export class RunnerReconnectReconciler {
  readonly #transport!: RunnerReconnectTransportPort;
  readonly #taskIngress!: RunnerTaskIngressReconciliationPort;
  readonly #runnerId!: RunnerId;
  readonly #checkpointStore: RunnerReconnectCheckpointPort | undefined;
  readonly #worktree: RunnerReconnectWorktreePort | undefined;
  readonly #localGit: RunnerReconnectLocalGitPort | undefined;
  readonly #journal: RunnerReconnectJournalPort | undefined;
  readonly #remoteOperations: RunnerReconnectRemoteOperationPort | undefined;
  readonly #executionStopper: RunnerReconnectExecutionStopPort | undefined;
  readonly #cancelCleanup: RunnerReconnectCancelCleanupPort | undefined;
  readonly #availability: RunnerReconnectAvailabilityPort | undefined;
  readonly #clock: RunnerReconnectClock | undefined;
  readonly #createExecutionId: RunnerReconnectReconcileOptions["createExecutionId"];

  readonly #cleanupStates = new Map<string, MutableCleanupState>();
  readonly #activeResumes = new Map<string, RunnerReconnectResumedResult>();
  readonly #canceledTasks = new Set<string>();
  #receiptBlocked = false;
  #normalReconnectFence = true;
  #lastConnection: ConnectionContext | undefined;

  constructor(options: RunnerReconnectReconcileOptions) {
    if (!isPlainRecord(options) || !isTransportPort(options.transport)) {
      return fail();
    }
    const taskIngress = options.taskIngress;
    if (!isTaskIngressPort(taskIngress)) {
      return fail();
    }
    let runnerId: RunnerId;
    try {
      runnerId = parseRunnerId(options.transport.runnerId);
    } catch {
      return fail("RECONNECT_RECONCILE_INPUT_INVALID", "runnerId");
    }
    this.#transport = options.transport;
    this.#taskIngress = taskIngress;
    this.#runnerId = runnerId;
    this.#checkpointStore = options.checkpointStore;
    this.#worktree = options.worktree;
    this.#localGit = options.localGit;
    this.#journal = options.operationJournal;
    this.#remoteOperations = options.remoteOperations;
    this.#executionStopper = options.executionStopper;
    this.#cancelCleanup = options.cancelCleanup;
    this.#availability = options.availability;
    this.#clock = options.clock;
    this.#createExecutionId = options.createExecutionId;
  }

  get runnerId(): RunnerId {
    return this.#runnerId;
  }

  get receiptBlocked(): boolean {
    return this.#receiptBlocked || !this.#taskIngress.isTaskReceiptAllowed();
  }

  get taskReceiptAllowed(): boolean {
    return !this.#receiptBlocked && this.#taskIngress.isTaskReceiptAllowed();
  }

  isTaskReceiptAllowed(): boolean {
    return this.taskReceiptAllowed;
  }

  assertTaskReceiptAllowed(): void {
    if (!this.taskReceiptAllowed) {
      return fail("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED");
    }
  }

  private blockTaskReceipt(): void {
    this.#taskIngress.blockTaskReceipt();
  }

  private allowTaskReceipt(): void {
    this.#taskIngress.allowTaskReceipt();
  }

  /** Connects once, rotates Session identity, then reconciles local state. */
  async reconnect(input?: unknown): Promise<RunnerReconnectResult> {
    this.#normalReconnectFence = true;
    this.blockTaskReceipt();
    const request = parseReconnectRequest(input);
    const previousSession = this.currentSession();
    try {
      await this.#transport.connect();
    } catch {
      return fail("RECONNECT_RECONCILE_TRANSPORT_FAILED");
    }
    const session = this.currentSession();
    if (session === undefined) {
      return fail("RECONNECT_RECONCILE_TRANSPORT_FAILED");
    }
    const expectedRunnerId = request.runnerId ?? this.#runnerId;
    if (session.runnerId !== expectedRunnerId) {
      return waitingResult("RUNNER_MISMATCH", {
        previousSession,
        session,
        runnerId: expectedRunnerId,
      });
    }
    if (
      previousSession !== undefined &&
      previousSession.sessionId === session.sessionId
    ) {
      return waitingResult("SESSION_NOT_ROTATED", {
        previousSession,
        session,
        runnerId: session.runnerId,
      });
    }
    if (
      request.previousSessionId !== undefined &&
      request.previousSessionId === session.sessionId
    ) {
      return waitingResult("SESSION_NOT_ROTATED", {
        previousSession,
        session,
        runnerId: session.runnerId,
      });
    }

    const connection: ConnectionContext = Object.freeze({
      ...(previousSession === undefined ? {} : { previousSession }),
      session,
    });
    this.#lastConnection = connection;
    return this.reconcileLoaded(request, connection);
  }

  /** Reconcile an already-promoted Session without opening another connection. */
  async reconcile(input?: unknown): Promise<RunnerReconnectResult> {
    this.#normalReconnectFence = true;
    this.blockTaskReceipt();
    const request = parseReconnectRequest(input);
    const session = this.currentSession();
    if (session === undefined) {
      return fail("RECONNECT_RECONCILE_TRANSPORT_FAILED");
    }
    const connection = this.#lastConnection?.session.sessionId === session.sessionId
      ? this.#lastConnection
      : Object.freeze({ session });
    return this.reconcileLoaded(request, connection);
  }

  /** Explicit manual B-03 retry after the Owner fixes the local cause. */
  async retryCancelCleanup(
    taskIdInput: unknown,
  ): Promise<RunnerCanceledResult | RunnerCancelCleanupFailedResult> {
    const taskId = parseSafeTaskId(taskIdInput);
    const state = this.#cleanupStates.get(taskId);
    if (state === undefined || state.state !== "FAILED") {
      return fail("RECONNECT_RECONCILE_CLEANUP_IN_PROGRESS", "taskId");
    }
    state.state = "IN_PROGRESS";
    state.attempts = 0;
    state.discardTargetRecorded = false;
    state.availableTransitionAllowed = false;
    state.manualRetryAllowed = false;
    state.failure = undefined;
    state.failureRecordStatus = "NOT_CONFIGURED";
    this.#receiptBlocked = true;
    this.blockTaskReceipt();
    if (!await this.applyAvailability("PAUSED")) {
      state.state = "FAILED";
      state.manualRetryAllowed = true;
      state.failure = cleanupFailure("AVAILABILITY_PAUSE");
      await this.recordCleanupFailure(state);
      return this.cleanupFailedResult(state);
    }
    return this.runCleanupSequence(state);
  }

  /** Completion is a separate Owner confirmation before AVAILABLE. */
  confirmCancelCleanup(taskIdInput: unknown): Readonly<{
    taskId: TaskId;
    confirmed: true;
    availableTransitionAllowed: true;
  }> {
    const taskId = parseSafeTaskId(taskIdInput);
    const state = this.#cleanupStates.get(taskId);
    if (state === undefined || state.state !== "COMPLETED") {
      return fail("RECONNECT_RECONCILE_CLEANUP_IN_PROGRESS", "taskId");
    }
    state.availableTransitionAllowed = true;
    state.manualRetryAllowed = false;
    // Confirmation only permits the explicit AVAILABLE transition. The
    // external Runner is still PAUSED until that transition succeeds, so
    // keep task receipt fenced through the confirmation boundary.
    this.#receiptBlocked = true;
    this.blockTaskReceipt();
    return Object.freeze({
      taskId,
      confirmed: true as const,
      availableTransitionAllowed: true as const,
    });
  }

  getCancelCleanupState(taskIdInput: unknown): RunnerCancelCleanupSummary | null {
    const taskId = parseSafeTaskId(taskIdInput);
    const state = this.#cleanupStates.get(taskId);
    return state === undefined ? null : cleanupSummary(state);
  }

  async setAvailability(
    statusInput: unknown,
  ): Promise<Readonly<{
    status: "PAUSED" | "AVAILABLE";
    taskReceiptAllowed: boolean;
  }>> {
    if (statusInput !== "PAUSED" && statusInput !== "AVAILABLE") {
      return fail("RECONNECT_RECONCILE_INPUT_INVALID", "availability");
    }
    if (statusInput === "AVAILABLE") {
      if (this.#normalReconnectFence) {
        this.blockTaskReceipt();
        return fail("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED", "availability");
      }
      this.#receiptBlocked = true;
      this.blockTaskReceipt();
      const blocked = [...this.#cleanupStates.values()].some(hasCleanupBlock);
      if (blocked) {
        return fail("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED", "availability");
      }
      // A successful external transition is the only point at which a
      // paused Runner may become eligible to receive a new Task.
      this.#receiptBlocked = true;
      if (!await this.applyAvailability("AVAILABLE")) {
        this.#receiptBlocked = true;
        return fail("RECONNECT_RECONCILE_AVAILABILITY_FAILED", "availability");
      }
      this.#receiptBlocked = false;
      this.allowTaskReceipt();
      return Object.freeze({
        status: "AVAILABLE" as const,
        taskReceiptAllowed: this.taskReceiptAllowed,
      });
    }

    this.#receiptBlocked = true;
    this.blockTaskReceipt();
    if (!await this.applyAvailability("PAUSED")) {
      return fail("RECONNECT_RECONCILE_AVAILABILITY_FAILED", "availability");
    }
    return Object.freeze({ status: "PAUSED" as const, taskReceiptAllowed: false });
  }

  /** Rejects old Session/Execution/restore-generation Results after resume. */
  acceptResult(value: unknown): RunnerAcceptedResult {
    const identity = this.parseResultIdentity(value);
    if (this.#canceledTasks.has(identity.taskId)) {
      return fail("RECONNECT_RECONCILE_CANCELED_TASK", "result");
    }
    const resumed = this.#activeResumes.get(identity.taskId);
    if (resumed === undefined) return fail("RECONNECT_RECONCILE_NOT_RESUMED", "result");
    if (identity.executionId !== resumed.executionId) {
      return fail("RECONNECT_RECONCILE_STALE_RESULT", "executionId");
    }
    if (identity.sessionId !== resumed.sessionId) {
      return fail("RECONNECT_RECONCILE_STALE_RESULT", "sessionId");
    }
    if (identity.restoreGeneration !== resumed.restoreGeneration) {
      return fail("RECONNECT_RECONCILE_STALE_RESULT", "restoreGeneration");
    }
    return Object.freeze({
      outcome: "ACCEPTED" as const,
      taskId: identity.taskId,
      executionId: identity.executionId,
      sessionId: identity.sessionId,
      restoreGeneration: identity.restoreGeneration,
    });
  }

  private currentSession(): RunnerReconnectSession | undefined {
    try {
      return parseSession(this.#transport.currentSession);
    } catch {
      return undefined;
    }
  }

  private parseResultIdentity(value: unknown): Readonly<{
    taskId: TaskId;
    executionId: ExecutionId;
    sessionId: string;
    restoreGeneration: RestoreGeneration;
  }> {
    if (!isPlainRecord(value)) return fail("RECONNECT_RECONCILE_INPUT_INVALID", "result");
    const taskId = readOwn(value, "taskId");
    const executionId = readOwn(value, "executionId");
    const sessionId = readOwn(value, "sessionId");
    const restoreGeneration = readOwn(value, "restoreGeneration");
    try {
      if (
        !taskId.present ||
        !executionId.present ||
        !sessionId.present ||
        !restoreGeneration.present
      ) {
        return fail("RECONNECT_RECONCILE_INPUT_INVALID", "result");
      }
      return Object.freeze({
        taskId: parseTaskId(taskId.value),
        executionId: parseExecutionId(executionId.value),
        sessionId: parseSafeSessionId(sessionId.value),
        restoreGeneration: parseRestoreGeneration(restoreGeneration.value),
      });
    } catch {
      return fail("RECONNECT_RECONCILE_INPUT_INVALID", "result");
    }
  }

  private async loadCheckpoint(): Promise<LoadedCheckpoint> {
    if (this.#checkpointStore === undefined) {
      return Object.freeze({ state: "WAITING" as const, reason: "DEPENDENCY_UNAVAILABLE" as const });
    }
    let value: CheckpointRecord | null;
    try {
      value = await this.#checkpointStore.read();
    } catch (error: unknown) {
      if (error instanceof CheckpointError) {
        if (error.code === "CHECKPOINT_CHECKSUM_MISMATCH") {
          return Object.freeze({
            state: "WAITING" as const,
            reason: "CHECKPOINT_CHECKSUM_MISMATCH" as const,
          });
        }
        if (error.code === "CHECKPOINT_STORAGE_INVALID") {
          return Object.freeze({
            state: "WAITING" as const,
            reason: "CHECKPOINT_INVALID" as const,
          });
        }
      }
      return Object.freeze({
        state: "WAITING" as const,
        reason: "DEPENDENCY_UNAVAILABLE" as const,
      });
    }
    if (value === null) {
      return Object.freeze({
        state: "WAITING" as const,
        reason: "CHECKPOINT_NOT_FOUND" as const,
      });
    }
    try {
      return Object.freeze({
        state: "VALID" as const,
        checkpoint: validateCheckpointRecord(value),
      });
    } catch (error: unknown) {
      return Object.freeze({
        state: "WAITING" as const,
        reason: error instanceof CheckpointError &&
          error.code === "CHECKPOINT_CHECKSUM_MISMATCH"
          ? "CHECKPOINT_CHECKSUM_MISMATCH" as const
          : "CHECKPOINT_INVALID" as const,
      });
    }
  }

  private async reconcileLoaded(
    request: ParsedReconnectRequest,
    connection: ConnectionContext,
  ): Promise<RunnerReconnectResult> {
    const loaded = await this.loadCheckpoint();
    if (loaded.state === "WAITING") {
      return waitingResult(loaded.reason, resultContext(request, connection));
    }
    const checkpoint = loaded.checkpoint;
    const taskId = request.taskId ?? checkpoint.taskId;
    const context = resultContext(request, connection, taskId);

    if (checkpoint.taskId !== taskId) return waitingResult("TASK_MISMATCH", context);
    const expectedRunnerId = request.runnerId ?? this.#runnerId;
    if (checkpoint.runnerId !== expectedRunnerId || connection.session.runnerId !== expectedRunnerId) {
      return waitingResult("RUNNER_MISMATCH", { ...context, runnerId: expectedRunnerId });
    }
    if (
      request.previousExecutionId !== undefined &&
      request.previousExecutionId !== checkpoint.executionId
    ) {
      return waitingResult("STALE_EXECUTION", context);
    }
    if (
      request.previousSessionId !== undefined &&
      request.previousSessionId !== checkpoint.sessionId
    ) {
      return waitingResult("STALE_SESSION", context);
    }
    if (
      request.restoreGeneration !== undefined &&
      request.restoreGeneration !== checkpoint.restoreGeneration
    ) {
      return waitingResult("RESTORE_GENERATION_MISMATCH", context);
    }
    if (connection.session.restoreGeneration !== checkpoint.restoreGeneration) {
      return waitingResult(
        connection.session.restoreGeneration > checkpoint.restoreGeneration
          ? "OLD_RESTORE_GENERATION"
          : "RESTORE_GENERATION_MISMATCH",
        context,
      );
    }

    if (request.canceled) {
      return this.handleCanceled(request, connection, checkpoint, taskId);
    }

    if (this.#receiptBlocked) {
      return waitingResult("DEPENDENCY_UNAVAILABLE", context);
    }
    if (checkpoint.sessionId === connection.session.sessionId) {
      return waitingResult("SESSION_NOT_ROTATED", context);
    }
    if (!isKnownGitState(checkpoint.gitState)) {
      return waitingResult("CHECKPOINT_GIT_STATE_UNKNOWN", context);
    }

    const worktree = await this.readWorktree(taskId);
    if (!worktree.ok) {
      return waitingResult(worktree.reason ?? "WORKTREE_MISMATCH", context);
    }
    const worktreeRecord = worktree.value as TaskWorktreeRecord;
    if (worktreeRecord.status === "CANCELED") {
      return this.handleCanceled(request, connection, checkpoint, taskId);
    }
    if (!worktreeMatchesCheckpoint(worktreeRecord, checkpoint)) {
      return waitingResult("WORKTREE_MISMATCH", context);
    }

    const oldStopped = await this.observeOldExecution({
      taskId,
      executionId: checkpoint.executionId,
      sessionId: checkpoint.sessionId,
      restoreGeneration: checkpoint.restoreGeneration,
      runnerId: connection.session.runnerId,
    });
    if (!oldStopped.ok) {
      return waitingResult(oldStopped.reason ?? "OLD_EXECUTION_NOT_STOPPED", context);
    }
    const git = await this.observeGit(taskId, checkpoint, connection.session);
    if (!git.ok) return waitingResult(git.reason ?? "GIT_STATE_MISMATCH", context);
    const journal = await this.observeJournal(taskId, checkpoint);
    if (!journal.ok) return waitingResult(journal.reason ?? "JOURNAL_MISMATCH", context);
    const journalObservation = journal.value as JournalObservation;
    const checkpointCandidatesValue = checkpointCandidates(checkpoint.commands);
    const rerunCandidates = mergeRerunCandidates(
      checkpointCandidatesValue.rerunCandidates,
      journalObservation.rerunCandidates,
    );
    const expectedExternalCandidates = mergeExternalCandidates(
      checkpointCandidatesValue.externalCandidates,
      journalObservation.externalCandidates,
    );
    const external = await this.observeRemote(
      taskId,
      connection.session,
      expectedExternalCandidates,
    );
    if (!external.ok) {
      return waitingResult(external.reason ?? "REMOTE_OBSERVATION_UNAVAILABLE", context);
    }

    const executionId = await this.createNewExecutionId(
      request.newExecutionId,
      checkpoint.executionId,
      checkpoint,
      connection.session,
    );
    if (executionId === undefined) return waitingResult("EXECUTION_ID_UNAVAILABLE", context);

    const externalCandidates = external.value as readonly RunnerReconnectUnconfirmedExternalOperation[];
    this.allowTaskReceipt();
    this.#normalReconnectFence = false;
    const result: RunnerReconnectResumedResult = Object.freeze({
      outcome: "RESUMED" as const,
      state: "RESUMED" as const,
      runnerId: connection.session.runnerId,
      previousSessionId: checkpoint.sessionId,
      sessionId: connection.session.sessionId,
      previousExecutionId: checkpoint.executionId,
      executionId,
      taskId,
      restoreGeneration: connection.session.restoreGeneration,
      observations: Object.freeze({
        checkpoint: "VALID" as const,
        worktree: "MATCH" as const,
        localGit: "MATCH" as const,
        journal: journalObservation.state,
        oldExecution: "STOPPED" as const,
        remote: externalCandidates.length === 0 ? "NONE" as const : "OBSERVED" as const,
      }),
      rerunCandidates,
      commandCandidates: Object.freeze(rerunCandidates.filter((candidate) => candidate.kind === "COMMAND")),
      testCandidates: Object.freeze(rerunCandidates.filter((candidate) => candidate.kind === "TEST")),
      unconfirmedExternalOperations: Object.freeze(externalCandidates),
      taskReceiptAllowed: this.taskReceiptAllowed,
    });
    this.#activeResumes.set(taskId, result);
    return result;
  }

  private async readWorktree(taskId: TaskId): Promise<ObservationResult> {
    if (this.#worktree === undefined) {
      return Object.freeze({ ok: false, reason: "WORKTREE_MISMATCH" as const });
    }
    let value: TaskWorktreeRecord | null;
    try {
      value = this.#worktree.get(taskId);
    } catch {
      return Object.freeze({ ok: false, reason: "WORKTREE_MISMATCH" as const });
    }
    if (value === null || !isTaskWorktreeRecord(value)) {
      return Object.freeze({ ok: false, reason: "WORKTREE_MISMATCH" as const });
    }
    return Object.freeze({ ok: true, value });
  }

  private async observeOldExecution(input: Readonly<{
    taskId: TaskId;
    executionId: ExecutionId;
    sessionId: string;
    restoreGeneration: RestoreGeneration;
    runnerId: RunnerId;
  }>): Promise<ObservationResult> {
    if (this.#executionStopper === undefined) {
      return Object.freeze({ ok: false, reason: "OLD_EXECUTION_NOT_STOPPED" as const });
    }
    try {
      const response = await this.#executionStopper.stopAndConfirm(input);
      return stoppedObservation(response)
        ? Object.freeze({ ok: true, value: response })
        : Object.freeze({ ok: false, reason: "OLD_EXECUTION_NOT_STOPPED" as const });
    } catch {
      return Object.freeze({ ok: false, reason: "OLD_EXECUTION_NOT_STOPPED" as const });
    }
  }

  private async observeGit(
    taskId: TaskId,
    checkpoint: CheckpointRecord,
    session: RunnerReconnectSession,
  ): Promise<ObservationResult> {
    if (this.#localGit === undefined) {
      return Object.freeze({ ok: false, reason: "GIT_STATE_MISMATCH" as const });
    }
    try {
      const response = await this.#localGit.observe(Object.freeze({
        taskId,
        runnerId: session.runnerId,
        checkpoint: checkpoint.gitState,
      }));
      return gitObservationMatches(response, checkpoint.gitState)
        ? Object.freeze({ ok: true, value: response })
        : Object.freeze({ ok: false, reason: "GIT_STATE_MISMATCH" as const });
    } catch {
      return Object.freeze({ ok: false, reason: "GIT_STATE_MISMATCH" as const });
    }
  }

  private async observeJournal(
    taskId: TaskId,
    checkpoint: CheckpointRecord,
  ): Promise<ObservationResult> {
    if (this.#journal === undefined) {
      return Object.freeze({ ok: false, reason: "JOURNAL_INVALID" as const });
    }
    let values: readonly OperationJournalRecord[];
    try {
      values = await this.#journal.list();
    } catch {
      return Object.freeze({ ok: false, reason: "JOURNAL_INVALID" as const });
    }
    if (!Array.isArray(values)) {
      return Object.freeze({ ok: false, reason: "JOURNAL_INVALID" as const });
    }

    const rerunCandidates: RunnerReconnectRerunCandidate[] = [];
    const externalCandidates: RunnerReconnectUnconfirmedExternalOperation[] = [];
    let matchingRecordCount = 0;
    for (const value of values) {
      const record = parseJournalRecord(value);
      if (record === undefined) {
        return Object.freeze({ ok: false, reason: "JOURNAL_INVALID" as const });
      }
      if (record.taskId !== taskId) continue;
      const matchesCheckpointIdentity =
        record.executionId === checkpoint.executionId &&
        record.sessionId === checkpoint.sessionId &&
        record.restoreGeneration === checkpoint.restoreGeneration;
      if (!matchesCheckpointIdentity) {
        if (isTerminalJournalStatus(record.status)) continue;
        return Object.freeze({ ok: false, reason: "JOURNAL_MISMATCH" as const });
      }
      matchingRecordCount += 1;
      if (record.status !== "STARTED" && record.status !== "UNKNOWN") continue;
      const candidate = journalCandidate(
        record,
        rerunCandidates.length + externalCandidates.length,
      );
      if ("status" in candidate) {
        externalCandidates.push(Object.freeze({
          ...candidate,
          index: externalCandidates.length,
        }));
      } else {
        rerunCandidates.push(Object.freeze({
          ...candidate,
          index: rerunCandidates.length,
        }));
      }
    }
    const value: JournalObservation = Object.freeze({
      state: matchingRecordCount === 0 ? "EMPTY" : "MATCH",
      rerunCandidates: Object.freeze(rerunCandidates),
      externalCandidates: Object.freeze(externalCandidates),
    });
    return Object.freeze({ ok: true, value });
  }

  private async observeRemote(
    taskId: TaskId,
    session: RunnerReconnectSession,
    expected: readonly RunnerReconnectUnconfirmedExternalOperation[],
  ): Promise<ObservationResult> {
    if (expected.length === 0) {
      return Object.freeze({ ok: true, value: Object.freeze([]) });
    }
    if (this.#remoteOperations === undefined) {
      return Object.freeze({ ok: false, reason: "REMOTE_OBSERVATION_UNAVAILABLE" as const });
    }
    let response: RunnerReconnectRemoteObservation;
    try {
      response = await this.#remoteOperations.observe(Object.freeze({
        taskId,
        runnerId: session.runnerId,
        operations: expected,
      }));
    } catch {
      return Object.freeze({ ok: false, reason: "REMOTE_OBSERVATION_UNAVAILABLE" as const });
    }
    if (!isRemoteObservation(response)) {
      return Object.freeze({ ok: false, reason: "REMOTE_OPERATION_UNCONFIRMED" as const });
    }
    if (response.status !== "OBSERVED") {
      return Object.freeze({ ok: false, reason: "REMOTE_OPERATION_UNCONFIRMED" as const });
    }
    return Object.freeze({ ok: true, value: expected });
  }

  private async createNewExecutionId(
    requested: ExecutionId | undefined,
    previous: ExecutionId,
    checkpoint: CheckpointRecord,
    session: RunnerReconnectSession,
  ): Promise<ExecutionId | undefined> {
    if (requested !== undefined) return requested === previous ? undefined : requested;
    let value: unknown;
    try {
      value = this.#createExecutionId === undefined
        ? randomUUID()
        : await this.#createExecutionId(Object.freeze({
            taskId: checkpoint.taskId,
            previousExecutionId: previous,
            runnerId: session.runnerId,
            sessionId: session.sessionId,
            restoreGeneration: session.restoreGeneration,
          }));
    } catch {
      return undefined;
    }
    try {
      const executionId = parseExecutionId(value);
      return executionId === previous ? undefined : executionId;
    } catch {
      return undefined;
    }
  }

  private async handleCanceled(
    request: ParsedReconnectRequest,
    connection: ConnectionContext,
    checkpoint: CheckpointRecord,
    taskId: TaskId,
  ): Promise<RunnerCanceledResult | RunnerCancelCleanupFailedResult> {
    void request;
    const existing = this.#cleanupStates.get(taskId);
    this.#canceledTasks.add(taskId);
    this.#activeResumes.delete(taskId);
    this.#receiptBlocked = true;
    this.#normalReconnectFence = false;
    this.blockTaskReceipt();
    if (existing !== undefined) {
      if (existing.state === "FAILED") return this.cleanupFailedResult(existing);
      if (existing.state === "COMPLETED") return this.cleanupCompletedResult(existing);
      return fail("RECONNECT_RECONCILE_CLEANUP_IN_PROGRESS", "taskId");
    }

    const state: MutableCleanupState = {
      context: Object.freeze({
        taskId,
        oldExecutionId: checkpoint.executionId,
        oldSessionId: checkpoint.sessionId,
        restoreGeneration: checkpoint.restoreGeneration,
        runnerId: connection.session.runnerId,
        checkpoint,
        session: connection.session,
        previousSessionId: checkpoint.sessionId,
      }),
      state: "IN_PROGRESS",
      attempts: 0,
      discardTargetRecorded: false,
      availableTransitionAllowed: false,
      manualRetryAllowed: false,
      failureRecordStatus: "NOT_CONFIGURED",
    };
    this.#cleanupStates.set(taskId, state);
    if (!await this.applyAvailability("PAUSED")) {
      state.state = "FAILED";
      state.manualRetryAllowed = true;
      state.failure = cleanupFailure("AVAILABILITY_PAUSE");
      await this.recordCleanupFailure(state);
      return this.cleanupFailedResult(state);
    }
    return this.runCleanupSequence(state);
  }

  private async runCleanupSequence(
    state: MutableCleanupState,
  ): Promise<RunnerCanceledResult | RunnerCancelCleanupFailedResult> {
    state.state = "IN_PROGRESS";
    state.manualRetryAllowed = false;
    state.failure = undefined;
    state.failureRecordStatus = "NOT_CONFIGURED";
    for (let attempt = 1; attempt <= CANCEL_CLEANUP_MAX_ATTEMPTS; attempt += 1) {
      state.attempts = attempt;
      const stopped = await this.cleanupStopStage(state.context);
      if (!stopped) {
        state.failure = cleanupFailure("STOP");
      } else {
        const recorded = await this.cleanupWorktreeStage(state.context);
        if (recorded) {
          state.discardTargetRecorded = true;
          state.state = "COMPLETED";
          state.availableTransitionAllowed = false;
          state.manualRetryAllowed = false;
          this.#receiptBlocked = true;
          return this.cleanupCompletedResult(state);
        }
        state.failure = cleanupFailure("WORKTREE_DISCARD");
      }
      if (attempt < CANCEL_CLEANUP_MAX_ATTEMPTS) {
        if (!await this.waitForCleanupRetry()) {
          state.failure = cleanupFailure("RETRY_INTERVAL");
          break;
        }
      }
    }
    state.state = "FAILED";
    state.availableTransitionAllowed = false;
    state.manualRetryAllowed = true;
    this.#receiptBlocked = true;
    if (!await this.applyAvailability("PAUSED")) {
      state.failure = cleanupFailure("AVAILABILITY_PAUSE");
    }
    await this.recordCleanupFailure(state);
    return this.cleanupFailedResult(state);
  }

  private cleanupFailedResult(
    state: MutableCleanupState,
  ): RunnerCancelCleanupFailedResult {
    return Object.freeze({
      outcome: "PAUSED" as const,
      state: "PAUSED" as const,
      reason: CANCEL_CLEANUP_FAILED_REASON,
      reasonCode: CANCEL_CLEANUP_FAILED_REASON,
      runnerId: state.context.runnerId,
      previousSessionId: state.context.previousSessionId,
      sessionId: state.context.session.sessionId,
      taskId: state.context.taskId,
      restoreGeneration: state.context.session.restoreGeneration,
      executionId: null,
      cleanup: cleanupSummary(state),
      staleResults: "REJECTED" as const,
      discardTargetRecorded: false as const,
      taskReceiptAllowed: false as const,
    });
  }

  private cleanupCompletedResult(state: MutableCleanupState): RunnerCanceledResult {
    return Object.freeze({
      outcome: "CANCELED" as const,
      state: "PAUSED" as const,
      runnerId: state.context.runnerId,
      previousSessionId: state.context.previousSessionId,
      sessionId: state.context.session.sessionId,
      taskId: state.context.taskId,
      restoreGeneration: state.context.session.restoreGeneration,
      executionId: null,
      cleanup: cleanupSummary(state),
      staleResults: "REJECTED" as const,
      discardTargetRecorded: true as const,
      taskReceiptAllowed: false as const,
    });
  }

  private async cleanupStopStage(context: CleanupContext): Promise<boolean> {
    const port = this.#cancelCleanup ?? this.#executionStopper;
    if (port === undefined) return false;
    try {
      const response = await port.stopAndConfirm(Object.freeze({
        taskId: context.taskId,
        executionId: context.oldExecutionId,
        sessionId: context.oldSessionId,
        restoreGeneration: context.restoreGeneration,
        runnerId: context.runnerId,
      }));
      return stoppedObservation(response);
    } catch {
      return false;
    }
  }

  private async cleanupWorktreeStage(context: CleanupContext): Promise<boolean> {
    if (this.#worktree === undefined) return false;
    let current: TaskWorktreeRecord | null;
    try {
      current = this.#worktree.get(context.taskId);
    } catch {
      return false;
    }
    if (current === null || !isTaskWorktreeRecord(current)) return false;
    if (
      current.status === "CANCELED" &&
      current.discardStatus === "DISCARD_PENDING" &&
      current.discardTarget !== null &&
      isDiscardTarget(current.discardTarget, context.taskId)
    ) {
      return true;
    }
    if (current.status !== "ACTIVE") return false;
    try {
      this.#worktree.cancel(context.taskId);
      const after = this.#worktree.get(context.taskId);
      return after !== null &&
        isTaskWorktreeRecord(after) &&
        after.status === "CANCELED" &&
        after.discardStatus === "DISCARD_PENDING" &&
        after.discardTarget !== null &&
        isDiscardTarget(after.discardTarget, context.taskId);
    } catch {
      return false;
    }
  }

  private async waitForCleanupRetry(): Promise<boolean> {
    if (this.#clock !== undefined) {
      try {
        await this.#clock.sleep(CANCEL_CLEANUP_RETRY_INTERVAL_MS);
        return true;
      } catch {
        return false;
      }
    }
    await new Promise<void>((resolve) => {
      setTimeout(resolve, CANCEL_CLEANUP_RETRY_INTERVAL_MS);
    });
    return true;
  }

  private async applyAvailability(status: "PAUSED" | "AVAILABLE"): Promise<boolean> {
    if (this.#availability === undefined) return false;
    try {
      await this.#availability.setAvailability(status);
      return true;
    } catch {
      return false;
    }
  }

  private async recordCleanupFailure(state: MutableCleanupState): Promise<void> {
    const recordFailure = this.#cancelCleanup?.recordFailure;
    if (recordFailure === undefined || state.failure === undefined) {
      state.failureRecordStatus = "NOT_CONFIGURED";
      return;
    }
    try {
      await recordFailure(Object.freeze({
        taskId: state.context.taskId,
        runnerId: state.context.runnerId,
        sessionId: state.context.oldSessionId,
        executionId: state.context.oldExecutionId,
        attempts: state.attempts,
        maxAttempts: CANCEL_CLEANUP_MAX_ATTEMPTS,
        retryIntervalMs: CANCEL_CLEANUP_RETRY_INTERVAL_MS,
        reasonCode: CANCEL_CLEANUP_FAILED_REASON,
        failureStage: state.failure.stage,
      }));
      state.failureRecordStatus = "RECORDED";
    } catch {
      state.failureRecordStatus = "FAILED";
    }
  }
}

export function createRunnerReconnectReconciler(
  options: RunnerReconnectReconcileOptions,
): RunnerReconnectReconciler {
  return new RunnerReconnectReconciler(options);
}
