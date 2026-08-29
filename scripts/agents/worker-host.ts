#!/usr/bin/env node
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  COORDINATOR_ID,
  WORKER_IDS,
  type CoordinationReport,
  type CoordinationState,
  type TaskDefinition,
  type TaskRecord,
  type WorkerId,
  type EnvironmentProfile,
  validateReport,
  validateState,
  validateTaskDefinition,
  preflightTaskExecutionTarget,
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
  outputSchemaPath: string;
  outputPath: string;
}>;

export type WorkerExecResult = Readonly<{
  result: "completed" | "partial" | "blocked";
  summary: string;
  changed_paths: readonly string[];
  validation: readonly Readonly<{ command: string; result: string }>[];
  findings: readonly string[];
  followup_requests: readonly string[];
  summary_ref: string;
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
  if (!value) return join(root, "implementation-tasks/runtime");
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isWithinDirectory(parent: string, candidate: string): boolean {
  const rel = relative(resolve(parent), resolve(candidate));
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isValidationArray(
  value: unknown,
): value is Array<{ command: string; result: string }> {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        isRecord(item) &&
        typeof item.command === "string" &&
        typeof item.result === "string",
    )
  );
}

const SAFE_ENVIRONMENT_KEYS = Object.freeze(["PATH"] as const);
export const LOCAL_TEST_DATABASE_SOURCE_KEY = "TEST_DATABASE_URL" as const;
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

type DatabaseIdentity = Readonly<{
  database: string;
  host: string;
  port: string;
}>;

function copySafeEnvironment(
  sourceEnvironment: NodeJS.ProcessEnv,
  runtimeRoot: string,
  workerId: WorkerId,
): NodeJS.ProcessEnv {
  const safeEnvironment: NodeJS.ProcessEnv = {};
  for (const key of SAFE_ENVIRONMENT_KEYS) {
    const value = sourceEnvironment[key];
    if (typeof value === "string") safeEnvironment[key] = value;
  }
  safeEnvironment.AWOP_AGENT_ID = workerId;
  safeEnvironment.AWOP_RUNTIME_ROOT = runtimeRoot;
  return safeEnvironment;
}

export function buildCoordinationEnvironment(
  runtimeRoot: string,
  workerId: WorkerId,
  sourceEnvironment: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  return copySafeEnvironment(sourceEnvironment, runtimeRoot, workerId);
}

function databaseIdentity(value: unknown): DatabaseIdentity | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") return null;
    const database = decodeURIComponent(url.pathname.slice(1));
    if (database === "" || database.includes("/")) return null;
    const host = url.hostname.toLowerCase();
    if (host === "") return null;
    return {
      database,
      host: LOOPBACK_HOSTS.has(host) ? "loopback" : host,
      port: url.port || "5432",
    };
  } catch {
    return null;
  }
}

function isDedicatedLocalTestDatabase(value: unknown): value is string {
  const identity = databaseIdentity(value);
  return identity !== null && identity.host === "loopback" && identity.database === "awop_test";
}

function sameDatabaseIdentity(
  left: DatabaseIdentity | null,
  right: DatabaseIdentity | null,
): boolean {
  return (
    left !== null &&
    right !== null &&
    left.database === right.database &&
    left.host === right.host &&
    left.port === right.port
  );
}

function resolveLocalTestDatabaseUrl(sourceEnvironment: NodeJS.ProcessEnv): string {
  const source = sourceEnvironment[LOCAL_TEST_DATABASE_SOURCE_KEY];
  if (!isDedicatedLocalTestDatabase(source)) {
    throw new Error("local-test-db source is unavailable or unsafe");
  }

  const sourceValue = source.trim();
  const development = sourceEnvironment.DATABASE_URL;
  const sourceIdentity = databaseIdentity(sourceValue);
  const developmentIdentity = databaseIdentity(development);
  if (
    (typeof development === "string" && development.trim() === sourceValue) ||
    sameDatabaseIdentity(developmentIdentity, sourceIdentity)
  ) {
    throw new Error("local-test-db source matches the development database");
  }
  return sourceValue;
}

export function buildWorkerChildEnvironment(
  taskInput: unknown,
  workerId: WorkerId,
  runtimeRoot: string,
  sourceEnvironment: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const task = validateTaskDefinition(taskInput);
  const childEnvironment = copySafeEnvironment(sourceEnvironment, runtimeRoot, workerId);
  const profile: EnvironmentProfile = task.environment_profile;
  if (profile === "local-test-db") {
    const testDatabaseUrl = resolveLocalTestDatabaseUrl(sourceEnvironment);
    childEnvironment.DATABASE_URL = testDatabaseUrl;
    childEnvironment.TEST_DATABASE_URL = testDatabaseUrl;
  }
  return childEnvironment;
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

export function buildWorkerResultSchema(): Record<string, unknown> {
  return {
    type: "object",
    additionalProperties: false,
    required: [
      "result",
      "summary",
      "changed_paths",
      "validation",
      "findings",
      "followup_requests",
      "summary_ref",
    ],
    properties: {
      result: {
        type: "string",
        enum: ["completed", "partial", "blocked"],
      },
      summary: { type: "string", minLength: 1 },
      changed_paths: {
        type: "array",
        items: { type: "string" },
      },
      validation: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["command", "result"],
          properties: {
            command: { type: "string" },
            result: { type: "string" },
          },
        },
      },
      findings: {
        type: "array",
        items: { type: "string" },
      },
      followup_requests: {
        type: "array",
        items: { type: "string" },
      },
      summary_ref: { type: "string" },
    },
  };
}

export function parseWorkerExecResult(value: unknown): WorkerExecResult {
  if (!isRecord(value)) throw new Error("worker result must be an object");
  if (!(["completed", "partial", "blocked"] as const).includes(value.result as never)) {
    throw new Error("worker result.result must be completed, partial, or blocked");
  }
  if (typeof value.summary !== "string" || !value.summary.trim()) {
    throw new Error("worker result.summary is required");
  }
  if (!isStringArray(value.changed_paths)) {
    throw new Error("worker result.changed_paths must be a string array");
  }
  if (!isValidationArray(value.validation)) {
    throw new Error("worker result.validation is invalid");
  }
  if (!isStringArray(value.findings)) {
    throw new Error("worker result.findings must be a string array");
  }
  if (!isStringArray(value.followup_requests)) {
    throw new Error("worker result.followup_requests must be a string array");
  }
  if (typeof value.summary_ref !== "string") {
    throw new Error("worker result.summary_ref must be a string");
  }

  return Object.freeze({
    result: value.result as WorkerExecResult["result"],
    summary: value.summary.trim(),
    changed_paths: Object.freeze([...value.changed_paths]),
    validation: Object.freeze(
      value.validation.map((item) => Object.freeze({ ...item })),
    ),
    findings: Object.freeze([...value.findings]),
    followup_requests: Object.freeze([...value.followup_requests]),
    summary_ref: value.summary_ref.trim(),
  });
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
    "Do not run _begin or _report. The fixed Worker host owns both lifecycle transitions and report submission.",
    "Never copy connection URLs, passwords, credentials, or secret environment values into Task JSON, Runtime state, Report, Summary, or TTY output.",
    "Your final response is machine-consumed. Return only the structured result required by the supplied output schema.",
    "Report actual changed_paths and validation. Use result=partial or result=blocked when appropriate instead of inventing success.",
    "After returning the structured result, end this Codex execution. Do not wait for another Task in this process.",
  ].join(" ");
}

function workerAttemptDirectory(
  runtimeRoot: string,
  workerId: WorkerId,
  task: TaskRecord,
): string {
  return join(
    runtimeRoot,
    "worker-host",
    workerId,
    task.id,
    `attempt-${String(task.attempt).padStart(2, "0")}`,
  );
}

export function prepareWorkerAttemptArtifacts(
  runtimeRoot: string,
  workerId: WorkerId,
  task: TaskRecord,
): Readonly<{
  directory: string;
  outputSchemaPath: string;
  outputPath: string;
  reportPath: string;
}> {
  const directory = workerAttemptDirectory(runtimeRoot, workerId, task);
  mkdirSync(directory, { recursive: true });
  const outputSchemaPath = join(directory, "result-schema.json");
  const outputPath = join(directory, "codex-result.json");
  const reportPath = join(directory, "coordination-report.json");
  writeFileSync(
    outputSchemaPath,
    `${JSON.stringify(buildWorkerResultSchema(), null, 2)}\n`,
    "utf8",
  );
  return Object.freeze({ directory, outputSchemaPath, outputPath, reportPath });
}

export function buildCodexExecInvocation(
  taskInput: TaskRecord,
  workerId: WorkerId,
  repositoryRoot = root,
  runtimeRoot = resolveRuntimeRoot(),
  env: NodeJS.ProcessEnv = process.env,
  outputSchemaPath?: string,
  outputPath?: string,
  preflightedWorktree?: string,
): CodexExecInvocation {
  const definition: TaskDefinition = validateTaskDefinition(taskInput.definition);
  const task: TaskRecord = { ...taskInput, definition };
  const executionWorktree =
    preflightedWorktree ??
    (definition.execution_target
      ? isAbsolute(definition.execution_target.worktree)
        ? definition.execution_target.worktree
        : resolve(repositoryRoot, definition.execution_target.worktree)
      : repositoryRoot);
  const reasoningEffort = resolveTaskReasoningEffort(definition, workerId);
  const taskPath = join(runtimeRoot, "tasks", `${task.id}.json`).replaceAll("\\", "/");
  const prompt = buildWorkerTaskPrompt(task, workerId, taskPath, runtimeRoot);
  const artifacts =
    outputSchemaPath && outputPath
      ? { outputSchemaPath, outputPath }
      : prepareWorkerAttemptArtifacts(runtimeRoot, workerId, task);
  const args: string[] = [
    "exec",
    "--model",
    WORKER_MODEL,
    "--sandbox",
    "workspace-write",
    "--cd",
    executionWorktree,
    "-c",
    `model_reasoning_effort=\"${reasoningEffort}\"`,
    "--output-schema",
    artifacts.outputSchemaPath,
    "--output-last-message",
    artifacts.outputPath,
  ];
  if (!isWithinDirectory(executionWorktree, runtimeRoot)) {
    args.push("--add-dir", runtimeRoot);
  }
  args.push(prompt);
  return Object.freeze({
    command: baseCodexCommand(env),
    args: Object.freeze(args),
    model: WORKER_MODEL,
    reasoningEffort,
    prompt,
    outputSchemaPath: artifacts.outputSchemaPath,
    outputPath: artifacts.outputPath,
  });
}

function preflightBlockedReport(
  task: TaskRecord,
  workerId: WorkerId,
  detail: string,
): CoordinationReport {
  return validateReport({
    task_id: task.id,
    worker_id: workerId,
    result: "blocked",
    summary: `Execution target preflight blocked this Task before Codex exec: ${detail}`,
    changed_paths: [],
    validation: [{ command: "execution target preflight", result: "blocked" }],
    findings: [
      "Codex exec was not started because the declared Repository execution target did not pass preflight.",
    ],
    followup_requests: [
      "Coordinator should inspect the declared execution target and repository state before redispatching this Task.",
    ],
    summary_ref: "",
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

function coordinationEnvironment(
  runtimeRoot: string,
  workerId: WorkerId,
  env: NodeJS.ProcessEnv,
): NodeJS.ProcessEnv {
  return buildCoordinationEnvironment(runtimeRoot, workerId, env);
}

function beginAssignedTask(
  workerId: WorkerId,
  runtimeRoot: string,
  env: NodeJS.ProcessEnv,
): void {
  const result = spawnSync(process.execPath, [coordinationScript, "_begin", workerId], {
    cwd: root,
    env: coordinationEnvironment(runtimeRoot, workerId, env),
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

function notifyCoordinator(
  message: string,
  runtimeRoot: string,
  workerId: WorkerId,
  env: NodeJS.ProcessEnv,
): void {
  const result = spawnSync(
    process.execPath,
    [launcherScript, "_notify", COORDINATOR_ID, message],
    {
      cwd: root,
      env: coordinationEnvironment(runtimeRoot, workerId, env),
      stdio: "ignore",
    },
  );
  if (result.error) console.error(`worker host notification failed: ${result.error.message}`);
}

function reportFromWorkerResult(
  task: TaskRecord,
  workerId: WorkerId,
  result: WorkerExecResult,
): CoordinationReport {
  return validateReport({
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
}

function blockedHostReport(
  task: TaskRecord,
  workerId: WorkerId,
  status: number,
  detail: string,
): CoordinationReport {
  return validateReport({
    task_id: task.id,
    worker_id: workerId,
    result: "blocked",
    summary:
      status === 0
        ? `Codex exec ended without a valid structured result: ${detail}`
        : `Codex exec exited with status ${status} before a valid structured result: ${detail}`,
    changed_paths: [],
    validation: [{ command: "codex exec", result: `exit ${status}` }],
    findings: [
      "The repository may contain unreported changes from this attempt; inspect the actual diff before redispatching.",
    ],
    followup_requests: [
      "Coordinator should inspect the worker output and repository diff before retrying this Task.",
    ],
    summary_ref: "",
  });
}

function blockedEnvironmentReport(
  task: TaskRecord,
  workerId: WorkerId,
  detail: string,
): CoordinationReport {
  return validateReport({
    task_id: task.id,
    worker_id: workerId,
    result: "blocked",
    summary: "Worker environment profile was blocked before Codex exec: " + detail,
    changed_paths: [],
    validation: [{ command: "worker environment profile", result: "blocked" }],
    findings: [
      "Codex exec was not started because the Task environment profile did not pass safety validation.",
    ],
    followup_requests: [
      "Coordinator should provide a valid environment profile and approved local-test-db source before retrying this Task.",
    ],
    summary_ref: "",
  });
}

function reportEnvironmentBlock(
  task: TaskRecord,
  workerId: WorkerId,
  runtimeRoot: string,
  env: NodeJS.ProcessEnv,
  detail: string,
): number {
  const artifacts = prepareWorkerAttemptArtifacts(runtimeRoot, workerId, task);
  submitCoordinationReport(
    blockedEnvironmentReport(task, workerId, detail),
    artifacts.reportPath,
    runtimeRoot,
    workerId,
    env,
  );
  return 1;
}

function submitCoordinationReport(
  report: CoordinationReport,
  reportPath: string,
  runtimeRoot: string,
  workerId: WorkerId,
  env: NodeJS.ProcessEnv,
): void {
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  const result = spawnSync(
    process.execPath,
    [coordinationScript, "_report", workerId, reportPath],
    {
      cwd: root,
      env: coordinationEnvironment(runtimeRoot, workerId, env),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `failed to submit report for ${report.task_id}: ${String(result.stderr || result.stdout || "unknown error").trim()}`,
    );
  }
  if (result.stdout) process.stdout.write(result.stdout);
}

export function finalizeTaskReport(
  task: TaskRecord,
  workerId: WorkerId,
  status: number,
  outputPath: string,
  reportPath: string,
  runtimeRoot: string,
  env: NodeJS.ProcessEnv = process.env,
): CoordinationReport {
  let report: CoordinationReport;
  let structuredFailure = "";

  if (status === 0) {
    try {
      if (!existsSync(outputPath)) throw new Error("output-last-message file is missing");
      const parsed: unknown = JSON.parse(readFileSync(outputPath, "utf8"));
      report = reportFromWorkerResult(task, workerId, parseWorkerExecResult(parsed));
    } catch (error: unknown) {
      structuredFailure = error instanceof Error ? error.message : String(error);
      report = blockedHostReport(task, workerId, status, structuredFailure);
    }
  } else {
    structuredFailure = "codex exec returned a non-zero status";
    report = blockedHostReport(task, workerId, status, structuredFailure);
  }

  try {
    submitCoordinationReport(report, reportPath, runtimeRoot, workerId, env);
    return report;
  } catch (error: unknown) {
    if (report.result === "blocked") throw error;
    const detail = error instanceof Error ? error.message : String(error);
    const fallback = blockedHostReport(task, workerId, status, detail);
    submitCoordinationReport(fallback, reportPath, runtimeRoot, workerId, env);
    return fallback;
  }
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
  if (task.status !== "ASSIGNED" && task.status !== "IN_PROGRESS") {
    throw new Error(`${task.id} cannot execute from ${task.status}`);
  }

  let childEnvironment: NodeJS.ProcessEnv;
  try {
    childEnvironment = buildWorkerChildEnvironment(task.definition, workerId, runtimeRoot, env);
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : "environment profile validation failed";
    return reportEnvironmentBlock(task, workerId, runtimeRoot, env, detail);
  }

  if (task.status === "ASSIGNED") beginAssignedTask(workerId, runtimeRoot, env);

  const latestState = loadState(runtimeRoot);
  const latestTask = latestState?.tasks[task.id];
  if (!latestTask) throw new Error(`task disappeared from runtime state: ${task.id}`);
  try {
    childEnvironment = buildWorkerChildEnvironment(
      latestTask.definition,
      workerId,
      runtimeRoot,
      env,
    );
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : "environment profile validation failed";
    return reportEnvironmentBlock(latestTask, workerId, runtimeRoot, env, detail);
  }

  let executionWorktree: string;
  try {
    executionWorktree = preflightTaskExecutionTarget(latestTask.definition, root).worktree;
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : "execution target preflight failed";
    const artifacts = prepareWorkerAttemptArtifacts(runtimeRoot, workerId, latestTask);
    submitCoordinationReport(
      preflightBlockedReport(latestTask, workerId, detail),
      artifacts.reportPath,
      runtimeRoot,
      workerId,
      env,
    );
    return 1;
  }

  const artifacts = prepareWorkerAttemptArtifacts(runtimeRoot, workerId, latestTask);
  const invocation = buildCodexExecInvocation(
    latestTask,
    workerId,
    root,
    runtimeRoot,
    env,
    artifacts.outputSchemaPath,
    artifacts.outputPath,
    executionWorktree,
  );
  console.log(
    `executing ${latestTask.id} attempt ${latestTask.attempt} with ${invocation.model}/${invocation.reasoningEffort}`,
  );
  const result = spawnSync(invocation.command, invocation.args, {
    cwd: root,
    env: childEnvironment,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  const status = result.status ?? 1;

  try {
    finalizeTaskReport(
      latestTask,
      workerId,
      status,
      artifacts.outputPath,
      artifacts.reportPath,
      runtimeRoot,
      env,
    );
  } catch (error: unknown) {
    const message = `${workerId} host could not submit a report for ${latestTask.id}: ${error instanceof Error ? error.message : String(error)}`;
    console.error(message);
    notifyCoordinator(message, runtimeRoot, workerId, env);
    throw error;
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
          notifyCoordinator(message, runtimeRoot, workerId, process.env);
        }
      }
    }
    sleepSync(pollDelayMs());
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
