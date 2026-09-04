import { runRunnerCli, type RunnerCliOperations } from "./cli.js";
import { createLocalRunnerHealth } from "./health.js";
import { toSafeConfigurationMessage } from "@/src/shared/runtime-configuration.js";
import { pathToFileURL } from "node:url";
import {
  type TaskExecutionBoundary,
  type TaskExecutionInput,
  type TaskExecutionResult,
} from "./task-execution.js";

export {
  createTaskExecutionBoundary,
  createTaskExecutionBoundary as createLocalRunnerTaskExecutor,
  TaskExecutionBoundary,
  type TaskExecutionBoundaryOptions,
  type TaskExecutionInput,
  type TaskExecutionOsBoundary,
  type TaskExecutionOsBoundaryContext,
  type TaskExecutionResult,
} from "./task-execution.js";

/**
 * The Runner's Task ingress calls this single entrypoint for both AI CLI and
 * Repository command work. The boundary owns every child-process start.
 */
export function executeLocalRunnerTask(
  boundary: TaskExecutionBoundary,
  input: TaskExecutionInput,
): Promise<TaskExecutionResult> {
  return boundary.execute(input);
}

/** Route cancellation through the same composed process-group boundary. */
export function cancelLocalRunnerTask(
  boundary: TaskExecutionBoundary,
  taskId: unknown,
): Promise<TaskExecutionResult> {
  return boundary.cancelTask(taskId);
}

function runRunnerMain(): void {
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
    runRunnerCli(process.argv.slice(2), unavailableOperations, {
      stdout: (message) => process.stdout.write(message),
      stderr: (message) => process.stderr.write(message),
    }).then((exitCode) => {
      process.exitCode = exitCode;
    });
  }
}

if (
  process.argv[1] !== undefined &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  runRunnerMain();
}
