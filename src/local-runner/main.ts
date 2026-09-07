import { runRunnerCli, type RunnerCliOperations } from "./cli.js";
import { toSafeConfigurationMessage } from "@/src/shared/runtime-configuration.js";
import { pathToFileURL } from "node:url";
import type { TaskExecutionResult } from "./task-execution.js";
import {
  createRunnerTaskIngress as createRunnerTaskIngressComposition,
} from "./runner-task-ingress.js";
import type {
  RunnerTaskIngress,
  RunnerTaskIngressOptions,
} from "./runner-task-ingress.js";

/**
 * The only callbacks a concrete Runner lifetime adapter receives. The
 * adapter supplies inbound frames and local lifecycle events; it cannot start
 * a Task or cancel a different boundary directly.
 */
export type RunnerMainLifecycleHandlers = Readonly<{
  receiveCommand(value: unknown): Promise<TaskExecutionResult>;
  cancelTask(
    taskId: unknown,
    executionId?: unknown,
  ): Promise<TaskExecutionResult>;
}>;

/**
 * A concrete HTTPS/WSS + local-runtime adapter is required to run the Task
 * lifetime. The installed entrypoint must not infer one from partial
 * environment data or silently report a normal health state.
 */
export type RunnerMainLifecycleAdapter = Readonly<{
  createIngressOptions: () =>
    | RunnerTaskIngressOptions
    | PromiseLike<RunnerTaskIngressOptions>;
  run: (
    handlers: RunnerMainLifecycleHandlers,
  ) => void | PromiseLike<void>;
}>;

/**
 * Trusted host dependencies used to construct the production lifetime
 * adapter. The Task ingress owns the validation of these values; this type
 * only makes the single composition boundary explicit at the entrypoint.
 */
export type RunnerMainLifecycleAdapterOptions = Readonly<{
  transport: unknown;
  boundaryOptions: RunnerTaskIngressOptions["boundaryOptions"];
  taskInputResolver: unknown;
  /** Durable operation journal supplied by the production host. */
  operationJournal: unknown;
  heartbeatLease?: unknown;
  run: RunnerMainLifecycleAdapter["run"];
}>;

export type RunnerMainStartupReport = Readonly<{
  service: "local-runner";
  status: "DISABLED";
  taskReceipt: "DISABLED";
  releaseStatus: "RELEASE_BLOCKER";
  reason: "production-wire-unavailable";
}>;

export {
  type TaskExecutionBoundaryOptions,
  type TaskExecutionOsBoundary,
  type TaskExecutionOsBoundaryContext,
  type TaskExecutionProviderPermissionEnvelope,
  type TaskExecutionProviderPermissionCurrentReadRequest,
  type TaskExecutionProviderPermissionRevocationMonitor,
  type TaskExecutionProviderPermissionRevocationWatch,
  type TaskExecutionProviderPermissionStateInput,
  type TaskExecutionProviderPermissionStatePort,
  type TaskExecutionProviderPermissionStatePortResult,
  type TaskExecutionResult,
} from "./task-execution.js";
export {
  RunnerTaskIngress,
  type RunnerLeaseLossCheckpointInput,
  type RunnerLeaseLossCheckpointWriter,
  type RunnerTaskIngressHeartbeatOptions,
  type RunnerTaskIngressOptions,
  type RunnerTaskInputRequest,
  type RunnerTaskInputResolver,
} from "./runner-task-ingress.js";

/**
 * Production Runner composition root. The caller owns this one instance for
 * the Runner lifetime; Task, Cancel, and Lease callbacks all stay on it.
 */
export function createLocalRunnerComposition(
  options: RunnerTaskIngressOptions,
): RunnerTaskIngress {
  return createRunnerTaskIngressComposition(options);
}

export const createRunnerTaskIngress = createLocalRunnerComposition;
export const createLocalRunnerTaskIngress = createLocalRunnerComposition;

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

function hasOnlyAllowedKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
): boolean {
  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(value);
  } catch {
    return false;
  }
  return ownKeys.every(
    (key) => typeof key === "string" && keys.includes(key),
  );
}

function readOwnValue(
  value: Record<string, unknown>,
  field: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) return undefined;
    return descriptor.value;
  } catch {
    return undefined;
  }
}

const RUNNER_MAIN_LIFECYCLE_ADAPTER_OPTION_FIELDS = [
  "transport",
  "boundaryOptions",
  "taskInputResolver",
  "operationJournal",
  "heartbeatLease",
  "run",
] as const;
const RUNNER_MAIN_LIFECYCLE_ADAPTER_REQUIRED_FIELDS = [
  "transport",
  "boundaryOptions",
  "taskInputResolver",
  "operationJournal",
  "run",
] as const;

/**
 * Build the only lifecycle adapter that the Production Runner entrypoint
 * accepts. Its captured dependencies are kept together so Task, Cancel, and
 * Lease callbacks cannot accidentally select different compositions.
 */
export function createRunnerMainLifecycleAdapter(
  value: unknown,
): RunnerMainLifecycleAdapter {
  if (!isPlainRecord(value)) {
    throw new TypeError("Runner lifecycle adapter is unavailable.");
  }
  if (
    !hasOnlyAllowedKeys(value, RUNNER_MAIN_LIFECYCLE_ADAPTER_OPTION_FIELDS) ||
    !RUNNER_MAIN_LIFECYCLE_ADAPTER_REQUIRED_FIELDS.every((field) =>
      Object.prototype.hasOwnProperty.call(value, field),
    ) ||
    typeof readOwnValue(value, "run") !== "function"
  ) {
    throw new TypeError("Runner lifecycle adapter is unavailable.");
  }

  const transport = readOwnValue(value, "transport");
  const boundaryOptionsValue = readOwnValue(value, "boundaryOptions");
  const boundaryOptions: RunnerTaskIngressOptions["boundaryOptions"] =
    isPlainRecord(boundaryOptionsValue) ? boundaryOptionsValue : Object.freeze({});
  const taskInputResolver = readOwnValue(value, "taskInputResolver");
  const operationJournal = readOwnValue(value, "operationJournal");
  const heartbeatLease = readOwnValue(value, "heartbeatLease");
  const run = readOwnValue(value, "run");
  if (typeof run !== "function") {
    throw new TypeError("Runner lifecycle adapter is unavailable.");
  }

  const ingressOptions: RunnerTaskIngressOptions = Object.freeze({
    transport,
    boundaryOptions,
    taskInputResolver,
    operationJournal,
    ...(heartbeatLease === undefined ? {} : { heartbeatLease }),
  });
  return Object.freeze({
    createIngressOptions: () => ingressOptions,
    run: (handlers) => run(handlers),
  });
}

export function createRunnerMainStartupReport(): RunnerMainStartupReport {
  return Object.freeze({
    service: "local-runner" as const,
    status: "DISABLED" as const,
    taskReceipt: "DISABLED" as const,
    releaseStatus: "RELEASE_BLOCKER" as const,
    reason: "production-wire-unavailable" as const,
  });
}

/**
 * The Runner's authenticated Task ingress dispatches both AI CLI and
 * Repository command work to its one owned execution boundary.
 */
export function executeLocalRunnerTask(
  ingress: RunnerTaskIngress,
  message: unknown,
): Promise<TaskExecutionResult> {
  return ingress.receiveCommand(message);
}

/** Route local lifecycle cancellation through the same composed boundary. */
export function cancelLocalRunnerTask(
  ingress: RunnerTaskIngress,
  taskId: unknown,
  executionId?: unknown,
): Promise<TaskExecutionResult> {
  return ingress.cancelTask(taskId, executionId);
}

function isRunnerMainLifecycleAdapter(
  value: unknown,
): value is RunnerMainLifecycleAdapter {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "createIngressOptions") === "function" &&
      typeof Reflect.get(value, "run") === "function"
    );
  } catch {
    return false;
  }
}

async function runRunnerLifecycle(
  adapter: RunnerMainLifecycleAdapter,
): Promise<void> {
  const ingress = createLocalRunnerComposition(
    await adapter.createIngressOptions(),
  );
  try {
    await ingress.connect();
    const handlers: RunnerMainLifecycleHandlers = Object.freeze({
      receiveCommand: (value) => ingress.receiveCommand(value),
      cancelTask: (taskId, executionId) =>
        ingress.cancelTask(taskId, executionId),
    });
    await adapter.run(handlers);
  } finally {
    await ingress.dispose();
  }
}

/**
 * Start a configured Production Runner lifetime. This is the explicit
 * entrypoint used by LaunchAgent/host bootstrap code; the health/CLI shell is
 * intentionally not part of this path.
 */
export async function runRunnerProductionEntrypoint(
  value: RunnerMainLifecycleAdapter | RunnerMainLifecycleAdapterOptions,
): Promise<void> {
  const adapter = isRunnerMainLifecycleAdapter(value)
    ? value
    : createRunnerMainLifecycleAdapter(value);
  await runRunnerLifecycle(adapter);
}

/**
 * No concrete production host wire is available in this repository. Direct
 * startup therefore emits an explicit safe status and exits without creating
 * a transport, receiving a Task, or claiming normal health.
 */
async function runRunnerUnavailableProductionEntrypoint(): Promise<void> {
  process.stderr.write(`${JSON.stringify(createRunnerMainStartupReport())}\n`);
  process.exitCode = 1;
}

async function runRunnerShell(): Promise<void> {
  const unavailableOperations: RunnerCliOperations = Object.freeze({
    async register() {
      throw new Error("Runner registration endpoint is not connected.");
    },
    async status() {
      throw new Error("Runner status endpoint is not connected.");
    },
    async unregister() {
      throw new Error("Runner unregister endpoint is not connected.");
    },
  });

  const exitCode = await runRunnerCli(process.argv.slice(2), unavailableOperations, {
    stdout: (message) => process.stdout.write(message),
    stderr: (message) => process.stderr.write(message),
  });
  process.exitCode = exitCode;
}

/**
 * Own the production Runner lifetime when a concrete host adapter is
 * available. The composition is constructed exactly once here; authenticated
 * receive, local Cancel, and the Lease-loss callback installed by the
 * composition all target that same ingress instance.
 *
 * Without an adapter this is the direct Production startup path. It fails
 * closed until the host supplies the concrete transport and local boundary
 * dependencies required by the lifecycle adapter.
 */
export async function runRunnerMain(
  lifecycleAdapter?:
    | RunnerMainLifecycleAdapter
    | RunnerMainLifecycleAdapterOptions,
): Promise<void> {
  if (lifecycleAdapter !== undefined) {
    await runRunnerProductionEntrypoint(lifecycleAdapter);
    return;
  }

  await runRunnerUnavailableProductionEntrypoint();
}

if (
  process.argv[1] !== undefined &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const startup = process.argv.length > 2
    ? runRunnerShell()
    : runRunnerMain();
  void startup.catch((error: unknown) => {
    process.stderr.write(`${toSafeConfigurationMessage(error)}\n`);
    process.exitCode = 1;
  });
}
