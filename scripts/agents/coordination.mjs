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
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  RESERVED_SCOPE_STATES,
  WORKER_IDS,
  assertCanDispatch,
  assertChangedPathsWithinScope,
  createInitialState,
  validateReport,
  validateState,
  validateTaskDefinition,
} from "./coordination-lib.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const runtime = join(root, ".agents/runtime");
const statePath = join(runtime, "state.json");
const lockPath = join(runtime, ".lock");
const tasksDir = join(runtime, "tasks");
const reportsDir = join(runtime, "reports");
const archiveDir = join(runtime, "archive");
const inboxDir = join(runtime, "inbox");

function now() {
  return new Date().toISOString();
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function ensureRuntime() {
  for (const path of [runtime, tasksDir, reportsDir, archiveDir, inboxDir]) mkdirSync(path, { recursive: true });
  if (!existsSync(statePath)) atomicWriteJson(statePath, createInitialState());
}

function withLock(callback) {
  ensureRuntime();
  let fd = null;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      fd = openSync(lockPath, "wx");
      break;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      try {
        if (Date.now() - statSync(lockPath).mtimeMs > 30_000) {
          rmSync(lockPath, { force: true });
          continue;
        }
      } catch (statError) {
        if (statError.code !== "ENOENT") throw statError;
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

function atomicWriteJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(temporary, path);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function loadState() {
  ensureRuntime();
  return validateState(readJson(statePath));
}

function saveState(state) {
  state.updated_at = now();
  validateState(state);
  atomicWriteJson(statePath, state);
}

function releaseWorker(state, workerId, taskId) {
  const worker = state.workers[workerId];
  if (worker?.active_task === taskId) {
    worker.status = "IDLE";
    worker.active_task = null;
  }
}

function requireTask(state, taskId) {
  const task = state.tasks[taskId];
  if (!task) throw new Error(`unknown task: ${taskId}`);
  return task;
}

function requireActor(expected) {
  const actor = process.env.AWOP_AGENT_ID;
  if (actor !== expected) {
    throw new Error(`AWOP_AGENT_ID must be ${expected} for this command (current: ${actor ?? "unset"})`);
  }
}

function commandInit() {
  requireActor("coordinator");
  ensureRuntime();
  console.log(`agent coordination initialized: ${runtime}`);
}

function commandDispatch(workerId, definitionPath) {
  requireActor("coordinator");
  if (!workerId || !definitionPath) throw new Error("usage: dispatch <worker-1|worker-2|worker-3> <task.json>");
  withLock(() => {
    const state = loadState();
    const definition = validateTaskDefinition(readJson(resolve(definitionPath)));
    const existing = state.tasks[definition.id];
    if (existing && !["CHANGES_REQUESTED", "BLOCKED", "READY"].includes(existing.status)) {
      throw new Error(`${definition.id} cannot be dispatched from ${existing.status}`);
    }
    assertCanDispatch(state, definition, workerId, existing?.id ?? null);

    const attempt = (existing?.attempt ?? 0) + 1;
    state.tasks[definition.id] = {
      id: definition.id,
      status: "ASSIGNED",
      definition,
      assigned_worker: workerId,
      attempt,
      last_report: existing?.last_report ?? null,
      review_note: null,
      archived_at: null,
      created_at: existing?.created_at ?? now(),
      updated_at: now(),
    };
    state.workers[workerId] = { id: workerId, status: "BUSY", active_task: definition.id };
    atomicWriteJson(join(tasksDir, `${definition.id}.json`), state.tasks[definition.id]);
    saveState(state);
    console.log(`assigned ${definition.id} -> ${workerId} (attempt ${attempt})`);
  });
}

function commandStart(workerId) {
  if (!workerId) throw new Error("usage: start <worker-id>");
  requireActor(workerId);
  withLock(() => {
    const state = loadState();
    if (!WORKER_IDS.includes(workerId)) throw new Error(`unknown worker: ${workerId}`);
    const taskId = state.workers[workerId].active_task;
    if (!taskId) throw new Error(`${workerId} has no assigned task`);
    const task = requireTask(state, taskId);
    if (task.status !== "ASSIGNED") throw new Error(`${taskId} cannot start from ${task.status}`);
    task.status = "IN_PROGRESS";
    task.updated_at = now();
    atomicWriteJson(join(tasksDir, `${task.id}.json`), task);
    saveState(state);
    console.log(`started ${task.id} on ${workerId}`);
  });
}

function commandReport(workerId, reportPath) {
  if (!workerId || !reportPath) throw new Error("usage: report <worker-id> <report.json>");
  requireActor(workerId);
  withLock(() => {
    const state = loadState();
    const report = validateReport(readJson(resolve(reportPath)));
    if (report.worker_id !== workerId) throw new Error("report.worker_id does not match command worker");
    const task = requireTask(state, report.task_id);
    if (task.assigned_worker !== workerId) throw new Error(`${task.id} is not assigned to ${workerId}`);
    if (!["ASSIGNED", "IN_PROGRESS"].includes(task.status)) throw new Error(`${task.id} cannot report from ${task.status}`);
    assertChangedPathsWithinScope(task.definition, report.changed_paths);

    const submittedAt = now();
    const storedReport = { ...report, attempt: task.attempt, submitted_at: submittedAt };
    const reportFile = join(reportsDir, task.id, `attempt-${String(task.attempt).padStart(2, "0")}.json`);
    atomicWriteJson(reportFile, storedReport);
    task.last_report = reportFile.slice(root.length + 1).replaceAll("\\", "/");
    task.status = report.result === "completed" ? "REPORTED" : "BLOCKED";
    task.updated_at = submittedAt;
    releaseWorker(state, workerId, task.id);
    atomicWriteJson(join(tasksDir, `${task.id}.json`), task);
    saveState(state);
    console.log(`${task.id} -> ${task.status}; ${workerId} is IDLE`);
  });
}

function commandAccept(taskId) {
  requireActor("coordinator");
  if (!taskId) throw new Error("usage: accept <task-id>");
  withLock(() => {
    const state = loadState();
    const task = requireTask(state, taskId);
    if (task.status !== "REPORTED") throw new Error(`${task.id} cannot be accepted from ${task.status}`);
    task.status = "ACCEPTED";
    task.assigned_worker = null;
    task.review_note = null;
    task.updated_at = now();
    atomicWriteJson(join(tasksDir, `${task.id}.json`), task);
    saveState(state);
    console.log(`accepted ${task.id}`);
  });
}

function commandRequestChanges(taskId, note) {
  requireActor("coordinator");
  if (!taskId || !note) throw new Error("usage: request-changes <task-id> <note>");
  withLock(() => {
    const state = loadState();
    const task = requireTask(state, taskId);
    if (task.status !== "REPORTED") throw new Error(`${task.id} cannot request changes from ${task.status}`);
    task.status = "CHANGES_REQUESTED";
    task.assigned_worker = null;
    task.review_note = note;
    task.updated_at = now();
    atomicWriteJson(join(tasksDir, `${task.id}.json`), task);
    saveState(state);
    console.log(`changes requested for ${task.id}`);
  });
}

function commandCancel(taskId, note = "") {
  requireActor("coordinator");
  if (!taskId) throw new Error("usage: cancel <task-id> [note]");
  withLock(() => {
    const state = loadState();
    const task = requireTask(state, taskId);
    if (["ACCEPTED", "CANCELED"].includes(task.status)) throw new Error(`${task.id} is already terminal`);
    if (task.assigned_worker) releaseWorker(state, task.assigned_worker, task.id);
    task.status = "CANCELED";
    task.assigned_worker = null;
    task.review_note = note || task.review_note;
    task.updated_at = now();
    atomicWriteJson(join(tasksDir, `${task.id}.json`), task);
    saveState(state);
    console.log(`canceled ${task.id}`);
  });
}

function commandValidate() {
  const state = loadState();
  for (const task of Object.values(state.tasks)) {
    const persisted = join(tasksDir, `${task.id}.json`);
    if (!task.archived_at && !existsSync(persisted)) throw new Error(`missing runtime task file: ${task.id}`);
    if (RESERVED_SCOPE_STATES.has(task.status) && task.definition.write_scope.length === 0 && task.definition.mode === "implement") {
      throw new Error(`${task.id} reserves no write scope`);
    }
  }
  console.log(`coordination state valid: ${Object.keys(state.tasks).length} tasks, 3 workers`);
}

function commandStatus() {
  const state = loadState();
  console.log("Agents");
  console.log(`  coordinator: coordinator`);
  for (const workerId of WORKER_IDS) {
    const worker = state.workers[workerId];
    console.log(`  ${workerId}: ${worker.status}${worker.active_task ? ` (${worker.active_task})` : ""}`);
  }
  console.log("Tasks");
  const tasks = Object.values(state.tasks).filter((task) => !task.archived_at);
  if (tasks.length === 0) console.log("  none");
  for (const task of tasks) {
    console.log(`  ${task.id}: ${task.status} mode=${task.definition.mode} worker=${task.assigned_worker ?? "-"} attempt=${task.attempt}`);
  }
}

function commandArchive() {
  requireActor("coordinator");
  withLock(() => {
    const state = loadState();
    let archived = 0;
    for (const task of Object.values(state.tasks)) {
      if (task.archived_at || !["ACCEPTED", "CANCELED"].includes(task.status)) continue;
      const stamp = now().replaceAll(":", "").replaceAll("-", "").replace(/\.\d{3}Z$/, "Z");
      const target = join(archiveDir, `${stamp}-${task.id}`);
      mkdirSync(target, { recursive: true });
      const taskFile = join(tasksDir, `${task.id}.json`);
      if (existsSync(taskFile)) renameSync(taskFile, join(target, "task.json"));
      const reportFolder = join(reportsDir, task.id);
      if (existsSync(reportFolder)) renameSync(reportFolder, join(target, "reports"));
      task.archived_at = now();
      archived += 1;
    }
    saveState(state);
    console.log(`archived ${archived} terminal task(s)`);
  });
}

function printUsage() {
  console.log(`Usage:\n  coordination.mjs init\n  coordination.mjs dispatch <worker-id> <task.json>\n  coordination.mjs start <worker-id>\n  coordination.mjs report <worker-id> <report.json>\n  coordination.mjs accept <task-id>\n  coordination.mjs request-changes <task-id> <note>\n  coordination.mjs cancel <task-id> [note]\n  coordination.mjs status\n  coordination.mjs validate\n  coordination.mjs archive\n\nMutating coordinator commands require AWOP_AGENT_ID=coordinator.\nWorker start/report require AWOP_AGENT_ID matching the worker id.`);
}

const [command, ...args] = process.argv.slice(2);
try {
  switch (command) {
    case "init": commandInit(); break;
    case "dispatch": commandDispatch(args[0], args[1]); break;
    case "start": commandStart(args[0]); break;
    case "report": commandReport(args[0], args[1]); break;
    case "accept": commandAccept(args[0]); break;
    case "request-changes": commandRequestChanges(args[0], args.slice(1).join(" ")); break;
    case "cancel": commandCancel(args[0], args.slice(1).join(" ")); break;
    case "status": commandStatus(); break;
    case "validate": commandValidate(); break;
    case "archive": commandArchive(); break;
    case "help":
    case "--help":
    case "-h": printUsage(); break;
    default: printUsage(); process.exitCode = 1;
  }
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
}
