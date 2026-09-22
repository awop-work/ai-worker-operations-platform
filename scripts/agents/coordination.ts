#!/usr/bin/env node
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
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
  WORKER_IDS,
  type AgentId,
  type AttemptRecord,
  type CoordinationState,
  type EnvironmentProfile,
  type ExecutionRepositoryKey,
  type WorkerId,
  createInitialState,
  normalizeEnvironmentProfile,
  normalizeScopeList,
  preflightTaskExecutionTarget,
  scopeContains,
  scopesOverlap,
  validateReport,
  validateState,
} from "./coordination-lib.js";
import { deriveExecutionTarget } from "./execution-target.js";
import {
  ensureExecutionWorktree,
  mapTicketWriteScope,
  resolveExecutionRepositoryKey,
  resolveExecutionRepositoryRoot,
} from "./repository-routing.js";
import {
  formatRiskRoute,
  materializeRoutedTask,
  readRiskRouting,
} from "./risk-routing.js";
import { recordJevShadowCoordinatorDecision } from "./jev-shadow-routing.js";
import {
  findTicketPathById,
  listTicketReservations,
  loadTicket,
  ticketToTaskDefinition,
  updateTicketStatus,
} from "./ticket.js";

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
  if (!value) return join(root, "implementation-tasks/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(root, value);
}

const runtime = resolveRuntimeRoot();
const statePath = join(runtime, "state.json");
const lockPath = join(runtime, ".lock");
const reportsDir = join(runtime, "reports");
const archiveDir = join(runtime, "archive");
const launcherScript = fileURLToPath(new URL("./launcher.js", import.meta.url));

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
  if (!(WORKER_IDS as readonly string[]).includes(value)) throw new Error(`unknown worker: ${value}`);
  return value as WorkerId;
}

function requireActor(expected: string): void {
  const actor = process.env.AWOP_AGENT_ID;
  if (actor !== expected) {
    throw new Error(`AWOP_AGENT_ID must be ${expected} for this command (current: ${actor ?? "unset"})`);
  }
}

function ensureRuntime(): void {
  for (const path of [runtime, reportsDir, archiveDir]) mkdirSync(path, { recursive: true });
  if (!existsSync(statePath)) atomicWriteJson(statePath, createInitialState());
}

function atomicWriteJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(temporary, path);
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

function loadState(): CoordinationState {
  ensureRuntime();
  return validateState(JSON.parse(readFileSync(statePath, "utf8")) as unknown);
}

function saveState(state: CoordinationState): void {
  state.updated_at = now();
  validateState(state);
  atomicWriteJson(statePath, state);
}

function requireAttempt(state: CoordinationState, ticketId: string): AttemptRecord {
  const attempt = state.attempts[ticketId];
  if (!attempt) throw new Error(`unknown ticket attempt: ${ticketId}`);
  return attempt;
}

function selectIdleWorker(state: CoordinationState): WorkerId {
  for (const workerId of WORKER_IDS) {
    if (state.workers[workerId].status === "IDLE") return workerId;
  }
  throw new Error("no IDLE worker is available");
}

function releaseWorker(state: CoordinationState, workerId: WorkerId, ticketId: string): void {
  const worker = state.workers[workerId];
  if (worker.active_ticket === ticketId) {
    worker.status = "IDLE";
    worker.active_ticket = null;
  }
}

function canonicalPath(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
}

function currentBranch(): string {
  const result = spawnSync("git", ["-C", root, "branch", "--show-current"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.error || result.status !== 0) throw new Error("current worktree Git state could not be inspected");
  return String(result.stdout ?? "").trim();
}

function attemptsForCurrentWorktree(state: CoordinationState): AttemptRecord[] {
  // Runtime belongs to the control worktree. Runtime attempts may execute in
  // any owner repository, so do not filter them by the application worktree.
  return Object.values(state.attempts);
}

function attemptsRequiringTicketValidation(state: CoordinationState): AttemptRecord[] {
  return attemptsForCurrentWorktree(state).filter((attempt) => attempt.phase !== "CLOSED");
}

export function shouldLoadTicketForStatus(
  attempt: Pick<AttemptRecord, "ticket_path">,
  repositoryRoot = root,
): boolean {
  return existsSync(resolve(repositoryRoot, attempt.ticket_path));
}

function notifyAgent(agentId: AgentId, message: string): boolean {
  const result = spawnSync(process.execPath, [launcherScript, "_notify", agentId, message], {
    cwd: root,
    env: process.env,
    stdio: "ignore",
  });
  return result.status === 0;
}

function attemptTicketStatus(attempt: AttemptRecord): string | null {
  try {
    return loadTicket(attempt.ticket_path, root).status;
  } catch {
    return null;
  }
}

function assertNoWriteConflict(
  state: CoordinationState,
  repositoryKey: ExecutionRepositoryKey,
  targetWriteScope: readonly string[],
  currentTicketId: string,
): void {
  for (const attempt of attemptsRequiringTicketValidation(state)) {
    if (attempt.ticket_id === currentTicketId) continue;
    if (!["IN_PROGRESS", "BLOCKED"].includes(attemptTicketStatus(attempt) ?? "")) continue;
    if ((attempt.repository_key ?? "spec") !== repositoryKey) continue;
    const otherScope = attempt.target_write_scope ?? [];
    if (targetWriteScope.length > 0 && otherScope.length > 0 && scopesOverlap(targetWriteScope, otherScope)) {
      throw new Error(`write_scope conflicts with ${attempt.ticket_id} in ${repositoryKey}`);
    }
  }
}

function activeDirtyPaths(
  state: CoordinationState,
  repositoryKey: ExecutionRepositoryKey,
  currentTicketId: string,
): string[] {
  return attemptsRequiringTicketValidation(state)
    .filter(
      (attempt) =>
        attempt.ticket_id !== currentTicketId &&
        (attempt.repository_key ?? "spec") === repositoryKey,
    )
    .flatMap((attempt) => attempt.target_write_scope ?? []);
}

function extendActiveAttemptPreflight(
  state: CoordinationState,
  repositoryKey: ExecutionRepositoryKey,
  newWriteScope: readonly string[],
): void {
  for (const attempt of Object.values(state.attempts)) {
    if (!["ASSIGNED", "RUNNING"].includes(attempt.phase) || !attempt.execution_target) continue;
    if ((attempt.repository_key ?? "spec") !== repositoryKey) continue;
    attempt.execution_target = {
      ...attempt.execution_target,
      allowed_dirty_paths: normalizeScopeList([
        ...attempt.execution_target.allowed_dirty_paths,
        ...newWriteScope,
      ]),
    };
    attempt.updated_at = now();
  }
}

function commandReady(ticketPathArg: string | undefined): void {
  requireActor(COORDINATOR_ID);
  if (!ticketPathArg) throw new Error("usage: _ready <ticket.md>");
  const ticket = loadTicket(ticketPathArg, root);
  if (["DONE", "CANCELED", "IN_PROGRESS"].includes(ticket.status)) {
    throw new Error(`${ticket.id} cannot become READY from ${ticket.status}`);
  }
  updateTicketStatus(ticket.path, "READY", root);
  console.log(`${ticket.id} -> READY`);
}

function commandDispatch(
  ticketPathArg: string | undefined,
  environmentProfileArg: string | undefined,
  repositoryKeyArg: string | undefined,
): void {
  requireActor(COORDINATOR_ID);
  if (!ticketPathArg) {
    throw new Error(
      "usage: _dispatch <ticket.md> [none|local-test-db] [spec|control-plane|web|runner|protocol]",
    );
  }
  const environmentProfile: EnvironmentProfile = normalizeEnvironmentProfile(environmentProfileArg);
  let ticketId = "";
  let workerId: WorkerId = "worker-1";
  let routingSummary = "";
  let repositoryKey: ExecutionRepositoryKey = "spec";

  withLock(() => {
    const state = loadState();
    const ticket = loadTicket(ticketPathArg, root);
    if (!["READY", "IN_PROGRESS"].includes(ticket.status)) {
      throw new Error(`${ticket.id} must be READY before first dispatch; current status is ${ticket.status}`);
    }
    const existing = state.attempts[ticket.id];
    if (existing && ["ASSIGNED", "RUNNING"].includes(existing.phase)) {
      throw new Error(`${ticket.id} already has an active attempt`);
    }

    repositoryKey = resolveExecutionRepositoryKey(ticket, repositoryKeyArg);
    const targetWriteScope = mapTicketWriteScope(ticket, repositoryKey);
    assertNoWriteConflict(state, repositoryKey, targetWriteScope, ticket.id);
    const sourceRepositoryRoot = resolveExecutionRepositoryRoot(repositoryKey, root);
    const executionWorktree = ensureExecutionWorktree(
      repositoryKey,
      sourceRepositoryRoot,
      root,
      runtime,
    );
    workerId = selectIdleWorker(state);

    const baseDefinition = ticketToTaskDefinition(ticket, {
      environment_profile: environmentProfile,
      target_write_scope: targetWriteScope,
    });
    const routed = materializeRoutedTask(baseDefinition, workerId);
    const routing = readRiskRouting(routed);
    if (!routing) throw new Error("reasoning routing metadata is missing");
    routingSummary = formatRiskRoute(routed);

    const executionTarget = deriveExecutionTarget(
      baseDefinition,
      executionWorktree,
      activeDirtyPaths(state, repositoryKey, ticket.id),
    );
    const targetedDefinition = ticketToTaskDefinition(ticket, {
      environment_profile: environmentProfile,
      target_write_scope: targetWriteScope,
      execution_target: executionTarget,
    });
    preflightTaskExecutionTarget(targetedDefinition, root);

    extendActiveAttemptPreflight(state, repositoryKey, targetWriteScope);

    const stamp = now();
    state.attempts[ticket.id] = {
      ticket_id: ticket.id,
      ticket_path: ticket.path,
      phase: "ASSIGNED",
      assigned_worker: workerId,
      attempt: (existing?.attempt ?? 0) + 1,
      outcome: null,
      last_report: existing?.last_report ?? null,
      feedback: existing?.feedback ?? null,
      environment_profile: environmentProfile,
      repository_key: repositoryKey,
      target_write_scope: targetWriteScope,
      execution_target: executionTarget,
      routing,
      created_at: existing?.created_at ?? stamp,
      updated_at: stamp,
    };
    state.workers[workerId] = { id: workerId, status: "BUSY", active_ticket: ticket.id };
    if (ticket.status === "READY") updateTicketStatus(ticket.path, "IN_PROGRESS", root);
    saveState(state);
    ticketId = ticket.id;
    console.log(`route: ${routingSummary}`);
    console.log(`repository: ${repositoryKey}`);
    console.log(`assigned ${ticket.id} -> ${workerId} (attempt ${state.attempts[ticket.id].attempt})`);
  });

  notifyAgent(
    workerId,
    `Coordinator assigned formal Ticket ${ticketId} to ${repositoryKey}. The fixed Worker host will execute it.`,
  );
}

function commandBegin(workerIdArg: string | undefined): void {
  if (!workerIdArg) throw new Error("usage: _begin <worker-id>");
  requireActor(workerIdArg);
  const workerId = requireWorkerId(workerIdArg);
  withLock(() => {
    const state = loadState();
    const ticketId = state.workers[workerId].active_ticket;
    if (!ticketId) throw new Error(`${workerId} has no assigned Ticket`);
    const attempt = requireAttempt(state, ticketId);
    if (attempt.phase !== "ASSIGNED") throw new Error(`${ticketId} cannot start from ${attempt.phase}`);
    attempt.phase = "RUNNING";
    attempt.updated_at = now();
    saveState(state);
    console.log(`started ${ticketId} on ${workerId}`);
  });
}

function pendingWorkerReportPath(attempt: AttemptRecord): string {
  if (!attempt.assigned_worker) throw new Error(`${attempt.ticket_id} has no assigned worker`);
  return join(
    runtime,
    "worker-host",
    attempt.assigned_worker,
    attempt.ticket_id,
    `attempt-${String(attempt.attempt).padStart(2, "0")}`,
    "coordination-report.json",
  );
}

function oneLine(value: unknown): string {
  return String(value ?? "").replace(/\s+/gu, " ").trim();
}

function materializeTaskSummary(
  attempt: AttemptRecord,
  report: ReturnType<typeof validateReport>,
): string {
  const stamp = now().replaceAll("-", "").replaceAll(":", "").replace(/\.\d{3}Z$/u, "Z");
  const directory = join(root, "implementation-tasks", "summaries", attempt.ticket_id);
  mkdirSync(directory, { recursive: true });
  const path = join(
    directory,
    `${stamp}-${report.worker_id}-attempt-${String(attempt.attempt).padStart(2, "0")}.md`,
  );
  const validation = report.validation.map((entry) => `- ${oneLine(JSON.stringify(entry))}`);
  const findings = report.findings.map((entry) => `- ${oneLine(entry)}`);
  const followups = report.followup_requests.map((entry) => `- ${oneLine(entry)}`);
  const changed = report.changed_paths.map((entry) => `- \`${oneLine(entry)}\``);
  const body = [
    `# ${attempt.ticket_id} 実行Summary`,
    "",
    `- Worker: \`${report.worker_id}\``,
    `- Attempt: ${attempt.attempt}`,
    `- Outcome: \`${report.result}\``,
    `- Execution Repository: \`${attempt.repository_key ?? "spec"}\``,
    `- Updated At: ${now()}`,
    "",
    "## 実行結果",
    "",
    oneLine(report.summary),
    "",
    "## 変更Path",
    "",
    ...(changed.length ? changed : ["- なし"]),
    "",
    "## 検証",
    "",
    ...(validation.length ? validation : ["- なし"]),
    "",
    "## Findings",
    "",
    ...(findings.length ? findings : ["- なし"]),
    "",
    "## Follow-up",
    "",
    ...(followups.length ? followups : ["- なし"]),
    "",
  ].join("\n");
  writeFileSync(path, body, "utf8");
  return relative(root, path).replaceAll("\\", "/");
}

function commandCollect(ticketIdArg: string | undefined): void {
  requireActor(COORDINATOR_ID);
  if (!ticketIdArg) throw new Error("usage: _collect <ticket-id>");
  let workerId: WorkerId = "worker-1";
  let outcome = "";

  withLock(() => {
    const state = loadState();
    const attempt = requireAttempt(state, ticketIdArg);
    if (!attempt.assigned_worker) throw new Error(`${attempt.ticket_id} has no assigned worker`);
    workerId = attempt.assigned_worker;
    if (!["ASSIGNED", "RUNNING"].includes(attempt.phase)) {
      throw new Error(`${attempt.ticket_id} cannot collect a report from ${attempt.phase}`);
    }

    const pendingReportPath = pendingWorkerReportPath(attempt);
    if (!existsSync(pendingReportPath)) {
      throw new Error(`worker report is not ready for ${attempt.ticket_id}`);
    }
    const report = validateReport(JSON.parse(readFileSync(pendingReportPath, "utf8")) as unknown);
    if (report.worker_id !== workerId) throw new Error("report.worker_id does not match assigned worker");
    if (report.ticket_id !== attempt.ticket_id) throw new Error("report.ticket_id does not match active attempt");

    const formalTicket = loadTicket(attempt.ticket_path, root);
    // The formal Ticket is the progress and scope source of truth. A Coordinator
    // may narrow or extend the documented scope while an attempt is in flight;
    // collect must validate the Worker report against that current Ticket rather
    // than the dispatch-time snapshot kept for execution preflight.
    const targetWriteScope = formalTicket.write_scope;
    for (const path of report.changed_paths) {
      if (!targetWriteScope.some((scope) => scopeContains(scope, path))) {
        throw new Error(
          `changed path is outside ${attempt.repository_key ?? "spec"} Ticket Write Scope: ${path}`,
        );
      }
    }

    const collectedAt = now();
    const durableReport = {
      ...report,
      summary_ref: materializeTaskSummary(attempt, report),
    };
    const reportFile = join(
      reportsDir,
      attempt.ticket_id,
      `attempt-${String(attempt.attempt).padStart(2, "0")}.json`,
    );
    atomicWriteJson(reportFile, { ...durableReport, attempt: attempt.attempt, submitted_at: collectedAt });
    attempt.last_report = relative(runtime, reportFile).replaceAll("\\", "/");
    attempt.outcome = report.result;
    attempt.phase = "REVIEW";
    attempt.updated_at = collectedAt;
    releaseWorker(state, workerId, attempt.ticket_id);
    saveState(state);
    outcome = report.result;
    console.log(`${attempt.ticket_id} report collected -> REVIEW outcome=${outcome}; ${workerId} is IDLE`);
  });
}

function resolveTicketPath(ticketId: string, state: CoordinationState): string {
  const path = state.attempts[ticketId]?.ticket_path ?? findTicketPathById(ticketId, root);
  if (!path) throw new Error(`unknown formal Ticket: ${ticketId}`);
  return path;
}

function commandAccept(ticketId: string | undefined): void {
  requireActor(COORDINATOR_ID);
  if (!ticketId) throw new Error("usage: _accept <ticket-id>");
  withLock(() => {
    const state = loadState();
    const attempt = state.attempts[ticketId];
    if (attempt && ["ASSIGNED", "RUNNING"].includes(attempt.phase)) {
      throw new Error(`${ticketId} cannot be accepted while an attempt is active`);
    }
    if (attempt && (attempt.phase !== "REVIEW" || attempt.outcome !== "completed")) {
      throw new Error(`${ticketId} can be accepted only from REVIEW with outcome=completed`);
    }

    const ticketPath = resolveTicketPath(ticketId, state);
    const ticket = loadTicket(ticketPath, root);
    if (ticket.status !== "IN_PROGRESS") {
      throw new Error(`${ticketId} can be accepted only from IN_PROGRESS; current status is ${ticket.status}`);
    }

    updateTicketStatus(ticketPath, "DONE", root);
    let decidedAt: string | null = null;
    if (attempt) {
      attempt.phase = "CLOSED";
      attempt.feedback = null;
      decidedAt = now();
      attempt.updated_at = decidedAt;
    }
    saveState(state);
    if (attempt && decidedAt) {
      recordJevShadowCoordinatorDecision(
        runtime,
        ticketId,
        attempt.attempt,
        "accepted",
        decidedAt,
      );
    }
    console.log(`${ticketId} -> DONE${attempt ? "" : " (recovered without Runtime attempt)"}`);
  });
}

function commandRequestChanges(ticketId: string | undefined, note: string): void {
  requireActor(COORDINATOR_ID);
  if (!ticketId || !note) throw new Error("usage: _request-changes <ticket-id> <note>");
  withLock(() => {
    const state = loadState();
    const attempt = requireAttempt(state, ticketId);
    if (attempt.phase !== "REVIEW") throw new Error(`${ticketId} cannot request changes from ${attempt.phase}`);
    attempt.phase = "CLOSED";
    attempt.feedback = note;
    const decidedAt = now();
    attempt.updated_at = decidedAt;
    saveState(state);
    recordJevShadowCoordinatorDecision(
      runtime,
      ticketId,
      attempt.attempt,
      "changes_requested",
      decidedAt,
    );
    console.log(`changes requested for ${ticketId}; Ticket remains IN_PROGRESS`);
  });
}

function commandBlock(ticketId: string | undefined, note: string): void {
  requireActor(COORDINATOR_ID);
  if (!ticketId || !note) throw new Error("usage: _block <ticket-id> <reason>");
  withLock(() => {
    const state = loadState();
    const attempt = state.attempts[ticketId];
    if (attempt && ["ASSIGNED", "RUNNING"].includes(attempt.phase)) {
      throw new Error(`${ticketId} cannot be blocked while an attempt is active`);
    }
    updateTicketStatus(resolveTicketPath(ticketId, state), "BLOCKED", root);
    let decidedAt: string | null = null;
    if (attempt) {
      attempt.phase = "CLOSED";
      attempt.feedback = note;
      decidedAt = now();
      attempt.updated_at = decidedAt;
    }
    saveState(state);
    if (attempt && decidedAt) {
      recordJevShadowCoordinatorDecision(
        runtime,
        ticketId,
        attempt.attempt,
        "blocked",
        decidedAt,
      );
    }
    console.log(`${ticketId} -> BLOCKED`);
  });
}

function commandCancel(ticketId: string | undefined, note = ""): void {
  requireActor(COORDINATOR_ID);
  if (!ticketId) throw new Error("usage: _cancel <ticket-id> [note]");
  withLock(() => {
    const state = loadState();
    const attempt = state.attempts[ticketId];
    if (attempt && ["ASSIGNED", "RUNNING"].includes(attempt.phase)) {
      throw new Error(`${ticketId} cannot be canceled while an attempt is active`);
    }
    updateTicketStatus(resolveTicketPath(ticketId, state), "CANCELED", root);
    let decidedAt: string | null = null;
    if (attempt) {
      attempt.phase = "CLOSED";
      attempt.feedback = note || attempt.feedback;
      decidedAt = now();
      attempt.updated_at = decidedAt;
    }
    saveState(state);
    if (attempt && decidedAt) {
      recordJevShadowCoordinatorDecision(
        runtime,
        ticketId,
        attempt.attempt,
        "canceled",
        decidedAt,
      );
    }
    console.log(`${ticketId} -> CANCELED`);
  });
}

function commandValidate(): void {
  const state = loadState();
  for (const attempt of attemptsRequiringTicketValidation(state)) loadTicket(attempt.ticket_path, root);
  console.log(`coordination state valid: ${Object.keys(state.attempts).length} Ticket attempt record(s), 3 workers`);
}

function commandStatus(): void {
  const state = loadState();
  for (const workerId of WORKER_IDS) {
    const worker = state.workers[workerId];
    console.log(`  ${workerId}: ${worker.status}${worker.active_ticket ? ` (${worker.active_ticket})` : ""}`);
  }
  console.log("Ticket attempts");
  const attempts = attemptsForCurrentWorktree(state);
  if (attempts.length === 0) console.log("  none");
  for (const attempt of attempts) {
    if (!shouldLoadTicketForStatus(attempt, root)) {
      console.log(
        `  ${attempt.ticket_id}: ticket=missing phase=${attempt.phase} outcome=${attempt.outcome ?? "-"} worker=${attempt.assigned_worker ?? "-"} attempt=${attempt.attempt}`,
      );
      continue;
    }
    const ticket = loadTicket(attempt.ticket_path, root);
    console.log(
      `  ${ticket.id}: ticket=${ticket.status} phase=${attempt.phase} outcome=${attempt.outcome ?? "-"} worker=${attempt.assigned_worker ?? "-"} attempt=${attempt.attempt} repo=${attempt.repository_key ?? "spec"}`,
    );
  }
}

function commandArchive(): void {
  requireActor(COORDINATOR_ID);
  withLock(() => {
    const state = loadState();
    let archived = 0;
    const currentAttempts = new Set(attemptsForCurrentWorktree(state).map((attempt) => attempt.ticket_id));
    for (const [ticketId, attempt] of Object.entries(state.attempts)) {
      if (!currentAttempts.has(ticketId)) continue;
      const ticket = loadTicket(attempt.ticket_path, root);
      if (attempt.phase !== "CLOSED" || !["DONE", "CANCELED"].includes(ticket.status)) continue;
      delete state.attempts[ticketId];
      archived += 1;
    }
    saveState(state);
    console.log(`archived ${archived} closed Ticket attempt record(s)`);
  });
}

function printUsage(): void {
  console.log(`Internal coordination commands:
  _ready <ticket.md>
  _dispatch <ticket.md> [none|local-test-db] [spec|control-plane|web|runner|protocol]
  _begin <worker-id>
  _collect <ticket-id>
  _accept <ticket-id>
  _request-changes <ticket-id> <note>
  _block <ticket-id> <reason>
  _cancel <ticket-id> [note]
  _validate
  _status
  _archive`);
}

export function main(argv = process.argv.slice(2)): void {
  const [command, ...args] = argv;
  try {
    switch (command) {
      case "_ready": commandReady(args[0]); break;
      case "_dispatch": commandDispatch(args[0], args[1], args[2]); break;
      case "_begin": commandBegin(args[0]); break;
      case "_collect": commandCollect(args[0]); break;
      case "_accept": commandAccept(args[0]); break;
      case "_request-changes": commandRequestChanges(args[0], args.slice(1).join(" ")); break;
      case "_block": commandBlock(args[0], args.slice(1).join(" ")); break;
      case "_cancel": commandCancel(args[0], args.slice(1).join(" ")); break;
      case "_validate": commandValidate(); break;
      case "_status": commandStatus(); break;
      case "_archive": commandArchive(); break;
      case "help":
      case "--help":
      case "-h": printUsage(); break;
      default:
        printUsage();
        process.exitCode = 1;
    }
  } catch (error: unknown) {
    console.error(`ERROR: ${errorMessage(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
