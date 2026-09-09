import {
  parseExecutionId,
  parseProjectId,
  parseTaskId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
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
import type {
  RunnerProviderPermissionGate,
  RunnerProviderPermissionPolicySnapshot,
} from "./provider-permission.js";
import type { RunnerExecutionScopeInput } from "./execution-slots-queue.js";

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
  /** Server-issued provider permission material, separate from Queue scope. */
  providerPermissionEnvelope?: unknown;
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
  /** Caller-owned persistence boundary for the provider-permission revoke transition. */
  providerPermissionStatePort?: unknown;
}>;

export type TaskExecutionProviderPermissionEnvelope = Readonly<{
  projectId: string;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
  snapshot: unknown;
  decision?: unknown;
}>;

/**
 * Inputs supplied to the Runner-owned current-policy read. The values are
 * opaque identifiers and the expected policy Version; the implementation
 * returns a fresh token-free policy Snapshot for the Gate to validate.
 */
export type TaskExecutionProviderPermissionCurrentReadRequest = Readonly<{
  projectId: string;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
  policyVersion: Readonly<{
    projectPermissionVersion: number;
    runnerOwnerPermissionVersion: number;
  }>;
  policyVersionKey: string;
}>;

/**
 * Monitor callback used for every current-record read while a Process is
 * alive. A `false` result means the current Project/provider/account/Version
 * no longer matches the fixed execution Snapshot.
 */
export type TaskExecutionProviderPermissionRevocationWatch = Readonly<{
  snapshot: RunnerProviderPermissionPolicySnapshot;
  readCurrent: () => boolean | PromiseLike<boolean>;
}>;

/**
 * The production composition must provide both the current-record read and
 * the revocation wait. Passing only the fixed Snapshot is not a valid Monitor.
 */
export type TaskExecutionProviderPermissionRevocationMonitor = Readonly<{
  readCurrent: (
    input: TaskExecutionProviderPermissionCurrentReadRequest,
  ) => unknown | PromiseLike<unknown>;
  waitForRevocation: (
    input: TaskExecutionProviderPermissionRevocationWatch,
  ) => unknown;
}>;

export type TaskExecutionProviderPermissionStateInput = Readonly<{
  projectId: string;
  repositoryId: string;
  taskId: string;
  executionId?: string;
  providerPermissionEnvelope: TaskExecutionProviderPermissionEnvelope;
  reason: "PROVIDER_PERMISSION_REVOKED";
  transition: Readonly<{
    execution: "INVALIDATED";
    lease: "RELEASED";
    claim: "RETAINED";
    reservation: "RETAINED";
    status: "WAITING";
    autoResume: false;
  }>;
}>;

/**
 * The port is supplied by the production composition. The Runner only calls
 * it; it does not create a transaction or persist partial state itself.
 */
export type TaskExecutionProviderPermissionStatePort = Readonly<{
  applyProviderPermissionRevocation?: (
    input: TaskExecutionProviderPermissionStateInput,
  ) => unknown | PromiseLike<unknown>;
  invalidateExecutionForProviderPermissionRevocation?: (
    input: TaskExecutionProviderPermissionStateInput,
  ) => unknown | PromiseLike<unknown>;
  transitionToWaitingForProviderPermissionRevocation?: (
    input: TaskExecutionProviderPermissionStateInput,
  ) => unknown | PromiseLike<unknown>;
}>;

/** Only an atomic caller-owned transaction may promote a revoke to success. */
export type TaskExecutionProviderPermissionStatePortResult = Readonly<{
  outcome: "STOP_WAITING";
  transaction: "COMMITTED";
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
  executionScope: RunnerExecutionScopeInput;
  legacyExecutionScope: Record<string, unknown>;
  providerPermissionEnvelope?: unknown;
  repositoryId: string;
  worktree: unknown;
}>;

type ParsedProviderPermissionEnvelope = Omit<
  TaskExecutionProviderPermissionEnvelope,
  "snapshot"
> & Readonly<{
  snapshot: RunnerProviderPermissionPolicySnapshot;
}>;

type PreparedTask = Readonly<{
  taskId: TaskId;
  kind: TaskExecutionKind;
  command: string;
  args: readonly string[];
  executionScope: RunnerExecutionScopeInput;
  isolation: TaskProcessIsolationPolicy;
  egressPolicy: EgressPolicy;
  resourceGate: ResourceLimitGate;
  stopCapability: ProcessGroupStopCapability;
  osBoundary: TaskExecutionOsBoundary;
  osContext: TaskExecutionOsBoundaryContext;
  executionSlotsQueue: TaskExecutionSlotsQueue;
  providerPermissionGate?: RunnerProviderPermissionGate;
  providerPermissionEnvelope?: ParsedProviderPermissionEnvelope;
  providerPermissionRevocationMonitor?: TaskExecutionProviderPermissionRevocationMonitor;
  providerPermissionStatePort?: ProviderPermissionStatePort;
}>;

type Preparation =
  | Readonly<{ ready: true; task: PreparedTask }>
  | Readonly<{ ready: false; result: TaskExecutionResult }>;

type StopCause = "CANCELED" | "TIMED_OUT" | "INTERRUPTED";
type StopRequest = Readonly<{
  cause: StopCause;
  graceMs?: number;
  reason?: "execution-authorization-denied";
  providerRevocation?: true;
}>;

type ProviderPermissionRevocationMonitor =
  TaskExecutionProviderPermissionRevocationMonitor;

type ProviderPermissionStatePort = Readonly<{
  apply: (
    input: TaskExecutionProviderPermissionStateInput,
  ) => unknown | PromiseLike<unknown>;
}>;

type ActiveTask = {
  readonly taskId: TaskId;
  readonly kind: TaskExecutionKind;
  readonly task: PreparedTask;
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
  "providerPermissionEnvelope",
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
    typeof value.check !== "function" ||
    typeof value.assertPolicySnapshotAllowed !== "function" ||
    typeof value.checkPolicySnapshot !== "function"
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
    typeof value.readCurrent !== "function" ||
    typeof value.waitForRevocation !== "function"
  ) {
    throw new TypeError("provider-permission-monitor-unavailable");
  }
  return value as ProviderPermissionRevocationMonitor;
}

function readProviderPermissionStatePort(
  value: unknown,
): ProviderPermissionStatePort | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) {
    throw new TypeError("provider-permission-state-port-unavailable");
  }
  const methodNames = [
    "applyProviderPermissionRevocation",
    "invalidateExecutionForProviderPermissionRevocation",
    "transitionToWaitingForProviderPermissionRevocation",
  ] as const;
  const methodName = methodNames.find(
    (candidate) => typeof value[candidate] === "function",
  );
  if (methodName === undefined) {
    throw new TypeError("provider-permission-state-port-unavailable");
  }
  const method = value[methodName];
  if (typeof method !== "function") {
    throw new TypeError("provider-permission-state-port-unavailable");
  }
  return {
    apply: (input) => Reflect.apply(method, value, [input]),
  };
}

function isCommittedProviderPermissionStatePortResult(
  value: unknown,
): value is TaskExecutionProviderPermissionStatePortResult {
  return (
    isRecord(value) &&
    value.outcome === "STOP_WAITING" &&
    value.transaction === "COMMITTED"
  );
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

const PROVIDER_PERMISSION_ENVELOPE_FIELDS = new Set([
  "projectId",
  "runnerOwnerUserId",
  "providerId",
  "adapterId",
  "accountId",
  "snapshot",
  "decision",
]);
const PROVIDER_PERMISSION_IDENTIFIER = /^[^\s\u0000-\u001f\u007f\\/]+$/u;

function parseProviderPermissionIdentifier(
  value: unknown,
  field: string,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    !PROVIDER_PERMISSION_IDENTIFIER.test(value)
  ) {
    throw new TypeError(`provider-permission-${field}-invalid`);
  }
  if (field === "projectId") return parseProjectId(value);
  return value;
}

function readProviderPermissionEnvelopeRecord(
  value: unknown,
): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    throw new TypeError("provider-permission-envelope-invalid");
  }
  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    throw new TypeError("provider-permission-envelope-invalid");
  }
  for (const field of fields) {
    if (
      typeof field !== "string" ||
      !PROVIDER_PERMISSION_ENVELOPE_FIELDS.has(field)
    ) {
      throw new TypeError("provider-permission-envelope-invalid");
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      throw new TypeError("provider-permission-envelope-invalid");
    }
  }
  return value;
}

function parseProviderPermissionEnvelope(
  value: unknown,
): TaskExecutionProviderPermissionEnvelope {
  const record = readProviderPermissionEnvelopeRecord(value);
  const projectId = parseProviderPermissionIdentifier(
    readRequired(record, "projectId"),
    "projectId",
  );
  const runnerOwnerUserId = parseProviderPermissionIdentifier(
    readRequired(record, "runnerOwnerUserId"),
    "runnerOwnerUserId",
  );
  const providerId = parseProviderPermissionIdentifier(
    readRequired(record, "providerId"),
    "providerId",
  );
  const adapterId = parseProviderPermissionIdentifier(
    readRequired(record, "adapterId"),
    "adapterId",
  );
  const accountId = parseProviderPermissionIdentifier(
    readRequired(record, "accountId"),
    "accountId",
  );
  const snapshot = readRequired(record, "snapshot");
  const decision = readOptional(record, "decision");
  return Object.freeze({
    projectId,
    runnerOwnerUserId,
    providerId,
    adapterId,
    accountId,
    snapshot,
    ...(decision === undefined ? {} : { decision }),
  });
}

function hasOwnField(
  value: Record<string, unknown>,
  field: string,
): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function readProviderPermissionMaterial(
  parsed: ParsedTaskInput,
): TaskExecutionProviderPermissionEnvelope | undefined {
  if (parsed.providerPermissionEnvelope !== undefined) {
    return parseProviderPermissionEnvelope(parsed.providerPermissionEnvelope);
  }

  const legacyScope = parsed.legacyExecutionScope;
  // The pre-envelope decision shape is rejected explicitly. A snapshot or
  // provider identifier left inside Queue scope is not promoted to authority;
  // the canonical top-level envelope remains mandatory for a real AI start.
  if (hasOwnField(legacyScope, "providerPermission")) {
    throw new TypeError("provider-permission-envelope-required");
  }
  return undefined;
}

function assertProviderPermissionMatchesScope(
  envelope: TaskExecutionProviderPermissionEnvelope,
  scope: RunnerExecutionScopeInput,
): void {
  if (envelope.projectId !== scope.projectId) {
    throw new TypeError("provider-permission-project-mismatch");
  }
}

function providerPermissionGateInput(
  envelope: TaskExecutionProviderPermissionEnvelope,
): Readonly<{
  snapshot: unknown;
  projectId: string;
  runnerOwnerUserId: string;
  providerId: string;
  adapterId: string;
  accountId: string;
}> {
  return Object.freeze({
    snapshot: envelope.snapshot,
    projectId: envelope.projectId,
    runnerOwnerUserId: envelope.runnerOwnerUserId,
    providerId: envelope.providerId,
    adapterId: envelope.adapterId,
    accountId: envelope.accountId,
  });
}

function providerPermissionCurrentReadRequest(
  envelope: ParsedProviderPermissionEnvelope,
): TaskExecutionProviderPermissionCurrentReadRequest {
  return Object.freeze({
    projectId: envelope.projectId,
    runnerOwnerUserId: envelope.runnerOwnerUserId,
    providerId: envelope.providerId,
    adapterId: envelope.adapterId,
    accountId: envelope.accountId,
    policyVersion: envelope.snapshot.policyVersion,
    policyVersionKey: envelope.snapshot.policyVersionKey,
  });
}

function providerPermissionSnapshotsMatch(
  expected: RunnerProviderPermissionPolicySnapshot,
  current: RunnerProviderPermissionPolicySnapshot,
): boolean {
  return (
    expected.projectId === current.projectId &&
    expected.runnerOwnerUserId === current.runnerOwnerUserId &&
    expected.providerId === current.providerId &&
    expected.adapterId === current.adapterId &&
    expected.accountId === current.accountId &&
    expected.projectProviderPermissionId === current.projectProviderPermissionId &&
    expected.runnerProviderAccountPermissionId ===
      current.runnerProviderAccountPermissionId &&
    expected.policyVersion.projectPermissionVersion ===
      current.policyVersion.projectPermissionVersion &&
    expected.policyVersion.runnerOwnerPermissionVersion ===
      current.policyVersion.runnerOwnerPermissionVersion &&
    expected.policyVersionKey === current.policyVersionKey
  );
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

const EXECUTION_SCOPE_RECORD_FIELDS = new Set([
  "projectId",
  "repositoryId",
  "taskId",
  "executionId",
]);

function normalizeExecutionScope(
  taskId: TaskId,
  value: Record<string, unknown>,
): Readonly<{
  scope: RunnerExecutionScopeInput;
  repositoryId: string;
}> {
  const projectId = parseProjectId(readRequired(value, "projectId"));
  const repositoryId = parseRepositoryIdentity(
    readRequired(value, "repositoryId"),
  );
  const scopeTaskId = parseTaskIdentity(readRequired(value, "taskId"));
  if (scopeTaskId !== taskId) throw new TypeError("task-input-invalid");

  const executionIdValue = readOptional(value, "executionId");
  const executionId =
    executionIdValue === undefined
      ? undefined
      : parseExecutionId(executionIdValue);

  const recordValue = readOptional(value, "record");
  const normalizedRecord: Record<string, unknown> = {
    projectId,
    repositoryId,
    taskId,
    ...(executionId === undefined ? {} : { executionId }),
  };
  if (recordValue !== undefined) {
    if (!isPlainRecord(recordValue)) {
      throw new TypeError("task-input-invalid");
    }
    for (const field of Reflect.ownKeys(recordValue)) {
      if (
        typeof field !== "string" ||
        !EXECUTION_SCOPE_RECORD_FIELDS.has(field)
      ) {
        throw new TypeError("task-input-invalid");
      }
      const descriptor = Object.getOwnPropertyDescriptor(recordValue, field);
      if (descriptor === undefined || !("value" in descriptor)) {
        throw new TypeError("task-input-invalid");
      }
    }
    if (Object.prototype.hasOwnProperty.call(recordValue, "projectId")) {
      if (parseProjectId(readRequired(recordValue, "projectId")) !== projectId) {
        throw new TypeError("task-input-invalid");
      }
    }
    if (Object.prototype.hasOwnProperty.call(recordValue, "repositoryId")) {
      if (
        parseRepositoryIdentity(readRequired(recordValue, "repositoryId")) !==
        repositoryId
      ) {
        throw new TypeError("task-input-invalid");
      }
    }
    if (Object.prototype.hasOwnProperty.call(recordValue, "taskId")) {
      if (parseTaskIdentity(readRequired(recordValue, "taskId")) !== taskId) {
        throw new TypeError("task-input-invalid");
      }
    }
    if (Object.prototype.hasOwnProperty.call(recordValue, "executionId")) {
      const recordExecutionId = parseExecutionId(
        readRequired(recordValue, "executionId"),
      );
      if (recordExecutionId !== executionId) {
        throw new TypeError("task-input-invalid");
      }
    }
  }

  return {
    scope: Object.freeze({
      projectId,
      repositoryId,
      taskId,
      ...(executionId === undefined ? {} : { executionId }),
      record: Object.freeze(normalizedRecord),
    }),
    repositoryId,
  };
}

function parseTaskInput(value: unknown): ParsedTaskInput {
  const record = readInputRecord(value);
  const taskId = parseTaskIdentity(readRequired(record, "taskId"));
  const rawExecutionScope = readRequired(record, "executionScope");
  assertExecutionScopeIdentity(taskId, rawExecutionScope);
  const normalizedExecutionScope = normalizeExecutionScope(
    taskId,
    rawExecutionScope,
  );
  const kind = parseTaskKind(readRequired(record, "kind"));
  const providerPermissionEnvelope = readOptional(
    record,
    "providerPermissionEnvelope",
  );
  if (kind === "REPOSITORY_COMMAND" && providerPermissionEnvelope !== undefined) {
    throw new TypeError("task-input-invalid");
  }
  return Object.freeze({
    taskId,
    kind,
    command: parseCommand(readRequired(record, "command")),
    args: parseArguments(readOptional(record, "args")),
    executionScope: normalizedExecutionScope.scope,
    legacyExecutionScope: rawExecutionScope,
    ...(providerPermissionEnvelope === undefined
      ? {}
      : { providerPermissionEnvelope }),
    repositoryId: normalizedExecutionScope.repositoryId,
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
  private readonly providerPermissionStatePort: unknown;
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
      this.providerPermissionStatePort = options.providerPermissionStatePort;
    } else {
      this.resourceGate = undefined;
      this.osBoundary = undefined;
      this.stopCapability = undefined;
      this.ownerPolicyResolver = undefined;
      this.runnerAvailability = undefined;
      this.executionSlotsQueue = undefined;
      this.providerPermissionGate = undefined;
      this.providerPermissionRevocationMonitor = undefined;
      this.providerPermissionStatePort = undefined;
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

    if (
      task.providerPermissionEnvelope !== undefined &&
      !(await this.isCurrentProviderPermissionAllowed(task))
    ) {
      return makeDisabledResult(
        task.taskId,
        task.kind,
        "execution-authorization-denied",
      );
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
   * revoked or no longer matches the current record. The caller-owned State
   * Port records the invalidation and Lease release after the process group is
   * safely stopped.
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
          providerRevocation: true as const,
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

  private async isCurrentProviderPermissionAllowed(
    task: PreparedTask,
  ): Promise<boolean> {
    const envelope = task.providerPermissionEnvelope;
    const monitor = task.providerPermissionRevocationMonitor;
    const gate = task.providerPermissionGate;
    if (envelope === undefined || monitor === undefined || gate === undefined) {
      return false;
    }

    try {
      const current = await monitor.readCurrent(
        providerPermissionCurrentReadRequest(envelope),
      );
      const decision = gate.checkPolicySnapshot({
        snapshot: current,
        projectId: envelope.projectId,
        runnerOwnerUserId: envelope.runnerOwnerUserId,
        providerId: envelope.providerId,
        adapterId: envelope.adapterId,
        accountId: envelope.accountId,
      });
      return (
        decision.outcome === "ALLOWED" &&
        providerPermissionSnapshotsMatch(envelope.snapshot, decision.snapshot)
      );
    } catch {
      return false;
    }
  }

  private prepare(input: unknown): Preparation {
    let parsed: ParsedTaskInput;
    try {
      parsed = parseTaskInput(input);
    } catch {
      return { ready: false, result: makeDisabledResult(undefined, undefined, "task-input-invalid") };
    }

    let providerPermissionEnvelope: ParsedProviderPermissionEnvelope | undefined;
    let providerPermissionGate: RunnerProviderPermissionGate | undefined;
    let providerPermissionRevocationMonitor: ProviderPermissionRevocationMonitor | undefined;
    let providerPermissionStatePort: ProviderPermissionStatePort | undefined;
    if (parsed.kind === "AI_CLI") {
      try {
        const envelope = readProviderPermissionMaterial(parsed);
        if (envelope !== undefined) {
          assertProviderPermissionMatchesScope(
            envelope,
            parsed.executionScope,
          );
          const gate: RunnerProviderPermissionGate = readProviderPermissionGate(
            this.providerPermissionGate,
          );
          providerPermissionGate = gate;
          const policyDecision = gate.checkPolicySnapshot(
            providerPermissionGateInput(envelope),
          );
          if (policyDecision.outcome !== "ALLOWED") {
            throw new TypeError("provider-permission-policy-denied");
          }
          providerPermissionEnvelope = Object.freeze({
            ...envelope,
            snapshot: policyDecision.snapshot,
          });
          if (providerPermissionEnvelope.decision !== undefined) {
            gate.assertAllowed({
              decision: providerPermissionEnvelope.decision,
              projectId: providerPermissionEnvelope.projectId,
              runnerOwnerUserId: providerPermissionEnvelope.runnerOwnerUserId,
              providerId: providerPermissionEnvelope.providerId,
              adapterId: providerPermissionEnvelope.adapterId,
              accountId: providerPermissionEnvelope.accountId,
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

    if (parsed.kind === "AI_CLI") {
      try {
        if (providerPermissionEnvelope === undefined) {
          throw new TypeError("provider-permission-snapshot-required");
        }
        providerPermissionGate ??= readProviderPermissionGate(
          this.providerPermissionGate,
        );
        providerPermissionRevocationMonitor =
          readProviderPermissionRevocationMonitor(
            this.providerPermissionRevocationMonitor,
          );
        if (providerPermissionRevocationMonitor === undefined) {
          throw new TypeError("provider-permission-monitor-unavailable");
        }
        providerPermissionStatePort = readProviderPermissionStatePort(
          this.providerPermissionStatePort,
        );
        if (providerPermissionStatePort === undefined) {
          throw new TypeError("provider-permission-state-port-unavailable");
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
        ...(providerPermissionGate === undefined
          ? {}
          : { providerPermissionGate }),
        ...(providerPermissionEnvelope === undefined
          ? {}
          : { providerPermissionEnvelope }),
        ...(providerPermissionRevocationMonitor === undefined
          ? {}
          : { providerPermissionRevocationMonitor }),
        ...(providerPermissionStatePort === undefined
          ? {}
          : { providerPermissionStatePort }),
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

    let providerPermissionRevocation: Promise<StopRequest> | undefined;
    if (
      task.providerPermissionEnvelope !== undefined &&
      task.providerPermissionRevocationMonitor !== undefined
    ) {
      try {
        providerPermissionRevocation = Promise.resolve(
          task.providerPermissionRevocationMonitor.waitForRevocation(
            Object.freeze({
              snapshot: task.providerPermissionEnvelope.snapshot,
              readCurrent: () => this.isCurrentProviderPermissionAllowed(task),
            }),
          ),
        ).then(
          () =>
            Object.freeze({
              cause: "INTERRUPTED" as const,
              reason: "execution-authorization-denied" as const,
              providerRevocation: true as const,
            }),
          () =>
            Object.freeze({
              cause: "INTERRUPTED" as const,
              reason: "execution-authorization-denied" as const,
              providerRevocation: true as const,
            }),
        );
      } catch {
        return makeDisabledResult(
          task.taskId,
          task.kind,
          "execution-authorization-denied",
        );
      }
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
      task,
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
      if (
        "request" in event &&
        event.request.providerRevocation === true
      ) {
        const stateTransitioned =
          await this.persistProviderPermissionRevocation(active);
        if (!stateTransitioned) {
          return makeStartedResult(
            active,
            "RELEASE_BLOCKER",
            false,
            stop,
            "execution-authorization-denied",
          );
        }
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

  private async persistProviderPermissionRevocation(
    active: ActiveTask,
  ): Promise<boolean> {
    const statePort = active.task.providerPermissionStatePort;
    const envelope = active.task.providerPermissionEnvelope;
    if (statePort === undefined || envelope === undefined) return false;

    const executionId = active.task.executionScope.executionId;
    const input: TaskExecutionProviderPermissionStateInput = Object.freeze({
      projectId: String(active.task.executionScope.projectId),
      repositoryId: String(active.task.executionScope.repositoryId),
      taskId: String(active.task.taskId),
      ...(executionId === undefined ? {} : { executionId: String(executionId) }),
      providerPermissionEnvelope: envelope,
      reason: "PROVIDER_PERMISSION_REVOKED" as const,
      transition: Object.freeze({
        execution: "INVALIDATED" as const,
        lease: "RELEASED" as const,
        claim: "RETAINED" as const,
        reservation: "RETAINED" as const,
        status: "WAITING" as const,
        autoResume: false as const,
      }),
    });
    try {
      const outcome = await statePort.apply(input);
      return isCommittedProviderPermissionStatePortResult(outcome);
    } catch {
      return false;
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
