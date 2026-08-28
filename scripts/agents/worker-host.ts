#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  COORDINATOR_ID,
  WORKER_IDS,
  type CoordinationState,
  type TaskDefinition,
  type TaskRecord,
  type WorkerId,
  validateState,
  validateTaskDefinition,
} from "./coordination-lib.js";
import {
  WORKER_MODEL,
  readRiskRouting,
  routeTaskByRisk,
  type ReasoningEffort,
} from "./risk-routing.js";

export type CodexExecInvocation = Readonly<{
  command: string;
  args: readonly string[];
  model: typeof WORKER_MODEL;
  reasoningEffort: ReasoningEffort;
  prompt: string;
}>;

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
const launcherScript = fileURLToPath(new URL("./launcher.js", import.meta.url));

export function resolveRuntimeRoot(configured = process.env.AWOP_RUNTIME_ROOT): string {
  const value = String(configured ?? "").trim();
  if (!value) return join(root, ".agents/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(root, value);
}

function requireWorkerId(value: unknown): WorkerId {
  if (typeof value !== "string" || !(WORKER_IDS as readonly string[]).includes(value)) {
    throw new Error("AWOP_AGENT_ID must be worker-1, worker-2, or worker-3");
  }
  return value as WorkerId;
}

function baseCodexCommand(env: NodeJS.ProcessEnv): string {
  const value = String(env.AWOP_BASE_AGENT_COMMAND ?? "codex").trim();
  if (!value) throw new Error("AWOP_BASE_AGENT_COMMAND must not be empty");
  if (/\s/u.test(value)) {
    throw new Error("AWOP_BASE_AGENT_COMMAND must be one executable path/name without arguments");
  }
  return value;
}

function isWithinDirectory(parent: string, candidate: string): boolean {
  const rel = relative(resolve(parent), resolve(candidate));
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

export function resolveTaskReasoningEffort(
  taskInput: unknown,
  workerId: WorkerId,
): ReasoningEffort {
  const task = validateTaskDefinition(taskInput);
  const routing = readRiskRouting(task);
  if (routing !== null) {
    if (routing.worker_id !== workerId) {
      throw new Error(
        `task routing worker ${routing.worker_id} does not match fixed host ${workerId}`,
      );
    }
    return routing.reasoning_effort;
  }
  return routeTaskByRisk(task).reasoningEffort;
}

export function buildWorkerTaskPrompt(
  task: TaskRecord,
  workerId: WorkerId,
  taskPath: string,
  runtimeRoot: string,
): string {
  const effort = resolveTaskReasoningEffort(task.definition, workerId);
  return [
    `You are ${workerId}, one of exactly three development Workers for this repository.`,
    "This is one non-interactive Codex execution for exactly one assigned Task.",
    "Read AGENTS.md and .agents/coordination/worker.md before making decisions or changes.",
    `The fixed Worker host already owns the lifecycle for this attempt. The Task record is ${taskPath}.`,
    `The Task is ${task.id}, attempt ${task.attempt}, mode ${task.definition.mode}, using ${WORKER_MODEL} with reasoning effort ${effort}.`,
    `AWOP_RUNTIME_ROOT is ${runtimeRoot}.`,
    "Read the Task record and current repository state before working. If the Task is already IN_PROGRESS, recover from the current repository state rather than restarting work blindly.",
    "Perform only the assigned goal, acceptance criteria, constraints, read_scope, write_scope, and validation. Do not expand scope or delegate to another Worker/Sub-Agent.",
    task.definition.mode === "implement"
      ? "Repository changes are allowed only inside write_scope."
      : "This mode is read-only: do not modify repository files.",
    "Do not run _begin; the Worker host handles ASSIGNED -> IN_PROGRESS before this Codex execution.",
    `Before exiting, create a report JSON under ${join(runtimeRoot, "inbox").replaceAll("\\", "/")} using .agents/coordination/templates/report.json and run npm run agents -- _report ${workerId} <report.json>.`,
    "The report must describe actual changed paths and validation. If blocked or partial, report that state instead of inventing success.",
    "After the report command completes, end this Codex execution. Do not wait for another Task in this process.",
  ].join(" ");
}

export function buildCodexExecInvocation(
  taskInput: TaskRecord,
  workerId: WorkerId,
  repositoryRoot = root,
  runtimeRoot = resolveRuntimeRoot(),
  env: NodeJS.ProcessEnv = process.env,
): CodexExecInvocation {
  const definition: TaskDefinition = validateTaskDefinition(taskInput.definition);
  const task: TaskRecord = { ...taskInput, definition };
  const reasoningEffort = resolveTaskReasoningEffort(definition, workerId);
  const taskPath = join(runtimeRoot, "tasks", `${task.id}.json`).replaceAll("\\", "/");
  const prompt = buildWorkerTaskPrompt(task, workerId, taskPath, runtimeRoot);
  const args: string[] = [
    "exec",
    "--model",
    WORKER_MODEL,
    "--sandbox",
    "workspace-write",
    "--cd",
    repositoryRoot,
    "-c",
    `model_reasoning_effort=\"${reasoningEffort}\"`,
  ];
  if (!isWithinDirectory(repositoryRoot, runtimeRoot)) {
    args.push("--add-dir", runtimeRoot);
  }
  args.push(prompt);
  return Object.freeze({
    command: baseCodexCommand(env),
    args: Object.freeze(args),
    model: WORKER_MODEL,
    reasoningEffort,
    prompt,
  });
}

function loadState(runtimeRoot: string): CoordinationState | null {
  const path = join(runtimeRoot, "state.json");
  if (!existsSync(path)) return null;
  try {
    return validateState(JSON.parse(readFileSync(path, "utf8")) as unknown);
  } catch (error: unknown) {
    console.error(`worker host could not read state: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

function beginAssignedTask(workerId: WorkerId): void {
  const result = spawnSync(process.execPath, [coordinationScript, "_begin", workerId], {
    cwd: root,
    env: process.env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `failed to begin task on ${workerId}: ${String(result.stderr || result.stdout || "unknown error").trim()}`,
    );
  }
  if (result.stdout) process.stdout.write(result.stdout);
}

function notifyCoordinator(message: string): void {
  const result = spawnSync(
    process.execPath,
    [launcherScript, "_notify", COORDINATOR_ID, message],
    {
      cwd: root,
      env: process.env,
      stdio: "ignore",
    },
  );
  if (result.error) console.error(`worker host notification failed: ${result.error.message}`);
}

function taskStillActive(runtimeRoot: string, workerId: WorkerId, taskId: string): boolean {
  const state = loadState(runtimeRoot);
  const task = state?.tasks[taskId];
  return (
    state?.workers[workerId]?.active_task === taskId &&
    (task?.status === "ASSIGNED" || task?.status === "IN_PROGRESS")
  );
}

export function executeTaskAttempt(
  task: TaskRecord,
  workerId: WorkerId,
  runtimeRoot = resolveRuntimeRoot(),
  env: NodeJS.ProcessEnv = process.env,
): number {
  if (task.assigned_worker !== workerId) {
    throw new Error(`${task.id} is not assigned to ${workerId}`);
  }
  if (task.status === "ASSIGNED") beginAssignedTask(workerId);
  else if (task.status !== "IN_PROGRESS") {
    throw new Error(`${task.id} cannot execute from ${task.status}`);
  }

  const latestState = loadState(runtimeRoot);
  const latestTask = latestState?.tasks[task.id];
  if (!latestTask) throw new Error(`task disappeared from runtime state: ${task.id}`);

  const invocation = buildCodexExecInvocation(latestTask, workerId, root, runtimeRoot, env);
  console.log(
    `executing ${latestTask.id} attempt ${latestTask.attempt} with ${invocation.model}/${invocation.reasoningEffort}`,
  );
  const result = spawnSync(invocation.command, invocation.args, {
    cwd: root,
    env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  const status = result.status ?? 1;

  if (taskStillActive(runtimeRoot, workerId, latestTask.id)) {
    const reason =
      status === 0
        ? `${workerId} Codex exec ended without submitting a report for ${latestTask.id}.`
        : `${workerId} Codex exec exited with status ${status} before reporting ${latestTask.id}.`;
    console.error(reason);
    notifyCoordinator(reason);
  }
  return status;
}

function pollDelayMs(env: NodeJS.ProcessEnv = process.env): number {
  const value = Number(env.AWOP_WORKER_POLL_MS ?? "500");
  if (!Number.isFinite(value) || value < 50) return 500;
  return Math.min(value, 10_000);
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

export function main(): void {
  const workerId = requireWorkerId(process.env.AWOP_AGENT_ID);
  const runtimeRoot = resolveRuntimeRoot();
  const executedAttempts = new Set<string>();
  console.log(`${workerId} fixed host ready; Task executions use ${WORKER_MODEL} via codex exec`);

  while (true) {
    const state = loadState(runtimeRoot);
    const worker = state?.workers[workerId];
    const taskId = worker?.active_task;
    const task = taskId ? state?.tasks[taskId] : undefined;
    if (
      worker?.status === "BUSY" &&
      task &&
      task.assigned_worker === workerId &&
      (task.status === "ASSIGNED" || task.status === "IN_PROGRESS")
    ) {
      const attemptKey = `${task.id}:${task.attempt}`;
      if (!executedAttempts.has(attemptKey)) {
        executedAttempts.add(attemptKey);
        try {
          executeTaskAttempt(task, workerId, runtimeRoot);
        } catch (error: unknown) {
          const message = `${workerId} host failed ${task.id}: ${error instanceof Error ? error.message : String(error)}`;
          console.error(message);
          notifyCoordinator(message);
        }
      }
    }
    sleepSync(pollDelayMs());
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
