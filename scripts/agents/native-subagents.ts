#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  COORDINATOR_ID,
  WORKER_IDS,
  type CoordinationReport,
  type CoordinationState,
  type TaskRecord,
  type WorkerId,
  validateReport,
  validateState,
} from "./coordination-lib.js";
import {
  WORKER_MODEL,
  readRiskRouting,
  routeTaskByRisk,
  type ReasoningEffort,
} from "./risk-routing.js";
import {
  buildWorkerResultSchema,
  executeTaskAttempt,
  parseWorkerExecResult,
} from "./worker-host.js";

export const NATIVE_FORK_TURNS = "none" as const;
export const NATIVE_MAX_WORKERS = 3 as const;
export const NATIVE_MAX_CONCURRENT_THREADS = NATIVE_MAX_WORKERS + 1;

export interface NativeSubagentPreparation {
  worker_id: WorkerId;
  task_id: string;
  task_name: string;
  model: typeof WORKER_MODEL;
  reasoning_effort: ReasoningEffort;
  fork_turns: typeof NATIVE_FORK_TURNS;
  task_path: string;
  result_schema_path: string;
  result_path: string;
  message: string;
}

export function resolveRepositoryRoot(
  startDir = dirname(fileURLToPath(import.meta.url)),
): string {
  let candidate = resolve(startDir);
  while (true) {
    if (existsSync(join(candidate, "package.json")) && existsSync(join(candidate, "scripts", "agents"))) {
      return candidate;
    }
    const parent = dirname(candidate);
    if (parent === candidate) throw new Error("repository root could not be resolved");
    candidate = parent;
  }
}

const root = resolveRepositoryRoot();
const coordinationScript = fileURLToPath(new URL("./coordination.js", import.meta.url));

export function resolveRuntimeRoot(configured = process.env.AWOP_RUNTIME_ROOT): string {
  const value = String(configured ?? "").trim();
  if (!value) return join(root, "implementation-tasks/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(root, value);
}

function requireCoordinator(): void {
  if (process.env.AWOP_AGENT_ID !== COORDINATOR_ID) {
    throw new Error("native subagent control may only be run by the coordinator");
  }
}

function requireWorkerId(value: unknown): WorkerId {
  if (typeof value !== "string" || !(WORKER_IDS as readonly string[]).includes(value)) {
    throw new Error("worker must be worker-1, worker-2, or worker-3");
  }
  return value as WorkerId;
}

function loadState(runtimeRoot: string): CoordinationState {
  const statePath = join(runtimeRoot, "state.json");
  if (!existsSync(statePath)) throw new Error("coordination runtime is not initialized");
  return validateState(JSON.parse(readFileSync(statePath, "utf8")) as unknown);
}

function activeTask(state: CoordinationState, workerId: WorkerId): TaskRecord {
  const worker = state.workers[workerId];
  if (worker.status !== "BUSY" || !worker.active_task) {
    throw new Error(`${workerId} has no active Task`);
  }
  const task = state.tasks[worker.active_task];
  if (!task) throw new Error(`active Task is missing: ${worker.active_task}`);
  if (task.assigned_worker !== workerId) {
    throw new Error(`${task.id} is not assigned to ${workerId}`);
  }
  return task;
}

function workerEnvironment(
  runtimeRoot: string,
  workerId: WorkerId,
  env: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  return {
    ...env,
    AWOP_AGENT_ID: workerId,
    AWOP_RUNTIME_ROOT: runtimeRoot,
  };
}

function beginAssignedTask(workerId: WorkerId, runtimeRoot: string): void {
  const result = spawnSync(process.execPath, [coordinationScript, "_begin", workerId], {
    cwd: root,
    env: workerEnvironment(runtimeRoot, workerId),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `failed to begin native Task on ${workerId}: ${String(result.stderr || result.stdout || "unknown error").trim()}`,
    );
  }
}

function taskReasoningEffort(task: TaskRecord, workerId: WorkerId): ReasoningEffort {
  const routing = readRiskRouting(task.definition);
  if (routing !== null) {
    if (routing.worker_id !== workerId) {
      throw new Error(`routing worker ${routing.worker_id} does not match ${workerId}`);
    }
    return routing.reasoning_effort;
  }
  return routeTaskByRisk(task.definition).reasoningEffort;
}

function nativeAttemptDirectory(runtimeRoot: string, workerId: WorkerId, task: TaskRecord): string {
  return join(
    runtimeRoot,
    "native-subagents",
    workerId,
    task.id,
    `attempt-${String(task.attempt).padStart(2, "0")}`,
  );
}

function nativeTaskName(task: TaskRecord, workerId: WorkerId): string {
  const normalizedTask = task.id.toLowerCase().replace(/[^a-z0-9_]+/gu, "_").replace(/^_+|_+$/gu, "");
  return `awop_${normalizedTask || "task"}_${task.attempt}_${workerId.replaceAll("-", "_")}`;
}

export function buildNativeSubagentMessage(
  task: TaskRecord,
  workerId: WorkerId,
  taskPath: string,
  resultSchemaPath: string,
  resultPath: string,
): string {
  return [
    `You are the ephemeral Native Subagent executing logical ${workerId} for AWOP Task ${task.id}, attempt ${task.attempt}.`,
    "Your parent context was intentionally not forked. Use only the explicit Task record and repository sources as authority.",
    "Read AGENTS.md and .agents/coordination/worker.md before making decisions or changes.",
    `Read the assigned Task record at ${taskPath}.`,
    `Read the required result JSON schema at ${resultSchemaPath}.`,
    task.definition.mode === "implement"
      ? "Repository changes are allowed only inside the Task write_scope."
      : "This Task is read-only. Do not modify repository files.",
    "Do not expand scope, do not run AWOP lifecycle commands, and do not spawn another Subagent.",
    "Perform the assigned goal, acceptance criteria, constraints, and validation against the current shared working tree.",
    `Before ending, write exactly one JSON result matching the schema to ${resultPath}.`,
    "The result must report actual changed_paths and validation. Use partial or blocked instead of claiming completion when work is incomplete.",
    "After writing the result file, return a concise final message to the parent and stop.",
  ].join(" ");
}

export function prepareNativeSubagent(
  workerInput: unknown,
  runtimeRoot = resolveRuntimeRoot(),
): NativeSubagentPreparation {
  requireCoordinator();
  const workerId = requireWorkerId(workerInput);
  let state = loadState(runtimeRoot);
  let task = activeTask(state, workerId);

  if (task.status === "ASSIGNED") {
    beginAssignedTask(workerId, runtimeRoot);
    state = loadState(runtimeRoot);
    task = activeTask(state, workerId);
  } else if (task.status !== "IN_PROGRESS") {
    throw new Error(`${task.id} cannot prepare a Native Subagent from ${task.status}`);
  }

  const directory = nativeAttemptDirectory(runtimeRoot, workerId, task);
  const schemaPath = join(directory, "result-schema.json");
  const resultPath = join(directory, "native-result.json");
  const metadataPath = join(directory, "attempt.json");
  const taskPath = join(runtimeRoot, "tasks", `${task.id}.json`);
  const reasoningEffort = taskReasoningEffort(task, workerId);
  mkdirSync(directory, { recursive: true });
  rmSync(resultPath, { force: true });
  writeFileSync(schemaPath, `${JSON.stringify(buildWorkerResultSchema(), null, 2)}\n`, "utf8");

  const preparation: NativeSubagentPreparation = {
    worker_id: workerId,
    task_id: task.id,
    task_name: nativeTaskName(task, workerId),
    model: WORKER_MODEL,
    reasoning_effort: reasoningEffort,
    fork_turns: NATIVE_FORK_TURNS,
    task_path: taskPath,
    result_schema_path: schemaPath,
    result_path: resultPath,
    message: buildNativeSubagentMessage(task, workerId, taskPath, schemaPath, resultPath),
  };
  writeFileSync(
    metadataPath,
    `${JSON.stringify(
      {
        version: 1,
        worker_id: preparation.worker_id,
        task_id: preparation.task_id,
        task_name: preparation.task_name,
        model: preparation.model,
        reasoning_effort: preparation.reasoning_effort,
        fork_turns: preparation.fork_turns,
        task_path: preparation.task_path,
        result_schema_path: preparation.result_schema_path,
        result_path: preparation.result_path,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  return Object.freeze(preparation);
}

function submitReport(
  report: CoordinationReport,
  reportPath: string,
  runtimeRoot: string,
  workerId: WorkerId,
): void {
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  const result = spawnSync(
    process.execPath,
    [coordinationScript, "_report", workerId, reportPath],
    {
      cwd: root,
      env: workerEnvironment(runtimeRoot, workerId),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `failed to submit Native Subagent report: ${String(result.stderr || result.stdout || "unknown error").trim()}`,
    );
  }
  if (result.stdout) process.stdout.write(result.stdout);
}

export function submitNativeSubagentResult(
  workerInput: unknown,
  runtimeRoot = resolveRuntimeRoot(),
): CoordinationReport {
  requireCoordinator();
  const workerId = requireWorkerId(workerInput);
  const state = loadState(runtimeRoot);
  const task = activeTask(state, workerId);
  if (task.status !== "IN_PROGRESS") {
    throw new Error(`${task.id} cannot submit a Native Subagent result from ${task.status}`);
  }

  const directory = nativeAttemptDirectory(runtimeRoot, workerId, task);
  const resultPath = join(directory, "native-result.json");
  const reportPath = join(directory, "coordination-report.json");
  if (!existsSync(resultPath)) {
    throw new Error(`Native Subagent result is missing for ${task.id}; use _native-fallback ${workerId}`);
  }

  const result = parseWorkerExecResult(JSON.parse(readFileSync(resultPath, "utf8")) as unknown);
  const report = validateReport({
    task_id: task.id,
    worker_id: workerId,
    result: result.result,
    summary: result.summary,
    changed_paths: [...result.changed_paths],
    validation: result.validation.map((item) => ({ ...item })),
    findings: [...result.findings],
    followup_requests: [...result.followup_requests],
    summary_ref: result.summary_ref,
  });
  submitReport(report, reportPath, runtimeRoot, workerId);
  return report;
}

export function fallbackNativeSubagent(
  workerInput: unknown,
  runtimeRoot = resolveRuntimeRoot(),
): number {
  requireCoordinator();
  const workerId = requireWorkerId(workerInput);
  const state = loadState(runtimeRoot);
  const task = activeTask(state, workerId);
  if (task.status !== "ASSIGNED" && task.status !== "IN_PROGRESS") {
    throw new Error(`${task.id} cannot fall back from ${task.status}`);
  }
  console.log(
    `falling back ${task.id}/${workerId} to codex exec from current repository state`,
  );
  return executeTaskAttempt(task, workerId, runtimeRoot, workerEnvironment(runtimeRoot, workerId));
}

function printUsage(): void {
  console.log(`Internal Native Subagent commands:\n  _native-prepare <worker-id>\n  _native-submit <worker-id>\n  _native-fallback <worker-id>`);
}

export function main(argv = process.argv.slice(2)): void {
  const [command, workerId] = argv;
  try {
    if (command === "prepare") {
      console.log(JSON.stringify(prepareNativeSubagent(workerId), null, 2));
      return;
    }
    if (command === "submit") {
      submitNativeSubagentResult(workerId);
      return;
    }
    if (command === "fallback") {
      process.exitCode = fallbackNativeSubagent(workerId);
      return;
    }
    printUsage();
    process.exitCode = 1;
  } catch (error: unknown) {
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
