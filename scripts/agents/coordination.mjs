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
import { spawnSync } from "node:child_process";
import {
  AGENT_IDS,
  COORDINATOR_ID,
  RESERVED_SCOPE_STATES,
  WORKER_IDS,
  assertCanDispatch,
  assertChangedPathsWithinScope,
  buildPaneShellCommand,
  buildRolePrompt,
  createInitialState,
  selectAgentCommand,
  validateReport,
  validateState,
  validateTaskDefinition,
} from "./coordination-lib.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const runtime = join(root, ".agents/runtime");
const statePath = join(runtime, "state.json");
const sessionPath = join(runtime, "session.json");
const lockPath = join(runtime, ".lock");
const tasksDir = join(runtime, "tasks");
const reportsDir = join(runtime, "reports");
const archiveDir = join(runtime, "archive");
const inboxDir = join(runtime, "inbox");
const defaultSessionName = "awop-agents";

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

function execTmux(args, options = {}) {
  const result = spawnSync("tmux", args, {
    cwd: root,
    encoding: "utf8",
    stdio: options.stdio ?? "pipe",
  });
  if (result.error) throw result.error;
  if (result.status !== 0 && !options.allowFailure) {
    throw new Error(`tmux ${args.join(" ")} failed: ${(result.stderr || result.stdout || "unknown error").trim()}`);
  }
  return result;
}

function commandExists(command) {
  const result = spawnSync("sh", ["-c", `command -v ${command} >/dev/null 2>&1`], { stdio: "ignore" });
  return result.status === 0;
}

function requireTmux() {
  if (!commandExists("tmux")) {
    throw new Error("tmux is required. On macOS install it with: brew install tmux");
  }
}

function sessionName() {
  return process.env.AWOP_AGENT_SESSION?.trim() || defaultSessionName;
}

function tmuxSessionExists(name = sessionName()) {
  if (!commandExists("tmux")) return false;
  return execTmux(["has-session", "-t", name], { allowFailure: true }).status === 0;
}

function loadSessionMetadata() {
  if (!existsSync(sessionPath)) return null;
  try {
    return readJson(sessionPath);
  } catch {
    return null;
  }
}

function saveSessionMetadata(metadata) {
  atomicWriteJson(sessionPath, metadata);
}

function availableAgentCommands() {
  return ["codex", "claude"].filter(commandExists);
}

function sendPaneMessage(paneId, message) {
  if (!paneId || !commandExists("tmux")) return false;
  const literal = execTmux(["send-keys", "-t", paneId, "-l", message], { allowFailure: true });
  if (literal.status !== 0) return false;
  execTmux(["send-keys", "-t", paneId, "Enter"], { allowFailure: true });
  return true;
}

function notifyAgent(agentId, message) {
  if (!AGENT_IDS.includes(agentId)) return false;
  const metadata = loadSessionMetadata();
  if (!metadata || !tmuxSessionExists(metadata.session_name)) return false;
  return sendPaneMessage(metadata.panes?.[agentId], message);
}

function attachSession(name) {
  if (process.env.AWOP_AGENTS_NO_ATTACH === "1" || !process.stdin.isTTY || !process.stdout.isTTY) {
    console.log(`agents are running in tmux session: ${name}`);
    console.log(`attach manually with: tmux attach -t ${name}`);
    return;
  }
  if (process.env.TMUX) {
    execTmux(["switch-client", "-t", name], { stdio: "inherit" });
    return;
  }
  execTmux(["attach-session", "-t", name], { stdio: "inherit" });
}

function launchAgents() {
  requireTmux();
  ensureRuntime();
  const name = sessionName();
  if (tmuxSessionExists(name)) {
    console.log(`agent session already running: ${name}`);
    attachSession(name);
    return;
  }

  const agentCommand = selectAgentCommand(process.env.AWOP_AGENT_COMMAND, availableAgentCommands());
  const panes = {};
  const coordinatorCommand = buildPaneShellCommand(root, COORDINATOR_ID, agentCommand);
  execTmux(["new-session", "-d", "-s", name, "-n", "agents", "-c", root, coordinatorCommand]);
  panes[COORDINATOR_ID] = execTmux(["display-message", "-p", "-t", `${name}:0.0`, "#{pane_id}"]).stdout.trim();

  for (const workerId of WORKER_IDS) {
    const paneCommand = buildPaneShellCommand(root, workerId, agentCommand);
    panes[workerId] = execTmux([
      "split-window",
      "-d",
      "-P",
      "-F",
      "#{pane_id}",
      "-t",
      `${name}:0`,
      "-c",
      root,
      paneCommand,
    ]).stdout.trim();
  }

  execTmux(["select-layout", "-t", `${name}:0`, "tiled"]);
  for (const agentId of AGENT_IDS) execTmux(["select-pane", "-t", panes[agentId], "-T", agentId], { allowFailure: true });
  execTmux(["select-pane", "-t", panes[COORDINATOR_ID]]);

  const metadata = {
    version: 1,
    session_name: name,
    agent_command: agentCommand,
    panes,
    started_at: now(),
    stopped_at: null,
  };
  saveSessionMetadata(metadata);

  const bootDelay = Number(process.env.AWOP_AGENT_BOOT_DELAY_MS ?? "1500");
  if (Number.isFinite(bootDelay) && bootDelay > 0) sleepSync(Math.min(bootDelay, 10_000));
  for (const agentId of AGENT_IDS) sendPaneMessage(panes[agentId], buildRolePrompt(agentId));

  console.log(`started Coordinator + 3 Workers using: ${agentCommand}`);
  console.log(`tmux session: ${name}`);
  attachSession(name);
}

function stopAgents() {
  requireTmux();
  const metadata = loadSessionMetadata();
  const name = metadata?.session_name ?? sessionName();
  if (!tmuxSessionExists(name)) {
    console.log(`agent session is not running: ${name}`);
    return;
  }
  execTmux(["kill-session", "-t", name]);
  if (metadata) saveSessionMetadata({ ...metadata, stopped_at: now() });
  console.log(`stopped agent session: ${name}`);
}

function commandDispatch(workerId, definitionPath) {
  requireActor(COORDINATOR_ID);
  if (!workerId || !definitionPath) throw new Error("usage: _dispatch <worker-1|worker-2|worker-3> <task.json>");
  let taskId;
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
    taskId = definition.id;
    console.log(`assigned ${definition.id} -> ${workerId} (attempt ${attempt})`);
  });
  notifyAgent(workerId, `Coordinator assigned ${taskId}. Run npm run agents -- _begin ${workerId}, then read .agents/runtime/tasks/${taskId}.json and execute it according to worker.md.`);
}

function commandBegin(workerId) {
  if (!workerId) throw new Error("usage: _begin <worker-id>");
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
  if (!workerId || !reportPath) throw new Error("usage: _report <worker-id> <report.json>");
  requireActor(workerId);
  let taskId;
  let resultStatus;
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
    taskId = task.id;
    resultStatus = task.status;
    console.log(`${task.id} -> ${task.status}; ${workerId} is IDLE`);
  });
  notifyAgent(COORDINATOR_ID, `${workerId} reported ${taskId} as ${resultStatus}. Inspect the stored report and actual repository diff, then accept, request changes, cancel, or dispatch follow-up work.`);
}

function commandAccept(taskId) {
  requireActor(COORDINATOR_ID);
  if (!taskId) throw new Error("usage: _accept <task-id>");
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
  requireActor(COORDINATOR_ID);
  if (!taskId || !note) throw new Error("usage: _request-changes <task-id> <note>");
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
  requireActor(COORDINATOR_ID);
  if (!taskId) throw new Error("usage: _cancel <task-id> [note]");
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
  const metadata = loadSessionMetadata();
  const name = metadata?.session_name ?? sessionName();
  const running = tmuxSessionExists(name);
  console.log(`Session: ${running ? "RUNNING" : "STOPPED"} (${name})${metadata?.agent_command ? ` command=${metadata.agent_command}` : ""}`);
  console.log("Agents");
  console.log(`  coordinator: ${running ? "RUNNING" : "STOPPED"}`);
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
  requireActor(COORDINATOR_ID);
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
  console.log(`Usage:\n  npm run agents -- start\n  npm run agents -- status\n  npm run agents -- stop\n\nOptional environment:\n  AWOP_AGENT_COMMAND='codex'   # or claude / custom command\n  AWOP_AGENT_SESSION='awop-agents'\n  AWOP_AGENTS_NO_ATTACH=1\n\nInternal commands are used by the Coordinator/Workers automatically and are intentionally omitted from normal usage.`);
}

const [command, ...args] = process.argv.slice(2);
try {
  switch (command) {
    case "start": launchAgents(); break;
    case "status": commandStatus(); break;
    case "stop": stopAgents(); break;
    case "_dispatch": commandDispatch(args[0], args[1]); break;
    case "_begin": commandBegin(args[0]); break;
    case "_report": commandReport(args[0], args[1]); break;
    case "_accept": commandAccept(args[0]); break;
    case "_request-changes": commandRequestChanges(args[0], args.slice(1).join(" ")); break;
    case "_cancel": commandCancel(args[0], args.slice(1).join(" ")); break;
    case "_validate": commandValidate(); break;
    case "_archive": commandArchive(); break;
    case "help":
    case "--help":
    case "-h": printUsage(); break;
    default: printUsage(); process.exitCode = 1;
  }
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
}
