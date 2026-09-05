import {
  parseExecutionId,
  parseOperationId,
  parsePayloadDigest,
  parseProjectId,
  parseTaskId,
  validateEnvelope,
  type ExecutionId,
  type ProjectId,
  type TaskId,
} from "@/src/shared/contracts.js";
import { computePayloadDigest } from "@/src/shared/operation-identity.js";
import {
  RunnerHeartbeatLease,
  createRunnerHeartbeatLease,
} from "./heartbeat-lease.js";
import {
  createTaskExecutionBoundary,
  type TaskExecutionBoundary,
  type TaskExecutionBoundaryOptions,
  type TaskExecutionDisableReason,
  type TaskExecutionInput,
  type TaskExecutionKind,
  type TaskExecutionResult,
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

export type RunnerTaskIngressHeartbeatOptions = Readonly<{
  clock?: unknown;
}>;

export type RunnerTaskIngressOptions = Readonly<{
  transport: unknown;
  boundaryOptions: TaskExecutionBoundaryOptions;
  taskInputResolver: unknown;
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
  taskId: TaskId;
  executionId: ExecutionId;
  projectId: ProjectId;
  repositoryId: string;
  kind: TaskExecutionKind;
  command: string;
  args: readonly string[];
  record: InputRecord;
}>;

type ParsedCancelCommand = Readonly<{
  action: "CANCEL";
  operationId: string;
  payloadDigest: string;
  sessionId: string;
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
  "heartbeatLease",
] as const;
const BOUNDARY_OPTION_FIELDS = [
  "resourceGate",
  "osBoundary",
  "stopCapability",
  "ownerPolicyResolver",
  "runnerAvailability",
  "executionSlotsQueue",
] as const;
const HEARTBEAT_OPTION_FIELDS = ["clock"] as const;
const TASK_PAYLOAD_FIELDS = [
  "kind",
  "command",
  "args",
  "taskId",
  "executionId",
  "projectId",
  "repositoryId",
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
] as const;
const SAFE_RESULT_IDENTITY = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;
const TASK_OPERATION_KEY = "TASK_EXECUTE";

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
  });
}

function parseHeartbeatOptions(
  value: unknown,
): RunnerTaskIngressHeartbeatOptions | undefined {
  if (value === undefined) return undefined;
  if (!isPlainRecord(value) || !hasOnlyKeys(value, HEARTBEAT_OPTION_FIELDS)) {
    invalidIngressOptions();
  }
  return Object.freeze({
    ...(hasOwnDataProperty(value, "clock")
      ? { clock: readOwnValue(value, "clock") }
      : {}),
  });
}

function parseIngressOptions(value: unknown): Readonly<{
  transport: RunnerTaskIngressTransport;
  boundaryOptions: TaskExecutionBoundaryOptions;
  taskInputResolver: RunnerTaskInputResolver;
  heartbeatLease?: RunnerTaskIngressHeartbeatOptions;
}> {
  if (!isPlainRecord(value) || !hasOnlyKeys(value, INGRESS_OPTION_FIELDS)) {
    invalidIngressOptions();
  }
  const transport = readRequired(value, "transport");
  const taskInputResolver = readRequired(value, "taskInputResolver");
  if (!isIngressTransport(transport) || !isTaskInputResolver(taskInputResolver)) {
    invalidIngressOptions();
  }
  const heartbeatLease = parseHeartbeatOptions(
    readOptional(value, "heartbeatLease"),
  );
  return Object.freeze({
    transport,
    boundaryOptions: parseBoundaryOptions(readOptional(value, "boundaryOptions")),
    taskInputResolver,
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

  const payload = readEnvelopePayload(envelope.payload);
  const payloadKind = readOptional(payload, "kind");
  const action = readOptional(payload, "action");
  if (payloadKind === "CANCEL" || payloadKind === "cancel" || action === "CANCEL" || action === "cancel") {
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
      taskId,
      executionId,
      projectId,
      repositoryId,
      record,
    });
  }

  if (!hasOnlyKeys(payload, TASK_PAYLOAD_FIELDS)) invalidMessage();
  const kind = parseTaskKind(readRequired(payload, "kind"));
  const command = parseCommand(readRequired(payload, "command"));
  const args = parseArguments(readOptional(payload, "args"));
  assertMatchingId(payload, "taskId", taskId, parseSafeTaskId);
  assertMatchingId(payload, "executionId", executionId, parseSafeExecutionId);
  assertMatchingId(payload, "projectId", projectId, parseSafeProjectId);
  assertMatchingId(payload, "repositoryId", repositoryId, parseSafeRepositoryId);
  return Object.freeze({
    action: "EXECUTE",
    operationId,
    payloadDigest,
    sessionId,
    taskId,
    executionId,
    projectId,
    repositoryId,
    kind,
    command,
    args,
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

function executionIdentity(command: ParsedTaskCommand): ExecutionIdentity {
  return Object.freeze({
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
  readonly #taskExecutionBoundary: TaskExecutionBoundary;
  readonly #heartbeatLease: RunnerHeartbeatLease | undefined;
  readonly #operations = new Map<string, TrackedOperation>();
  readonly #executions = new Map<string, TrackedExecution>();
  readonly #completedExecutions = new Map<string, CompletedExecution>();
  readonly #taskExecutionIds = new Map<string, ExecutionId>();

  constructor(options: RunnerTaskIngressOptions) {
    const parsed = parseIngressOptions(options);
    this.#transport = parsed.transport;
    this.#taskInputResolver = parsed.taskInputResolver;
    this.#taskExecutionBoundary = createTaskExecutionBoundary(
      parsed.boundaryOptions,
    );
    if (parsed.heartbeatLease === undefined) {
      this.#heartbeatLease = undefined;
    } else {
      this.#heartbeatLease = createRunnerHeartbeatLease({
        transport: parsed.transport,
        ...(parsed.heartbeatLease.clock === undefined
          ? {}
          : { clock: parsed.heartbeatLease.clock }),
        onLeaseLost: (lease: RunnerTransportLease) => {
          this.handleLeaseLost(lease);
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

  private handleLeaseLost(lease: RunnerTransportLease): void {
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
    try {
      void this.cancelTask(lease.taskId, lease.executionId).catch(() => undefined);
    } catch {
      // The lease controller remains fail-closed if cancellation rejects.
    }
  }

  private async dispatchAcceptedCommand(
    value: RunnerTransportAcceptedMessage,
  ): Promise<TaskExecutionResult> {
    const command = await parseAcceptedCommand(value);
    this.assertCurrentSession(command.sessionId);
    const identity = operationIdentity(command);
    const existing = this.#operations.get(command.operationId);
    if (existing !== undefined) {
      if (!operationIdentitiesMatch(existing.identity, identity)) invalidMessage();
      return existing.promise;
    }

    const resultPromise = this.executeParsedCommand(command);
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

  private executeParsedCommand(
    command: ParsedIngressCommand,
  ): Promise<TaskExecutionResult> {
    if (command.action === "CANCEL") {
      return this.cancelTask(command.taskId, command.executionId);
    }
    return this.executeTaskCommand(command);
  }

  private executeTaskCommand(
    command: ParsedTaskCommand,
  ): Promise<TaskExecutionResult> {
    const completed = this.#completedExecutions.get(command.executionId);
    if (completed !== undefined) {
      return executionMatches(completed, command)
        ? Promise.resolve(completed.result)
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
        ? inFlight.promise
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
      identity: executionIdentity(command),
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

      this.assertCurrentSession(command.sessionId);

      return await this.#taskExecutionBoundary.execute(
        buildTaskExecutionInput(command, worktree),
      );
    } finally {
      if (leaseStarted) {
        this.#heartbeatLease?.stopLease(command.executionId);
      }
    }
  }

  private assertCurrentSession(sessionId: string): void {
    let currentSession: RunnerSession | undefined;
    try {
      currentSession = this.#transport.currentSession;
    } catch {
      throw new RunnerTransportError("SESSION_NOT_CONNECTED");
    }
    if (currentSession === undefined || currentSession.sessionId !== sessionId) {
      throw new RunnerTransportError("STALE_SESSION", "sessionId");
    }
  }
}

export function createRunnerTaskIngress(
  options: RunnerTaskIngressOptions,
): RunnerTaskIngress {
  return new RunnerTaskIngress(options);
}

export const createLocalRunnerTaskIngress = createRunnerTaskIngress;
export const createLocalRunnerComposition = createRunnerTaskIngress;
