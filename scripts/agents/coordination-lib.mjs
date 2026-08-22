import { isAbsolute, posix } from "node:path";

export const COORDINATOR_ID = "coordinator";
export const WORKER_IDS = Object.freeze(["worker-1", "worker-2", "worker-3"]);
export const AGENT_IDS = Object.freeze([COORDINATOR_ID, ...WORKER_IDS]);
export const TASK_MODES = Object.freeze(["explore", "implement", "review", "verify"]);
export const TASK_STATES = Object.freeze([
  "READY",
  "ASSIGNED",
  "IN_PROGRESS",
  "REPORTED",
  "CHANGES_REQUESTED",
  "BLOCKED",
  "ACCEPTED",
  "CANCELED",
]);

export const RESERVED_SCOPE_STATES = new Set([
  "ASSIGNED",
  "IN_PROGRESS",
  "REPORTED",
  "CHANGES_REQUESTED",
  "BLOCKED",
]);

const REPORT_RESULTS = new Set(["completed", "partial", "blocked"]);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function normalizeRepositoryPath(value) {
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

export function normalizeScopeList(values) {
  assert(Array.isArray(values), "scope must be an array");
  return [...new Set(values.map(normalizeRepositoryPath))].sort();
}

export function scopeContains(scope, path) {
  const normalizedScope = normalizeRepositoryPath(scope);
  const normalizedPath = normalizeRepositoryPath(path);
  return normalizedPath === normalizedScope || normalizedPath.startsWith(`${normalizedScope}/`);
}

export function scopesOverlap(leftScopes, rightScopes) {
  const left = normalizeScopeList(leftScopes);
  const right = normalizeScopeList(rightScopes);
  return left.some((a) => right.some((b) => scopeContains(a, b) || scopeContains(b, a)));
}

export function validateTaskDefinition(task) {
  assert(task && typeof task === "object" && !Array.isArray(task), "task must be an object");
  assert(/^[A-Za-z0-9][A-Za-z0-9._-]{2,80}$/.test(task.id ?? ""), "task.id is invalid");
  assert(TASK_MODES.includes(task.mode), `task.mode must be one of: ${TASK_MODES.join(", ")}`);
  assert(typeof task.goal === "string" && task.goal.trim() !== "", "task.goal is required");
  assert(Array.isArray(task.acceptance_criteria) && task.acceptance_criteria.length > 0, "task.acceptance_criteria is required");
  assert(task.acceptance_criteria.every((item) => typeof item === "string" && item.trim() !== ""), "acceptance criteria must be non-empty strings");
  assert(Array.isArray(task.dependencies ?? []), "task.dependencies must be an array");
  assert((task.dependencies ?? []).every((item) => typeof item === "string" && item.trim() !== ""), "dependencies must be non-empty strings");
  assert(Array.isArray(task.validation ?? []), "task.validation must be an array");
  assert((task.validation ?? []).every((item) => typeof item === "string" && item.trim() !== ""), "validation entries must be non-empty strings");
  assert(Array.isArray(task.context ?? []), "task.context must be an array");
  assert(Array.isArray(task.constraints ?? []), "task.constraints must be an array");

  const writeScope = normalizeScopeList(task.write_scope ?? []);
  const readScope = normalizeScopeList(task.read_scope ?? []);
  if (task.mode === "implement") {
    assert(writeScope.length > 0, "implement task requires write_scope");
  } else {
    assert(writeScope.length === 0, `${task.mode} task must be read-only (write_scope must be empty)`);
  }

  return {
    ...task,
    goal: task.goal.trim(),
    acceptance_criteria: task.acceptance_criteria.map((item) => item.trim()),
    dependencies: [...new Set((task.dependencies ?? []).map((item) => item.trim()))],
    validation: (task.validation ?? []).map((item) => item.trim()),
    context: (task.context ?? []).map((item) => String(item).trim()).filter(Boolean),
    constraints: (task.constraints ?? []).map((item) => String(item).trim()).filter(Boolean),
    read_scope: readScope,
    write_scope: writeScope,
  };
}

export function validateReport(report) {
  assert(report && typeof report === "object" && !Array.isArray(report), "report must be an object");
  assert(typeof report.task_id === "string" && report.task_id.trim() !== "", "report.task_id is required");
  assert(WORKER_IDS.includes(report.worker_id), `report.worker_id must be one of: ${WORKER_IDS.join(", ")}`);
  assert(REPORT_RESULTS.has(report.result), "report.result must be completed, partial, or blocked");
  assert(typeof report.summary === "string" && report.summary.trim() !== "", "report.summary is required");
  assert(Array.isArray(report.changed_paths ?? []), "report.changed_paths must be an array");
  assert(Array.isArray(report.validation ?? []), "report.validation must be an array");
  assert(Array.isArray(report.findings ?? []), "report.findings must be an array");
  assert(Array.isArray(report.followup_requests ?? []), "report.followup_requests must be an array");

  return {
    ...report,
    task_id: report.task_id.trim(),
    summary: report.summary.trim(),
    changed_paths: normalizeScopeList(report.changed_paths ?? []),
    validation: report.validation ?? [],
    findings: report.findings ?? [],
    followup_requests: report.followup_requests ?? [],
    summary_ref: typeof report.summary_ref === "string" ? report.summary_ref.trim() : "",
  };
}

export function createInitialState(now = new Date().toISOString()) {
  return {
    version: 1,
    coordinator: { id: COORDINATOR_ID },
    workers: Object.fromEntries(WORKER_IDS.map((id) => [id, { id, status: "IDLE", active_task: null }])),
    tasks: {},
    created_at: now,
    updated_at: now,
  };
}

export function validateState(state) {
  assert(state && typeof state === "object", "state must be an object");
  assert(state.version === 1, "unsupported coordination state version");
  assert(state.coordinator?.id === COORDINATOR_ID, "state must contain exactly one coordinator");
  assert(state.workers && typeof state.workers === "object", "state.workers is required");
  assert(JSON.stringify(Object.keys(state.workers).sort()) === JSON.stringify([...WORKER_IDS].sort()), "state must contain worker-1, worker-2, and worker-3 only");

  const activeTasks = new Set();
  for (const workerId of WORKER_IDS) {
    const worker = state.workers[workerId];
    assert(["IDLE", "BUSY"].includes(worker.status), `${workerId} has invalid status`);
    if (worker.status === "IDLE") assert(worker.active_task === null, `${workerId} is IDLE but has active_task`);
    if (worker.status === "BUSY") {
      assert(typeof worker.active_task === "string" && worker.active_task, `${workerId} is BUSY without active_task`);
      assert(!activeTasks.has(worker.active_task), `task ${worker.active_task} is active on multiple workers`);
      activeTasks.add(worker.active_task);
    }
  }

  for (const [taskId, task] of Object.entries(state.tasks ?? {})) {
    assert(task.id === taskId, `task key mismatch: ${taskId}`);
    assert(TASK_STATES.includes(task.status), `${taskId} has invalid status`);
    validateTaskDefinition(task.definition);
    if (task.assigned_worker !== null) assert(WORKER_IDS.includes(task.assigned_worker), `${taskId} has invalid assigned_worker`);
  }

  const reserved = Object.values(state.tasks ?? {}).filter((task) => RESERVED_SCOPE_STATES.has(task.status));
  for (let i = 0; i < reserved.length; i += 1) {
    for (let j = i + 1; j < reserved.length; j += 1) {
      if (scopesOverlap(reserved[i].definition.write_scope, reserved[j].definition.write_scope)) {
        throw new Error(`write_scope conflict: ${reserved[i].id} <-> ${reserved[j].id}`);
      }
    }
  }

  return state;
}

export function assertCanDispatch(state, taskDefinition, workerId, currentTaskId = null) {
  validateState(state);
  assert(WORKER_IDS.includes(workerId), `unknown worker: ${workerId}`);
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

export function assertChangedPathsWithinScope(taskDefinition, changedPaths) {
  const changed = normalizeScopeList(changedPaths);
  if (taskDefinition.mode !== "implement") {
    assert(changed.length === 0, `${taskDefinition.mode} task must not report repository changes`);
    return;
  }
  for (const path of changed) {
    assert(taskDefinition.write_scope.some((scope) => scopeContains(scope, path)), `changed path is outside write_scope: ${path}`);
  }
}

export function shellQuote(value) {
  return `'${String(value).replaceAll("'", `'"'"'`)}'`;
}

export function selectAgentCommand(configuredCommand, availableCommands = []) {
  const configured = String(configuredCommand ?? "").trim();
  if (configured) return configured;
  if (availableCommands.includes("codex")) return "codex";
  if (availableCommands.includes("claude")) return "claude";
  throw new Error("no Coding Agent CLI found; install codex or claude, or set AWOP_AGENT_COMMAND");
}

export function buildPaneShellCommand(root, agentId, agentCommand, runtimeRoot) {
  assert(AGENT_IDS.includes(agentId), `unknown agent id: ${agentId}`);
  assert(typeof root === "string" && root.trim(), "root is required");
  assert(typeof agentCommand === "string" && agentCommand.trim(), "agent command is required");
  assert(typeof runtimeRoot === "string" && runtimeRoot.trim(), "runtime root is required");
  return `cd ${shellQuote(root)} && export AWOP_AGENT_ID=${shellQuote(agentId)} && export AWOP_RUNTIME_ROOT=${shellQuote(runtimeRoot)} && exec ${agentCommand}`;
}

function runtimeSubpath(runtimeRoot, suffix) {
  const normalizedRoot = String(runtimeRoot ?? "").trim().replace(/[\\/]+$/, "") || "$AWOP_RUNTIME_ROOT";
  return `${normalizedRoot}/${suffix}`;
}

export function buildRolePrompt(agentId, runtimeRoot = "$AWOP_RUNTIME_ROOT") {
  assert(AGENT_IDS.includes(agentId), `unknown agent id: ${agentId}`);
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
