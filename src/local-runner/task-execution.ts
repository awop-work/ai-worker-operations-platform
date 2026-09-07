import {
  parseTaskId,
  type TaskId,
} from "@/src/shared/contracts.js";
import {
  assertEgressPolicy,
  inheritEgressPolicy,
  type EgressChannel,
  type EgressPolicy,
} from "./egress-policy.js";
import {
  PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE,
  PROCESS_ISOLATION_ENVIRONMENT_KEY_DENIED_CODE,
  ProcessIsolationError,
  assertTaskProcessIsolationPolicy,
  createTaskProcessIsolationPolicy,
  type TaskProcessIsolationPolicy,
} from "./process-isolation.js";
import {
  waitForProcessExit,
  waitForProcessGroupExit,
} from "./process-group.js";
import type {
  ProcessGroupChild,
  ProcessGroupStopCapability,
  ProcessGroupStopOptions,
  ProcessGroupStopResult,
} from "./process-group.js";
import {
  assertResourceLimitGate,
  stopResourceLimitedProcessGroup,
  type ResourceLimitGate,
} from "./resource-limits.js";
import {
  assertTaskWorktreeExecutionBoundary,
  TaskWorktreeLifecycleError,
} from "./task-worktree-lifecycle.js";
import type { RunnerProviderPermissionGate } from "./provider-permission.js";

/** The only two kinds of task that may cross the Runner execution boundary. */
export const TASK_EXECUTION_KINDS = [
  "AI_CLI",
  "REPOSITORY_COMMAND",
] as const;
export type TaskExecutionKind = (typeof TASK_EXECUTION_KINDS)[number];

/** Stable result statuses; disabled and release-blocked are fail-closed. */
export const TASK_EXECUTION_STATUSES = [
  "COMPLETED",
  "FAILED",
  "TIMED_OUT",
  "CANCELED",
  "INTERRUPTED",
  "DISABLED",
  "RELEASE_BLOCKER",
] as const;
export type TaskExecutionStatus = (typeof TASK_EXECUTION_STATUSES)[number];

export type TaskExecutionDisableReason =
  | "task-input-invalid"
  | "task-already-running"
  | "task-not-running"
  | "task-canceled-before-start"
  | "worktree-boundary-unavailable"
  | "owner-policy-unavailable"
  | "process-isolation-unavailable"
  | "credential-environment-unavailable"
  | "egress-policy-unavailable"
  | "resource-gate-unavailable"
  | "resource-gate-disabled"
  | "process-group-stop-boundary-unavailable"
  | "os-boundary-unavailable"
  | "runner-availability-unavailable"
  | "runner-receipt-disabled"
  | "execution-queue-unavailable"
  | "execution-authorization-denied"
  | "process-start-rejected";

/**
 * A host-provided OS capability. This module does not issue or implement the
 * capability: the signed/isolated host must establish it before a task can
 * start. The descendant contract prevents a child from silently losing it.
 */
export type TaskExecutionOsBoundary = Readonly<{
  status: "AVAILABLE";
  fileBoundary: "ENFORCED";
  credentialBoundary: "ENFORCED";
  egressBoundary: "ENFORCED";
  descendantBoundary: "INHERIT";
  assertValid: () => void;
  assertTaskStartAllowed: (context: TaskExecutionOsBoundaryContext) => void;
  start: (request: TaskExecutionOsBoundaryStartRequest) => ProcessGroupChild;
  inheritForDescendant: (
    context: TaskExecutionOsBoundaryContext,
  ) => TaskExecutionOsBoundary;
}>;

/** Existing policies bound to the task start; no raw values enter a result. */
export type TaskExecutionOsBoundaryContext = Readonly<{
  kind: TaskExecutionKind;
  isolation: TaskProcessIsolationPolicy;
  egressPolicy: EgressPolicy;
  stopCapability: ProcessGroupStopCapability;
}>;

/** The host-owned operation that creates the Task process. */
export type TaskExecutionOsBoundaryStartRequest = Readonly<{
  context: TaskExecutionOsBoundaryContext;
  command: string;
  args: readonly string[];
  resourceGate: ResourceLimitGate;
  options: Readonly<{
    isolation: TaskProcessIsolationPolicy;
    stdio: "ignore";
  }>;
}>;

/**
 * The task message accepted by the common execution boundary. All fields are
 * unknown at this edge so callers cannot skip the existing policy validators.
 */
export type TaskExecutionInput = Readonly<{
  taskId: unknown;
  kind: unknown;
  command: unknown;
  args?: readonly unknown[];
  executionScope: unknown;
  worktree: unknown;
}>;

/**
 * The only data a trusted host may use to resolve Runner Owner policy. No raw
 * Task fields, environment values, or egress rules cross this port.
 */
export type TaskExecutionOwnerPolicyRequest = Readonly<{
  taskId: TaskId;
  kind: TaskExecutionKind;
  repositoryId: string;
}>;

/** Policy material is supplied by the trusted Runner Owner composition. */
export type TaskExecutionOwnerPolicy = Readonly<{
  sourceEnvironment: unknown;
  allowedEnvironmentKeys: readonly unknown[];
  egressPolicy: unknown;
}>;

export type TaskExecutionOwnerPolicyResolver = Readonly<{
  resolve: (
    request: TaskExecutionOwnerPolicyRequest,
  ) => unknown;
}>;

/** Runner-wide capabilities supplied by the trusted host composition. */
export type TaskExecutionBoundaryOptions = Readonly<{
  resourceGate?: unknown;
  osBoundary?: unknown;
  stopCapability?: unknown;
  ownerPolicyResolver?: unknown;
  runnerAvailability?: unknown;
  executionSlotsQueue?: unknown;
  /** Optional server-decision gate for AI CLI starts. */
  providerPermissionGate?: unknown;
  /** Optional host signal that resolves when a fixed provider policy is no longer valid. */
  providerPermissionRevocationMonitor?: unknown;
}>;

export type TaskExecutionStopSummary = Readonly<{
  status: "SAFE_STOP" | "RELEASE_BLOCKER";
  signal: "SIGTERM" | "SIGKILL" | null;
  reason: string;
}>;

/**
 * The result deliberately contains no command, arguments, environment,
 * Worktree path, URL, PID, or exception message.
 */
export type TaskExecutionResult = Readonly<{
  taskId?: string;
  kind?: TaskExecutionKind;
  status: TaskExecutionStatus;
  started: boolean;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  timedOut: boolean;
  stop: TaskExecutionStopSummary | null;
  reason?:
    | TaskExecutionDisableReason
    | "process-group-not-contained"
    | "process-group-stop-failed";
}>;

type ParsedTaskInput = Readonly<{
  taskId: TaskId;
  kind: TaskExecutionKind;
  command: string;
  args: readonly string[];
  executionScope: unknown;
  repositoryId: string;
  worktree: unknown;
}>;

type PreparedTask = Readonly<{
  taskId: TaskId;
  kind: TaskExecutionKind;
  command: string;
  args: readonly string[];
  executionScope: unknown;
  isolation: TaskProcessIsolationPolicy;
  egressPolicy: EgressPolicy;
  resourceGate: ResourceLimitGate;
  stopCapability: ProcessGroupStopCapability;
  osBoundary: TaskExecutionOsBoundary;
  osContext: TaskExecutionOsBoundaryContext;
  executionSlotsQueue: TaskExecutionSlotsQueue;
  providerPermissionSnapshot?: unknown;
}>;

type Preparation =
  | Readonly<{ ready: true; task: PreparedTask }>
  | Readonly<{ ready: false; result: TaskExecutionResult }>;

type StopCause = "CANCELED" | "TIMED_OUT" | "INTERRUPTED";
type StopRequest = Readonly<{
  cause: StopCause;
  graceMs?: number;
  reason?: "execution-authorization-denied";
}>;

type ProviderPermissionRevocationMonitor = Readonly<{
  waitForRevocation: (snapshot: unknown) => unknown;
}>;

type ActiveTask = {
  readonly taskId: TaskId;
  readonly kind: TaskExecutionKind;
  readonly child: ProcessGroupChild;
  readonly resourceGate: ResourceLimitGate;
  readonly stopOptions: ProcessGroupStopOptions;
  readonly requestStop: (request: StopRequest) => void;
  completion: Promise<TaskExecutionResult>;
  stopPromise?: Promise<ProcessGroupStopResult>;
};

type TaskExecutionSlotsQueue = {
  startHeavyExecution<Result>(
    input: unknown,
    operation: () => Result | PromiseLike<Result>,
  ): Promise<Result>;
};

type PendingTask = {
  canceled: boolean;
};

const TASK_INPUT_FIELDS = new Set([
  "taskId",
  "kind",
  "command",
  "args",
  "executionScope",
  "worktree",
]);

// Task IDs are opaque shared identifiers, but a result must never echo a
// value that could be interpreted as a local absolute path.
const SAFE_RESULT_TASK_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;
const SAFE_SIGNAL = /^SIG[A-Z0-9]+$/u;
const SAFE_STOP_REASONS = new Set([
  "group-not-running",
  "stopped-within-grace",
  "stopped-after-grace",
  "process-group-unsupported",
  "signal-permission-denied",
  "signal-failed",
  "descendant-observation-unavailable",
  "descendant-observation-incomplete",
  "descendant-observation-failed",
  "group-observation-failed",
  "known-descendant-observation-failed",
  "known-descendant-survived",
  "group-survived-force",
]);
const SAFE_TASK_RESULT_REASONS = new Set([
  "task-input-invalid",
  "task-already-running",
  "task-not-running",
  "task-canceled-before-start",
  "worktree-boundary-unavailable",
  "process-isolation-unavailable",
  "credential-environment-unavailable",
  "owner-policy-unavailable",
  "egress-policy-unavailable",
  "resource-gate-unavailable",
  "resource-gate-disabled",
  "process-group-stop-boundary-unavailable",
  "os-boundary-unavailable",
  "runner-availability-unavailable",
  "runner-receipt-disabled",
  "execution-queue-unavailable",
  "execution-authorization-denied",
  "process-start-rejected",
  "process-group-not-contained",
  "process-group-stop-failed",
]);

const PROVIDER_CREDENTIAL_KEYS = new Set([
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readInputRecord(value: unknown): Record<string, unknown> {
  if (!isPlainRecord(value)) throw new TypeError("task-input-invalid");

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    throw new TypeError("task-input-invalid");
  }
  for (const field of fields) {
    if (typeof field !== "string" || !TASK_INPUT_FIELDS.has(field)) {
      throw new TypeError("task-input-invalid");
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      throw new TypeError("task-input-invalid");
    }
  }
  return value;
}

function readRequired(
  record: Record<string, unknown>,
  field: string,
): unknown {
  if (!Object.prototype.hasOwnProperty.call(record, field)) {
    throw new TypeError("task-input-invalid");
  }
  const descriptor = Object.getOwnPropertyDescriptor(record, field);
  if (descriptor === undefined || !("value" in descriptor) || descriptor.value === undefined) {
    throw new TypeError("task-input-invalid");
  }
  return descriptor.value;
}

function readOptional(
  record: Record<string, unknown>,
  field: string,
): unknown {
  if (!Object.prototype.hasOwnProperty.call(record, field)) return undefined;
  const descriptor = Object.getOwnPropertyDescriptor(record, field);
  if (descriptor === undefined || !("value" in descriptor) || descriptor.value === undefined) {
    throw new TypeError("task-input-invalid");
  }
  return descriptor.value;
}

function readProviderPermissionGate(
  value: unknown,
): RunnerProviderPermissionGate {
  if (
    !isRecord(value) ||
    typeof value.assertAllowed !== "function" ||
    typeof value.check !== "function"
  ) {
    throw new TypeError("provider-permission-gate-unavailable");
  }
  return value as RunnerProviderPermissionGate;
}

function readProviderPermissionRevocationMonitor(
  value: unknown,
): ProviderPermissionRevocationMonitor | undefined {
  if (value === undefined) return undefined;
  if (
    !isRecord(value) ||
    typeof value.waitForRevocation !== "function"
  ) {
    throw new TypeError("provider-permission-monitor-unavailable");
  }
  return value as ProviderPermissionRevocationMonitor;
}

function parseTaskKind(value: unknown): TaskExecutionKind {
  if (value === "AI_CLI" || value === "ai-cli") return "AI_CLI";
  if (value === "REPOSITORY_COMMAND" || value === "repository-command") {
    return "REPOSITORY_COMMAND";
  }
  throw new TypeError("task-input-invalid");
}

function parseTaskIdentity(value: unknown): TaskId {
  const taskId = parseTaskId(value);
  if (!SAFE_RESULT_TASK_ID.test(taskId)) throw new TypeError("task-input-invalid");
  return taskId;
}

function parseRepositoryIdentity(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value) ||
    !SAFE_RESULT_TASK_ID.test(value)
  ) {
    throw new TypeError("task-input-invalid");
  }
  return value;
}

function parseCommand(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || value.includes("\u0000")) {
    throw new TypeError("task-input-invalid");
  }
  return value;
}

function parseArguments(value: unknown): readonly string[] {
  if (value === undefined) return Object.freeze([]);
  if (!Array.isArray(value) || value.some((argument) => typeof argument !== "string")) {
    throw new TypeError("task-input-invalid");
  }
  if (value.some((argument) => argument.includes("\u0000"))) {
    throw new TypeError("task-input-invalid");
  }
  return Object.freeze([...value]);
}

function assertExecutionScopeIdentity(
  taskId: TaskId,
  value: unknown,
): asserts value is Record<string, unknown> {
  if (!isPlainRecord(value)) throw new TypeError("task-input-invalid");

  const scopeTaskId = parseTaskIdentity(readRequired(value, "taskId"));
  if (scopeTaskId !== taskId) throw new TypeError("task-input-invalid");
  parseRepositoryIdentity(readRequired(value, "repositoryId"));

  const record = readOptional(value, "record");
  if (record === undefined) return;
  if (!isPlainRecord(record)) throw new TypeError("task-input-invalid");
  if (Object.prototype.hasOwnProperty.call(record, "taskId")) {
    const recordTaskId = parseTaskIdentity(readRequired(record, "taskId"));
    if (recordTaskId !== taskId) throw new TypeError("task-input-invalid");
  }
  if (Object.prototype.hasOwnProperty.call(record, "repositoryId")) {
    const recordRepositoryId = parseRepositoryIdentity(
      readRequired(record, "repositoryId"),
    );
    if (recordRepositoryId !== parseRepositoryIdentity(readRequired(value, "repositoryId"))) {
      throw new TypeError("task-input-invalid");
    }
  }
}

function parseTaskInput(value: unknown): ParsedTaskInput {
  const record = readInputRecord(value);
  const taskId = parseTaskIdentity(readRequired(record, "taskId"));
  const executionScope = readRequired(record, "executionScope");
  assertExecutionScopeIdentity(taskId, executionScope);
  const repositoryId = parseRepositoryIdentity(
    readRequired(executionScope, "repositoryId"),
  );
  return Object.freeze({
    taskId,
    kind: parseTaskKind(readRequired(record, "kind")),
    command: parseCommand(readRequired(record, "command")),
    args: parseArguments(readOptional(record, "args")),
    executionScope,
    repositoryId,
    worktree: readRequired(record, "worktree"),
  });
}

function makeDisabledResult(
  taskId: TaskId | undefined,
  kind: TaskExecutionKind | undefined,
  reason: TaskExecutionDisableReason,
): TaskExecutionResult {
  return Object.freeze({
    ...(taskId === undefined ? {} : { taskId }),
    ...(kind === undefined ? {} : { kind }),
    status: "DISABLED" as const,
    started: false,
    exitCode: null,
    signal: null,
    timedOut: false,
    stop: null,
    reason,
  });
}

function makeStartedResult(
  active: ActiveTask,
  status: Extract<TaskExecutionStatus, "COMPLETED" | "FAILED" | "TIMED_OUT" | "CANCELED" | "INTERRUPTED" | "RELEASE_BLOCKER">,
  timedOut: boolean,
  stop: ProcessGroupStopResult | null,
  reason?:
    | "execution-authorization-denied"
    | "process-group-not-contained"
    | "process-group-stop-failed",
): TaskExecutionResult {
  return Object.freeze({
    taskId: active.taskId,
    kind: active.kind,
    status,
    started: true,
    exitCode: active.child.exitCode,
    signal: active.child.signalCode,
    timedOut,
    stop: stop === null ? null : summarizeStop(stop),
    ...(reason === undefined ? {} : { reason }),
  });
}

function summarizeStop(stop: ProcessGroupStopResult): TaskExecutionStopSummary {
  return Object.freeze({
    status: stop.status,
    signal: stop.signal ?? null,
    reason: stop.reason,
  });
}

function sanitizeQueuedResult(
  value: unknown,
  task: PreparedTask,
): TaskExecutionResult | undefined {
  if (!isRecord(value)) return undefined;
  try {
    if (value.taskId !== task.taskId || value.kind !== task.kind) return undefined;
    if (
      typeof value.status !== "string" ||
      !TASK_EXECUTION_STATUSES.includes(value.status as TaskExecutionStatus) ||
      typeof value.started !== "boolean" ||
      (value.exitCode !== null &&
        (typeof value.exitCode !== "number" || !Number.isSafeInteger(value.exitCode))) ||
      (value.signal !== null &&
        (typeof value.signal !== "string" || !SAFE_SIGNAL.test(value.signal))) ||
      typeof value.timedOut !== "boolean"
    ) {
      return undefined;
    }

    let stop: TaskExecutionStopSummary | null = null;
    if (value.stop !== null) {
      if (
        !isRecord(value.stop) ||
        (value.stop.status !== "SAFE_STOP" && value.stop.status !== "RELEASE_BLOCKER") ||
        (value.stop.signal !== null &&
          value.stop.signal !== "SIGTERM" &&
          value.stop.signal !== "SIGKILL") ||
        typeof value.stop.reason !== "string" ||
        !SAFE_STOP_REASONS.has(value.stop.reason)
      ) {
        return undefined;
      }
      stop = Object.freeze({
        status: value.stop.status,
        signal: value.stop.signal,
        reason: value.stop.reason,
      });
    }

    if (
      value.reason !== undefined &&
      (typeof value.reason !== "string" || !SAFE_TASK_RESULT_REASONS.has(value.reason))
    ) {
      return undefined;
    }
    return Object.freeze({
      taskId: task.taskId,
      kind: task.kind,
      status: value.status as TaskExecutionStatus,
      started: value.started,
      exitCode: value.exitCode,
      signal: value.signal as NodeJS.Signals | null,
      timedOut: value.timedOut,
      stop,
      ...(value.reason === undefined ? {} : { reason: value.reason as TaskExecutionResult["reason"] }),
    });
  } catch {
    return undefined;
  }
}

function waitForChildCompletion(child: ProcessGroupChild): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) {
    return Promise.resolve();
  }
  return new Promise<void>((resolveResult) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      child.removeListener("exit", onExit);
      child.removeListener("error", onError);
      resolveResult();
    };
    const onExit = () => finish();
    const onError = () => finish();
    child.once("exit", onExit);
    child.once("error", onError);
    if (child.exitCode !== null || child.signalCode !== null) finish();
  });
}

function isStartedProcessGroupChild(value: unknown): value is ProcessGroupChild {
  return (
    isRecord(value) &&
    typeof value.pid === "number" &&
    Number.isSafeInteger(value.pid) &&
    value.pid > 0 &&
    typeof value.once === "function" &&
    typeof value.removeListener === "function"
  );
}

function isTaskExecutionOsBoundary(
  value: unknown,
): value is TaskExecutionOsBoundary {
  if (
    !isPlainRecord(value) ||
    !Object.isFrozen(value) ||
    value.status !== "AVAILABLE" ||
    value.fileBoundary !== "ENFORCED" ||
    value.credentialBoundary !== "ENFORCED" ||
    value.egressBoundary !== "ENFORCED" ||
    value.descendantBoundary !== "INHERIT" ||
    typeof value.assertValid !== "function" ||
    typeof value.assertTaskStartAllowed !== "function" ||
    typeof value.start !== "function" ||
    typeof value.inheritForDescendant !== "function"
  ) {
    return false;
  }
  return true;
}

/** Validate the host-issued OS boundary without exposing its implementation. */
export function assertTaskExecutionOsBoundary(
  value: unknown,
): asserts value is TaskExecutionOsBoundary {
  if (!isTaskExecutionOsBoundary(value)) {
    throw new TypeError("os-boundary-unavailable");
  }
  try {
    value.assertValid();
  } catch {
    throw new TypeError("os-boundary-unavailable");
  }
}

function isStopCapability(value: unknown): value is ProcessGroupStopCapability {
  return (
    isRecord(value) &&
    Object.isFrozen(value) &&
    typeof value.observeDescendants === "function"
  );
}

function readRunnerAvailability(
  value: unknown,
): "READY" | "PAUSED" | "UNAVAILABLE" {
  if (!isRecord(value) || typeof value.isTaskReceiptAllowed !== "function") {
    return "UNAVAILABLE";
  }
  try {
    return value.isTaskReceiptAllowed() === true ? "READY" : "PAUSED";
  } catch {
    return "UNAVAILABLE";
  }
}

function isExecutionSlotsQueue(value: unknown): value is TaskExecutionSlotsQueue {
  return isRecord(value) && typeof value.startHeavyExecution === "function";
}

function readResourceGate(
  value: unknown,
):
  | Readonly<{ status: "READY"; gate: ResourceLimitGate }>
  | Readonly<{ status: "DISABLED" }>
  | Readonly<{ status: "UNAVAILABLE" }> {
  try {
    assertResourceLimitGate(value);
    value.assertValid();
    return value.status === "ENABLED"
      ? { status: "READY", gate: value }
      : { status: "DISABLED" };
  } catch {
    return { status: "UNAVAILABLE" };
  }
}

function expectedEgressChannel(kind: TaskExecutionKind): EgressChannel {
  return kind === "AI_CLI" ? "provider" : "repository";
}

function isOwnerPolicyResolver(
  value: unknown,
): value is TaskExecutionOwnerPolicyResolver {
  return isRecord(value) && typeof value.resolve === "function";
}

function readOwnerPolicy(value: unknown): TaskExecutionOwnerPolicy {
  if (!isPlainRecord(value)) throw new TypeError("owner-policy-unavailable");
  const fields = Reflect.ownKeys(value);
  const allowedFields = new Set([
    "sourceEnvironment",
    "allowedEnvironmentKeys",
    "egressPolicy",
  ]);
  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      throw new TypeError("owner-policy-unavailable");
    }
  }
  const sourceEnvironment = readRequired(value, "sourceEnvironment");
  const allowedEnvironmentKeys = readRequired(value, "allowedEnvironmentKeys");
  if (!Array.isArray(allowedEnvironmentKeys)) {
    throw new TypeError("owner-policy-unavailable");
  }
  const egressPolicy = readRequired(value, "egressPolicy");
  return Object.freeze({
    sourceEnvironment,
    allowedEnvironmentKeys: Object.freeze([...allowedEnvironmentKeys]),
    egressPolicy,
  });
}

function resolveOwnerPolicy(
  resolver: unknown,
  request: TaskExecutionOwnerPolicyRequest,
): TaskExecutionOwnerPolicy {
  if (!isOwnerPolicyResolver(resolver)) {
    throw new TypeError("owner-policy-unavailable");
  }
  const resolved = resolver.resolve(Object.freeze(request));
  return readOwnerPolicy(resolved);
}

function isProviderCredentialKey(value: string): boolean {
  return PROVIDER_CREDENTIAL_KEYS.has(value.toUpperCase());
}

function hasProviderCredentialInEnvironment(
  environment: TaskProcessIsolationPolicy["environment"],
): boolean {
  return Object.keys(environment).some(isProviderCredentialKey);
}

function processIsolationFailureReason(
  error: unknown,
): "worktree-boundary-unavailable" | "credential-environment-unavailable" | "process-isolation-unavailable" {
  if (error instanceof TaskWorktreeLifecycleError) {
    return "worktree-boundary-unavailable";
  }
  if (
    error instanceof ProcessIsolationError &&
    (error.code === PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE ||
      error.code === PROCESS_ISOLATION_ENVIRONMENT_KEY_DENIED_CODE)
  ) {
    return "credential-environment-unavailable";
  }
  return "process-isolation-unavailable";
}

/**
 * Compose the existing Worktree, Environment, Egress, Resource, Process Group
 * and OS gates. This is the only module in the Local Runner that starts a
 * task; callers cannot supply cwd, env, shell, detached, or stop overrides.
 */
export class TaskExecutionBoundary {
  private readonly resourceGate: unknown;
  private readonly osBoundary: unknown;
  private readonly stopCapability: unknown;
  private readonly ownerPolicyResolver: unknown;
  private readonly runnerAvailability: unknown;
  private readonly executionSlotsQueue: unknown;
  private readonly providerPermissionGate: unknown;
  private readonly providerPermissionRevocationMonitor: unknown;
  private readonly activeTasks = new Map<string, ActiveTask>();
  private readonly pendingTasks = new Map<string, PendingTask>();

  constructor(options: unknown = {}) {
    if (isRecord(options)) {
      this.resourceGate = options.resourceGate;
      this.osBoundary = options.osBoundary;
      this.stopCapability = options.stopCapability;
      this.ownerPolicyResolver = options.ownerPolicyResolver;
      this.runnerAvailability = options.runnerAvailability;
      this.executionSlotsQueue = options.executionSlotsQueue;
      this.providerPermissionGate = options.providerPermissionGate;
      this.providerPermissionRevocationMonitor =
        options.providerPermissionRevocationMonitor;
    } else {
      this.resourceGate = undefined;
      this.osBoundary = undefined;
      this.stopCapability = undefined;
      this.ownerPolicyResolver = undefined;
      this.runnerAvailability = undefined;
      this.executionSlotsQueue = undefined;
      this.providerPermissionGate = undefined;
      this.providerPermissionRevocationMonitor = undefined;
    }
  }

  /** Start and await one Task through the composed boundary. */
  async execute(input: unknown): Promise<TaskExecutionResult> {
    const preparation = this.prepare(input);
    if (!preparation.ready) return preparation.result;

    const { task } = preparation;
    if (this.activeTasks.has(task.taskId) || this.pendingTasks.has(task.taskId)) {
      return makeDisabledResult(task.taskId, task.kind, "task-already-running");
    }

    const pending: PendingTask = { canceled: false };
    this.pendingTasks.set(task.taskId, pending);
    try {
      const result = await task.executionSlotsQueue.startHeavyExecution<TaskExecutionResult>(
        task.executionScope,
        () => {
          if (pending.canceled) {
            return makeDisabledResult(
              task.taskId,
              task.kind,
              "task-canceled-before-start",
            );
          }
          return this.startAndWait(task);
        },
      );
      return sanitizeQueuedResult(result, task) ?? makeDisabledResult(
        task.taskId,
        task.kind,
        "execution-queue-unavailable",
      );
    } catch {
      return makeDisabledResult(task.taskId, task.kind, "execution-authorization-denied");
    } finally {
      this.pendingTasks.delete(task.taskId);
    }
  }

  /** Alias used by Runner ingress code. */
  executeTask(input: unknown): Promise<TaskExecutionResult> {
    return this.execute(input);
  }

  /** Request a group-wide cancel for an active Task. */
  async cancelTask(taskIdInput: unknown): Promise<TaskExecutionResult> {
    let taskId: TaskId;
    try {
      taskId = parseTaskIdentity(taskIdInput);
    } catch {
      return makeDisabledResult(undefined, undefined, "task-input-invalid");
    }

    const active = this.activeTasks.get(taskId);
    if (active !== undefined) {
      active.requestStop(Object.freeze({ cause: "CANCELED" }));
      return active.completion;
    }

    const pending = this.pendingTasks.get(taskId);
    if (pending !== undefined) {
      pending.canceled = true;
      return makeDisabledResult(taskId, undefined, "task-canceled-before-start");
    }
    return makeDisabledResult(taskId, undefined, "task-not-running");
  }

  /** Alias used by lifecycle callers that call the operation `cancel`. */
  cancel(taskIdInput: unknown): Promise<TaskExecutionResult> {
    return this.cancelTask(taskIdInput);
  }

  /** Stop an active Task after Lease loss, preserving the caller's grace deadline. */
  async stopTaskForLeaseLoss(
    taskIdInput: unknown,
    graceMs: number,
  ): Promise<TaskExecutionResult> {
    let taskId: TaskId;
    try {
      taskId = parseTaskIdentity(taskIdInput);
    } catch {
      return makeDisabledResult(undefined, undefined, "task-input-invalid");
    }
    if (!Number.isFinite(graceMs) || graceMs < 0) {
      return makeDisabledResult(taskId, undefined, "task-input-invalid");
    }

    const active = this.activeTasks.get(taskId);
    if (active !== undefined) {
      active.requestStop(Object.freeze({ cause: "INTERRUPTED", graceMs }));
      return active.completion;
    }
    return makeDisabledResult(taskId, undefined, "task-not-running");
  }

  /**
   * Stop an active AI CLI when the fixed provider permission snapshot is
   * revoked or no longer matches the current record. The caller owns the
   * Execution invalidation and Lease release; this boundary only stops the
   * process group and reports the fail-closed authorization reason.
   */
  async stopTaskForProviderPermissionRevocation(
    taskIdInput: unknown,
    graceMs?: number,
  ): Promise<TaskExecutionResult> {
    let taskId: TaskId;
    try {
      taskId = parseTaskIdentity(taskIdInput);
    } catch {
      return makeDisabledResult(undefined, undefined, "task-input-invalid");
    }
    if (
      graceMs !== undefined &&
      (!Number.isFinite(graceMs) || graceMs < 0)
    ) {
      return makeDisabledResult(taskId, undefined, "task-input-invalid");
    }

    const active = this.activeTasks.get(taskId);
    if (active !== undefined && active.kind === "AI_CLI") {
      active.requestStop(
        Object.freeze({
          cause: "INTERRUPTED" as const,
          ...(graceMs === undefined ? {} : { graceMs }),
          reason: "execution-authorization-denied" as const,
        }),
      );
      return active.completion;
    }
    return makeDisabledResult(taskId, undefined, "task-not-running");
  }

  /** Naming alias for callers that receive a provider permission signal. */
  handleProviderPermissionRevocation(
    taskIdInput: unknown,
    graceMs?: number,
  ): Promise<TaskExecutionResult> {
    return this.stopTaskForProviderPermissionRevocation(taskIdInput, graceMs);
  }

  /** Return only opaque active Task identities for host diagnostics. */
  activeTaskIds(): readonly string[] {
    return Object.freeze([...this.activeTasks.keys()]);
  }

  private prepare(input: unknown): Preparation {
    let parsed: ParsedTaskInput;
    try {
      parsed = parseTaskInput(input);
    } catch {
      return { ready: false, result: makeDisabledResult(undefined, undefined, "task-input-invalid") };
    }

    let providerPermissionSnapshot: unknown;
    if (parsed.kind === "AI_CLI") {
      try {
        if (!isPlainRecord(parsed.executionScope)) {
          throw new TypeError("provider-permission-input-invalid");
        }
        providerPermissionSnapshot = readOptional(
          parsed.executionScope,
          "providerPermissionSnapshot",
        );
        if (
          providerPermissionSnapshot === undefined &&
          this.providerPermissionGate === undefined
        ) {
          // Preserve the C0 optional gate for existing callers. A C1
          // snapshot, however, is never accepted without its gate.
        } else {
          const gate: RunnerProviderPermissionGate = readProviderPermissionGate(
            this.providerPermissionGate,
          );
          const request = {
            projectId: readRequired(parsed.executionScope, "projectId"),
            runnerOwnerUserId: readRequired(
              parsed.executionScope,
              "runnerOwnerUserId",
            ),
            providerId: readRequired(parsed.executionScope, "providerId"),
            adapterId: readRequired(parsed.executionScope, "adapterId"),
            accountId: readRequired(parsed.executionScope, "accountId"),
          };
          if (providerPermissionSnapshot !== undefined) {
            gate.assertPolicySnapshotAllowed({
              snapshot: providerPermissionSnapshot,
              ...request,
            });
          } else {
            gate.assertAllowed({
              decision: readRequired(parsed.executionScope, "providerPermission"),
              ...request,
            });
          }
        }
      } catch {
        return {
          ready: false,
          result: makeDisabledResult(
            parsed.taskId,
            parsed.kind,
            "execution-authorization-denied",
          ),
        };
      }
    }

    try {
      assertTaskExecutionOsBoundary(this.osBoundary);
    } catch {
      return {
        ready: false,
        result: makeDisabledResult(parsed.taskId, parsed.kind, "os-boundary-unavailable"),
      };
    }

    if (process.platform !== "darwin") {
      return {
        ready: false,
        result: makeDisabledResult(parsed.taskId, parsed.kind, "os-boundary-unavailable"),
      };
    }

    if (!isStopCapability(this.stopCapability)) {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          "process-group-stop-boundary-unavailable",
        ),
      };
    }

    const availability = readRunnerAvailability(this.runnerAvailability);
    if (availability === "UNAVAILABLE") {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          "runner-availability-unavailable",
        ),
      };
    }
    if (availability === "PAUSED") {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          "runner-receipt-disabled",
        ),
      };
    }

    if (!isExecutionSlotsQueue(this.executionSlotsQueue)) {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          "execution-queue-unavailable",
        ),
      };
    }

    const gate = readResourceGate(this.resourceGate);
    if (gate.status === "UNAVAILABLE") {
      return {
        ready: false,
        result: makeDisabledResult(parsed.taskId, parsed.kind, "resource-gate-unavailable"),
      };
    }
    if (gate.status === "DISABLED") {
      return {
        ready: false,
        result: makeDisabledResult(parsed.taskId, parsed.kind, "resource-gate-disabled"),
      };
    }

    let ownerPolicy: TaskExecutionOwnerPolicy;
    try {
      ownerPolicy = resolveOwnerPolicy(this.ownerPolicyResolver, {
        taskId: parsed.taskId,
        kind: parsed.kind,
        repositoryId: parsed.repositoryId,
      });
    } catch {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          "owner-policy-unavailable",
        ),
      };
    }

    let isolation: TaskProcessIsolationPolicy;
    try {
      assertTaskWorktreeExecutionBoundary(parsed.worktree);
      if (parsed.worktree.taskId !== parsed.taskId) {
        return {
          ready: false,
          result: makeDisabledResult(
            parsed.taskId,
            parsed.kind,
            "worktree-boundary-unavailable",
          ),
        };
      }
      isolation = createTaskProcessIsolationPolicy({
        worktree: parsed.worktree,
        sourceEnvironment: ownerPolicy.sourceEnvironment,
        allowedEnvironmentKeys: ownerPolicy.allowedEnvironmentKeys,
      });
      assertTaskProcessIsolationPolicy(isolation);
      isolation.assertValid();
    } catch (error: unknown) {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          processIsolationFailureReason(error),
        ),
      };
    }
    if (
      parsed.kind === "REPOSITORY_COMMAND" &&
      hasProviderCredentialInEnvironment(isolation.environment)
    ) {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          "credential-environment-unavailable",
        ),
      };
    }

    try {
      assertEgressPolicy(ownerPolicy.egressPolicy);
      ownerPolicy.egressPolicy.assertValid();
      if (ownerPolicy.egressPolicy.channel !== expectedEgressChannel(parsed.kind)) {
        return {
          ready: false,
          result: makeDisabledResult(
            parsed.taskId,
            parsed.kind,
            "egress-policy-unavailable",
          ),
        };
      }
      const inheritedPolicy = inheritEgressPolicy(ownerPolicy.egressPolicy);
      if (inheritedPolicy !== ownerPolicy.egressPolicy) {
        return {
          ready: false,
          result: makeDisabledResult(
            parsed.taskId,
            parsed.kind,
            "egress-policy-unavailable",
          ),
        };
      }
    } catch {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          "egress-policy-unavailable",
        ),
      };
    }

    let osContext: TaskExecutionOsBoundaryContext | undefined;
    let inheritedOsBoundary: TaskExecutionOsBoundary | undefined;
    try {
      osContext = Object.freeze({
        kind: parsed.kind,
        isolation,
        egressPolicy: ownerPolicy.egressPolicy,
        stopCapability: this.stopCapability,
      });
      const osBoundary = this.osBoundary as TaskExecutionOsBoundary;
      osBoundary.assertTaskStartAllowed(osContext);
      inheritedOsBoundary = osBoundary.inheritForDescendant(osContext);
      if (!isTaskExecutionOsBoundary(inheritedOsBoundary)) {
        return {
          ready: false,
          result: makeDisabledResult(
            parsed.taskId,
            parsed.kind,
            "os-boundary-unavailable",
          ),
        };
      }
      inheritedOsBoundary.assertValid();
    } catch {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          "os-boundary-unavailable",
        ),
      };
    }
    if (osContext === undefined || inheritedOsBoundary === undefined) {
      return {
        ready: false,
        result: makeDisabledResult(
          parsed.taskId,
          parsed.kind,
          "os-boundary-unavailable",
        ),
      };
    }

    return {
      ready: true,
      task: {
        taskId: parsed.taskId,
        kind: parsed.kind,
        command: parsed.command,
        args: parsed.args,
        isolation,
        egressPolicy: ownerPolicy.egressPolicy,
        resourceGate: gate.gate,
        stopCapability: this.stopCapability,
        osBoundary: inheritedOsBoundary,
        osContext,
        executionScope: parsed.executionScope,
        executionSlotsQueue: this.executionSlotsQueue,
        ...(providerPermissionSnapshot === undefined
          ? {}
          : { providerPermissionSnapshot }),
      },
    };
  }

  private async startAndWait(task: PreparedTask): Promise<TaskExecutionResult> {
    const availability = readRunnerAvailability(this.runnerAvailability);
    if (availability === "UNAVAILABLE") {
      return makeDisabledResult(
        task.taskId,
        task.kind,
        "runner-availability-unavailable",
      );
    }
    if (availability === "PAUSED") {
      return makeDisabledResult(
        task.taskId,
        task.kind,
        "runner-receipt-disabled",
      );
    }

    let child: ProcessGroupChild;
    try {
      child = task.osBoundary.start(Object.freeze({
        context: task.osContext,
        command: task.command,
        args: task.args,
        resourceGate: task.resourceGate,
        options: Object.freeze({
          isolation: task.isolation,
          stdio: "ignore" as const,
        }),
      }));
      if (!isStartedProcessGroupChild(child)) {
        return makeDisabledResult(task.taskId, task.kind, "process-start-rejected");
      }
    } catch {
      return makeDisabledResult(task.taskId, task.kind, "process-start-rejected");
    }

    let requestStop: (request: StopRequest) => void = () => undefined;
    const stopRequest = new Promise<StopRequest>((resolveResult) => {
      requestStop = resolveResult;
    });
    const active: ActiveTask = {
      taskId: task.taskId,
      kind: task.kind,
      child,
      resourceGate: task.resourceGate,
      stopOptions: Object.freeze({ stopCapability: task.stopCapability }),
      requestStop,
      completion: Promise.resolve(makeDisabledResult(
        task.taskId,
        task.kind,
        "process-start-rejected",
      )),
    };
    let providerPermissionRevocation: Promise<StopRequest> | undefined;
    if (
      task.providerPermissionSnapshot !== undefined &&
      this.providerPermissionRevocationMonitor !== undefined
    ) {
      try {
        const monitor = readProviderPermissionRevocationMonitor(
          this.providerPermissionRevocationMonitor,
        );
        if (monitor !== undefined) {
          providerPermissionRevocation = Promise.resolve(
            monitor.waitForRevocation(task.providerPermissionSnapshot),
          ).then(
            () =>
              Object.freeze({
                cause: "INTERRUPTED" as const,
                reason: "execution-authorization-denied" as const,
              }),
            () =>
              Object.freeze({
                cause: "INTERRUPTED" as const,
                reason: "execution-authorization-denied" as const,
              }),
          );
        }
      } catch {
        providerPermissionRevocation = Promise.resolve(
          Object.freeze({
            cause: "INTERRUPTED" as const,
            reason: "execution-authorization-denied" as const,
          }),
        );
      }
    }
    const completion = this.finishActiveTask(
      active,
      stopRequest,
      providerPermissionRevocation,
    );
    active.completion = completion;
    this.activeTasks.set(task.taskId, active);
    return completion;
  }

  private async finishActiveTask(
    active: ActiveTask,
    stopRequest: Promise<StopRequest>,
    providerPermissionRevocation?: Promise<StopRequest>,
  ): Promise<TaskExecutionResult> {
    let timeoutTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const completion = waitForChildCompletion(active.child).then(() => ({
        type: "completed" as const,
      }));
      const timeout = new Promise<Readonly<{ type: "stop"; cause: "TIMED_OUT" }>>((resolveResult) => {
        timeoutTimer = setTimeout(() => resolveResult({ type: "stop", cause: "TIMED_OUT" }), active.resourceGate.policy.executionTimeoutMs);
      });
      const cancel = stopRequest.then((request) => ({ type: "stop" as const, request }));
      const providerRevocation = providerPermissionRevocation?.then((request) => ({
        type: "stop" as const,
        request,
      }));
      const event = await Promise.race(
        providerRevocation === undefined
          ? [completion, timeout, cancel]
          : [completion, timeout, cancel, providerRevocation],
      );
      if (event.type === "completed") {
        return await this.finishNaturalTask(active);
      }

      const cause = "request" in event ? event.request.cause : event.cause;
      const graceMs = "request" in event ? event.request.graceMs : undefined;
      const stop = await this.stopActiveTask(active, graceMs);
      let childExited = false;
      let groupExited = false;
      try {
        childExited = await this.waitForChildAfterStop(active);
        groupExited = await this.waitForGroupAfterStop(active);
      } catch {
        return makeStartedResult(
          active,
          "RELEASE_BLOCKER",
          cause === "TIMED_OUT",
          stop,
          "process-group-stop-failed",
        );
      }
      const safeStop = stop.status === "SAFE_STOP" && childExited && groupExited;
      if (!safeStop) {
        return makeStartedResult(
          active,
          "RELEASE_BLOCKER",
          cause === "TIMED_OUT",
          stop,
          "process-group-stop-failed",
        );
      }
      return makeStartedResult(
        active,
        cause,
        cause === "TIMED_OUT",
        stop,
        "request" in event ? event.request.reason : undefined,
      );
    } catch {
      return makeStartedResult(
        active,
        "RELEASE_BLOCKER",
        false,
        null,
        "process-group-stop-failed",
      );
    } finally {
      if (timeoutTimer !== undefined) clearTimeout(timeoutTimer);
      if (this.activeTasks.get(active.taskId) === active) {
        this.activeTasks.delete(active.taskId);
      }
    }
  }

  private async finishNaturalTask(active: ActiveTask): Promise<TaskExecutionResult> {
    let groupExited: boolean;
    try {
      groupExited = await this.waitForGroupAfterStop(active);
    } catch {
      const stop = await this.stopActiveTask(active);
      return makeStartedResult(
        active,
        "RELEASE_BLOCKER",
        false,
        stop,
        "process-group-stop-failed",
      );
    }
    if (groupExited) {
      return makeStartedResult(
        active,
        active.child.exitCode === 0 && active.child.signalCode === null
          ? "COMPLETED"
          : "FAILED",
        false,
        null,
      );
    }

    const stop = await this.stopActiveTask(active);
    return makeStartedResult(active, "RELEASE_BLOCKER", false, stop, "process-group-not-contained");
  }

  private async stopActiveTask(
    active: ActiveTask,
    graceMs?: number,
  ): Promise<ProcessGroupStopResult> {
    if (active.stopPromise !== undefined) return active.stopPromise;
    active.stopPromise = stopResourceLimitedProcessGroup(
      active.child,
      active.resourceGate,
      graceMs === undefined
        ? active.stopOptions
        : Object.freeze({ ...active.stopOptions, graceMs }),
    ).catch(() => ({
      status: "RELEASE_BLOCKER" as const,
      reason: "group-observation-failed" as const,
    }));
    return active.stopPromise;
  }

  private waitForChildAfterStop(active: ActiveTask): Promise<boolean> {
    return waitForProcessExit(
      active.child,
      active.resourceGate.policy.executionForceMs + 250,
    );
  }

  private waitForGroupAfterStop(active: ActiveTask): Promise<boolean> {
    return waitForProcessGroupExit(active.child.pid, {
      timeoutMs: active.resourceGate.policy.executionForceMs,
    });
  }
}

/** Construct the one common Runner Task execution boundary. */
export function createTaskExecutionBoundary(
  options: TaskExecutionBoundaryOptions = {},
): TaskExecutionBoundary {
  return new TaskExecutionBoundary(options);
}

/** Naming alias for Runner composition code. */
export const createTaskExecutor = createTaskExecutionBoundary;
