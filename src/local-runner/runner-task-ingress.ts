import {
  parseExecutionId,
  parseOperationId,
  parsePayloadDigest,
  parseProjectId,
  parseTaskId,
  validateEnvelope,
  type ExecutionId,
  type ProjectId,
  type RestoreGeneration,
  type RunnerId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";
import type { CheckpointInput } from "./checkpoint.js";
import {
  RunnerHeartbeatLease,
  createRunnerHeartbeatLease,
  type RunnerHeartbeatLeaseClock,
  type RunnerHeartbeatLeaseLossReason,
  type RunnerHeartbeatLeaseTimer,
} from "./heartbeat-lease.js";
import {
  OperationJournalError,
  type OperationJournal,
  type OperationJournalIntentInput,
  type OperationJournalJsonValue,
  type OperationJournalResultInput,
} from "./operation-journal.js";
import {
  createTaskExecutionBoundary,
  TASK_EXECUTION_STATUSES,
  type TaskExecutionBoundary,
  type TaskExecutionBoundaryOptions,
  type TaskExecutionDisableReason,
  type TaskExecutionInput,
  type TaskExecutionKind,
  type TaskExecutionResult,
  type TaskExecutionStatus,
  type TaskExecutionStopSummary,
} from "./task-execution.js";
import {
  RunnerTransportError,
  type RunnerTransportAcceptedMessage,
  type RunnerTransportCommandDispatcher,
  type RunnerTransportLease,
  type RunnerSession,
} from "./transport-session.js";
import {
  hasOnlyKeys,
  hasOwnDataProperty,
  isPlainRecord,
  parseScope,
  parseSessionId,
  readOwnValue,
} from "./transport-session-protocol.js";

type InputRecord = Record<string, unknown>;
type RunnerTaskIngressOperationJournal = Pick<
  OperationJournal,
  "receiveAndRun"
>;

/**
 * Only this local resolver may supply the Worktree capability. Command
 * content, environment, egress, and process options are intentionally not
 * returned by the resolver and are never selected by the received payload.
 */
export type RunnerTaskInputRequest = Readonly<{
  sessionId: string;
  taskId: TaskId;
  executionId: ExecutionId;
  projectId: ProjectId;
  repositoryId: string;
  kind: TaskExecutionKind;
  command: string;
  args: readonly string[];
  record: unknown;
}>;

export type RunnerTaskInputResolver = Readonly<{
  resolve: (
    request: RunnerTaskInputRequest,
  ) => unknown | PromiseLike<unknown>;
}>;

/**
 * The reconnect reconciler controls this existing ingress instance at the
 * trust boundary. It may close receipt while observations are incomplete and
 * reopen receipt only after a successful reconciliation.
 */
export type RunnerTaskIngressReconciliationPort = Readonly<{
  blockTaskReceipt: () => void;
  allowTaskReceipt: () => void;
  isTaskReceiptAllowed: () => boolean;
}>;

export type RunnerTaskIngressHeartbeatOptions = Readonly<{
  clock?: RunnerHeartbeatLeaseClock;
  checkpointWriter: RunnerLeaseLossCheckpointWriter;
  checkpointInputFactory: RunnerLeaseLossCheckpointInputFactory;
}>;

/** The lease-loss writer consumes the existing C0 Checkpoint input contract. */
export type RunnerLeaseLossCheckpointInput = CheckpointInput;

export type RunnerLeaseLossCheckpointContext = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  executionId: ExecutionId;
  runnerId: RunnerId;
  sessionId: string;
  restoreGeneration: RestoreGeneration;
  kind: TaskExecutionKind;
  command: string;
  args: readonly string[];
  reason: "LEASE_RENEWAL_FAILED" | "SESSION_CHANGED";
  deadlineAt: number;
}>;

export type RunnerLeaseLossCheckpointWriter = Readonly<{
  save: (
    input: RunnerLeaseLossCheckpointInput,
  ) => unknown | PromiseLike<unknown>;
}>;

export type RunnerLeaseLossCheckpointInputFactory = Readonly<{
  create: (
    context: RunnerLeaseLossCheckpointContext,
  ) => RunnerLeaseLossCheckpointInput | PromiseLike<RunnerLeaseLossCheckpointInput>;
}>;

export type RunnerTaskIngressOptions = Readonly<{
  transport: unknown;
  boundaryOptions: TaskExecutionBoundaryOptions;
  taskInputResolver: unknown;
  operationJournal: unknown;
  heartbeatLease?: unknown;
}>;

type RunnerTaskIngressTransport = Readonly<{
  readonly currentSession?: RunnerSession;
  receiveCommandAndDispatch: <Result>(
    value: unknown,
    dispatcher: RunnerTransportCommandDispatcher<Result>,
  ) => Promise<Result>;
  connect?: () => Promise<unknown>;
  disconnect?: () => Promise<void>;
}>;

type ParsedTaskCommand = Readonly<{
  action: "EXECUTE";
  operationId: string;
  payloadDigest: string;
  sessionId: string;
  restoreGeneration: RestoreGeneration;
  taskId: TaskId;
  executionId: ExecutionId;
  projectId: ProjectId;
  repositoryId: string;
  kind: TaskExecutionKind;
  command: string;
  args: readonly string[];
  providerPermissionEnvelope?: unknown;
  record: InputRecord;
}>;

type ParsedCancelCommand = Readonly<{
  action: "CANCEL";
  operationId: string;
  payloadDigest: string;
  sessionId: string;
  restoreGeneration: RestoreGeneration;
  taskId: TaskId;
  executionId: ExecutionId;
  projectId: ProjectId;
  repositoryId: string;
  record: InputRecord;
}>;

type ParsedIngressCommand = ParsedTaskCommand | ParsedCancelCommand;

type ExecutionIdentity = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  executionId: ExecutionId;
  runnerId: RunnerId;
  sessionId: string;
  restoreGeneration: RestoreGeneration;
  kind: TaskExecutionKind;
  command: string;
  args: readonly string[];
  payloadDigest: string;
}>;

type OperationIdentity = Readonly<{
  action: ParsedIngressCommand["action"];
  projectId: ProjectId;
  repositoryId: string;
  taskId: TaskId;
  executionId: ExecutionId;
  kind?: TaskExecutionKind;
  command?: string;
  args?: readonly string[];
  payloadDigest: string;
}>;

type TrackedExecution = Readonly<{
  identity: ExecutionIdentity;
  promise: Promise<TaskExecutionResult>;
}>;

type CompletedExecution = Readonly<{
  identity: ExecutionIdentity;
  result: TaskExecutionResult;
}>;

type TrackedOperation = Readonly<{
  identity: OperationIdentity;
  promise: Promise<TaskExecutionResult>;
}>;

const INGRESS_OPTION_FIELDS = [
  "transport",
  "boundaryOptions",
  "taskInputResolver",
  "operationJournal",
  "heartbeatLease",
] as const;
const BOUNDARY_OPTION_FIELDS = [
  "resourceGate",
  "osBoundary",
  "stopCapability",
  "ownerPolicyResolver",
  "runnerAvailability",
  "executionSlotsQueue",
  "providerPermissionGate",
  "providerPermissionRevocationMonitor",
  "providerPermissionStatePort",
] as const;
const HEARTBEAT_OPTION_FIELDS = [
  "clock",
  "checkpointWriter",
  "checkpointInputFactory",
] as const;
const LEASE_LOSS_SHUTDOWN_MS = 30_000;
const LEASE_LOSS_SYSTEM_CLOCK: RunnerHeartbeatLeaseClock = Object.freeze({
  now: () => Date.now(),
  setTimeout: (callback: () => void, delayMs: number) => setTimeout(callback, delayMs),
  clearTimeout: (timer: RunnerHeartbeatLeaseTimer) => {
    clearTimeout(timer as ReturnType<typeof setTimeout>);
  },
});
const TASK_PAYLOAD_FIELDS = [
  "kind",
  "command",
  "args",
  "taskId",
  "executionId",
  "projectId",
  "repositoryId",
  "providerPermissionEnvelope",
] as const;
const CANCEL_PAYLOAD_FIELDS = [
  "kind",
  "action",
  "taskId",
  "executionId",
  "projectId",
  "repositoryId",
] as const;
const ACCEPTED_MESSAGE_FIELDS = [
  "outcome",
  "direction",
  "sessionId",
  "kind",
  "envelope",
  "scope",
  "providerPermissionEnvelope",
] as const;
const DURABLE_TASK_RESULT_FIELDS = [
  "taskId",
  "kind",
  "status",
  "started",
  "exitCode",
  "signal",
  "timedOut",
  "stop",
  "reason",
] as const;
const DURABLE_STOP_FIELDS = ["status", "signal", "reason"] as const;
const SAFE_RESULT_IDENTITY = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;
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
const TASK_OPERATION_KEY = "TASK_EXECUTE";

type DurableTaskResultReason = Exclude<
  TaskExecutionResult["reason"],
  undefined
>;
type DurableResultStatus = "SUCCEEDED" | "FAILED" | "UNKNOWN";

function invalidMessage(): never {
  throw new RunnerTransportError("INVALID_MESSAGE", "message");
}

function invalidIngressOptions(): never {
  throw new RunnerTransportError("INVALID_TRANSPORT_INPUT", "message");
}

function readRequired(record: InputRecord, field: string): unknown {
  if (!hasOwnDataProperty(record, field)) invalidMessage();
  const value = readOwnValue(record, field);
  if (value === undefined) invalidMessage();
  return value;
}

function readOptional(record: InputRecord, field: string): unknown {
  if (!hasOwnDataProperty(record, field)) return undefined;
  const value = readOwnValue(record, field);
  if (value === undefined) invalidMessage();
  return value;
}

function isIngressTransport(value: unknown): value is RunnerTaskIngressTransport {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "receiveCommandAndDispatch") === "function" &&
      Reflect.has(value, "currentSession")
    );
  } catch {
    return false;
  }
}

function isTaskInputResolver(value: unknown): value is RunnerTaskInputResolver {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "resolve") === "function";
  } catch {
    return false;
  }
}

function isOperationJournal(
  value: unknown,
): value is RunnerTaskIngressOperationJournal {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "receiveAndRun") === "function";
  } catch {
    return false;
  }
}

function isHeartbeatClock(value: unknown): value is RunnerHeartbeatLeaseClock {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "now") === "function" &&
      typeof Reflect.get(value, "setTimeout") === "function" &&
      typeof Reflect.get(value, "clearTimeout") === "function"
    );
  } catch {
    return false;
  }
}

function isCheckpointWriter(
  value: unknown,
): value is RunnerLeaseLossCheckpointWriter {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "save") === "function";
  } catch {
    return false;
  }
}

function isCheckpointInputFactory(
  value: unknown,
): value is RunnerLeaseLossCheckpointInputFactory {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, "create") === "function";
  } catch {
    return false;
  }
}

function parseSafeTaskId(value: unknown): TaskId {
  try {
    const taskId = parseTaskId(value);
    if (!SAFE_RESULT_IDENTITY.test(taskId)) invalidMessage();
    return taskId;
  } catch {
    invalidMessage();
  }
}

function parseSafeExecutionId(value: unknown): ExecutionId {
  try {
    return parseExecutionId(value);
  } catch {
    invalidMessage();
  }
}

function parseSafeProjectId(value: unknown): ProjectId {
  try {
    return parseProjectId(value);
  } catch {
    invalidMessage();
  }
}

function parseSafeRepositoryId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value) ||
    !SAFE_RESULT_IDENTITY.test(value)
  ) {
    invalidMessage();
  }
  return value;
}

function parseTaskKind(value: unknown): TaskExecutionKind {
  if (value === "AI_CLI" || value === "ai-cli") return "AI_CLI";
  if (value === "REPOSITORY_COMMAND" || value === "repository-command") {
    return "REPOSITORY_COMMAND";
  }
  invalidMessage();
}

function parseCommand(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || value.includes("\u0000")) {
    invalidMessage();
  }
  return value;
}

function parseArguments(value: unknown): readonly string[] {
  if (value === undefined) return Object.freeze([]);
  if (
    !Array.isArray(value) ||
    value.some((argument) => typeof argument !== "string") ||
    value.some((argument) => argument.includes("\u0000"))
  ) {
    invalidMessage();
  }
  return Object.freeze([...value]);
}

function assertMatchingId(
  record: InputRecord,
  field: string,
  expected: string,
  parser: (value: unknown) => string,
): void {
  const value = readOptional(record, field);
  if (value !== undefined && parser(value) !== expected) invalidMessage();
}

function parseBoundaryOptions(value: unknown): TaskExecutionBoundaryOptions {
  if (value === undefined) return Object.freeze({});
  if (!isPlainRecord(value) || !hasOnlyKeys(value, BOUNDARY_OPTION_FIELDS)) {
    invalidIngressOptions();
  }
  return Object.freeze({
    ...(hasOwnDataProperty(value, "resourceGate")
      ? { resourceGate: readOwnValue(value, "resourceGate") }
      : {}),
    ...(hasOwnDataProperty(value, "osBoundary")
      ? { osBoundary: readOwnValue(value, "osBoundary") }
      : {}),
    ...(hasOwnDataProperty(value, "stopCapability")
      ? { stopCapability: readOwnValue(value, "stopCapability") }
      : {}),
    ...(hasOwnDataProperty(value, "ownerPolicyResolver")
      ? { ownerPolicyResolver: readOwnValue(value, "ownerPolicyResolver") }
      : {}),
    ...(hasOwnDataProperty(value, "runnerAvailability")
      ? { runnerAvailability: readOwnValue(value, "runnerAvailability") }
      : {}),
    ...(hasOwnDataProperty(value, "executionSlotsQueue")
      ? { executionSlotsQueue: readOwnValue(value, "executionSlotsQueue") }
      : {}),
    ...(hasOwnDataProperty(value, "providerPermissionGate")
      ? { providerPermissionGate: readOwnValue(value, "providerPermissionGate") }
      : {}),
    ...(hasOwnDataProperty(value, "providerPermissionRevocationMonitor")
      ? {
        providerPermissionRevocationMonitor: readOwnValue(
          value,
          "providerPermissionRevocationMonitor",
        ),
      }
      : {}),
    ...(hasOwnDataProperty(value, "providerPermissionStatePort")
      ? {
        providerPermissionStatePort: readOwnValue(
          value,
          "providerPermissionStatePort",
        ),
      }
      : {}),
  });
}

function parseHeartbeatOptions(
  value: unknown,
): RunnerTaskIngressHeartbeatOptions | undefined {
  if (value === undefined) return undefined;
  if (!isPlainRecord(value) || !hasOnlyKeys(value, HEARTBEAT_OPTION_FIELDS)) {
    invalidIngressOptions();
  }
  const checkpointWriter = hasOwnDataProperty(value, "checkpointWriter")
    ? readOwnValue(value, "checkpointWriter")
    : undefined;
  if (!isCheckpointWriter(checkpointWriter)) invalidIngressOptions();
  const checkpointInputFactory = hasOwnDataProperty(value, "checkpointInputFactory")
    ? readOwnValue(value, "checkpointInputFactory")
    : undefined;
  if (!isCheckpointInputFactory(checkpointInputFactory)) invalidIngressOptions();
  const clock = hasOwnDataProperty(value, "clock")
    ? readOwnValue(value, "clock")
    : undefined;
  if (clock !== undefined && !isHeartbeatClock(clock)) invalidIngressOptions();
  return Object.freeze({
    ...(clock === undefined ? {} : { clock }),
    checkpointWriter,
    checkpointInputFactory,
  });
}

function parseIngressOptions(value: unknown): Readonly<{
  transport: RunnerTaskIngressTransport;
  boundaryOptions: TaskExecutionBoundaryOptions;
  taskInputResolver: RunnerTaskInputResolver;
  operationJournal: RunnerTaskIngressOperationJournal;
  heartbeatLease?: RunnerTaskIngressHeartbeatOptions;
}> {
  if (!isPlainRecord(value) || !hasOnlyKeys(value, INGRESS_OPTION_FIELDS)) {
    invalidIngressOptions();
  }
  const transport = readRequired(value, "transport");
  const taskInputResolver = readRequired(value, "taskInputResolver");
  const operationJournal = readRequired(value, "operationJournal");
  if (
    !isIngressTransport(transport) ||
    !isTaskInputResolver(taskInputResolver) ||
    !isOperationJournal(operationJournal)
  ) {
    invalidIngressOptions();
  }
  const heartbeatLease = parseHeartbeatOptions(
    readOptional(value, "heartbeatLease"),
  );
  return Object.freeze({
    transport,
    boundaryOptions: parseBoundaryOptions(readOptional(value, "boundaryOptions")),
    taskInputResolver,
    operationJournal,
    ...(heartbeatLease === undefined ? {} : { heartbeatLease }),
  });
}

async function parseAcceptedCommand(
  value: RunnerTransportAcceptedMessage,
): Promise<ParsedIngressCommand> {
  if (
    !isPlainRecord(value) ||
    !hasOnlyKeys(value, ACCEPTED_MESSAGE_FIELDS) ||
    readOwnValue(value, "outcome") !== "ACCEPTED" ||
    readOwnValue(value, "direction") !== "INBOUND" ||
    readOwnValue(value, "kind") !== "command"
  ) {
    invalidMessage();
  }

  const sessionId = parseSessionId(readRequired(value, "sessionId"));
  let envelope: ReturnType<typeof validateEnvelope>;
  try {
    envelope = validateEnvelope(readRequired(value, "envelope"));
  } catch {
    invalidMessage();
  }
  const operationId = (() => {
    try {
      return parseOperationId(envelope.operationId);
    } catch {
      invalidMessage();
    }
  })();
  const payloadDigest = (() => {
    try {
      return parsePayloadDigest(envelope.payloadDigest);
    } catch {
      invalidMessage();
    }
  })();
  try {
    if ((await computePayloadDigest(envelope.payload)) !== payloadDigest) {
      invalidMessage();
    }
  } catch {
    invalidMessage();
  }

  let scope: ReturnType<typeof parseScope>;
  try {
    scope = parseScope(readRequired(value, "scope"));
  } catch {
    invalidMessage();
  }
  if (scope.operationKey !== TASK_OPERATION_KEY || !isPlainRecord(scope.record)) {
    invalidMessage();
  }

  const projectId = parseSafeProjectId(scope.projectId);
  const repositoryId = parseSafeRepositoryId(scope.repositoryId);
  const taskId = parseSafeTaskId(envelope.taskId);
  const executionId = parseSafeExecutionId(envelope.executionId);
  if (envelope.projectId !== undefined && envelope.projectId !== projectId) {
    invalidMessage();
  }

  assertMatchingId(scope.record, "projectId", projectId, parseSafeProjectId);
  assertMatchingId(scope.record, "repositoryId", repositoryId, parseSafeRepositoryId);
  assertMatchingId(scope.record, "taskId", taskId, parseSafeTaskId);
  assertMatchingId(scope.record, "executionId", executionId, parseSafeExecutionId);
  if (
    readOptional(scope.record, "projectId") === undefined ||
    readOptional(scope.record, "repositoryId") === undefined ||
    readOptional(scope.record, "taskId") === undefined ||
    readOptional(scope.record, "executionId") === undefined
  ) {
    invalidMessage();
  }

  if (envelope.taskId !== taskId || envelope.executionId !== executionId) {
    invalidMessage();
  }

  const record = Object.freeze({
    projectId,
    repositoryId,
    taskId,
    executionId,
  });
  const restoreGeneration = envelope.restoreGeneration;

  const payload = readEnvelopePayload(envelope.payload);
  const acceptedProviderPermissionEnvelope = readOptional(
    value,
    "providerPermissionEnvelope",
  );
  const payloadProviderPermissionEnvelope = readOptional(
    payload,
    "providerPermissionEnvelope",
  );
  if (
    acceptedProviderPermissionEnvelope !== undefined &&
    acceptedProviderPermissionEnvelope !== payloadProviderPermissionEnvelope
  ) {
    invalidMessage();
  }
  const payloadKind = readOptional(payload, "kind");
  const action = readOptional(payload, "action");
  if (payloadKind === "CANCEL" || payloadKind === "cancel" || action === "CANCEL" || action === "cancel") {
    if (acceptedProviderPermissionEnvelope !== undefined) invalidMessage();
    if (!hasOnlyKeys(payload, CANCEL_PAYLOAD_FIELDS)) invalidMessage();
    assertMatchingId(payload, "taskId", taskId, parseSafeTaskId);
    assertMatchingId(payload, "executionId", executionId, parseSafeExecutionId);
    assertMatchingId(payload, "projectId", projectId, parseSafeProjectId);
    assertMatchingId(payload, "repositoryId", repositoryId, parseSafeRepositoryId);
    return Object.freeze({
      action: "CANCEL",
      operationId,
      payloadDigest,
      sessionId,
      restoreGeneration,
      taskId,
      executionId,
      projectId,
      repositoryId,
      record,
    });
  }

  if (!hasOnlyKeys(payload, TASK_PAYLOAD_FIELDS)) invalidMessage();
  const kind = parseTaskKind(readRequired(payload, "kind"));
  if (kind === "REPOSITORY_COMMAND" && payloadProviderPermissionEnvelope !== undefined) {
    invalidMessage();
  }
  const command = parseCommand(readRequired(payload, "command"));
  const args = parseArguments(readOptional(payload, "args"));
  const providerPermissionEnvelope = payloadProviderPermissionEnvelope;
  assertMatchingId(payload, "taskId", taskId, parseSafeTaskId);
  assertMatchingId(payload, "executionId", executionId, parseSafeExecutionId);
  assertMatchingId(payload, "projectId", projectId, parseSafeProjectId);
  assertMatchingId(payload, "repositoryId", repositoryId, parseSafeRepositoryId);
  return Object.freeze({
    action: "EXECUTE",
    operationId,
    payloadDigest,
    sessionId,
    restoreGeneration,
    taskId,
    executionId,
    projectId,
    repositoryId,
    kind,
    command,
    args,
    ...(providerPermissionEnvelope === undefined
      ? {}
      : { providerPermissionEnvelope }),
    record,
  });
}

function readEnvelopePayload(value: unknown): InputRecord {
  if (!isPlainRecord(value)) invalidMessage();
  return value;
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

function isProviderPermissionRevocationResult(
  result: TaskExecutionResult,
): boolean {
  return (
    result.started &&
    result.reason === "execution-authorization-denied" &&
    (result.status === "INTERRUPTED" || result.status === "RELEASE_BLOCKER")
  );
}

function rejectProviderPermissionReplay(
  command: ParsedIngressCommand,
): TaskExecutionResult {
  return makeDisabledResult(
    command.taskId,
    command.action === "EXECUTE" ? command.kind : undefined,
    "execution-authorization-denied",
  );
}

function isTaskExecutionStatus(value: unknown): value is TaskExecutionStatus {
  return (
    typeof value === "string" &&
    TASK_EXECUTION_STATUSES.some((status) => status === value)
  );
}

function isSafeSignal(value: unknown): value is NodeJS.Signals {
  return typeof value === "string" && SAFE_SIGNAL.test(value);
}

function isSafeStopReason(value: unknown): value is string {
  return typeof value === "string" && SAFE_STOP_REASONS.has(value);
}

function isSafeTaskResultReason(
  value: unknown,
): value is DurableTaskResultReason {
  return typeof value === "string" && SAFE_TASK_RESULT_REASONS.has(value);
}

function taskExecutionResultToJson(
  result: TaskExecutionResult,
): OperationJournalJsonValue {
  const serialized: Record<string, OperationJournalJsonValue> = {
    status: result.status,
    started: result.started,
    exitCode: result.exitCode,
    signal: result.signal,
    timedOut: result.timedOut,
    stop: result.stop === null
      ? null
      : Object.freeze({
        status: result.stop.status,
        signal: result.stop.signal,
        reason: result.stop.reason,
      }),
  };
  if (result.taskId !== undefined) serialized.taskId = result.taskId;
  if (result.kind !== undefined) serialized.kind = result.kind;
  if (result.reason !== undefined) serialized.reason = result.reason;
  return Object.freeze(serialized);
}

function durableIntentInput(
  command: ParsedIngressCommand,
): OperationJournalIntentInput {
  const intent: OperationJournalJsonValue = command.action === "CANCEL"
    ? Object.freeze({
      action: "CANCEL",
      taskId: command.taskId,
      executionId: command.executionId,
    })
    : Object.freeze({
      action: "EXECUTE",
      kind: command.kind,
      command: command.command,
      args: command.args,
    });
  return Object.freeze({
    operationId: command.operationId,
    payloadDigest: command.payloadDigest,
    taskId: command.taskId,
    executionId: command.executionId,
    sessionId: command.sessionId,
    restoreGeneration: command.restoreGeneration,
    status: "RECEIVED",
    operationKind: "COMMAND",
    intent,
    preState: Object.freeze({ phase: "BEFORE_SIDE_EFFECT" }),
  });
}

function durableResultInput(
  result: TaskExecutionResult,
): OperationJournalResultInput {
  const status: DurableResultStatus = result.status === "COMPLETED"
    ? "SUCCEEDED"
    : result.status === "RELEASE_BLOCKER" || result.status === "INTERRUPTED"
      ? "UNKNOWN"
      : "FAILED";
  return Object.freeze({
    status,
    result: taskExecutionResultToJson(result),
    postState: Object.freeze({
      phase: "AFTER_SIDE_EFFECT",
      status: result.status,
      started: result.started,
    }),
    notificationStatus: "NOT_NOTIFIED",
  });
}

function isDurableResultStatusConsistent(
  journalStatus: string,
  resultStatus: TaskExecutionStatus,
): boolean {
  if (journalStatus === "SUCCEEDED") return resultStatus === "COMPLETED";
  if (journalStatus === "UNKNOWN") {
    return resultStatus === "RELEASE_BLOCKER" || resultStatus === "INTERRUPTED";
  }
  if (journalStatus === "FAILED") {
    return resultStatus !== "COMPLETED" &&
      resultStatus !== "RELEASE_BLOCKER" &&
      resultStatus !== "INTERRUPTED";
  }
  return false;
}

function parseDurableTaskExecutionResult(
  value: unknown,
  command: ParsedIngressCommand,
): TaskExecutionResult | undefined {
  if (
    !isPlainRecord(value) ||
    !hasOnlyKeys(value, DURABLE_TASK_RESULT_FIELDS) ||
    !hasOwnDataProperty(value, "taskId") ||
    !hasOwnDataProperty(value, "status") ||
    !hasOwnDataProperty(value, "started") ||
    !hasOwnDataProperty(value, "exitCode") ||
    !hasOwnDataProperty(value, "signal") ||
    !hasOwnDataProperty(value, "timedOut") ||
    !hasOwnDataProperty(value, "stop")
  ) {
    return undefined;
  }

  try {
    const taskId = parseSafeTaskId(readOwnValue(value, "taskId"));
    if (taskId !== command.taskId) return undefined;

    const statusValue = readOwnValue(value, "status");
    if (!isTaskExecutionStatus(statusValue)) return undefined;

    const started = readOwnValue(value, "started");
    if (typeof started !== "boolean") return undefined;

    const exitCode = readOwnValue(value, "exitCode");
    if (
      exitCode !== null &&
      (typeof exitCode !== "number" || !Number.isSafeInteger(exitCode))
    ) {
      return undefined;
    }

    const signalValue = readOwnValue(value, "signal");
    if (signalValue !== null && !isSafeSignal(signalValue)) {
      return undefined;
    }
    const signal: NodeJS.Signals | null = signalValue === null
      ? null
      : signalValue;

    const timedOut = readOwnValue(value, "timedOut");
    if (typeof timedOut !== "boolean") return undefined;

    const stopValue = readOwnValue(value, "stop");
    let stop: TaskExecutionStopSummary | null = null;
    if (stopValue !== null) {
      if (
        !isPlainRecord(stopValue) ||
        !hasOnlyKeys(stopValue, DURABLE_STOP_FIELDS) ||
        !hasOwnDataProperty(stopValue, "status") ||
        !hasOwnDataProperty(stopValue, "signal") ||
        !hasOwnDataProperty(stopValue, "reason")
      ) {
        return undefined;
      }
      const stopStatus = readOwnValue(stopValue, "status");
      if (stopStatus !== "SAFE_STOP" && stopStatus !== "RELEASE_BLOCKER") {
        return undefined;
      }
      const stopSignalValue = readOwnValue(stopValue, "signal");
      if (
        stopSignalValue !== null &&
        stopSignalValue !== "SIGTERM" &&
        stopSignalValue !== "SIGKILL"
      ) {
        return undefined;
      }
      const stopReason = readOwnValue(stopValue, "reason");
      if (!isSafeStopReason(stopReason)) return undefined;
      stop = Object.freeze({
        status: stopStatus,
        signal: stopSignalValue,
        reason: stopReason,
      });
    }

    let kind: TaskExecutionKind | undefined;
    if (hasOwnDataProperty(value, "kind")) {
      kind = parseTaskKind(readOwnValue(value, "kind"));
      if (command.action === "EXECUTE" && kind !== command.kind) {
        return undefined;
      }
    } else if (command.action === "EXECUTE") {
      return undefined;
    }

    const reasonValue = hasOwnDataProperty(value, "reason")
      ? readOwnValue(value, "reason")
      : undefined;
    if (
      reasonValue !== undefined &&
      !isSafeTaskResultReason(reasonValue)
    ) {
      return undefined;
    }

    return Object.freeze({
      taskId,
      ...(kind === undefined ? {} : { kind }),
      status: statusValue,
      started,
      exitCode,
      signal,
      timedOut,
      stop,
      ...(reasonValue === undefined ? {} : { reason: reasonValue }),
    });
  } catch {
    return undefined;
  }
}

function buildTaskExecutionInput(
  command: ParsedTaskCommand,
  worktree: unknown,
): TaskExecutionInput {
  return Object.freeze({
    taskId: command.taskId,
    kind: command.kind,
    command: command.command,
    args: command.args,
    executionScope: Object.freeze({
      projectId: command.projectId,
      repositoryId: command.repositoryId,
      taskId: command.taskId,
      executionId: command.executionId,
      record: command.record,
    }),
    ...(command.providerPermissionEnvelope === undefined
      ? {}
      : { providerPermissionEnvelope: command.providerPermissionEnvelope }),
    worktree,
  });
}

function arraysMatch(
  left: readonly string[],
  right: readonly string[],
): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

function executionIdentity(
  command: ParsedTaskCommand,
  runnerId: RunnerId,
): ExecutionIdentity {
  return Object.freeze({
    projectId: command.projectId,
    repositoryId: command.repositoryId,
    taskId: command.taskId,
    executionId: command.executionId,
    runnerId,
    sessionId: command.sessionId,
    restoreGeneration: command.restoreGeneration,
    kind: command.kind,
    command: command.command,
    args: command.args,
    payloadDigest: command.payloadDigest,
  });
}

function operationIdentity(command: ParsedIngressCommand): OperationIdentity {
  if (command.action === "CANCEL") {
    return Object.freeze({
      action: command.action,
      projectId: command.projectId,
      repositoryId: command.repositoryId,
      taskId: command.taskId,
      executionId: command.executionId,
      payloadDigest: command.payloadDigest,
    });
  }
  return Object.freeze({
    action: command.action,
    projectId: command.projectId,
    repositoryId: command.repositoryId,
    taskId: command.taskId,
    executionId: command.executionId,
    kind: command.kind,
    command: command.command,
    args: command.args,
    payloadDigest: command.payloadDigest,
  });
}

function operationIdentitiesMatch(
  left: OperationIdentity,
  right: OperationIdentity,
): boolean {
  return (
    left.action === right.action &&
    left.projectId === right.projectId &&
    left.repositoryId === right.repositoryId &&
    left.taskId === right.taskId &&
    left.executionId === right.executionId &&
    left.kind === right.kind &&
    left.command === right.command &&
    left.payloadDigest === right.payloadDigest &&
    (left.args === undefined || right.args === undefined
      ? left.args === right.args
      : arraysMatch(left.args, right.args))
  );
}

function executionMatches(
  value: TrackedExecution | CompletedExecution,
  command: ParsedTaskCommand,
): boolean {
  const identity = value.identity;
  return (
    identity.projectId === command.projectId &&
    identity.repositoryId === command.repositoryId &&
    identity.taskId === command.taskId &&
    identity.executionId === command.executionId &&
    identity.kind === command.kind &&
    identity.command === command.command &&
    identity.payloadDigest === command.payloadDigest &&
    arraysMatch(identity.args, command.args)
  );
}

/**
 * Production Runner composition. It constructs exactly one execution
 * boundary, authenticates every command through the current transport
 * Session, resolves only a local Worktree capability, and routes Cancel or
 * Lease loss back to that same boundary.
 */
export class RunnerTaskIngress {
  readonly #transport: RunnerTaskIngressTransport;
  readonly #taskInputResolver: RunnerTaskInputResolver;
  readonly #operationJournal: RunnerTaskIngressOperationJournal;
  readonly #taskExecutionBoundary: TaskExecutionBoundary;
  readonly #heartbeatLease: RunnerHeartbeatLease | undefined;
  readonly #leaseLossClock: RunnerHeartbeatLeaseClock | undefined;
  readonly #checkpointWriter: RunnerLeaseLossCheckpointWriter | undefined;
  readonly #checkpointInputFactory:
    | RunnerLeaseLossCheckpointInputFactory
    | undefined;
  readonly #operations = new Map<string, TrackedOperation>();
  readonly #executions = new Map<string, TrackedExecution>();
  readonly #completedExecutions = new Map<string, CompletedExecution>();
  readonly #taskExecutionIds = new Map<string, ExecutionId>();
  #acceptingExecutions = true;

  constructor(options: RunnerTaskIngressOptions) {
    const parsed = parseIngressOptions(options);
    this.#transport = parsed.transport;
    this.#taskInputResolver = parsed.taskInputResolver;
    this.#operationJournal = parsed.operationJournal;
    this.#taskExecutionBoundary = createTaskExecutionBoundary(
      parsed.boundaryOptions,
    );
    if (parsed.heartbeatLease === undefined) {
      this.#heartbeatLease = undefined;
      this.#leaseLossClock = undefined;
      this.#checkpointWriter = undefined;
      this.#checkpointInputFactory = undefined;
    } else {
      this.#leaseLossClock = parsed.heartbeatLease.clock ?? LEASE_LOSS_SYSTEM_CLOCK;
      this.#checkpointWriter = parsed.heartbeatLease.checkpointWriter;
      this.#checkpointInputFactory = parsed.heartbeatLease.checkpointInputFactory;
      this.#heartbeatLease = createRunnerHeartbeatLease({
        transport: parsed.transport,
        ...(parsed.heartbeatLease.clock === undefined
          ? {}
          : { clock: parsed.heartbeatLease.clock }),
        onLeaseLost: (
          lease: RunnerTransportLease,
          reason: RunnerHeartbeatLeaseLossReason,
        ) => {
          this.handleLeaseLost(lease, reason);
        },
      });
    }
  }

  get heartbeatLease(): RunnerHeartbeatLease | undefined {
    return this.#heartbeatLease;
  }

  activeTaskIds(): readonly string[] {
    return this.#taskExecutionBoundary.activeTaskIds();
  }

  blockTaskReceipt(): void {
    this.#acceptingExecutions = false;
  }

  allowTaskReceipt(): void {
    this.#acceptingExecutions = true;
  }

  isTaskReceiptAllowed(): boolean {
    return this.#acceptingExecutions;
  }

  start(): void {
    this.#heartbeatLease?.start();
  }

  async connect(): Promise<unknown> {
    if (typeof this.#transport.connect !== "function") {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    const result = await this.#transport.connect();
    this.#heartbeatLease?.start();
    return result;
  }

  async stop(): Promise<void> {
    const activeTaskIds = this.#taskExecutionBoundary.activeTaskIds();
    for (const taskId of activeTaskIds) {
      await this.cancelTask(taskId);
    }
    this.#heartbeatLease?.stop();
  }

  async disconnect(): Promise<void> {
    await this.stop();
    if (typeof this.#transport.disconnect === "function") {
      await this.#transport.disconnect();
    }
  }

  async dispose(): Promise<void> {
    await this.disconnect();
    this.#heartbeatLease?.dispose();
  }

  async close(): Promise<void> {
    await this.dispose();
  }

  /** Authenticate and dispatch one inbound Task or Cancel Command. */
  async receiveCommand(value: unknown): Promise<TaskExecutionResult> {
    const dispatch: RunnerTransportCommandDispatcher<TaskExecutionResult> =
      (accepted) => this.dispatchAcceptedCommand(accepted);
    return await this.#transport.receiveCommandAndDispatch(value, dispatch);
  }

  async receive(value: unknown): Promise<TaskExecutionResult> {
    return await this.receiveCommand(value);
  }

  async receiveTaskCommand(value: unknown): Promise<TaskExecutionResult> {
    return await this.receiveCommand(value);
  }

  /** Authenticate a Cancel Command through the same inbound Session path. */
  async receiveCancel(value: unknown): Promise<TaskExecutionResult> {
    return await this.receiveCommand(value);
  }

  /** Local lifecycle cancellation; production network callers use receiveCancel. */
  async cancelTask(
    taskIdInput: unknown,
    executionIdInput?: unknown,
  ): Promise<TaskExecutionResult> {
    let taskId: TaskId;
    try {
      taskId = parseSafeTaskId(taskIdInput);
    } catch {
      return await this.#taskExecutionBoundary.cancelTask(taskIdInput);
    }

    const currentExecutionId = this.#taskExecutionIds.get(taskId);
    const currentExecution = currentExecutionId === undefined
      ? undefined
      : this.#executions.get(currentExecutionId);
    const currentKind = currentExecution?.identity.kind;
    let expectedExecutionId = currentExecutionId;
    if (executionIdInput !== undefined) {
      try {
        expectedExecutionId = parseSafeExecutionId(executionIdInput);
      } catch {
        return makeDisabledResult(
          taskId,
          currentKind,
          "execution-authorization-denied",
        );
      }
      if (currentExecutionId !== expectedExecutionId) {
        return makeDisabledResult(
          taskId,
          currentKind,
          "execution-authorization-denied",
        );
      }
    }

    const result = await this.#taskExecutionBoundary.cancelTask(taskId);
    if (
      expectedExecutionId !== undefined &&
      this.#taskExecutionIds.get(taskId) === expectedExecutionId
    ) {
      this.#heartbeatLease?.stopLease(expectedExecutionId);
    }
    return result;
  }

  private handleLeaseLost(
    lease: RunnerTransportLease,
    reason: RunnerHeartbeatLeaseLossReason,
  ): void {
    const currentExecutionId = this.#taskExecutionIds.get(lease.taskId);
    const currentExecution = currentExecutionId === undefined
      ? undefined
      : this.#executions.get(currentExecutionId);
    if (
      currentExecution === undefined ||
      currentExecution.identity.taskId !== lease.taskId ||
      currentExecution.identity.executionId !== lease.executionId ||
      currentExecution.identity.projectId !== lease.projectId ||
      currentExecution.identity.repositoryId !== lease.repositoryId
    ) {
      return;
    }
    this.blockTaskReceipt();
    void this.stopAfterLeaseLoss(lease, reason, currentExecution.identity).catch(
      () => undefined,
    );
  }

  private async stopAfterLeaseLoss(
    lease: RunnerTransportLease,
    reason: RunnerHeartbeatLeaseLossReason,
    identity: ExecutionIdentity,
  ): Promise<void> {
    const clock = this.#leaseLossClock;
    const checkpointWriter = this.#checkpointWriter;
    const checkpointInputFactory = this.#checkpointInputFactory;
    if (
      clock === undefined ||
      checkpointWriter === undefined ||
      checkpointInputFactory === undefined
    ) {
      await this.#taskExecutionBoundary.stopTaskForLeaseLoss(lease.taskId, 0);
      return;
    }

    let startedAt: number;
    try {
      startedAt = clock.now();
      if (!Number.isFinite(startedAt)) throw new TypeError("invalid clock");
    } catch {
      await this.#taskExecutionBoundary.stopTaskForLeaseLoss(lease.taskId, 0);
      return;
    }
    const deadlineAt = startedAt + LEASE_LOSS_SHUTDOWN_MS;
    await this.saveCheckpointUntilDeadline(
      checkpointWriter,
      lease,
      reason,
      identity,
      checkpointInputFactory,
      deadlineAt,
    );

    let remainingGraceMs = 0;
    try {
      remainingGraceMs = Math.max(0, deadlineAt - clock.now());
    } catch {
      remainingGraceMs = 0;
    }
    await this.#taskExecutionBoundary.stopTaskForLeaseLoss(
      lease.taskId,
      remainingGraceMs,
    );
  }

  private async saveCheckpointUntilDeadline(
    checkpointWriter: RunnerLeaseLossCheckpointWriter,
    lease: RunnerTransportLease,
    reason: RunnerHeartbeatLeaseLossReason,
    identity: ExecutionIdentity,
    checkpointInputFactory: RunnerLeaseLossCheckpointInputFactory,
    deadlineAt: number,
  ): Promise<void> {
    const clock = this.#leaseLossClock;
    if (clock === undefined) return;
    let timer: RunnerHeartbeatLeaseTimer | undefined;
    try {
      const timeout = new Promise<void>((resolveResult) => {
        timer = clock.setTimeout(
          resolveResult,
          Math.max(0, deadlineAt - clock.now()),
        );
      });
      const save = Promise.resolve().then(async () => {
        const input = await checkpointInputFactory.create(Object.freeze({
          projectId: lease.projectId,
          repositoryId: lease.repositoryId,
          taskId: lease.taskId,
          executionId: lease.executionId,
          runnerId: identity.runnerId,
          sessionId: identity.sessionId,
          restoreGeneration: identity.restoreGeneration,
          kind: identity.kind,
          command: identity.command,
          args: identity.args,
          reason: reason === "RENEWAL_FAILED" ? "LEASE_RENEWAL_FAILED" : reason,
          deadlineAt,
        }));
        await checkpointWriter.save(input);
      }).then(
        () => undefined,
        () => undefined,
      );
      await Promise.race([save, timeout]);
    } catch {
      // Failure to save never extends the bounded shutdown deadline.
    } finally {
      if (timer !== undefined) {
        try {
          clock.clearTimeout(timer);
        } catch {
          // A failed timer clear cannot re-enable Task receipt.
        }
      }
    }
  }

  private async dispatchAcceptedCommand(
    value: RunnerTransportAcceptedMessage,
  ): Promise<TaskExecutionResult> {
    const command = await parseAcceptedCommand(value);
    const session = this.assertCurrentSession(
      command.sessionId,
      command.restoreGeneration,
    );
    if (command.action === "EXECUTE" && !this.#acceptingExecutions) {
      return makeDisabledResult(command.taskId, command.kind, "runner-receipt-disabled");
    }
    const identity = operationIdentity(command);
    const existing = this.#operations.get(command.operationId);
    if (existing !== undefined) {
      if (!operationIdentitiesMatch(existing.identity, identity)) invalidMessage();
      return existing.promise.then((result) =>
        isProviderPermissionRevocationResult(result)
          ? rejectProviderPermissionReplay(command)
          : result,
      );
    }

    const resultPromise = this.executeDurableCommand(command, session.runnerId);
    const trackedPromise = resultPromise.then(
      (result) => result,
      (error: unknown) => {
        const current = this.#operations.get(command.operationId);
        if (current?.identity === identity) {
          this.#operations.delete(command.operationId);
        }
        throw error;
      },
    );
    this.#operations.set(
      command.operationId,
      Object.freeze({ identity, promise: trackedPromise }),
    );
    return trackedPromise;
  }

  private executeDurableCommand(
    command: ParsedIngressCommand,
    runnerId: RunnerId,
  ): Promise<TaskExecutionResult> {
    return this.#operationJournal.receiveAndRun(
      durableIntentInput(command),
      {
        executionId: command.executionId,
        sessionId: command.sessionId,
        restoreGeneration: command.restoreGeneration,
      },
      async () => {
        const result = await this.executeParsedCommand(command, runnerId);
        return durableResultInput(result);
      },
    ).then((received) => {
      if (received.outcome === "DUPLICATE") {
        return makeDisabledResult(
          command.taskId,
          command.action === "EXECUTE" ? command.kind : undefined,
          "process-start-rejected",
        );
      }

      const storedResult = received.outcome === "NEW"
        ? received.record.result
        : received.result.result;
      const journalStatus = received.outcome === "NEW"
        ? received.record.status
        : received.result.status;
      const parsedResult = parseDurableTaskExecutionResult(storedResult, command);
      if (
        received.outcome === "REPLAY" &&
        parsedResult !== undefined &&
        isProviderPermissionRevocationResult(parsedResult)
      ) {
        return rejectProviderPermissionReplay(command);
      }
      return parsedResult !== undefined &&
        isDurableResultStatusConsistent(journalStatus, parsedResult.status)
        ? parsedResult
        : makeDisabledResult(
          command.taskId,
          command.action === "EXECUTE" ? command.kind : undefined,
          "process-start-rejected",
        );
    }).catch((error: unknown) => {
      if (
        error instanceof OperationJournalError ||
        error instanceof RunnerTransportError
      ) {
        throw error;
      }
      return makeDisabledResult(
        command.taskId,
        command.action === "EXECUTE" ? command.kind : undefined,
        "process-start-rejected",
      );
    });
  }

  private executeParsedCommand(
    command: ParsedIngressCommand,
    runnerId: RunnerId,
  ): Promise<TaskExecutionResult> {
    if (command.action === "CANCEL") {
      return this.cancelTask(command.taskId, command.executionId);
    }
    return this.executeTaskCommand(command, runnerId);
  }

  private executeTaskCommand(
    command: ParsedTaskCommand,
    runnerId: RunnerId,
  ): Promise<TaskExecutionResult> {
    if (!this.#acceptingExecutions) {
      return Promise.resolve(
        makeDisabledResult(command.taskId, command.kind, "runner-receipt-disabled"),
      );
    }
    const completed = this.#completedExecutions.get(command.executionId);
    if (completed !== undefined) {
      return executionMatches(completed, command)
        ? Promise.resolve(
          isProviderPermissionRevocationResult(completed.result)
            ? rejectProviderPermissionReplay(command)
            : completed.result,
        )
        : Promise.resolve(
          makeDisabledResult(
            command.taskId,
            command.kind,
            "execution-authorization-denied",
          ),
        );
    }

    const inFlight = this.#executions.get(command.executionId);
    if (inFlight !== undefined) {
      return executionMatches(inFlight, command)
        ? inFlight.promise.then((result) =>
          isProviderPermissionRevocationResult(result)
            ? rejectProviderPermissionReplay(command)
            : result,
        )
        : Promise.resolve(
          makeDisabledResult(
            command.taskId,
            command.kind,
            "execution-authorization-denied",
          ),
        );
    }

    const taskExecutionId = this.#taskExecutionIds.get(command.taskId);
    if (taskExecutionId !== undefined && taskExecutionId !== command.executionId) {
      return Promise.resolve(
        makeDisabledResult(command.taskId, command.kind, "task-already-running"),
      );
    }

    const promise = this.runTaskCommand(command);
    const tracked: TrackedExecution = Object.freeze({
      identity: executionIdentity(command, runnerId),
      promise,
    });
    this.#executions.set(command.executionId, tracked);
    this.#taskExecutionIds.set(command.taskId, command.executionId);
    void promise.then(
      (result) => {
        const current = this.#executions.get(command.executionId);
        if (current?.promise !== promise) return;
        this.#executions.delete(command.executionId);
        this.#completedExecutions.set(
          command.executionId,
          Object.freeze({
            identity: tracked.identity,
            result,
          }),
        );
        if (this.#taskExecutionIds.get(command.taskId) === command.executionId) {
          this.#taskExecutionIds.delete(command.taskId);
        }
      },
      () => {
        const current = this.#executions.get(command.executionId);
        if (current?.promise === promise) this.#executions.delete(command.executionId);
        if (this.#taskExecutionIds.get(command.taskId) === command.executionId) {
          this.#taskExecutionIds.delete(command.taskId);
        }
      },
    );
    return promise;
  }

  private async runTaskCommand(
    command: ParsedTaskCommand,
  ): Promise<TaskExecutionResult> {
    let leaseStarted = false;
    try {
      if (this.#heartbeatLease !== undefined) {
        try {
          this.#heartbeatLease.startLease({
            projectId: command.projectId,
            repositoryId: command.repositoryId,
            taskId: command.taskId,
            executionId: command.executionId,
          });
          leaseStarted = true;
        } catch {
          return makeDisabledResult(
            command.taskId,
            command.kind,
            "execution-authorization-denied",
          );
        }
      }

      let worktree: unknown;
      try {
        worktree = await this.#taskInputResolver.resolve(Object.freeze({
          sessionId: command.sessionId,
          taskId: command.taskId,
          executionId: command.executionId,
          projectId: command.projectId,
          repositoryId: command.repositoryId,
          kind: command.kind,
          command: command.command,
          args: command.args,
          record: command.record,
        }));
      } catch {
        return makeDisabledResult(
          command.taskId,
          command.kind,
          "worktree-boundary-unavailable",
        );
      }
      if (worktree === undefined || worktree === null) {
        return makeDisabledResult(
          command.taskId,
          command.kind,
          "worktree-boundary-unavailable",
        );
      }

      this.assertCurrentSession(command.sessionId, command.restoreGeneration);

      return await this.#taskExecutionBoundary.execute(
        buildTaskExecutionInput(command, worktree),
      );
    } finally {
      if (leaseStarted) {
        this.#heartbeatLease?.stopLease(command.executionId);
      }
    }
  }

  private assertCurrentSession(
    sessionId: string,
    restoreGeneration?: RestoreGeneration,
  ): RunnerSession {
    let currentSession: RunnerSession | undefined;
    try {
      currentSession = this.#transport.currentSession;
    } catch {
      throw new RunnerTransportError("SESSION_NOT_CONNECTED");
    }
    if (currentSession === undefined || currentSession.sessionId !== sessionId) {
      throw new RunnerTransportError("STALE_SESSION", "sessionId");
    }
    if (
      restoreGeneration !== undefined &&
      currentSession.restoreGeneration !== restoreGeneration
    ) {
      throw new RunnerTransportError(
        "RESTORE_GENERATION_MISMATCH",
        "restoreGeneration",
      );
    }
    return currentSession;
  }
}

export function createRunnerTaskIngress(
  options: RunnerTaskIngressOptions,
): RunnerTaskIngress {
  return new RunnerTaskIngress(options);
}

export const createLocalRunnerTaskIngress = createRunnerTaskIngress;
export const createLocalRunnerComposition = createRunnerTaskIngress;
