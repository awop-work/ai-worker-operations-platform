import { runRunnerCli, type RunnerCliOperations } from "./cli.js";
import { createLocalRunnerHealth } from "./health.js";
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
 * lifetime. No such adapter is present in this repository yet, so the
 * installed entrypoint remains on its existing health/CLI path until one is
 * supplied by the production host.
 */
export type RunnerMainLifecycleAdapter = Readonly<{
  createIngressOptions: () =>
    | RunnerTaskIngressOptions
    | PromiseLike<RunnerTaskIngressOptions>;
  run: (
    handlers: RunnerMainLifecycleHandlers,
  ) => void | PromiseLike<void>;
}>;

export {
  type TaskExecutionBoundaryOptions,
  type TaskExecutionOsBoundary,
  type TaskExecutionOsBoundaryContext,
  type TaskExecutionResult,
} from "./task-execution.js";
export {
  RunnerTaskIngress,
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

  if (process.argv.length <= 2) {
    try {
      const report = createLocalRunnerHealth(process.env);
      process.stdout.write(`${JSON.stringify(report)}\n`);
    } catch (error: unknown) {
      process.stderr.write(`${toSafeConfigurationMessage(error)}\n`);
      process.exitCode = 1;
    }
  } else {
    const exitCode = await runRunnerCli(process.argv.slice(2), unavailableOperations, {
      stdout: (message) => process.stdout.write(message),
      stderr: (message) => process.stderr.write(message),
    });
    process.exitCode = exitCode;
  }
}

/**
 * Own the production Runner lifetime when a concrete host adapter is
 * available. The composition is constructed exactly once here; authenticated
 * receive, local Cancel, and the Lease-loss callback installed by the
 * composition all target that same ingress instance.
 *
 * Without an adapter this preserves the existing health/CLI executable
 * behavior. Task mode must not be inferred from incomplete environment data.
 */
export async function runRunnerMain(
  lifecycleAdapter?: RunnerMainLifecycleAdapter,
): Promise<void> {
  if (lifecycleAdapter !== undefined) {
    if (!isRunnerMainLifecycleAdapter(lifecycleAdapter)) {
      throw new TypeError("Runner lifecycle adapter is unavailable.");
    }
    await runRunnerLifecycle(lifecycleAdapter);
    return;
  }

  await runRunnerShell();
}

if (
  process.argv[1] !== undefined &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  void runRunnerMain().catch((error: unknown) => {
    process.stderr.write(`${toSafeConfigurationMessage(error)}\n`);
    process.exitCode = 1;
  });
}
