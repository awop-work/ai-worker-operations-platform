import type {
  RunnerTransportCredentialGate,
  RunnerTransportProjectScopeAuthorizationPort,
} from "./transport-session.js";
import {
  parseExecutionId,
  parseProjectId,
  parseRestoreGeneration,
  parseRunnerId,
  parseTaskId,
  type ExecutionId,
  type ProjectId,
  type RestoreGeneration,
  type RunnerId,
  type TaskId,
} from "@/src/awop-protocol/contracts";

/** The initial Local Runner limit for AI/Repository work. */
export const RUNNER_HEAVY_EXECUTION_LIMIT = 1 as const;
export const RUNNER_SECRET_SCANNER_MIN_CONCURRENCY = 1 as const;
export const RUNNER_SECRET_SCANNER_MAX_CONCURRENCY = 4 as const;
export const RUNNER_SECRET_SCANNER_DEFAULT_CONCURRENCY = 2 as const;

export const RUNNER_LIGHTWEIGHT_PROCESSING_KINDS = [
  "heartbeat",
  "artifact",
] as const;
export type RunnerLightweightProcessingKind =
  (typeof RUNNER_LIGHTWEIGHT_PROCESSING_KINDS)[number];

type RunnerQueueOperationKind =
  | "heavy-execution"
  | RunnerLightweightProcessingKind
  | "secret-scanner";

export const RUNNER_EXECUTION_SLOTS_QUEUE_ERROR_CODES = [
  "RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID",
  "RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE",
  "RUNNER_HEAVY_EXECUTION_BUSY",
  "RUNNER_EXECUTION_AUTHORIZATION_DENIED",
  "RUNNER_EXECUTION_SLOTS_QUEUE_CLOSED",
  "RUNNER_SECRET_SCANNER_CONCURRENCY_INVALID",
] as const;
export type RunnerExecutionSlotsQueueErrorCode =
  (typeof RUNNER_EXECUTION_SLOTS_QUEUE_ERROR_CODES)[number];

type RunnerExecutionSlotsQueueErrorField =
  | "kind"
  | "operation"
  | "scope"
  | "secretScannerConcurrency"
  | "restoreGeneration"
  | "credentialLifecycle"
  | "projectScopeAuthorization";

const ERROR_MESSAGES: Readonly<
  Record<RunnerExecutionSlotsQueueErrorCode, string>
> = {
  RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID:
    "Runner execution slots and queue input is invalid.",
  RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE:
    "Runner execution slots and queue dependency is unavailable.",
  RUNNER_HEAVY_EXECUTION_BUSY:
    "The Runner already has a heavy Execution in progress.",
  RUNNER_EXECUTION_AUTHORIZATION_DENIED:
    "Runner execution authorization was denied.",
  RUNNER_EXECUTION_SLOTS_QUEUE_CLOSED:
    "Runner execution slots and queue is closed.",
  RUNNER_SECRET_SCANNER_CONCURRENCY_INVALID:
    "Secret Scanner concurrency must be between one and four.",
};

/** Errors expose only stable codes and safe field names. */
export class RunnerExecutionSlotsQueueError extends Error {
  constructor(
    readonly code: RunnerExecutionSlotsQueueErrorCode,
    readonly field?: RunnerExecutionSlotsQueueErrorField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "RunnerExecutionSlotsQueueError";
  }
}

export type RunnerExecutionScopeInput = Readonly<{
  projectId: unknown;
  repositoryId: unknown;
  taskId?: unknown;
  executionId?: unknown;
  /** Opaque record forwarded only to the injected Project Scope gate. */
  record?: unknown;
}>;

export type RunnerExecutionScope = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId?: TaskId;
  executionId?: ExecutionId;
  record: unknown;
}>;

export type RunnerExecutionWork<Result> = () => Result | PromiseLike<Result>;

export type RunnerExecutionSlotsQueueOptions = Readonly<{
  /** Existing C0/D2 CredentialLifecycle authorization Port. */
  credentialLifecycle: unknown;
  /** Existing C0 Project Scope authorization Port. */
  projectScopeAuthorization: unknown;
  /** Restore Generation supplied by the current authenticated Session. */
  restoreGeneration: unknown | (() => unknown | PromiseLike<unknown>);
  /** Server-authenticated principal from the current C0 Session. */
  principal: unknown;
  secretScannerConcurrency?: unknown;
}>;

type InputRecord = Record<string, unknown>;
type RestoreGenerationSource =
  | unknown
  | (() => unknown | PromiseLike<unknown>);

type SecretScannerWorkItem = Readonly<{
  execute: () => Promise<void>;
  cancel: () => void;
}>;

const OPTION_FIELDS = [
  "credentialLifecycle",
  "projectScopeAuthorization",
  "restoreGeneration",
  "principal",
  "secretScannerConcurrency",
] as const;
const SCOPE_FIELDS = [
  "projectId",
  "repositoryId",
  "taskId",
  "executionId",
  "record",
] as const;
const MAX_OPAQUE_STRING_LENGTH = 512;

function fail(
  code: RunnerExecutionSlotsQueueErrorCode,
  field?: RunnerExecutionSlotsQueueErrorField,
): never {
  throw new RunnerExecutionSlotsQueueError(code, field);
}

function isPlainRecord(value: unknown): value is InputRecord {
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

function hasOwnDataProperty(value: InputRecord, field: string): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

function readOwnValue(value: InputRecord, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasOnlyDataProperties(
  value: InputRecord,
  allowedFields: readonly string[],
): boolean {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  return keys.every(
    (key) =>
      typeof key === "string" &&
      allowedFields.includes(key) &&
      hasOwnDataProperty(value, key),
  );
}

function isSafeOpaqueString(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_OPAQUE_STRING_LENGTH &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

function parseRepositoryId(value: unknown): string {
  if (!isSafeOpaqueString(value)) {
    return fail(
      "RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID",
      "scope",
    );
  }
  return value;
}

function parseScope(value: unknown): RunnerExecutionScope {
  if (!isPlainRecord(value) || !hasOnlyDataProperties(value, SCOPE_FIELDS)) {
    return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "scope");
  }

  if (
    !hasOwnDataProperty(value, "projectId") ||
    !hasOwnDataProperty(value, "repositoryId")
  ) {
    return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "scope");
  }

  let projectId: ProjectId;
  let repositoryId: string;
  try {
    projectId = parseProjectId(readOwnValue(value, "projectId"));
    repositoryId = parseRepositoryId(readOwnValue(value, "repositoryId"));
  } catch (error: unknown) {
    if (error instanceof RunnerExecutionSlotsQueueError) throw error;
    return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "scope");
  }

  let taskId: TaskId | undefined;
  if (hasOwnDataProperty(value, "taskId")) {
    try {
      taskId = parseTaskId(readOwnValue(value, "taskId"));
    } catch {
      return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "scope");
    }
  }

  let executionId: ExecutionId | undefined;
  if (hasOwnDataProperty(value, "executionId")) {
    try {
      executionId = parseExecutionId(readOwnValue(value, "executionId"));
    } catch {
      return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "scope");
    }
  }

  const record = hasOwnDataProperty(value, "record")
    ? readOwnValue(value, "record")
    : Object.freeze({
        projectId,
        ...(taskId === undefined ? {} : { taskId }),
        ...(executionId === undefined ? {} : { executionId }),
      });
  if (!isPlainRecord(record)) {
    return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "scope");
  }
  let recordProjectId: ProjectId;
  try {
    recordProjectId = parseProjectId(readOwnValue(record, "projectId"));
  } catch {
    return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "scope");
  }
  if (recordProjectId !== projectId) {
    return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "scope");
  }

  return Object.freeze({
    projectId,
    repositoryId,
    ...(taskId === undefined ? {} : { taskId }),
    ...(executionId === undefined ? {} : { executionId }),
    record,
  });
}

function isCredentialLifecycle(
  value: unknown,
): value is RunnerTransportCredentialGate {
  if (typeof value !== "object" || value === null) return false;

  try {
    return (
      typeof Reflect.get(value, "inspect") === "function" &&
      typeof Reflect.get(value, "authorizeOperation") === "function"
    );
  } catch {
    return false;
  }
}

function isProjectScopeAuthorization(
  value: unknown,
): value is RunnerTransportProjectScopeAuthorizationPort {
  if (typeof value !== "object" || value === null) return false;

  try {
    return typeof Reflect.get(value, "authorize") === "function";
  } catch {
    return false;
  }
}

function readOptions(value: unknown): {
  credentialLifecycle: RunnerTransportCredentialGate;
  projectScopeAuthorization: RunnerTransportProjectScopeAuthorizationPort;
  restoreGeneration: RestoreGenerationSource;
  principal: unknown;
  secretScannerConcurrency: number;
} {
  if (!isPlainRecord(value) || !hasOnlyDataProperties(value, OPTION_FIELDS)) {
    return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID");
  }

  const credentialLifecycle = readOwnValue(value, "credentialLifecycle");
  if (!isCredentialLifecycle(credentialLifecycle)) {
    return fail(
      "RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE",
      "credentialLifecycle",
    );
  }

  const projectScopeAuthorization = readOwnValue(
    value,
    "projectScopeAuthorization",
  );
  if (!isProjectScopeAuthorization(projectScopeAuthorization)) {
    return fail(
      "RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE",
      "projectScopeAuthorization",
    );
  }

  if (!hasOwnDataProperty(value, "restoreGeneration")) {
    return fail(
      "RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE",
      "restoreGeneration",
    );
  }
  const restoreGeneration = readOwnValue(value, "restoreGeneration");
  if (
    typeof restoreGeneration !== "function" &&
    restoreGeneration === undefined
  ) {
    return fail(
      "RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE",
      "restoreGeneration",
    );
  }

  if (!hasOwnDataProperty(value, "principal")) {
    return fail(
      "RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE",
      "credentialLifecycle",
    );
  }
  const principal = readOwnValue(value, "principal");
  if (principal === undefined) {
    return fail(
      "RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE",
      "credentialLifecycle",
    );
  }

  const rawConcurrency = hasOwnDataProperty(
    value,
    "secretScannerConcurrency",
  )
    ? readOwnValue(value, "secretScannerConcurrency")
    : RUNNER_SECRET_SCANNER_DEFAULT_CONCURRENCY;
  if (
    typeof rawConcurrency !== "number" ||
    !Number.isSafeInteger(rawConcurrency) ||
    rawConcurrency < RUNNER_SECRET_SCANNER_MIN_CONCURRENCY ||
    rawConcurrency > RUNNER_SECRET_SCANNER_MAX_CONCURRENCY
  ) {
    return fail(
      "RUNNER_SECRET_SCANNER_CONCURRENCY_INVALID",
      "secretScannerConcurrency",
    );
  }

  return {
    credentialLifecycle,
    projectScopeAuthorization,
    restoreGeneration,
    principal,
    secretScannerConcurrency: rawConcurrency,
  };
}

function parseRunnerIdFromCredentialLifecycle(
  credentialLifecycle: RunnerTransportCredentialGate,
): RunnerId {
  let value: unknown;
  try {
    value = Reflect.get(credentialLifecycle, "runnerId");
    return parseRunnerId(value);
  } catch {
    return fail(
      "RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE",
      "credentialLifecycle",
    );
  }
}

function parseLightweightKind(value: unknown): RunnerLightweightProcessingKind {
  if (value === "heartbeat" || value === "artifact") return value;
  return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "kind");
}

function isAvailableCredentialDecision(
  value: unknown,
  runnerId: RunnerId,
  requiresAccepted: boolean,
): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    if (
      Reflect.get(value, "status") !== "AVAILABLE" ||
      Reflect.get(value, "runnerId") !== runnerId
    ) {
      return false;
    }
    return !requiresAccepted || Reflect.get(value, "accepted") === true;
  } catch {
    return false;
  }
}

function isAllowedProjectDecision(
  value: unknown,
  scope: RunnerExecutionScope,
  operationKey: string,
  restoreGeneration: RestoreGeneration,
): boolean {
  if (value === true) return true;
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const allowed =
      Reflect.get(value, "outcome") === "ALLOWED" ||
      Reflect.get(value, "accepted") === true;
    if (!allowed) return false;

    const recordProjectId = Reflect.get(value, "recordProjectId");
    if (
      recordProjectId !== undefined &&
      recordProjectId !== scope.projectId
    ) {
      return false;
    }
    const returnedOperationKey = Reflect.get(value, "operationKey");
    if (
      returnedOperationKey !== undefined &&
      returnedOperationKey !== operationKey
    ) {
      return false;
    }
    const returnedGeneration = Reflect.get(value, "restoreGeneration");
    if (returnedGeneration !== undefined) {
      try {
        if (parseRestoreGeneration(returnedGeneration) !== restoreGeneration) {
          return false;
        }
      } catch {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function operationForCredentialGate(
  kind: RunnerQueueOperationKind,
): "TASK" | "ARTIFACT" {
  return kind === "heavy-execution" ? "TASK" : "ARTIFACT";
}

function projectOperationKey(): "TASK_EXECUTE" {
  // The current Project Scope catalog authorizes all Runner-side work under
  // the Task execution permission. Artifact and scanner-specific permission
  // keys are not part of the shared Project contract yet.
  return "TASK_EXECUTE";
}

/**
 * Owns only the Local Runner's two fixed scheduling boundaries:
 * one heavy Execution slot and a dedicated Secret Scanner queue. Heartbeat
 * and Artifact callbacks use the lightweight path and never touch the heavy
 * slot.
 */
export class RunnerExecutionSlotsQueue {
  readonly #credentialLifecycle: RunnerTransportCredentialGate;
  readonly #projectScopeAuthorization: RunnerTransportProjectScopeAuthorizationPort;
  readonly #restoreGeneration: RestoreGenerationSource;
  readonly #principal: unknown;
  readonly #runnerId: RunnerId;
  readonly #secretScannerConcurrency: number;

  #closed = false;
  #heavyExecutionActive = false;
  #activeLightweightCount = 0;
  #activeSecretScannerCount = 0;
  readonly #secretScannerQueue: SecretScannerWorkItem[] = [];

  constructor(options: RunnerExecutionSlotsQueueOptions) {
    const parsed = readOptions(options);
    this.#credentialLifecycle = parsed.credentialLifecycle;
    this.#projectScopeAuthorization = parsed.projectScopeAuthorization;
    this.#restoreGeneration = parsed.restoreGeneration;
    this.#principal = parsed.principal;
    this.#runnerId = parseRunnerIdFromCredentialLifecycle(
      parsed.credentialLifecycle,
    );
    this.#secretScannerConcurrency = parsed.secretScannerConcurrency;
  }

  get runnerId(): RunnerId {
    return this.#runnerId;
  }

  get heavyExecutionActive(): boolean {
    return this.#heavyExecutionActive;
  }

  get heavyExecutionSlotsInUse(): number {
    return this.#heavyExecutionActive ? RUNNER_HEAVY_EXECUTION_LIMIT : 0;
  }

  get activeLightweightCount(): number {
    return this.#activeLightweightCount;
  }

  get secretScannerConcurrency(): number {
    return this.#secretScannerConcurrency;
  }

  get activeSecretScannerCount(): number {
    return this.#activeSecretScannerCount;
  }

  get secretScannerQueueDepth(): number {
    return this.#secretScannerQueue.length;
  }

  get closed(): boolean {
    return this.#closed;
  }

  /** Start exactly one authenticated heavy Execution on this Runner. */
  async startHeavyExecution<Result>(
    input: RunnerExecutionScopeInput,
    operation: RunnerExecutionWork<Result>,
  ): Promise<Result> {
    const scope = parseScope(input);
    this.assertOpen();
    this.assertWork(operation);
    if (this.#heavyExecutionActive) {
      return fail("RUNNER_HEAVY_EXECUTION_BUSY");
    }

    this.#heavyExecutionActive = true;
    try {
      await this.authorize("heavy-execution", scope);
      this.assertOpen();
      return await operation();
    } finally {
      this.#heavyExecutionActive = false;
    }
  }

  /** Run Heartbeat or Artifact work without consuming the heavy slot. */
  async runLightweight<Result>(
    kind: RunnerLightweightProcessingKind,
    input: RunnerExecutionScopeInput | undefined,
    operation: RunnerExecutionWork<Result>,
  ): Promise<Result> {
    const parsedKind = parseLightweightKind(kind);
    const scope =
      input === undefined ? undefined : parseScope(input);
    if (parsedKind === "artifact" && scope === undefined) {
      return fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "scope");
    }
    this.assertOpen();
    this.assertWork(operation);

    this.#activeLightweightCount += 1;
    try {
      await this.authorize(parsedKind, scope);
      this.assertOpen();
      return await operation();
    } finally {
      this.#activeLightweightCount -= 1;
    }
  }

  async runHeartbeat<Result>(
    operation: RunnerExecutionWork<Result>,
  ): Promise<Result> {
    return await this.runLightweight("heartbeat", undefined, operation);
  }

  async runArtifactTransfer<Result>(
    input: RunnerExecutionScopeInput,
    operation: RunnerExecutionWork<Result>,
  ): Promise<Result> {
    return await this.runLightweight("artifact", input, operation);
  }

  /** Enqueue Secret Scanner work on its dedicated 1–4 slot queue. */
  enqueueSecretScan<Result>(
    input: RunnerExecutionScopeInput,
    operation: RunnerExecutionWork<Result>,
  ): Promise<Result> {
    const scope = parseScope(input);
    this.assertOpen();
    this.assertWork(operation);

    return new Promise<Result>((resolve, reject) => {
      const item: SecretScannerWorkItem = {
        execute: async () => {
          try {
            await this.authorize("secret-scanner", scope);
            this.assertOpen();
            resolve(await operation());
          } catch (error: unknown) {
            reject(error);
          }
        },
        cancel: () => {
          reject(
            new RunnerExecutionSlotsQueueError(
              "RUNNER_EXECUTION_SLOTS_QUEUE_CLOSED",
            ),
          );
        },
      };
      this.#secretScannerQueue.push(item);
      this.drainSecretScannerQueue();
    });
  }

  close(): void {
    if (this.#closed) return;
    this.#closed = true;
    const queued = this.#secretScannerQueue.splice(0);
    for (const item of queued) item.cancel();
  }

  dispose(): void {
    this.close();
  }

  private assertOpen(): void {
    if (this.#closed) {
      fail("RUNNER_EXECUTION_SLOTS_QUEUE_CLOSED");
    }
  }

  private assertWork<Result>(
    operation: RunnerExecutionWork<Result>,
  ): asserts operation is RunnerExecutionWork<Result> {
    if (typeof operation !== "function") {
      fail("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID", "operation");
    }
  }

  private async currentRestoreGeneration(): Promise<RestoreGeneration> {
    let value: unknown;
    try {
      value =
        typeof this.#restoreGeneration === "function"
          ? await this.#restoreGeneration()
          : this.#restoreGeneration;
      return parseRestoreGeneration(value);
    } catch {
      return fail(
        "RUNNER_EXECUTION_SLOTS_QUEUE_DEPENDENCY_UNAVAILABLE",
        "restoreGeneration",
      );
    }
  }

  private async authorize(
    kind: RunnerQueueOperationKind,
    scope: RunnerExecutionScope | undefined,
  ): Promise<void> {
    const restoreGeneration = await this.currentRestoreGeneration();

    let credentialDecision: unknown;
    try {
      credentialDecision =
        kind === "heartbeat"
          ? await this.#credentialLifecycle.inspect(restoreGeneration)
          : await this.#credentialLifecycle.authorizeOperation(
              operationForCredentialGate(kind),
              restoreGeneration,
            );
    } catch {
      return fail("RUNNER_EXECUTION_AUTHORIZATION_DENIED");
    }

    if (
      !isAvailableCredentialDecision(
        credentialDecision,
        this.#runnerId,
        kind !== "heartbeat",
      )
    ) {
      return fail("RUNNER_EXECUTION_AUTHORIZATION_DENIED");
    }

    // A Heartbeat without a Project scope is the C1 liveness path and only
    // needs the Credential inspection. If a caller associates it with a
    // Project, apply the same current Project gate as other lightweight work.
    if (scope === undefined) return;

    const operationKey = projectOperationKey();
    const request = Object.freeze({
      principal: this.#principal,
      projectId: scope.projectId,
      repositoryId: scope.repositoryId,
      operationKey,
      record: scope.record,
    });

    let projectDecision: unknown;
    try {
      projectDecision = await this.#projectScopeAuthorization.authorize(request);
    } catch {
      return fail("RUNNER_EXECUTION_AUTHORIZATION_DENIED");
    }

    if (
      !isAllowedProjectDecision(
        projectDecision,
        scope,
        operationKey,
        restoreGeneration,
      )
    ) {
      return fail("RUNNER_EXECUTION_AUTHORIZATION_DENIED");
    }
  }

  private drainSecretScannerQueue(): void {
    while (
      !this.#closed &&
      this.#activeSecretScannerCount < this.#secretScannerConcurrency
    ) {
      const item = this.#secretScannerQueue.shift();
      if (item === undefined) return;
      this.#activeSecretScannerCount += 1;
      void this.executeSecretScanner(item);
    }
  }

  private async executeSecretScanner(
    item: SecretScannerWorkItem,
  ): Promise<void> {
    try {
      await item.execute();
    } catch {
      // The item owns its Promise settlement; this guard keeps the queue alive
      // if an injected callback violates that boundary unexpectedly.
    } finally {
      this.#activeSecretScannerCount -= 1;
      this.drainSecretScannerQueue();
    }
  }
}

export function createRunnerExecutionSlotsQueue(
  options: RunnerExecutionSlotsQueueOptions,
): RunnerExecutionSlotsQueue {
  return new RunnerExecutionSlotsQueue(options);
}

/** Short alias for callers that refer to the boundary as the Runner queue. */
export const ExecutionSlotsQueue = RunnerExecutionSlotsQueue;
