#!/usr/bin/env node
import { existsSync, globSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import {
  COORDINATOR_ID,
  WORKER_IDS,
  type AttemptRecord,
  type CoordinationReport,
  type CoordinationState,
  type EnvironmentProfile,
  type TaskDefinition,
  type WorkerId,
  preflightTaskExecutionTarget,
  validateReport,
  validateState,
} from "./coordination-lib.js";
import {
  WORKER_MODEL_POLICY,
  selectWorkerExecution,
  readRiskRouting,
  routeTaskByRisk,
  type ReasoningEffort,
  type WorkerExecutionSelection,
} from "./risk-routing.js";
import {
  recordJevShadowCanaryDecision,
  recordJevShadowExecution,
  runJevReasoningShadow,
  selectJevReasoningCanary,
} from "./jev-shadow-routing.js";
import {
  type D3HostSafeResult,
  formatD3HostResultForWorker,
  isD3Attempt,
  runD3HostSideAttempt,
} from "./macos-d3-host-runner.js";
import { loadTicket, ticketToTaskDefinition } from "./ticket.js";

export type CodexExecInvocation = Readonly<{
  command: string;
  args: readonly string[];
  model: WorkerExecutionSelection["model"];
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
    if (existsSync(join(candidate, "package.json")) && existsSync(join(candidate, "scripts", "agents"))) return candidate;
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
  if (/\s/u.test(value)) throw new Error("AWOP_BASE_AGENT_COMMAND must not contain arguments");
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

function isValidationArray(value: unknown): value is Array<{ command: string; result: string }> {
  return Array.isArray(value) && value.every(
    (item) => isRecord(item) && typeof item.command === "string" && typeof item.result === "string",
  );
}

const SAFE_ENVIRONMENT_KEYS = Object.freeze(["PATH"] as const);
export const LOCAL_TEST_DATABASE_SOURCE_KEY = "TEST_DATABASE_URL" as const;
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

type DatabaseIdentity = Readonly<{ database: string; host: string; port: string }>;

function copySafeEnvironment(
  sourceEnvironment: NodeJS.ProcessEnv,
  runtimeRoot: string,
  workerId: WorkerId,
): NodeJS.ProcessEnv {
  const safe: NodeJS.ProcessEnv = {};
  for (const key of SAFE_ENVIRONMENT_KEYS) {
    const value = sourceEnvironment[key];
    if (typeof value === "string") safe[key] = value;
  }
  safe.AWOP_AGENT_ID = workerId;
  safe.AWOP_RUNTIME_ROOT = runtimeRoot;
  return safe;
}

export function buildCoordinationEnvironment(
  runtimeRoot: string,
  workerId: WorkerId,
  sourceEnvironment: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  return copySafeEnvironment(sourceEnvironment, runtimeRoot, workerId);
}

export function buildNotificationEnvironment(
  runtimeRoot: string,
  workerId: WorkerId,
  sourceEnvironment: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const environment = buildCoordinationEnvironment(
    runtimeRoot,
    workerId,
    sourceEnvironment,
  );
  const wezTermSocket = sourceEnvironment.WEZTERM_UNIX_SOCKET?.trim();
  if (wezTermSocket) environment.WEZTERM_UNIX_SOCKET = wezTermSocket;
  return environment;
}

function databaseIdentity(value: unknown): DatabaseIdentity | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") return null;
    const database = decodeURIComponent(url.pathname.slice(1));
    if (database === "" || database.includes("/")) return null;
    const host = url.hostname.toLowerCase();
    if (!host) return null;
    return { database, host: LOOPBACK_HOSTS.has(host) ? "loopback" : host, port: url.port || "5432" };
  } catch {
    return null;
  }
}

function sameDatabaseIdentity(left: DatabaseIdentity | null, right: DatabaseIdentity | null): boolean {
  return left !== null && right !== null && left.database === right.database && left.host === right.host && left.port === right.port;
}

function resolveLocalTestDatabaseUrl(sourceEnvironment: NodeJS.ProcessEnv): string {
  const source = sourceEnvironment[LOCAL_TEST_DATABASE_SOURCE_KEY];
  const identity = databaseIdentity(source);
  if (identity === null || identity.host !== "loopback" || identity.database !== "awop_test") {
    throw new Error("local-test-db source is unavailable or unsafe");
  }
  const development = databaseIdentity(sourceEnvironment.DATABASE_URL);
  if (sameDatabaseIdentity(development, identity)) throw new Error("local-test-db source matches the development database");
  return String(source).trim();
}

export function buildWorkerChildEnvironment(
  environmentProfile: EnvironmentProfile,
  workerId: WorkerId,
  runtimeRoot: string,
  sourceEnvironment: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const child = copySafeEnvironment(sourceEnvironment, runtimeRoot, workerId);
  if (environmentProfile === "local-test-db") {
    const url = resolveLocalTestDatabaseUrl(sourceEnvironment);
    child.DATABASE_URL = url;
    child.TEST_DATABASE_URL = url;
  }
  return child;
}

function definitionForAttempt(
  attempt: AttemptRecord,
  repositoryRoot = root,
): TaskDefinition {
  const ticketRoot = attempt.execution_target
    ? isAbsolute(attempt.execution_target.worktree)
      ? attempt.execution_target.worktree
      : resolve(repositoryRoot, attempt.execution_target.worktree)
    : repositoryRoot;
  let ticket;
  try {
    ticket = loadTicket(attempt.ticket_path, ticketRoot);
  } catch {
    ticket = loadTicket(attempt.ticket_path, repositoryRoot);
  }
  return ticketToTaskDefinition(ticket, {
    environment_profile: attempt.environment_profile,
    target_write_scope: attempt.target_write_scope,
    execution_target: attempt.execution_target,
    routing: attempt.routing,
  });
}

export function resolveAttemptReasoningEffort(
  attempt: AttemptRecord,
  workerId: WorkerId,
  repositoryRoot = root,
): ReasoningEffort {
  const definition = definitionForAttempt(attempt, repositoryRoot);
  const routing = readRiskRouting(definition);
  if (routing) {
    if (routing.worker_id !== workerId) {
      throw new Error(`Ticket routing worker ${routing.worker_id} does not match fixed host ${workerId}`);
    }
    return routing.reasoning_effort;
  }
  return routeTaskByRisk(definition).reasoningEffort;
}

export function buildWorkerResultSchema(): Record<string, unknown> {
  return {
    type: "object",
    additionalProperties: false,
    required: ["result", "summary", "changed_paths", "validation", "findings", "followup_requests", "summary_ref"],
    properties: {
      result: { type: "string", enum: ["completed", "partial", "blocked"] },
      summary: { type: "string", minLength: 1 },
      changed_paths: { type: "array", items: { type: "string" } },
      validation: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["command", "result"],
          properties: { command: { type: "string" }, result: { type: "string" } },
        },
      },
      findings: { type: "array", items: { type: "string" } },
      followup_requests: { type: "array", items: { type: "string" } },
      summary_ref: { type: "string" },
    },
  };
}

export function parseWorkerExecResult(value: unknown): WorkerExecResult {
  if (!isRecord(value)) throw new Error("worker result must be an object");
  if (!(["completed", "partial", "blocked"] as const).includes(value.result as never)) {
    throw new Error("worker result.result must be completed, partial, or blocked");
  }
  if (typeof value.summary !== "string" || !value.summary.trim()) throw new Error("worker result.summary is required");
  if (!isStringArray(value.changed_paths)) throw new Error("worker result.changed_paths must be a string array");
  if (!isValidationArray(value.validation)) throw new Error("worker result.validation is invalid");
  if (!isStringArray(value.findings)) throw new Error("worker result.findings must be a string array");
  if (!isStringArray(value.followup_requests)) throw new Error("worker result.followup_requests must be a string array");
  if (typeof value.summary_ref !== "string") throw new Error("worker result.summary_ref must be a string");
  return Object.freeze({
    result: value.result as WorkerExecResult["result"],
    summary: value.summary.trim(),
    changed_paths: Object.freeze([...value.changed_paths]),
    validation: Object.freeze(value.validation.map((item) => Object.freeze({ ...item }))),
    findings: Object.freeze([...value.findings]),
    followup_requests: Object.freeze([...value.followup_requests]),
    summary_ref: value.summary_ref.trim(),
  });
}

export function buildWorkerTicketPrompt(
  attempt: AttemptRecord,
  workerId: WorkerId,
  runtimeRoot: string,
  repositoryRoot = root,
  d3HostResult?: D3HostSafeResult,
  executionSelection?: WorkerExecutionSelection,
): string {
  const execution = executionSelection ?? selectWorkerExecution(
    resolveAttemptReasoningEffort(attempt, workerId, repositoryRoot),
  );
  const previous = attempt.last_report
    ? `Previous attempt report is ${join(runtimeRoot, attempt.last_report).replaceAll("\\", "/")}; read it before continuing.`
    : "There is no previous attempt report.";
  const feedback = attempt.feedback
    ? `Coordinator feedback from the previous attempt: ${attempt.feedback}`
    : "There is no Coordinator feedback from a previous attempt.";
  const d3Context = d3HostResult
    ? `Fixed D3 Host-side Broker result: ${formatD3HostResultForWorker(d3HostResult)}. Use only this safe result; do not access signing material, Keychain data, Bundle paths, or raw process output.`
    : undefined;
  const formalTicket = join(repositoryRoot, attempt.ticket_path);
  const workerRules = join(repositoryRoot, ".agents", "coordination", "worker.md");
  const workflowRouter = join(repositoryRoot, ".agents", "coordination", "workflows.md");
  const requirementsRoot = join(repositoryRoot, "requirements");
  const specExecution = (attempt.repository_key ?? "spec") === "spec";
  return [
    `You are ${workerId}, one of exactly three development Workers coordinated from the AWOP specification repository.`,
    `Execute formal Ticket ${attempt.ticket_id}, attempt ${attempt.attempt}, with ${execution.model}/${execution.reasoningEffort}.`,
    `Execution repository is ${attempt.repository_key ?? "spec"}; the current working directory is its writable worktree.`,
    `Read the formal Ticket at ${formalTicket} and applicable requirements under ${requirementsRoot}. ${specExecution ? "The formal Ticket and files outside its Write Scope are read-only to you." : "Those control-repository files are read-only to you."}`,
    `Read the control Worker rules at ${workerRules}, and read AGENTS.md in the execution repository when it exists.`,
    `For implementation, code changes, PR review/correction, and delivery, use the workflow router at ${workflowRouter}. Ordinary implementation includes relevant maintainability, TypeScript, and framework guidance; a separate quality-review request is not required. Resolve links from the document containing them and load only applicable workflows; central skills are not discovered from the execution repository automatically.`,
    previous,
    feedback,
    "Recover from the current execution-repository state and existing diff; do not restart completed work blindly.",
    specExecution
      ? "Do not change the formal Ticket status. Change only files inside the formal Ticket Write Scope in the specification repository."
      : "Do not change the formal Ticket status or any file in the specification repository. Runtime changes are allowed only inside the mapped target Write Scope in the execution repository.",
    "Use result=partial for unfinished but continuable work. Use result=blocked only when a concrete prerequisite outside this attempt prevents continuation.",
    "A Codex/host/structured-output failure is not a Ticket blocker; the host records that separately as exec_error.",
    "Do not run _begin, _report, or _collect. The fixed Worker host writes the report artifact and only notifies the Coordinator that it is ready.",
    "Set summary_ref to an empty string. The Coordinator materializes the durable Task Summary in the specification repository when collecting the report.",
    "Never copy connection URLs, passwords, credentials, secret environment values, or local absolute paths into results.",
    ...(d3Context ? [d3Context] : []),
    "Return only the structured result required by the supplied output schema.",
  ].join(" ");
}

function attemptDirectory(runtimeRoot: string, workerId: WorkerId, attempt: AttemptRecord): string {
  return join(runtimeRoot, "worker-host", workerId, attempt.ticket_id, `attempt-${String(attempt.attempt).padStart(2, "0")}`);
}

export function prepareAttemptArtifacts(
  runtimeRoot: string,
  workerId: WorkerId,
  attempt: AttemptRecord,
): Readonly<{ directory: string; outputSchemaPath: string; outputPath: string; reportPath: string }> {
  const directory = attemptDirectory(runtimeRoot, workerId, attempt);
  mkdirSync(directory, { recursive: true });
  const outputSchemaPath = join(directory, "result-schema.json");
  const outputPath = join(directory, "codex-result.json");
  const reportPath = join(directory, "coordination-report.json");
  writeFileSync(outputSchemaPath, `${JSON.stringify(buildWorkerResultSchema(), null, 2)}\n`, "utf8");
  return Object.freeze({ directory, outputSchemaPath, outputPath, reportPath });
}

export function buildCodexExecInvocation(
  attempt: AttemptRecord,
  workerId: WorkerId,
  repositoryRoot = root,
  runtimeRoot = resolveRuntimeRoot(),
  env: NodeJS.ProcessEnv = process.env,
  outputSchemaPath?: string,
  outputPath?: string,
  preflightedWorktree?: string,
  d3HostResult?: D3HostSafeResult,
  reasoningEffortOverride?: ReasoningEffort,
): CodexExecInvocation {
  const definition = definitionForAttempt(attempt, repositoryRoot);
  const executionWorktree = preflightedWorktree ?? (
    definition.execution_target
      ? isAbsolute(definition.execution_target.worktree)
        ? definition.execution_target.worktree
        : resolve(repositoryRoot, definition.execution_target.worktree)
      : repositoryRoot
  );
  const selectedEffort =
    reasoningEffortOverride ??
    resolveAttemptReasoningEffort(attempt, workerId, repositoryRoot);
  const execution = selectWorkerExecution(selectedEffort);
  const { model, reasoningEffort } = execution;
  const prompt = buildWorkerTicketPrompt(
    attempt,
    workerId,
    runtimeRoot,
    repositoryRoot,
    d3HostResult,
    execution,
  );
  const artifacts = outputSchemaPath && outputPath
    ? { outputSchemaPath, outputPath }
    : prepareAttemptArtifacts(runtimeRoot, workerId, attempt);
  const args: string[] = [
    "exec", "--model", model, "--sandbox", "workspace-write", "--cd", executionWorktree,
    "-c", `model_reasoning_effort=\"${reasoningEffort}\"`,
    "--output-schema", artifacts.outputSchemaPath,
    "--output-last-message", artifacts.outputPath,
  ];
  const artifactDirectory = dirname(artifacts.outputPath);
  if (!isWithinDirectory(executionWorktree, artifactDirectory)) {
    args.push("--add-dir", artifactDirectory);
  }
  args.push(prompt);
  return Object.freeze({
    command: baseCodexCommand(env),
    args: Object.freeze(args),
    model,
    reasoningEffort,
    prompt,
    outputSchemaPath: artifacts.outputSchemaPath,
    outputPath: artifacts.outputPath,
  });
}

function loadState(runtimeRoot: string): CoordinationState | null {
  const path = join(runtimeRoot, "state.json");
  if (!existsSync(path)) return null;
  try {
    return validateState(JSON.parse(readFileSync(path, "utf8")) as unknown);
  } catch {
    console.error("worker host could not read state: invalid or unavailable runtime state");
    return null;
  }
}

function coordinationEnvironment(runtimeRoot: string, workerId: WorkerId, env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return buildCoordinationEnvironment(runtimeRoot, workerId, env);
}

class HostExecutionError extends Error {
  constructor(readonly diagnostic: string) {
    super(diagnostic);
  }
}

function beginAssignedAttempt(workerId: WorkerId, runtimeRoot: string, env: NodeJS.ProcessEnv): void {
  const result = spawnSync(process.execPath, [coordinationScript, "_begin", workerId], {
    cwd: root,
    env: coordinationEnvironment(runtimeRoot, workerId, env),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error) throw new HostExecutionError("begin-spawn-failed");
  if (result.status !== 0) throw new HostExecutionError(`begin-exit-${result.status ?? "signal"}`);
  if (result.stdout) process.stdout.write(result.stdout);
}

function notifyCoordinator(
  message: string,
  runtimeRoot: string,
  workerId: WorkerId,
  env: NodeJS.ProcessEnv,
): boolean {
  const result = spawnSync(
    process.execPath,
    [launcherScript, "_notify", COORDINATOR_ID, message],
    {
      cwd: root,
      env: buildNotificationEnvironment(runtimeRoot, workerId, env),
      stdio: "ignore",
      timeout: 15_000,
    },
  );
  if (result.error) {
    console.error("worker host notification failed: transport subprocess unavailable");
    return false;
  }
  if (result.status !== 0) {
    console.error(
      `worker host notification failed with exit status ${result.status ?? "unknown"}`,
    );
    return false;
  }
  return true;
}

function reportFromWorkerResult(attempt: AttemptRecord, workerId: WorkerId, result: WorkerExecResult): CoordinationReport {
  return validateReport({
    ticket_id: attempt.ticket_id,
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

function hostErrorReport(
  attempt: AttemptRecord,
  workerId: WorkerId,
  status: number,
  detail: string,
  command = "codex exec",
): CoordinationReport {
  return validateReport({
    ticket_id: attempt.ticket_id,
    worker_id: workerId,
    result: "exec_error",
    summary: status === 0
      ? `${command} ended without a valid structured result: ${detail}`
      : `${command} failed with status ${status} before a valid structured result: ${detail}`,
    changed_paths: [],
    validation: [{ command, result: `exit ${status}; ${detail}` }],
    findings: ["Repository may contain changes from this attempt; inspect the actual diff before retrying."],
    followup_requests: ["Coordinator should inspect the diff and retry the same Ticket if appropriate."],
    summary_ref: "",
  });
}

function blockedBeforeExecReport(
  attempt: AttemptRecord,
  workerId: WorkerId,
  source: string,
  detail: string,
): CoordinationReport {
  return validateReport({
    ticket_id: attempt.ticket_id,
    worker_id: workerId,
    result: "blocked",
    summary: `${source} blocked this attempt before Codex exec: ${detail}`,
    changed_paths: [],
    validation: [{ command: source, result: "blocked" }],
    findings: ["Codex exec was not started."],
    followup_requests: ["Coordinator should decide whether this is a genuine Ticket blocker or a retryable attempt condition."],
    summary_ref: "",
  });
}

function writeJsonArtifact(value: CoordinationReport | NotificationDelivery, path: string): void {
  writeFileSync(`${path}.tmp`, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(`${path}.tmp`, path);
}

type NotificationDelivery = Readonly<{
  delivered: boolean;
  attempts: number;
  next_retry_at: number;
  diagnostic: "delivered" | "transport-unavailable";
}>;

export function notifyReportReady(
  attempt: AttemptRecord,
  report: CoordinationReport,
  reportPath: string,
  runtimeRoot: string,
  workerId: WorkerId,
  env: NodeJS.ProcessEnv,
  send: (message: string, environment: NodeJS.ProcessEnv) => boolean = (message, environment) =>
    notifyCoordinator(message, runtimeRoot, workerId, environment),
): void {
  const deliveryPath = join(dirname(reportPath), "notification.json");
  let previous: NotificationDelivery | undefined;
  if (existsSync(deliveryPath)) {
    const value: unknown = JSON.parse(readFileSync(deliveryPath, "utf8"));
    if (!isRecord(value) || typeof value.delivered !== "boolean" ||
      !Number.isInteger(value.attempts) || Number(value.attempts) < 0 ||
      typeof value.next_retry_at !== "number" || !Number.isFinite(value.next_retry_at)) {
      throw new Error("invalid notification delivery state");
    }
    previous = {
      delivered: value.delivered, attempts: Number(value.attempts), next_retry_at: value.next_retry_at,
      diagnostic: value.delivered ? "delivered" : "transport-unavailable",
    };
    if (previous.delivered || previous.attempts >= 3 || previous.next_retry_at > Date.now()) return;
  }
  const reportReference = relative(runtimeRoot, reportPath).replaceAll("\\", "/");
  // Persist before transport I/O so a failed subprocess cannot lose readiness.
  const pending: NotificationDelivery = {
    delivered: false, attempts: (previous?.attempts ?? 0) + 1,
    next_retry_at: Date.now() + 1_000, diagnostic: "transport-unavailable",
  };
  writeJsonArtifact(pending, deliveryPath);
  let delivered = false;
  try {
    delivered = send(
      `${workerId} finished ${attempt.ticket_id} outcome=${report.result}. Report ready: ${reportReference}. Inspect it, then run _collect ${attempt.ticket_id}.`,
      buildNotificationEnvironment(runtimeRoot, workerId, env),
    );
  } catch {
    console.error("worker host notification failed: transport unavailable");
  }
  writeJsonArtifact({ ...pending, delivered,
    diagnostic: delivered ? "delivered" : "transport-unavailable" }, deliveryPath);
  if (!delivered) {
    console.error(
      `worker host could not notify Coordinator for ${attempt.ticket_id}; report remains ready at ${reportReference}`,
    );
  }
}

export function retryPendingNotifications(
  runtimeRoot: string,
  workerId: WorkerId,
  env: NodeJS.ProcessEnv,
  send?: (message: string, environment: NodeJS.ProcessEnv) => boolean,
): void {
  for (const deliveryPath of globSync(join(runtimeRoot, "worker-host", workerId, "*", "attempt-*", "notification.json"))) {
    const reportPath = join(dirname(deliveryPath), "coordination-report.json");
    try {
      const report = validateReport(JSON.parse(readFileSync(reportPath, "utf8")) as unknown);
      if (report.worker_id !== workerId) continue;
      const state = loadState(runtimeRoot);
      const attempt = state?.attempts[report.ticket_id];
      if (!attempt || attempt.assigned_worker !== workerId ||
        attemptDirectory(runtimeRoot, workerId, attempt) !== dirname(reportPath) ||
        !["ASSIGNED", "RUNNING"].includes(attempt.phase)) continue;
      notifyReportReady(attempt, report, reportPath, runtimeRoot, workerId, env, send);
    } catch {
      console.error("worker host notification recovery failed: invalid delivery artifact");
    }
  }
}

function persistReportAndNotify(
  attempt: AttemptRecord,
  workerId: WorkerId,
  report: CoordinationReport,
  reportPath: string,
  runtimeRoot: string,
  env: NodeJS.ProcessEnv,
): void {
  writeJsonArtifact(report, reportPath);
  notifyReportReady(attempt, report, reportPath, runtimeRoot, workerId, env);
}

function reportFromD3HostResult(
  attempt: AttemptRecord,
  workerId: WorkerId,
  result: D3HostSafeResult,
): CoordinationReport {
  const passed = result.status === "PASS" && result.matched && result.cleanup === "PASS";
  const fixedHostPrerequisite = "D3 requires a signed Host artifact that declares and implements the fixed stdin/stdout protocol and bundles AWOPKeychainBridge; a GUI-only Host is not accepted as success.";
  return validateReport({
    ticket_id: attempt.ticket_id,
    worker_id: workerId,
    result: passed ? "completed" : "blocked",
    summary: passed
      ? "D3 Host-side operation completed with a safe matching result."
      : "D3 Host-side operation did not reach a safe PASS result; no Keychain result was accepted.",
    changed_paths: [],
    validation: [
      { command: "D3 Host-side Broker", result: formatD3HostResultForWorker(result) },
    ],
    findings: passed
      ? ["Only the fixed D3 status, reason code, match decision, and cleanup status were returned to the Worker."]
      : [
        "D3 Host-side failure was handled fail-closed without returning credentials, queries, paths, or raw logs.",
        fixedHostPrerequisite,
      ],
    followup_requests: passed
      ? []
      : [
        "Coordinator should inspect the safe D3 result and provide the approved Host-side execution context before retrying.",
        `${fixedHostPrerequisite} Changes to the external Xcode project are outside this Worker Ticket's Write Scope and must be supplied as an external prerequisite.`,
      ],
    summary_ref: "",
  });
}

export function finalizeAttemptReport(
  attempt: AttemptRecord,
  workerId: WorkerId,
  status: number,
  outputPath: string,
  reportPath: string,
): CoordinationReport {
  let report: CoordinationReport;
  if (status === 0) {
    try {
      if (!existsSync(outputPath)) throw new Error("output-last-message file is missing");
      const parsed: unknown = JSON.parse(readFileSync(outputPath, "utf8"));
      report = reportFromWorkerResult(attempt, workerId, parseWorkerExecResult(parsed));
    } catch {
      report = hostErrorReport(attempt, workerId, status, "structured result validation failed");
    }
  } else {
    report = hostErrorReport(attempt, workerId, status, "codex exec returned a non-zero status");
  }
  writeJsonArtifact(report, reportPath);
  return report;
}

async function executeTicketAttemptInternal(
  attempt: AttemptRecord,
  workerId: WorkerId,
  runtimeRoot = resolveRuntimeRoot(),
  env: NodeJS.ProcessEnv = process.env,
): Promise<number> {
  let childEnvironment: NodeJS.ProcessEnv;
  try {
    childEnvironment = buildWorkerChildEnvironment(attempt.environment_profile, workerId, runtimeRoot, env);
  } catch (error: unknown) {
    const artifacts = prepareAttemptArtifacts(runtimeRoot, workerId, attempt);
    persistReportAndNotify(
      attempt,
      workerId,
      blockedBeforeExecReport(attempt, workerId, "worker environment profile", error instanceof Error ? error.message : "validation failed"),
      artifacts.reportPath,
      runtimeRoot,
      env,
    );
    return 1;
  }

  if (attempt.phase === "ASSIGNED") beginAssignedAttempt(workerId, runtimeRoot, env);
  const latestState = loadState(runtimeRoot);
  const latest = latestState?.attempts[attempt.ticket_id];
  if (!latest) throw new Error(`Ticket attempt disappeared from runtime state: ${attempt.ticket_id}`);
  if (latest.assigned_worker !== workerId || latest.attempt !== attempt.attempt || latest.phase !== "RUNNING") {
    throw new Error("runtime attempt identity changed");
  }
  const definition = definitionForAttempt(latest, root);

  let executionWorktree: string;
  try {
    executionWorktree = preflightTaskExecutionTarget(definition, root).worktree;
  } catch (error: unknown) {
    const artifacts = prepareAttemptArtifacts(runtimeRoot, workerId, latest);
    persistReportAndNotify(
      latest,
      workerId,
      blockedBeforeExecReport(latest, workerId, "execution target preflight", error instanceof Error ? error.message : "preflight failed"),
      artifacts.reportPath,
      runtimeRoot,
      env,
    );
    return 1;
  }

  const routed = readRiskRouting(definition);
  const fallbackRoute = routed ? null : routeTaskByRisk(definition);
  const heuristic = routed
    ? {
        reasoning_effort: routed.reasoning_effort,
        reason: routed.reason,
      }
    : {
        reasoning_effort: fallbackRoute!.reasoningEffort,
        reason: fallbackRoute!.reason,
      };
  const shadow = await runJevReasoningShadow(
    {
      ticketId: latest.ticket_id,
      attempt: latest.attempt,
      task: definition,
      heuristic,
    },
    runtimeRoot,
    env,
  );
  const canary = selectJevReasoningCanary(
    {
      attempt: latest.attempt,
      task: definition,
      heuristic,
      shadow,
    },
    env,
  );
  recordJevShadowCanaryDecision(
    runtimeRoot,
    latest.ticket_id,
    latest.attempt,
    canary,
  );

  const artifacts = prepareAttemptArtifacts(runtimeRoot, workerId, latest);
  const workerStartedAt = new Date().toISOString();
  const workerStartedMs = Date.now();
  const recordExecution = (
    workerResult: CoordinationReport["result"],
    codexStarted: boolean,
    actualModel: string | null,
    actualReasoningEffort: ReasoningEffort | null,
  ): void => {
    recordJevShadowExecution(runtimeRoot, {
      ticketId: latest.ticket_id,
      attempt: latest.attempt,
      workerId,
      retryCount: latest.attempt - 1,
      workerStartedAt,
      workerFinishedAt: new Date().toISOString(),
      durationMs: Date.now() - workerStartedMs,
      workerResult,
      codexStarted,
      actualModel,
      actualReasoningEffort,
      route: {
        logical_reasoning_effort: canary.applied ? "high" : heuristic.reasoning_effort,
        route_source: canary.applied ? "jev-canary" : "heuristic",
      },
    });
  };

  const d3HostResult = isD3Attempt(latest.ticket_id)
    ? runD3HostSideAttempt({ env }, runtimeRoot)
    : undefined;
  if (d3HostResult && d3HostResult.status !== "PASS") {
    const report = reportFromD3HostResult(latest, workerId, d3HostResult);
    persistReportAndNotify(
      latest,
      workerId,
      report,
      artifacts.reportPath,
      runtimeRoot,
      env,
    );
    recordExecution(report.result, false, null, null);
    return 1;
  }
  const invocation = buildCodexExecInvocation(
    latest,
    workerId,
    root,
    runtimeRoot,
    env,
    artifacts.outputSchemaPath,
    artifacts.outputPath,
    executionWorktree,
    d3HostResult,
    canary.applied ? canary.selected_reasoning_effort ?? undefined : undefined,
  );
  console.log(`executing ${latest.ticket_id} attempt ${latest.attempt} with ${invocation.model}/${invocation.reasoningEffort}`);
  const result = spawnSync(invocation.command, invocation.args, {
    cwd: root,
    env: childEnvironment,
    stdio: "inherit",
  });
  if (result.error) {
    recordExecution("exec_error", true, invocation.model, invocation.reasoningEffort);
    throw new HostExecutionError("codex-spawn-failed");
  }
  const status = result.status ?? 1;
  const report = finalizeAttemptReport(latest, workerId, status, artifacts.outputPath, artifacts.reportPath);
  recordExecution(report.result, true, invocation.model, invocation.reasoningEffort);
  notifyReportReady(latest, report, artifacts.reportPath, runtimeRoot, workerId, env);
  return status;
}

export async function executeTicketAttempt(
  attempt: AttemptRecord,
  workerId: WorkerId,
  runtimeRoot = resolveRuntimeRoot(),
  env: NodeJS.ProcessEnv = process.env,
): Promise<number> {
  if (attempt.assigned_worker !== workerId || !["ASSIGNED", "RUNNING"].includes(attempt.phase)) {
    throw new Error("invalid Worker attempt identity or phase");
  }
  const artifacts = prepareAttemptArtifacts(runtimeRoot, workerId, attempt);
  // A recovered Host must not execute an attempt whose result is already ready.
  if (existsSync(artifacts.reportPath)) {
    const report = validateReport(JSON.parse(readFileSync(artifacts.reportPath, "utf8")) as unknown);
    if (report.ticket_id !== attempt.ticket_id || report.worker_id !== workerId) {
      throw new Error("report identity does not match attempt");
    }
    notifyReportReady(attempt, report, artifacts.reportPath, runtimeRoot, workerId, env);
    return report.result === "exec_error" ? 1 : 0;
  }
  try {
    return await executeTicketAttemptInternal(attempt, workerId, runtimeRoot, env);
  } catch (error: unknown) {
    const diagnostic = error instanceof HostExecutionError ? error.diagnostic : "host-execution-failed";
    const report = existsSync(artifacts.reportPath)
      ? validateReport(JSON.parse(readFileSync(artifacts.reportPath, "utf8")) as unknown)
      : hostErrorReport(attempt, workerId, 1, diagnostic, "worker host");
    persistReportAndNotify(attempt, workerId, report, artifacts.reportPath, runtimeRoot, env);
    return 1;
  }
}

function pollDelayMs(env: NodeJS.ProcessEnv = process.env): number {
  const value = Number(env.AWOP_WORKER_POLL_MS ?? "500");
  if (!Number.isFinite(value) || value < 50) return 500;
  return Math.min(value, 10_000);
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

export async function main(): Promise<void> {
  const workerId = requireWorkerId(process.env.AWOP_AGENT_ID);
  const runtimeRoot = resolveRuntimeRoot();
  const executedAttempts = new Set<string>();
  console.log(`${workerId} fixed host ready; formal Tickets run with ${WORKER_MODEL_POLICY} via codex exec`);
  while (true) {
    retryPendingNotifications(runtimeRoot, workerId, process.env);
    const state = loadState(runtimeRoot);
    const worker = state?.workers[workerId];
    const ticketId = worker?.active_ticket;
    const attempt = ticketId ? state?.attempts[ticketId] : undefined;
    if (
      worker?.status === "BUSY" &&
      attempt &&
      attempt.assigned_worker === workerId &&
      (attempt.phase === "ASSIGNED" || attempt.phase === "RUNNING")
    ) {
      const key = `${attempt.ticket_id}:${attempt.attempt}`;
      if (!executedAttempts.has(key)) {
        executedAttempts.add(key);
        try {
          await executeTicketAttempt(attempt, workerId, runtimeRoot);
        } catch {
          console.error(`${workerId} host could not persist ${attempt.ticket_id} report; inspect runtime storage`);
        }
      }
    }
    sleepSync(pollDelayMs());
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main();
}
