import { dirname, isAbsolute, posix, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";

export const COORDINATOR_ID = "coordinator" as const;
export const WORKER_IDS = Object.freeze(["worker-1", "worker-2", "worker-3"] as const);
export const AGENT_IDS = Object.freeze([COORDINATOR_ID, ...WORKER_IDS] as const);
export const TASK_MODES = Object.freeze(["explore", "implement", "review", "verify"] as const);
export const ENVIRONMENT_PROFILES = Object.freeze(["none", "local-test-db"] as const);
export const ATTEMPT_PHASES = Object.freeze(["ASSIGNED", "RUNNING", "REVIEW", "CLOSED"] as const);
export const EXECUTION_REPOSITORY_KEYS = Object.freeze([
  "spec",
  "control-plane",
  "web",
  "runner",
  "protocol",
] as const);
export type ExecutionRepositoryKey = (typeof EXECUTION_REPOSITORY_KEYS)[number];

export type AgentId = (typeof AGENT_IDS)[number];
export type WorkerId = (typeof WORKER_IDS)[number];
export type TaskMode = (typeof TASK_MODES)[number];
export type EnvironmentProfile = (typeof ENVIRONMENT_PROFILES)[number];
export type AttemptPhase = (typeof ATTEMPT_PHASES)[number];
export type ReportResult = "completed" | "partial" | "blocked" | "exec_error";

const REPORT_RESULTS = new Set<ReportResult>(["completed", "partial", "blocked", "exec_error"]);

export interface TaskDefinition {
  [key: string]: unknown;
  id: string;
  mode: TaskMode;
  goal: string;
  acceptance_criteria: string[];
  dependencies: string[];
  validation: string[];
  context: string[];
  constraints: string[];
  read_scope: string[];
  write_scope: string[];
  environment_profile: EnvironmentProfile;
  execution_target?: TaskExecutionTarget;
}

export interface TaskExecutionTarget {
  repository_root: string;
  worktree: string;
  branch: string;
  expected_head: string;
  allowed_dirty_paths: string[];
  preexisting_dirty_paths?: string[];
}

export interface CoordinationReport {
  [key: string]: unknown;
  ticket_id: string;
  worker_id: WorkerId;
  result: ReportResult;
  summary: string;
  changed_paths: string[];
  validation: unknown[];
  findings: unknown[];
  followup_requests: unknown[];
  summary_ref: string;
}

export interface WorkerState {
  id: WorkerId;
  status: "IDLE" | "BUSY";
  active_ticket: string | null;
}

export interface AttemptRecord {
  ticket_id: string;
  ticket_path: string;
  phase: AttemptPhase;
  assigned_worker: WorkerId | null;
  attempt: number;
  outcome: ReportResult | null;
  last_report: string | null;
  feedback: string | null;
  environment_profile: EnvironmentProfile;
  repository_key?: ExecutionRepositoryKey;
  target_write_scope?: string[];
  execution_target?: TaskExecutionTarget;
  routing?: unknown;
  created_at: string;
  updated_at: string;
}

export interface CoordinationState {
  version: 2;
  coordinator: { id: typeof COORDINATOR_ID };
  workers: Record<WorkerId, WorkerState>;
  attempts: Record<string, AttemptRecord>;
  created_at: string;
  updated_at: string;
  [key: string]: unknown;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function requireArray(value: unknown, message: string): unknown[] {
  assert(Array.isArray(value), message);
  return value;
}

function requireNonEmptyStringArray(
  value: unknown,
  arrayMessage: string,
  itemMessage: string,
): string[] {
  const values = requireArray(value, arrayMessage);
  assert(values.every(isNonEmptyString), itemMessage);
  return values as string[];
}

function isWorkerId(value: unknown): value is WorkerId {
  return typeof value === "string" && (WORKER_IDS as readonly string[]).includes(value);
}

function isAgentId(value: unknown): value is AgentId {
  return typeof value === "string" && (AGENT_IDS as readonly string[]).includes(value);
}

function isAttemptPhase(value: unknown): value is AttemptPhase {
  return typeof value === "string" && (ATTEMPT_PHASES as readonly string[]).includes(value);
}

export function normalizeEnvironmentProfile(value: unknown): EnvironmentProfile {
  if (value === undefined) return "none";
  assert(
    typeof value === "string",
    `environment_profile must be one of: ${ENVIRONMENT_PROFILES.join(", ")}`,
  );
  const normalized = value.trim();
  assert(
    (ENVIRONMENT_PROFILES as readonly string[]).includes(normalized),
    `environment_profile must be one of: ${ENVIRONMENT_PROFILES.join(", ")}`,
  );
  return normalized as EnvironmentProfile;
}

export function validateExecutionTarget(value: unknown): TaskExecutionTarget {
  assert(isRecord(value), "execution_target must be an object");
  assert(isNonEmptyString(value.repository_root), "execution_target.repository_root is required");
  assert(isNonEmptyString(value.worktree), "execution_target.worktree is required");
  assert(
    isNonEmptyString(value.branch) && !value.branch.trim().startsWith("-"),
    "execution_target.branch is invalid",
  );
  assert(
    typeof value.expected_head === "string" && /^[0-9a-f]{40}$/u.test(value.expected_head),
    "execution_target.expected_head must be a complete commit SHA",
  );
  return {
    repository_root: value.repository_root.trim(),
    worktree: value.worktree.trim(),
    branch: value.branch.trim(),
    expected_head: value.expected_head,
    allowed_dirty_paths: normalizeScopeList(value.allowed_dirty_paths ?? []),
    preexisting_dirty_paths: normalizeScopeList(value.preexisting_dirty_paths ?? []),
  };
}

export function normalizeRepositoryPath(value: unknown): string {
  assert(typeof value === "string" && value.trim() !== "", "path must be a non-empty string");
  const trimmed = value.trim().replaceAll("\\", "/");
  assert(!isAbsolute(trimmed) && !trimmed.startsWith("/"), `absolute path is not allowed: ${value}`);
  assert(!trimmed.split("/").includes(".."), `parent traversal is not allowed: ${value}`);
  let normalized = posix.normalize(trimmed).replace(/^\.\//, "");
  if (normalized.endsWith("/**")) normalized = normalized.slice(0, -3);
  normalized = normalized.replace(/\/$/, "");
  assert(normalized !== "." && normalized !== "", `repository path is too broad: ${value}`);
  return normalized;
}

export function normalizeScopeList(values: unknown): string[] {
  assert(Array.isArray(values), "scope must be an array");
  return [...new Set(values.map(normalizeRepositoryPath))].sort();
}

export function scopeContains(scope: unknown, path: unknown): boolean {
  const normalizedScope = normalizeRepositoryPath(scope);
  const normalizedPath = normalizeRepositoryPath(path);
  return normalizedPath === normalizedScope || normalizedPath.startsWith(`${normalizedScope}/`);
}

export function scopesOverlap(leftScopes: unknown, rightScopes: unknown): boolean {
  const left = normalizeScopeList(leftScopes);
  const right = normalizeScopeList(rightScopes);
  return left.some((a) => right.some((b) => scopeContains(a, b) || scopeContains(b, a)));
}

export function validateTaskDefinition(task: unknown): TaskDefinition {
  assert(isRecord(task), "task must be an object");
  assert(/^[A-Za-z0-9][A-Za-z0-9._-]{2,80}$/.test(String(task.id ?? "")), "task.id is invalid");
  assert(
    typeof task.mode === "string" && (TASK_MODES as readonly string[]).includes(task.mode),
    `task.mode must be one of: ${TASK_MODES.join(", ")}`,
  );
  assert(typeof task.goal === "string" && task.goal.trim() !== "", "task.goal is required");
  const acceptanceCriteria = requireNonEmptyStringArray(
    task.acceptance_criteria,
    "task.acceptance_criteria is required",
    "acceptance criteria must be non-empty strings",
  );
  assert(acceptanceCriteria.length > 0, "task.acceptance_criteria is required");
  const dependencies = requireNonEmptyStringArray(
    task.dependencies ?? [],
    "task.dependencies must be an array",
    "dependencies must be non-empty strings",
  );
  const validation = requireNonEmptyStringArray(
    task.validation ?? [],
    "task.validation must be an array",
    "validation entries must be non-empty strings",
  );
  const context = requireArray(task.context ?? [], "task.context must be an array");
  const constraints = requireArray(task.constraints ?? [], "task.constraints must be an array");
  const writeScope = normalizeScopeList(task.write_scope ?? []);
  const readScope = normalizeScopeList(task.read_scope ?? []);
  const mode = task.mode as TaskMode;
  const environmentProfile = normalizeEnvironmentProfile(task.environment_profile);
  const executionTarget = task.execution_target === undefined ? undefined : validateExecutionTarget(task.execution_target);
  if (executionTarget) {
    assert(
      executionTarget.allowed_dirty_paths.every((path) =>
        writeScope.some((scope) => scopeContains(scope, path)),
      ),
      "execution_target.allowed_dirty_paths must be within write_scope",
    );
  }
  if (mode === "implement") assert(writeScope.length > 0, "implement task requires write_scope");
  else assert(writeScope.length === 0, `${mode} task must be read-only (write_scope must be empty)`);
  return {
    ...task,
    id: task.id as string,
    mode,
    goal: task.goal.trim(),
    acceptance_criteria: acceptanceCriteria.map((item) => item.trim()),
    dependencies: [...new Set(dependencies.map((item) => item.trim()))],
    validation: validation.map((item) => item.trim()),
    context: context.map((item) => String(item).trim()).filter(Boolean),
    constraints: constraints.map((item) => String(item).trim()).filter(Boolean),
    read_scope: readScope,
    write_scope: writeScope,
    environment_profile: environmentProfile,
    ...(executionTarget ? { execution_target: executionTarget } : {}),
  };
}

export type ExecutionTargetPreflightResult = Readonly<{ declared: boolean; worktree: string }>;

function gitPreflight(worktree: string, args: readonly string[], trimOutput = true): string {
  const result = spawnSync("git", ["-C", worktree, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.error || result.status !== 0) throw new Error("execution target Git state could not be inspected");
  const output = String(result.stdout ?? "");
  return trimOutput ? output.trim() : output.replace(/\n+$/u, "");
}

function canonicalPath(value: string): string {
  try { return realpathSync(value); } catch { return resolve(value); }
}

function resolveTargetPath(value: string, repositoryRoot: string): string {
  return canonicalPath(isAbsolute(value) ? value : resolve(repositoryRoot, value));
}

function parseGitStatusPaths(status: string): string[] {
  const paths: string[] = [];
  for (const line of status.split("\n").filter(Boolean)) {
    if (line.length < 4) continue;
    const pathText = line.slice(3);
    const renameParts = pathText.split(" -> ");
    paths.push(renameParts[renameParts.length - 1]);
    if (renameParts.length > 1) paths.push(renameParts[0]);
  }
  return paths.map((path) => normalizeRepositoryPath(path));
}

export function preflightTaskExecutionTarget(taskInput: unknown, repositoryRoot: string): ExecutionTargetPreflightResult {
  const task = validateTaskDefinition(taskInput);
  if (!task.execution_target) return Object.freeze({ declared: false, worktree: canonicalPath(repositoryRoot) });
  const target = validateExecutionTarget(task.execution_target);
  const commonGitDir = (gitRoot: string): string => {
    const common = gitPreflight(gitRoot, ["rev-parse", "--git-common-dir"]);
    return canonicalPath(isAbsolute(common) ? common : resolve(gitRoot, common));
  };
  // repositoryRoot is the specification/control repository. The execution
  // target may intentionally belong to another Git repository after the
  // physical split; validate it against its own declared repository root.
  canonicalPath(repositoryRoot);
  const declaredRoot = canonicalPath(target.repository_root);
  const worktree = resolveTargetPath(target.worktree, declaredRoot);
  const actualWorktree = canonicalPath(gitPreflight(worktree, ["rev-parse", "--show-toplevel"]));
  if (actualWorktree !== worktree) throw new Error("execution target worktree mismatch");
  const actualRepositoryRoot = dirname(commonGitDir(worktree));
  if (declaredRoot !== actualRepositoryRoot) {
    throw new Error("execution target repository root mismatch");
  }
  const actualBranch = gitPreflight(worktree, ["branch", "--show-current"]);
  const branchMatches =
    target.branch === "(detached)" ? actualBranch === "" : actualBranch === target.branch;
  if (!branchMatches) {
    throw new Error("execution target branch mismatch");
  }
  if (gitPreflight(worktree, ["rev-parse", "HEAD"]) !== target.expected_head) {
    throw new Error("execution target HEAD mismatch");
  }
  if (gitPreflight(worktree, ["ls-files", "-u"]) !== "") throw new Error("execution target has unmerged index entries");
  const dirtyPaths = parseGitStatusPaths(
    gitPreflight(worktree, ["status", "--porcelain=v1", "--untracked-files=all"], false),
  );
  if (task.mode === "implement") {
    const preexistingDirtyPaths = new Set(target.preexisting_dirty_paths ?? []);
    const unapproved = dirtyPaths.filter(
      (path) =>
        !preexistingDirtyPaths.has(path) &&
        !target.allowed_dirty_paths.some((allowed) => scopeContains(allowed, path)),
    );
    if (unapproved.length > 0) {
      throw new Error(
        `execution target has unapproved dirty paths: ${unapproved.join(", ")}; preexisting: ${[...preexistingDirtyPaths].join(", ")}; dirty: ${dirtyPaths.join(", ")}`,
      );
    }
  }
  return Object.freeze({ declared: true, worktree });
}

export function validateReport(report: unknown): CoordinationReport {
  assert(isRecord(report), "report must be an object");
  const ticketId = report.ticket_id ?? report.task_id;
  assert(typeof ticketId === "string" && ticketId.trim() !== "", "report.ticket_id is required");
  assert(isWorkerId(report.worker_id), `report.worker_id must be one of: ${WORKER_IDS.join(", ")}`);
  assert(
    typeof report.result === "string" && REPORT_RESULTS.has(report.result as ReportResult),
    "report.result must be completed, partial, blocked, or exec_error",
  );
  assert(typeof report.summary === "string" && report.summary.trim() !== "", "report.summary is required");
  const changedPaths = requireArray(report.changed_paths ?? [], "report.changed_paths must be an array");
  return {
    ...report,
    ticket_id: ticketId.trim(),
    worker_id: report.worker_id,
    result: report.result as ReportResult,
    summary: report.summary.trim(),
    changed_paths: normalizeScopeList(changedPaths),
    validation: requireArray(report.validation ?? [], "report.validation must be an array"),
    findings: requireArray(report.findings ?? [], "report.findings must be an array"),
    followup_requests: requireArray(report.followup_requests ?? [], "report.followup_requests must be an array"),
    summary_ref: typeof report.summary_ref === "string" ? report.summary_ref.trim() : "",
  };
}

export function createInitialState(now = new Date().toISOString()): CoordinationState {
  return {
    version: 2,
    coordinator: { id: COORDINATOR_ID },
    workers: Object.fromEntries(
      WORKER_IDS.map((id) => [id, { id, status: "IDLE", active_ticket: null }]),
    ) as Record<WorkerId, WorkerState>,
    attempts: {},
    created_at: now,
    updated_at: now,
  };
}

export function validateState(state: unknown): CoordinationState {
  assert(isRecord(state), "state must be an object");
  assert(state.version === 2, "unsupported coordination state version; stop agents and remove the legacy runtime state before restarting");
  assert(isRecord(state.coordinator) && state.coordinator.id === COORDINATOR_ID, "state must contain exactly one coordinator");
  assert(isRecord(state.workers), "state.workers is required");
  assert(
    JSON.stringify(Object.keys(state.workers).sort()) === JSON.stringify([...WORKER_IDS].sort()),
    "state must contain worker-1, worker-2, and worker-3 only",
  );
  const activeTickets = new Set<string>();
  for (const workerId of WORKER_IDS) {
    const worker = state.workers[workerId];
    assert(isRecord(worker), `${workerId} is invalid`);
    assert(worker.status === "IDLE" || worker.status === "BUSY", `${workerId} has invalid status`);
    if (worker.status === "IDLE") assert(worker.active_ticket === null, `${workerId} is IDLE but has active_ticket`);
    if (worker.status === "BUSY") {
      assert(typeof worker.active_ticket === "string" && worker.active_ticket, `${workerId} is BUSY without active_ticket`);
      assert(!activeTickets.has(worker.active_ticket), `ticket ${worker.active_ticket} is active on multiple workers`);
      activeTickets.add(worker.active_ticket);
    }
  }
  assert(isRecord(state.attempts), "state.attempts must be an object");
  for (const [ticketId, value] of Object.entries(state.attempts)) {
    assert(isRecord(value), `${ticketId} attempt is invalid`);
    assert(value.ticket_id === ticketId, `attempt key mismatch: ${ticketId}`);
    assert(typeof value.ticket_path === "string" && value.ticket_path, `${ticketId} ticket_path is required`);
    assert(isAttemptPhase(value.phase), `${ticketId} has invalid attempt phase`);
    assert(typeof value.attempt === "number" && value.attempt >= 1, `${ticketId} has invalid attempt number`);
    if (value.assigned_worker !== null) assert(isWorkerId(value.assigned_worker), `${ticketId} has invalid assigned_worker`);
    if (value.outcome !== null) {
      assert(typeof value.outcome === "string" && REPORT_RESULTS.has(value.outcome as ReportResult), `${ticketId} has invalid outcome`);
    }
    normalizeEnvironmentProfile(value.environment_profile);
    if (value.repository_key !== undefined) {
      assert(
        typeof value.repository_key === "string" &&
          (EXECUTION_REPOSITORY_KEYS as readonly string[]).includes(value.repository_key),
        `${ticketId} has invalid repository_key`,
      );
    }
    if (value.target_write_scope !== undefined) normalizeScopeList(value.target_write_scope);
    if (value.execution_target !== undefined) validateExecutionTarget(value.execution_target);
  }
  return state as unknown as CoordinationState;
}

export function assertChangedPathsWithinScope(taskDefinition: TaskDefinition, changedPaths: unknown): void {
  const changed = normalizeScopeList(changedPaths);
  if (taskDefinition.mode !== "implement") {
    assert(changed.length === 0, `${taskDefinition.mode} task must not report repository changes`);
    return;
  }
  for (const path of changed) {
    assert(
      taskDefinition.write_scope.some((scope) => scopeContains(scope, path)),
      `changed path is outside write_scope: ${path}`,
    );
  }
}

export function shellQuote(value: unknown): string {
  return `'${String(value).replaceAll("'", `\'"\'"\'`)}'`;
}

export function selectAgentCommand(configuredCommand: unknown, availableCommands: readonly string[] = []): string {
  const configured = String(configuredCommand ?? "").trim();
  if (configured) return configured;
  if (availableCommands.includes("codex")) return "codex";
  if (availableCommands.includes("claude")) return "claude";
  throw new Error("no Coding Agent CLI found; install codex or claude, or set AWOP_AGENT_COMMAND");
}

export function buildPaneShellCommand(root: unknown, agentId: unknown, agentCommand: unknown, runtimeRoot: unknown): string {
  assert(isAgentId(agentId), `unknown agent id: ${String(agentId)}`);
  assert(typeof root === "string" && root.trim(), "root is required");
  assert(typeof agentCommand === "string" && agentCommand.trim(), "agent command is required");
  assert(typeof runtimeRoot === "string" && runtimeRoot.trim(), "runtime root is required");
  const jevEnvironmentIsolation =
    agentId === COORDINATOR_ID
      ? " && unset TYPESAFE_API_KEY TYPESAFE_BASE_URL TYPESAFE_DEFAULT_MODEL AWOP_JEV_SHADOW AWOP_JEV_TIMEOUT_MS AWOP_JEV_CANARY AWOP_JEV_CANARY_MIN_CONFIDENCE"
      : "";
  return `cd ${shellQuote(root)} && export AWOP_AGENT_ID=${shellQuote(agentId)} && export AWOP_RUNTIME_ROOT=${shellQuote(runtimeRoot)}${jevEnvironmentIsolation} && exec ${agentCommand}`;
}

export function buildRolePrompt(agentId: unknown, runtimeRoot: unknown = "$AWOP_RUNTIME_ROOT"): string {
  assert(isAgentId(agentId), `unknown agent id: ${String(agentId)}`);
  const runtimeLabel = String(runtimeRoot ?? "").trim() || "$AWOP_RUNTIME_ROOT";
  if (agentId === COORDINATOR_ID) {
    return [
      "You are the sole development Coordinator for the AWOP specification/control repository and its four runtime repositories.",
      "Read AGENTS.md and .agents/coordination/coordinator.md now.",
      `This pane exports AWOP_RUNTIME_ROOT=${runtimeLabel}; use that Runtime Root only for worker assignment and attempt outcomes.`,
      "Formal implementation Ticket markdown is the progress source of truth. Do not create a duplicate implementation Task JSON.",
      "Promote a Ticket to READY after checking dependencies and gates, then dispatch it with npm run agents -- _dispatch <ticket.md> [none|local-test-db] [spec|control-plane|web|runner|protocol]. Omit the repository only when ownership is unambiguous.",
      "Use npm run agents -- _accept <ticket-id> only after verifying diff, acceptance criteria, and validation.",
      "Use _block only for a genuine external/prerequisite blocker; partial work and execution errors keep the Ticket IN_PROGRESS.",
      "Do not implement product changes yourself; coordinate the three Workers and perform final acceptance.",
      "Wait for the human's request after reading the rules.",
    ].join(" ");
  }
  return [
    `You are ${agentId}, one of exactly three development Workers.`,
    "Read AGENTS.md and .agents/coordination/worker.md now.",
    `This pane exports AWOP_RUNTIME_ROOT=${runtimeLabel}; the fixed Worker host watches it for assigned Ticket attempts.`,
    "Formal Ticket markdown is the source of scope, acceptance criteria, validation, and project status.",
    "Do not change Ticket status. Do not start unassigned work and do not ask other Workers for tasks.",
    "Each codex exec handles one Ticket attempt and returns a structured outcome to the host.",
  ].join(" ");
}
