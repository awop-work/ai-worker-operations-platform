#!/usr/bin/env node
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  COORDINATOR_ID,
  RESERVED_SCOPE_STATES,
  WORKER_IDS,
  type AgentId,
  type CoordinationState,
  type CoordinationReport,
  type TaskRecord,
  type TaskState,
  type WorkerId,
  assertCanDispatch,
  assertChangedPathsWithinScope,
  createInitialState,
  validateReport,
  validateState,
  validateTaskDefinition,
} from "./coordination-lib.js";
import {
  formatRiskRoute,
  materializeRiskRoute,
  readRiskRouteMetadata,
  selectWorkerForRiskStage,
} from "./risk-routing.js";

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

export function resolveRuntimeRoot(configured = process.env.AWOP_RUNTIME_ROOT): string {
  const value = String(configured ?? "").trim();
  if (!value) return join(root, ".agents/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(root, value);
}

const runtime = resolveRuntimeRoot();
const statePath = join(runtime, "state.json");
const lockPath = join(runtime, ".lock");
const tasksDir = join(runtime, "tasks");
const reportsDir = join(runtime, "reports");
const archiveDir = join(runtime, "archive");
const inboxDir = join(runtime, "inbox");
const launcherScript = fileURLToPath(new URL("./launcher.js", import.meta.url));

type RoutedTaskRecord = TaskRecord & {
  completed_worker?: WorkerId | null;
};

type AssignmentNotice = Readonly<{
  taskId: string;
  workerId: WorkerId;
  attempt: number;
}>;

function now(): string {
  return new Date().toISOString();
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function errorCode(error: unknown): string | undefined {
  if (!isRecord(error)) return undefined;
  return typeof error.code === "string" ? error.code : undefined;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function requireWorkerId(value: string): WorkerId {
  if (!(WORKER_IDS as readonly string[]).includes(value)) {
    throw new Error(`unknown worker: ${value}`);
  }
  return value as WorkerId;
}

function ensureRuntime(): void {
  for (const path of [runtime, tasksDir, reportsDir, archiveDir, inboxDir]) {
    mkdirSync(path, { recursive: true });
  }
  if (!existsSync(statePath)) atomicWriteJson(statePath, createInitialState());
}

function withLock<T>(callback: () => T): T {
  ensureRuntime();
  let fd: number | null = null;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      fd = openSync(lockPath, "wx");
      break;
    } catch (error: unknown) {
      if (errorCode(error) !== "EEXIST") throw error;
      try {
        if (Date.now() - statSync(lockPath).mtimeMs > 30_000) {
          rmSync(lockPath, { force: true });
          continue;
        }
      } catch (statError: unknown) {
        if (errorCode(statError) !== "ENOENT") throw statError;
      }
      sleepSync(50);
    }
  }
  if (fd === null) throw new Error("coordination state is locked by another process");
  try {
    return callback();
  } finally {
    closeSync(fd);
    rmSync(lockPath, { force: true });
  }
}

function atomicWriteJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(temporary, path);
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function loadState(): CoordinationState {
  ensureRuntime();
  return validateState(readJson<unknown>(statePath));
}

function saveState(state: CoordinationState): void {
  state.updated_at = now();
  validateState(state);
  atomicWriteJson(statePath, state);
}

function persistTask(task: TaskRecord): void {
  atomicWriteJson(join(tasksDir, `${task.id}.json`), task);
}

function releaseWorker(state: CoordinationState, workerId: WorkerId, taskId: string): void {
  const worker = state.workers[workerId];
  if (worker?.active_task === taskId) {
    worker.status = "IDLE";
    worker.active_task = null;
  }
}

function requireTask(state: CoordinationState, taskId: string): TaskRecord {
  const task = state.tasks[taskId];
  if (!task) throw new Error(`unknown task: ${taskId}`);
  return task;
}

function requireActor(expected: string): void {
  const actor = process.env.AWOP_AGENT_ID;
  if (actor !== expected) {
    throw new Error(
      `AWOP_AGENT_ID must be ${expected} for this command (current: ${actor ?? "unset"})`,
    );
  }
}

function notifyAgent(agentId: AgentId, message: string): boolean {
  const result = spawnSync(process.execPath, [launcherScript, "_notify", agentId, message], {
    cwd: root,
    env: process.env,
    stdio: "ignore",
  });
  return result.status === 0;
}

function notifyAssignment(notice: AssignmentNotice): void {
  notifyAgent(
    notice.workerId,
    `Coordinator assigned ${notice.taskId}. Run npm run agents -- _begin ${notice.workerId}, then read ${join(runtime, "tasks", `${notice.taskId}.json`).replaceAll("\\", "/")} and execute it according to worker.md.`,
  );
}

function notifyAssignments(notices: readonly AssignmentNotice[]): void {
  for (const notice of notices) notifyAssignment(notice);
}

function assignTaskInState(
  state: CoordinationState,
  definition: ReturnType<typeof validateTaskDefinition>,
  workerId: WorkerId,
): AssignmentNotice {
  const existing = state.tasks[definition.id];
  if (existing && !["CHANGES_REQUESTED", "BLOCKED", "READY"].includes(existing.status)) {
    throw new Error(`${definition.id} cannot be dispatched from ${existing.status}`);
  }

  assertCanDispatch(state, definition, workerId, existing?.id ?? null);
  const attempt = (existing?.attempt ?? 0) + 1;
  const timestamp = now();

  state.tasks[definition.id] = {
    id: definition.id,
    status: "ASSIGNED",
    definition,
    assigned_worker: workerId,
    attempt,
    last_report: existing?.last_report ?? null,
    review_note: null,
    archived_at: null,
    created_at: existing?.created_at ?? timestamp,
    updated_at: timestamp,
  };
  state.workers[workerId] = {
    id: workerId,
    status: "BUSY",
    active_task: definition.id,
  };
  persistTask(state.tasks[definition.id]);

  return Object.freeze({ taskId: definition.id, workerId, attempt });
}

function assignAvailableRiskStages(state: CoordinationState): AssignmentNotice[] {
  const notices: AssignmentNotice[] = [];
  const candidates = Object.values(state.tasks)
    .filter((task) => {
      const routing = readRiskRouteMetadata(task.definition);
      return (
        routing !== null &&
        task.status === "READY" &&
        task.definition.dependencies.every(
          (dependency) => state.tasks[dependency]?.status === "ACCEPTED",
        )
      );
    })
    .sort((left, right) => {
      const createdDelta = left.created_at.localeCompare(right.created_at);
      if (createdDelta !== 0) return createdDelta;
      const leftRoute = readRiskRouteMetadata(left.definition);
      const rightRoute = readRiskRouteMetadata(right.definition);
      return (leftRoute?.stage_index ?? 0) - (rightRoute?.stage_index ?? 0);
    });

  for (const candidate of candidates) {
    const workerId = selectWorkerForRiskStage(state, candidate.definition);
    if (workerId === null) continue;
    notices.push(assignTaskInState(state, candidate.definition, workerId));
  }
  return notices;
}

function commandDispatch(workerIdArg: string | undefined, definitionPath: string | undefined): void {
  requireActor(COORDINATOR_ID);
  if (!workerIdArg || !definitionPath) {
    throw new Error("usage: _dispatch <worker-1|worker-2|worker-3> <task.json>");
  }
  const workerId = requireWorkerId(workerIdArg);
  let notice: AssignmentNotice | undefined;

  withLock(() => {
    const state = loadState();
    const definition = validateTaskDefinition(readJson<unknown>(resolve(definitionPath)));
    if (definition.mode === "implement" && readRiskRouteMetadata(definition) === null) {
      console.warn("WARNING: manual _dispatch bypasses risk-based routing; prefer _route for new implementation tasks");
    }
    notice = assignTaskInState(state, definition, workerId);
    saveState(state);
    console.log(`assigned ${notice.taskId} -> ${notice.workerId} (attempt ${notice.attempt})`);
  });

  if (notice !== undefined) notifyAssignment(notice);
}

function commandRoute(definitionPath: string | undefined): void {
  requireActor(COORDINATOR_ID);
  if (!definitionPath) throw new Error("usage: _route <task.json>");

  let notice: AssignmentNotice | undefined;
  let routeDescription = "";
  withLock(() => {
    const state = loadState();
    const definition = validateTaskDefinition(readJson<unknown>(resolve(definitionPath)));
    const stages = materializeRiskRoute(definition);
    routeDescription = formatRiskRoute(stages);

    for (const stage of stages) {
      if (state.tasks[stage.id] !== undefined) {
        throw new Error(`risk route task already exists: ${stage.id}`);
      }
    }

    const firstWorker = selectWorkerForRiskStage(state, stages[0]);
    if (firstWorker === null) {
      throw new Error("no eligible IDLE worker is available for the first risk route stage");
    }
    assertCanDispatch(state, stages[0], firstWorker);

    const timestamp = now();
    for (const stage of stages) {
      state.tasks[stage.id] = {
        id: stage.id,
        status: "READY",
        definition: stage,
        assigned_worker: null,
        attempt: 0,
        last_report: null,
        review_note: null,
        archived_at: null,
        created_at: timestamp,
        updated_at: timestamp,
      };
      persistTask(state.tasks[stage.id]);
    }

    notice = assignTaskInState(state, stages[0], firstWorker);
    saveState(state);
    console.log(`${routeDescription}; assigned ${notice.taskId} -> ${notice.workerId}`);
  });

  if (notice !== undefined) notifyAssignment(notice);
}

function commandBegin(workerIdArg: string | undefined): void {
  if (!workerIdArg) throw new Error("usage: _begin <worker-id>");
  requireActor(workerIdArg);
  const workerId = requireWorkerId(workerIdArg);

  withLock(() => {
    const state = loadState();
    const taskId = state.workers[workerId].active_task;
    if (!taskId) throw new Error(`${workerId} has no assigned task`);

    const task = requireTask(state, taskId);
    if (task.status !== "ASSIGNED") {
      throw new Error(`${taskId} cannot start from ${task.status}`);
    }

    task.status = "IN_PROGRESS";
    task.updated_at = now();
    persistTask(task);
    saveState(state);
    console.log(`started ${task.id} on ${workerId}`);
  });
}

function commandReport(workerIdArg: string | undefined, reportPath: string | undefined): void {
  if (!workerIdArg || !reportPath) {
    throw new Error("usage: _report <worker-id> <report.json>");
  }
  requireActor(workerIdArg);
  const workerId = requireWorkerId(workerIdArg);

  let taskId: string | undefined;
  let resultStatus: TaskState | undefined;
  let resumedAssignments: AssignmentNotice[] = [];
  withLock(() => {
    const state = loadState();
    const report = validateReport(readJson<unknown>(resolve(reportPath)));
    if (report.worker_id !== workerId) {
      throw new Error("report.worker_id does not match command worker");
    }

    const task = requireTask(state, report.task_id);
    if (task.assigned_worker !== workerId) {
      throw new Error(`${task.id} is not assigned to ${workerId}`);
    }
    if (!["ASSIGNED", "IN_PROGRESS"].includes(task.status)) {
      throw new Error(`${task.id} cannot report from ${task.status}`);
    }

    assertChangedPathsWithinScope(task.definition, report.changed_paths);

    const submittedAt = now();
    const storedReport: CoordinationReport & { attempt: number; submitted_at: string } = {
      ...report,
      attempt: task.attempt,
      submitted_at: submittedAt,
    };
    const reportFile = join(
      reportsDir,
      task.id,
      `attempt-${String(task.attempt).padStart(2, "0")}.json`,
    );
    atomicWriteJson(reportFile, storedReport);

    task.last_report = relative(runtime, reportFile).replaceAll("\\", "/");
    task.status = report.result === "completed" ? "REPORTED" : "BLOCKED";
    task.updated_at = submittedAt;
    releaseWorker(state, workerId, task.id);
    persistTask(task);
    resumedAssignments = assignAvailableRiskStages(state);
    saveState(state);

    taskId = task.id;
    resultStatus = task.status;
    console.log(`${task.id} -> ${task.status}; ${workerId} is IDLE`);
    for (const notice of resumedAssignments) {
      console.log(`resumed risk route ${notice.taskId} -> ${notice.workerId}`);
    }
  });

  notifyAgent(
    COORDINATOR_ID,
    `${workerId} reported ${taskId} as ${resultStatus}. Inspect the stored report and actual repository diff, then accept, request changes, cancel, or dispatch follow-up work.`,
  );
  notifyAssignments(resumedAssignments);
}

function commandAccept(taskId: string | undefined): void {
  requireActor(COORDINATOR_ID);
  if (!taskId) throw new Error("usage: _accept <task-id>");

  let resumedAssignments: AssignmentNotice[] = [];
  withLock(() => {
    const state = loadState();
    const task = requireTask(state, taskId);
    if (task.status !== "REPORTED") {
      throw new Error(`${task.id} cannot be accepted from ${task.status}`);
    }

    const completedWorker = task.assigned_worker;
    task.status = "ACCEPTED";
    task.assigned_worker = null;
    task.review_note = null;
    task.updated_at = now();
    if (completedWorker !== null) {
      (task as RoutedTaskRecord).completed_worker = completedWorker;
    }
    persistTask(task);

    resumedAssignments = assignAvailableRiskStages(state);
    saveState(state);

    console.log(`accepted ${task.id}`);
    for (const notice of resumedAssignments) {
      console.log(`routed ready risk stage ${notice.taskId} -> ${notice.workerId}`);
    }
  });

  notifyAssignments(resumedAssignments);
}

function commandRequestChanges(taskId: string | undefined, note: string): void {
  requireActor(COORDINATOR_ID);
  if (!taskId || !note) {
    throw new Error("usage: _request-changes <task-id> <note>");
  }

  withLock(() => {
    const state = loadState();
    const task = requireTask(state, taskId);
    if (task.status !== "REPORTED") {
      throw new Error(`${task.id} cannot request changes from ${task.status}`);
    }

    task.status = "CHANGES_REQUESTED";
    task.assigned_worker = null;
    task.review_note = note;
    task.updated_at = now();
    persistTask(task);
    saveState(state);
    console.log(`changes requested for ${task.id}`);
  });
}

function commandCancel(taskId: string | undefined, note = ""): void {
  requireActor(COORDINATOR_ID);
  if (!taskId) throw new Error("usage: _cancel <task-id> [note]");

  let resumedAssignments: AssignmentNotice[] = [];
  withLock(() => {
    const state = loadState();
    const task = requireTask(state, taskId);
    if (["ACCEPTED", "CANCELED"].includes(task.status)) {
      throw new Error(`${task.id} is already terminal`);
    }

    if (task.assigned_worker) {
      releaseWorker(state, task.assigned_worker, task.id);
    }
    task.status = "CANCELED";
    task.assigned_worker = null;
    task.review_note = note || task.review_note;
    task.updated_at = now();
    persistTask(task);
    resumedAssignments = assignAvailableRiskStages(state);
    saveState(state);
    console.log(`canceled ${task.id}`);
    for (const notice of resumedAssignments) {
      console.log(`resumed risk route ${notice.taskId} -> ${notice.workerId}`);
    }
  });

  notifyAssignments(resumedAssignments);
}

function commandValidate(): void {
  const state = loadState();
  for (const task of Object.values(state.tasks)) {
    const persisted = join(tasksDir, `${task.id}.json`);
    if (!task.archived_at && !existsSync(persisted)) {
      throw new Error(`missing runtime task file: ${task.id}`);
    }
    if (
      RESERVED_SCOPE_STATES.has(task.status) &&
      task.definition.write_scope.length === 0 &&
      task.definition.mode === "implement"
    ) {
      throw new Error(`${task.id} reserves no write scope`);
    }
    readRiskRouteMetadata(task.definition);
  }
  console.log(`coordination state valid: ${Object.keys(state.tasks).length} tasks, 3 workers`);
}

function commandStatus(): void {
  const state = loadState();
  for (const workerId of WORKER_IDS) {
    const worker = state.workers[workerId];
    console.log(
      `  ${workerId}: ${worker.status}${worker.active_task ? ` (${worker.active_task})` : ""}`,
    );
  }

  console.log("Tasks");
  const tasks = Object.values(state.tasks).filter((task) => !task.archived_at);
  if (tasks.length === 0) console.log("  none");
  for (const task of tasks) {
    const routing = readRiskRouteMetadata(task.definition);
    const routeLabel =
      routing === null
        ? ""
        : ` risk=${routing.risk_level} stage=${routing.stage}(${routing.stage_index}/${routing.total_stages})`;
    console.log(
      `  ${task.id}: ${task.status} mode=${task.definition.mode} worker=${task.assigned_worker ?? "-"} attempt=${task.attempt}${routeLabel}`,
    );
  }
}

function commandArchive(): void {
  requireActor(COORDINATOR_ID);

  withLock(() => {
    const state = loadState();
    let archived = 0;

    for (const task of Object.values(state.tasks)) {
      if (task.archived_at || !["ACCEPTED", "CANCELED"].includes(task.status)) continue;

      const stamp = now()
        .replaceAll(":", "")
        .replaceAll("-", "")
        .replace(/\.\d{3}Z$/, "Z");
      const target = join(archiveDir, `${stamp}-${task.id}`);
      mkdirSync(target, { recursive: true });

      const taskFile = join(tasksDir, `${task.id}.json`);
      if (existsSync(taskFile)) renameSync(taskFile, join(target, "task.json"));

      const reportFolder = join(reportsDir, task.id);
      if (existsSync(reportFolder)) {
        renameSync(reportFolder, join(target, "reports"));
      }

      task.archived_at = now();
      archived += 1;
    }

    saveState(state);
    console.log(`archived ${archived} terminal task(s)`);
  });
}

function printUsage(): void {
  console.log(`Internal coordination commands:
  _route <task.json>
  _dispatch <worker-id> <task.json>
  _begin <worker-id>
  _report <worker-id> <report.json>
  _accept <task-id>
  _request-changes <task-id> <note>
  _cancel <task-id> [note]
  _validate
  _status
  _archive`);
}

export function main(argv = process.argv.slice(2)): void {
  const [command, ...args] = argv;
  try {
    switch (command) {
      case "_route":
        commandRoute(args[0]);
        break;
      case "_dispatch":
        commandDispatch(args[0], args[1]);
        break;
      case "_begin":
        commandBegin(args[0]);
        break;
      case "_report":
        commandReport(args[0], args[1]);
        break;
      case "_accept":
        commandAccept(args[0]);
        break;
      case "_request-changes":
        commandRequestChanges(args[0], args.slice(1).join(" "));
        break;
      case "_cancel":
        commandCancel(args[0], args.slice(1).join(" "));
        break;
      case "_validate":
        commandValidate();
        break;
      case "_status":
        commandStatus();
        break;
      case "_archive":
        commandArchive();
        break;
      case "help":
      case "--help":
      case "-h":
        printUsage();
        break;
      default:
        printUsage();
        process.exitCode = 1;
    }
  } catch (error: unknown) {
    console.error(`ERROR: ${errorMessage(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
