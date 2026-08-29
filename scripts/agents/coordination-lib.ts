import { isAbsolute, posix, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";

export const COORDINATOR_ID = "coordinator" as const;
export const WORKER_IDS = Object.freeze(["worker-1", "worker-2", "worker-3"] as const);
export const AGENT_IDS = Object.freeze([COORDINATOR_ID, ...WORKER_IDS] as const);
export const TASK_MODES = Object.freeze(["explore", "implement", "review", "verify"] as const);
export const ENVIRONMENT_PROFILES = Object.freeze(["none", "local-test-db"] as const);
export const TASK_STATES = Object.freeze([
  "READY",
  "ASSIGNED",
  "IN_PROGRESS",
  "REPORTED",
  "CHANGES_REQUESTED",
  "BLOCKED",
  "ACCEPTED",
  "CANCELED",
] as const);

export type AgentId = (typeof AGENT_IDS)[number];
export type WorkerId = (typeof WORKER_IDS)[number];
export type TaskMode = (typeof TASK_MODES)[number];
export type EnvironmentProfile = (typeof ENVIRONMENT_PROFILES)[number];
export type TaskState = (typeof TASK_STATES)[number];
export type ReportResult = "completed" | "partial" | "blocked";

export const RESERVED_SCOPE_STATES = new Set<TaskState>([
  "ASSIGNED",
  "IN_PROGRESS",
  "REPORTED",
  "CHANGES_REQUESTED",
  "BLOCKED",
]);

const REPORT_RESULTS = new Set<ReportResult>(["completed", "partial", "blocked"]);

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
}

export interface CoordinationReport {
  [key: string]: unknown;
  task_id: string;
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
  active_task: string | null;
}

export interface TaskRecord {
  id: string;
  status: TaskState;
  definition: TaskDefinition;
  assigned_worker: WorkerId | null;
  attempt: number;
  last_report: string | null;
  review_note: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoordinationState {
  version: 1;
  coordinator: { id: typeof COORDINATOR_ID };
  workers: Record<WorkerId, WorkerState>;
  tasks: Record<string, TaskRecord>;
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

function isTaskState(value: unknown): value is TaskState {
  return typeof value === "string" && (TASK_STATES as readonly string[]).includes(value);
}

export function normalizeEnvironmentProfile(value: unknown): EnvironmentProfile {
  if (value === undefined) return "none";
  assert(
    typeof value === "string",
    `task.environment_profile must be one of: ${ENVIRONMENT_PROFILES.join(", ")}`,
  );
  const normalized = value.trim();
  assert(
    (ENVIRONMENT_PROFILES as readonly string[]).includes(normalized),
    `task.environment_profile must be one of: ${ENVIRONMENT_PROFILES.join(", ")}`,
  );
  return normalized as EnvironmentProfile;
}

function validateExecutionTarget(value: unknown): TaskExecutionTarget {
  assert(isRecord(value), "task.execution_target must be an object");
  assert(
    isNonEmptyString(value.repository_root),
    "task.execution_target.repository_root is required",
  );
  assert(
    isNonEmptyString(value.worktree),
    "task.execution_target.worktree is required",
  );
  assert(
    isNonEmptyString(value.branch) && !value.branch.trim().startsWith("-"),
    "task.execution_target.branch is invalid",
  );
  assert(
    typeof value.expected_head === "string" && /^[0-9a-f]{40}$/u.test(value.expected_head),
    "task.execution_target.expected_head must be a complete commit SHA",
  );

  return {
    ...value,
    repository_root: value.repository_root.trim(),
    worktree: value.worktree.trim(),
    branch: value.branch.trim(),
    expected_head: value.expected_head,
    allowed_dirty_paths: normalizeScopeList(value.allowed_dirty_paths ?? []),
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
  const executionTarget =
    task.execution_target === undefined
      ? undefined
      : validateExecutionTarget(task.execution_target);
  if (executionTarget) {
    assert(
      executionTarget.allowed_dirty_paths.every((path) =>
        writeScope.some((scope) => scopeContains(scope, path)),
      ),
      "task.execution_target.allowed_dirty_paths must be within write_scope",
    );
  }
  if (mode === "implement") {
    assert(writeScope.length > 0, "implement task requires write_scope");
  } else {
    assert(writeScope.length === 0, `${mode} task must be read-only (write_scope must be empty)`);
  }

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

export type ExecutionTargetPreflightResult = Readonly<{
  declared: boolean;
  worktree: string;
}>;

function gitPreflight(
  worktree: string,
  args: readonly string[],
  trimOutput = true,
): string {
  const result = spawnSync("git", ["-C", worktree, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.error || result.status !== 0) {
    throw new Error("execution target Git state could not be inspected");
  }
  const output = String(result.stdout ?? "");
  return trimOutput ? output.trim() : output.replace(/\n+$/u, "");
}

function canonicalPath(value: string): string {
  try {
    return realpathSync(value);
  } catch {
    return resolve(value);
  }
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

export function preflightTaskExecutionTarget(
  taskInput: unknown,
  repositoryRoot: string,
): ExecutionTargetPreflightResult {
  const task = validateTaskDefinition(taskInput);
  const rawTarget = task.execution_target;
  if (!isRecord(rawTarget)) {
    return Object.freeze({ declared: false, worktree: canonicalPath(repositoryRoot) });
  }

  const target = validateExecutionTarget(rawTarget);
  const hostRoot = canonicalPath(repositoryRoot);
  const declaredRoot = resolveTargetPath(target.repository_root, hostRoot);
  if (declaredRoot !== hostRoot) {
    throw new Error("execution target repository root mismatch");
  }

  const worktree = resolveTargetPath(target.worktree, hostRoot);
  const actualWorktree = canonicalPath(gitPreflight(worktree, ["rev-parse", "--show-toplevel"]));
  if (actualWorktree !== worktree) {
    throw new Error("execution target worktree mismatch");
  }
  const actualHostRoot = canonicalPath(gitPreflight(hostRoot, ["rev-parse", "--show-toplevel"]));
  if (actualHostRoot !== hostRoot) {
    throw new Error("execution target repository root mismatch");
  }

  const commonGitDir = (gitRoot: string): string => {
    const common = gitPreflight(gitRoot, ["rev-parse", "--git-common-dir"]);
    return canonicalPath(isAbsolute(common) ? common : resolve(gitRoot, common));
  };
  if (commonGitDir(worktree) !== commonGitDir(hostRoot)) {
    throw new Error("execution target repository mismatch");
  }

  const branch = gitPreflight(worktree, ["branch", "--show-current"]);
  if (branch !== target.branch) {
    throw new Error("execution target branch mismatch");
  }
  const head = gitPreflight(worktree, ["rev-parse", "HEAD"]);
  if (head !== target.expected_head) {
    throw new Error("execution target HEAD mismatch");
  }
  if (gitPreflight(worktree, ["ls-files", "-u"]) !== "") {
    throw new Error("execution target has unmerged index entries");
  }

  const dirtyPaths = parseGitStatusPaths(
    gitPreflight(worktree, ["status", "--porcelain=v1", "--untracked-files=all"], false),
  );
  if (task.mode === "implement") {
    const unapproved = dirtyPaths.filter(
      (path) => !target.allowed_dirty_paths.some((allowed) => scopeContains(allowed, path)),
    );
    if (unapproved.length > 0) {
      throw new Error("execution target has unapproved dirty paths");
    }
  }

  return Object.freeze({ declared: true, worktree });
}

export function validateReport(report: unknown): CoordinationReport {
  assert(isRecord(report), "report must be an object");
  assert(typeof report.task_id === "string" && report.task_id.trim() !== "", "report.task_id is required");
  assert(isWorkerId(report.worker_id), `report.worker_id must be one of: ${WORKER_IDS.join(", ")}`);
  assert(
    typeof report.result === "string" && REPORT_RESULTS.has(report.result as ReportResult),
    "report.result must be completed, partial, or blocked",
  );
  assert(typeof report.summary === "string" && report.summary.trim() !== "", "report.summary is required");
  const changedPaths = requireArray(report.changed_paths ?? [], "report.changed_paths must be an array");
  const validation = requireArray(report.validation ?? [], "report.validation must be an array");
  const findings = requireArray(report.findings ?? [], "report.findings must be an array");
  const followupRequests = requireArray(report.followup_requests ?? [], "report.followup_requests must be an array");

  return {
    ...report,
    task_id: report.task_id.trim(),
    worker_id: report.worker_id,
    result: report.result as ReportResult,
    summary: report.summary.trim(),
    changed_paths: normalizeScopeList(changedPaths),
    validation,
    findings,
    followup_requests: followupRequests,
    summary_ref: typeof report.summary_ref === "string" ? report.summary_ref.trim() : "",
  };
}

export function createInitialState(now = new Date().toISOString()): CoordinationState {
  return {
    version: 1,
    coordinator: { id: COORDINATOR_ID },
    workers: Object.fromEntries(
      WORKER_IDS.map((id) => [id, { id, status: "IDLE", active_task: null }]),
    ) as Record<WorkerId, WorkerState>,
    tasks: {},
    created_at: now,
    updated_at: now,
  };
}

export function validateState(state: unknown): CoordinationState {
  assert(isRecord(state), "state must be an object");
  assert(state.version === 1, "unsupported coordination state version");
  assert(
    isRecord(state.coordinator) && state.coordinator.id === COORDINATOR_ID,
    "state must contain exactly one coordinator",
  );
  assert(isRecord(state.workers), "state.workers is required");
  assert(
    JSON.stringify(Object.keys(state.workers).sort()) ===
      JSON.stringify([...WORKER_IDS].sort()),
    "state must contain worker-1, worker-2, and worker-3 only",
  );

  const activeTasks = new Set<string>();
  for (const workerId of WORKER_IDS) {
    const worker = state.workers[workerId];
    assert(isRecord(worker), `${workerId} is invalid`);
    assert(worker.status === "IDLE" || worker.status === "BUSY", `${workerId} has invalid status`);
    if (worker.status === "IDLE") assert(worker.active_task === null, `${workerId} is IDLE but has active_task`);
    if (worker.status === "BUSY") {
      assert(typeof worker.active_task === "string" && worker.active_task, `${workerId} is BUSY without active_task`);
      assert(!activeTasks.has(worker.active_task), `task ${worker.active_task} is active on multiple workers`);
      activeTasks.add(worker.active_task);
    }
  }

  const taskValues = state.tasks ?? {};
  assert(isRecord(taskValues), "state.tasks must be an object");
  for (const [taskId, taskValue] of Object.entries(taskValues)) {
    assert(isRecord(taskValue), `${taskId} is invalid`);
    assert(taskValue.id === taskId, `task key mismatch: ${taskId}`);
    assert(isTaskState(taskValue.status), `${taskId} has invalid status`);
    validateTaskDefinition(taskValue.definition);
    if (taskValue.assigned_worker !== null) {
      assert(isWorkerId(taskValue.assigned_worker), `${taskId} has invalid assigned_worker`);
    }
  }

  const reserved = Object.values(taskValues).filter((taskValue): taskValue is Record<string, unknown> => {
    return isRecord(taskValue) && RESERVED_SCOPE_STATES.has(taskValue.status as TaskState);
  });
  for (let i = 0; i < reserved.length; i += 1) {
    for (let j = i + 1; j < reserved.length; j += 1) {
      const left = validateTaskDefinition(reserved[i].definition);
      const right = validateTaskDefinition(reserved[j].definition);
      if (scopesOverlap(left.write_scope, right.write_scope)) {
        throw new Error(`write_scope conflict: ${String(reserved[i].id)} <-> ${String(reserved[j].id)}`);
      }
    }
  }

  return state as unknown as CoordinationState;
}

export function assertCanDispatch(
  state: CoordinationState,
  taskDefinition: TaskDefinition,
  workerId: WorkerId,
  currentTaskId: string | null = null,
): void {
  validateState(state);
  assert(isWorkerId(workerId), `unknown worker: ${workerId}`);
  assert(state.workers[workerId].status === "IDLE", `${workerId} already has an active task`);

  for (const dependency of taskDefinition.dependencies) {
    assert(state.tasks[dependency]?.status === "ACCEPTED", `dependency is not ACCEPTED: ${dependency}`);
  }

  for (const task of Object.values(state.tasks)) {
    if (task.id === currentTaskId || !RESERVED_SCOPE_STATES.has(task.status)) continue;
    assert(
      !scopesOverlap(taskDefinition.write_scope, task.definition.write_scope),
      `write_scope conflicts with ${task.id}`,
    );
  }
}

export function assertChangedPathsWithinScope(
  taskDefinition: TaskDefinition,
  changedPaths: unknown,
): void {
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

export function selectAgentCommand(
  configuredCommand: unknown,
  availableCommands: readonly string[] = [],
): string {
  const configured = String(configuredCommand ?? "").trim();
  if (configured) return configured;
  if (availableCommands.includes("codex")) return "codex";
  if (availableCommands.includes("claude")) return "claude";
  throw new Error("no Coding Agent CLI found; install codex or claude, or set AWOP_AGENT_COMMAND");
}

export function buildPaneShellCommand(
  root: unknown,
  agentId: unknown,
  agentCommand: unknown,
  runtimeRoot: unknown,
): string {
  assert(isAgentId(agentId), `unknown agent id: ${String(agentId)}`);
  assert(typeof root === "string" && root.trim(), "root is required");
  assert(typeof agentCommand === "string" && agentCommand.trim(), "agent command is required");
  assert(typeof runtimeRoot === "string" && runtimeRoot.trim(), "runtime root is required");
  return `cd ${shellQuote(root)} && export AWOP_AGENT_ID=${shellQuote(agentId)} && export AWOP_RUNTIME_ROOT=${shellQuote(runtimeRoot)} && exec ${agentCommand}`;
}

function runtimeSubpath(runtimeRoot: unknown, suffix: string): string {
  const normalizedRoot = String(runtimeRoot ?? "").trim().replace(/[\\/]+$/, "") || "$AWOP_RUNTIME_ROOT";
  return `${normalizedRoot}/${suffix}`;
}

export function buildRolePrompt(agentId: unknown, runtimeRoot: unknown = "$AWOP_RUNTIME_ROOT"): string {
  assert(isAgentId(agentId), `unknown agent id: ${String(agentId)}`);
  const runtimeLabel = String(runtimeRoot ?? "").trim() || "$AWOP_RUNTIME_ROOT";
  const taskPath = runtimeSubpath(runtimeLabel, "tasks/<task-id>.json");
  const inboxPath = runtimeSubpath(runtimeLabel, "inbox");
  if (agentId === COORDINATOR_ID) {
    return [
      "You are the sole development Coordinator for this repository.",
      "Read AGENTS.md and .agents/coordination/coordinator.md now.",
      `This pane exports AWOP_RUNTIME_ROOT=${runtimeLabel}; use that Runtime Root for coordination state.`,
      "The human will give requests only in this pane. Do not ask the human to run coordination commands or create task/report JSON.",
      "Decompose work into at most three concurrent tasks and use the internal coordination commands yourself:",
      "npm run agents -- _dispatch <worker-id> <task.json>",
      "npm run agents -- _accept <task-id>",
      "npm run agents -- _request-changes <task-id> <note>",
      "npm run agents -- _cancel <task-id> <note>.",
      `Create task JSON under ${inboxPath} from the template. Use non-overlapping write_scope values.`,
      "Do not implement product changes yourself; inspect results, coordinate workers, and perform final acceptance.",
      "When worker reports arrive, verify the actual diff, acceptance criteria, and validation before accepting or requesting changes.",
      "Wait for the human's request after reading the rules.",
    ].join(" ");
  }
  return [
    `You are ${agentId}, one of exactly three development Workers.`,
    "Read AGENTS.md and .agents/coordination/worker.md now.",
    `This pane exports AWOP_RUNTIME_ROOT=${runtimeLabel}; use that Runtime Root for coordination state.`,
    "Do not start unassigned work and do not ask other Workers for tasks.",
    `When the Coordinator notifies you of an assignment, inspect npm run agents -- status and ${taskPath}.`,
    `If its status is ASSIGNED, run npm run agents -- _begin ${agentId}. If it is already IN_PROGRESS after a restart, recover from the repository state and continue without calling _begin again.`,
    "Perform only the assigned mode/scope. Do not git add/commit/push unless the task explicitly requires it.",
    `When done or blocked, create a report JSON under ${inboxPath} using the report template and run npm run agents -- _report ${agentId} <report.json>.`,
    "Then wait for the next Coordinator notification.",
  ].join(" ");
}
