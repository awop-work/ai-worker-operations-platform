#!/usr/bin/env node
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  AGENT_IDS,
  COORDINATOR_ID,
  WORKER_IDS,
  type AgentId,
  type WorkerId,
  buildPaneShellCommand,
  buildRolePrompt,
  selectAgentCommand,
} from "./coordination-lib.js";
import {
  REASONING_EFFORTS,
  WORKER_MODEL,
  type ReasoningEffort,
} from "./risk-routing.js";

interface SessionMetadata {
  version: number;
  transport: string;
  session_name?: string;
  agent_command?: string;
  wezterm_command?: string;
  panes: Partial<Record<AgentId, string>>;
  worker_efforts?: Partial<Record<WorkerId, ReasoningEffort>>;
  started_at?: string;
  stopped_at?: string | null;
}

interface ResolveWezTermOptions {
  configured?: string;
  pathAvailable?: boolean;
  macAppExists?: boolean;
}

interface ExecOptions {
  stdio?: "pipe" | "ignore" | "inherit";
  allowFailure?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isAgentId(value: string): value is AgentId {
  return (AGENT_IDS as readonly string[]).includes(value);
}

function isWorkerId(value: unknown): value is WorkerId {
  return typeof value === "string" && (WORKER_IDS as readonly string[]).includes(value);
}

function isReasoningEffort(value: unknown): value is ReasoningEffort {
  return typeof value === "string" && (REASONING_EFFORTS as readonly string[]).includes(value);
}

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
const sessionPath = join(runtime, "session.json");
const coordinationScript = fileURLToPath(new URL("./coordination.js", import.meta.url));
const defaultSessionName = "awop-agents";

function now(): string {
  return new Date().toISOString();
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function shellCommandQuote(value: unknown): string {
  return `'${String(value).replaceAll("'", `'"'"'`)}'`;
}

function commandExists(command: string): boolean {
  const result = spawnSync(
    "sh",
    ["-c", `command -v ${shellCommandQuote(command)} >/dev/null 2>&1`],
    { stdio: "ignore" },
  );
  return result.status === 0;
}

function sessionName(): string {
  return process.env.AWOP_AGENT_SESSION?.trim() || defaultSessionName;
}

function isSessionMetadata(value: unknown): value is SessionMetadata {
  if (!isRecord(value) || typeof value.transport !== "string" || !isRecord(value.panes)) {
    return false;
  }
  return Object.values(value.panes).every((paneId) => typeof paneId === "string");
}

function loadSessionMetadata(): SessionMetadata | null {
  if (!existsSync(sessionPath)) return null;
  try {
    const parsed: unknown = JSON.parse(readFileSync(sessionPath, "utf8"));
    return isSessionMetadata(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function saveSessionMetadata(metadata: SessionMetadata): void {
  mkdirSync(runtime, { recursive: true });
  writeFileSync(sessionPath, `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
}

function availableAgentCommands(): string[] {
  return ["codex", "claude"].filter(commandExists);
}

export function resolveWezTermCommand({
  configured = process.env.AWOP_WEZTERM_COMMAND,
  pathAvailable = commandExists("wezterm"),
  macAppExists = existsSync("/Applications/WezTerm.app/Contents/MacOS/wezterm"),
}: ResolveWezTermOptions = {}): string | null {
  const explicit = String(configured ?? "").trim();
  if (explicit) return explicit;
  if (pathAvailable) return "wezterm";
  if (macAppExists) return "/Applications/WezTerm.app/Contents/MacOS/wezterm";
  return null;
}

function requireWezTermCommand(): string {
  const command = resolveWezTermCommand();
  if (!command) {
    throw new Error(
      "WezTerm CLI was not found. Run this command from WezTerm or set AWOP_WEZTERM_COMMAND=/Applications/WezTerm.app/Contents/MacOS/wezterm.",
    );
  }
  return command;
}

function execWezTerm(wezTermCommand: string, args: string[], options: ExecOptions = {}) {
  const result = spawnSync(wezTermCommand, args, {
    cwd: root,
    encoding: "utf8",
    stdio: options.stdio ?? "pipe",
  });
  if (result.error) throw result.error;
  if (result.status !== 0 && !options.allowFailure) {
    throw new Error(
      `wezterm ${args.join(" ")} failed: ${String(result.stderr || result.stdout || "unknown error").trim()}`,
    );
  }
  return result;
}

function listWezTermPaneIds(wezTermCommand: string): Set<string> {
  const result = execWezTerm(wezTermCommand, ["cli", "list", "--format", "json"], {
    allowFailure: true,
  });
  if (result.status !== 0) return new Set();
  try {
    const parsed: unknown = JSON.parse(String(result.stdout || "[]"));
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.flatMap((row: unknown) => {
        if (!isRecord(row) || (typeof row.pane_id !== "string" && typeof row.pane_id !== "number")) {
          return [];
        }
        return [String(row.pane_id)];
      }),
    );
  } catch {
    return new Set();
  }
}

function wezTermSessionState(
  metadata: SessionMetadata | null,
  wezTermCommand: string,
): "running" | "partial" | "stopped" {
  if (!metadata || metadata.transport !== "wezterm" || !metadata.panes) return "stopped";
  const live = listWezTermPaneIds(wezTermCommand);
  const expected = AGENT_IDS.map((agentId) => String(metadata.panes[agentId] ?? ""));
  const count = expected.filter((paneId) => paneId && live.has(paneId)).length;
  if (count === expected.length) return "running";
  if (count > 0) return "partial";
  return "stopped";
}

function sendWezTermMessage(wezTermCommand: string, paneId: string | undefined, message: string): boolean {
  if (!paneId) return false;
  const result = execWezTerm(
    wezTermCommand,
    ["cli", "send-text", "--pane-id", String(paneId), "--no-paste", `${message}\n`],
    { allowFailure: true },
  );
  return result.status === 0;
}

function killWezTermPane(wezTermCommand: string, paneId: string | undefined): void {
  if (!paneId) return;
  execWezTerm(wezTermCommand, ["cli", "kill-pane", "--pane-id", String(paneId)], {
    allowFailure: true,
  });
}

function killWezTermPanes(metadata: SessionMetadata | null, wezTermCommand: string): void {
  if (!metadata?.panes) return;
  for (const agentId of [...WORKER_IDS, COORDINATOR_ID]) {
    killWezTermPane(wezTermCommand, metadata.panes[agentId]);
  }
}

function spawnWezTermPane(
  wezTermCommand: string,
  args: string[],
  agentId: AgentId,
  agentCommand: string,
  runtimeRoot: string,
): string {
  const result = execWezTerm(wezTermCommand, [
    "cli",
    ...args,
    "--cwd",
    root,
    "--",
    "sh",
    "-lc",
    buildPaneShellCommand(root, agentId, agentCommand, runtimeRoot),
  ]);
  const paneId = String(result.stdout).trim();
  if (!/^\d+$/.test(paneId)) {
    throw new Error(`WezTerm returned an invalid pane id: ${paneId || "<empty>"}`);
  }
  return paneId;
}

function workerCommand(agentCommand: string, effort: ReasoningEffort): string {
  return `${agentCommand} --effort ${effort}`;
}

function workerSplitArgs(panes: Partial<Record<AgentId, string>>, workerId: WorkerId): string[] {
  const coordinatorPane = panes[COORDINATOR_ID];
  if (!coordinatorPane) throw new Error("coordinator pane is unavailable");
  if (workerId === "worker-1") {
    return ["split-pane", "--pane-id", coordinatorPane, "--right", "--percent", "50"];
  }
  if (workerId === "worker-2") {
    return ["split-pane", "--pane-id", coordinatorPane, "--bottom", "--percent", "50"];
  }
  const anchor = panes["worker-1"] || coordinatorPane;
  return ["split-pane", "--pane-id", anchor, "--bottom", "--percent", "50"];
}

function initializeCoordinationRuntime(): void {
  const result = spawnSync(process.execPath, [coordinationScript, "_validate"], {
    cwd: root,
    env: process.env,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`failed to initialize agent runtime: ${String(result.stderr || result.stdout).trim()}`);
  }
}

function bootDelay(): void {
  const delay = Number(process.env.AWOP_AGENT_BOOT_DELAY_MS ?? "1500");
  if (Number.isFinite(delay) && delay > 0) sleepSync(Math.min(delay, 10_000));
}

function startAgents(): void {
  const wezTermCommand = requireWezTermCommand();
  initializeCoordinationRuntime();

  const existing = loadSessionMetadata();
  if (existing?.transport === "wezterm") {
    const state = wezTermSessionState(existing, wezTermCommand);
    if (state === "running") {
      console.log(`agent session already running with WezTerm: ${existing.session_name ?? sessionName()}`);
      if (process.env.AWOP_AGENTS_NO_ATTACH !== "1") {
        execWezTerm(
          wezTermCommand,
          ["cli", "activate-pane", "--pane-id", String(existing.panes[COORDINATOR_ID])],
          { allowFailure: true },
        );
      }
      return;
    }
    if (state === "partial") killWezTermPanes(existing, wezTermCommand);
  }

  const agentCommand = selectAgentCommand(process.env.AWOP_AGENT_COMMAND, availableAgentCommands());
  const panes: Record<AgentId, string> = {
    coordinator: "",
    "worker-1": "",
    "worker-2": "",
    "worker-3": "",
  };

  panes[COORDINATOR_ID] = spawnWezTermPane(
    wezTermCommand,
    ["spawn"],
    COORDINATOR_ID,
    agentCommand,
    runtime,
  );
  for (const workerId of WORKER_IDS) {
    panes[workerId] = spawnWezTermPane(
      wezTermCommand,
      workerSplitArgs(panes, workerId),
      workerId,
      workerCommand(agentCommand, "medium"),
      runtime,
    );
  }

  execWezTerm(
    wezTermCommand,
    ["cli", "set-tab-title", "--pane-id", panes[COORDINATOR_ID], "AWOP Agents"],
    { allowFailure: true },
  );

  const metadata: SessionMetadata = {
    version: 4,
    transport: "wezterm",
    session_name: sessionName(),
    agent_command: agentCommand,
    wezterm_command: wezTermCommand,
    panes,
    worker_efforts: {
      "worker-1": "medium",
      "worker-2": "medium",
      "worker-3": "medium",
    },
    started_at: now(),
    stopped_at: null,
  };
  saveSessionMetadata(metadata);

  bootDelay();
  for (const agentId of AGENT_IDS) {
    sendWezTermMessage(wezTermCommand, panes[agentId], buildRolePrompt(agentId, runtime));
  }

  console.log(`started Coordinator + 3 Workers using: ${agentCommand}`);
  console.log(`Workers use ${WORKER_MODEL}; task dispatch retunes reasoning effort as needed`);
  console.log(`WezTerm session: ${sessionName()}`);

  if (process.env.AWOP_AGENTS_NO_ATTACH !== "1") {
    execWezTerm(
      wezTermCommand,
      ["cli", "activate-pane", "--pane-id", panes[COORDINATOR_ID]],
      { allowFailure: true },
    );
  }
}

function restartWorker(workerIdInput: string | undefined, effortInput: string | undefined): void {
  if (!isWorkerId(workerIdInput)) throw new Error("usage: _restart-worker <worker-id> <effort>");
  if (!isReasoningEffort(effortInput)) {
    throw new Error("reasoning effort must be low, medium, high, or max");
  }

  const metadata = loadSessionMetadata();
  const wezTermCommand = metadata?.wezterm_command || resolveWezTermCommand();
  if (!metadata || !wezTermCommand || wezTermSessionState(metadata, wezTermCommand) === "stopped") {
    throw new Error("agent session is not running");
  }
  if (!metadata.agent_command) throw new Error("agent command is missing from session metadata");

  const live = listWezTermPaneIds(wezTermCommand);
  const currentPane = metadata.panes[workerIdInput];
  if (
    metadata.worker_efforts?.[workerIdInput] === effortInput &&
    currentPane &&
    live.has(String(currentPane))
  ) {
    console.log(`${workerIdInput} already uses ${WORKER_MODEL}/${effortInput}`);
    return;
  }

  killWezTermPane(wezTermCommand, currentPane);
  const paneId = spawnWezTermPane(
    wezTermCommand,
    workerSplitArgs(metadata.panes, workerIdInput),
    workerIdInput,
    workerCommand(metadata.agent_command, effortInput),
    runtime,
  );
  metadata.panes[workerIdInput] = paneId;
  metadata.worker_efforts = {
    ...metadata.worker_efforts,
    [workerIdInput]: effortInput,
  };
  saveSessionMetadata(metadata);

  bootDelay();
  sendWezTermMessage(wezTermCommand, paneId, buildRolePrompt(workerIdInput, runtime));
  sendWezTermMessage(
    wezTermCommand,
    paneId,
    `This task uses ${WORKER_MODEL} with reasoning effort ${effortInput}.`,
  );
  console.log(`restarted ${workerIdInput} with ${WORKER_MODEL}/${effortInput}`);
}

function stopAgents(): void {
  const metadata = loadSessionMetadata();
  const wezTermCommand = metadata?.wezterm_command || requireWezTermCommand();

  if (!metadata || wezTermSessionState(metadata, wezTermCommand) === "stopped") {
    console.log(`agent session is not running: ${metadata?.session_name ?? sessionName()}`);
    return;
  }

  killWezTermPanes(metadata, wezTermCommand);
  saveSessionMetadata({ ...metadata, stopped_at: now() });
  console.log(`stopped agent session: ${metadata.session_name ?? sessionName()} (WezTerm)`);
}

function statusAgents(): void {
  const metadata = loadSessionMetadata();
  const wezTermCommand = metadata?.wezterm_command || resolveWezTermCommand();
  const state = metadata && wezTermCommand ? wezTermSessionState(metadata, wezTermCommand) : "stopped";

  const displayState = state === "running" ? "RUNNING" : state === "partial" ? "PARTIAL" : "STOPPED";
  console.log(
    `Session: ${displayState} (WezTerm)${metadata?.agent_command ? ` command=${metadata.agent_command}` : ""}`,
  );
  console.log("Agents");
  console.log(`  coordinator: ${displayState}`);
  for (const workerId of WORKER_IDS) {
    const effort = metadata?.worker_efforts?.[workerId];
    if (effort) console.log(`  ${workerId} runtime=${WORKER_MODEL}/${effort}`);
  }
  delegateToCoordination(["_status"]);
}

function notifyAgent(agentIdArg: string | undefined, message: string): boolean {
  if (!agentIdArg || !isAgentId(agentIdArg)) return false;
  const metadata = loadSessionMetadata();
  const paneId = metadata?.panes?.[agentIdArg];
  if (!paneId) return false;

  const wezTermCommand = metadata.wezterm_command || resolveWezTermCommand();
  if (!wezTermCommand) return false;
  if (wezTermSessionState(metadata, wezTermCommand) === "stopped") return false;

  return sendWezTermMessage(wezTermCommand, paneId, message);
}

function delegateToCoordination(args: string[]): void {
  const result = spawnSync(process.execPath, [coordinationScript, ...args], {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
}

function printUsage(): void {
  console.log(`Usage:
  npm run agents -- start
  npm run agents -- status
  npm run agents -- stop

Requirements:
  WezTerm with its CLI available.

Worker model:
  ${WORKER_MODEL} (fixed); reasoning effort is selected per task

Optional environment:
  AWOP_WEZTERM_COMMAND=/Applications/WezTerm.app/Contents/MacOS/wezterm
  AWOP_AGENT_COMMAND='codex'   # normally supplied by the package script
  AWOP_AGENT_SESSION='awop-agents'
  AWOP_AGENTS_NO_ATTACH=1

Internal commands are used by the Coordinator/Workers automatically and are intentionally omitted from normal usage.`);
}

export function main(argv = process.argv.slice(2)): void {
  const [command, ...args] = argv;
  try {
    if (command === "start") {
      startAgents();
      return;
    }
    if (command === "status") {
      statusAgents();
      return;
    }
    if (command === "stop") {
      stopAgents();
      return;
    }
    if (command === "_restart-worker") {
      restartWorker(args[0], args[1]);
      return;
    }
    if (command === "_notify") {
      const [agentId, ...messageParts] = args;
      const ok = notifyAgent(agentId, messageParts.join(" "));
      process.exitCode = ok ? 0 : 1;
      return;
    }
    if (["help", "--help", "-h"].includes(command ?? "")) {
      printUsage();
      return;
    }
    if (command?.startsWith("_")) {
      delegateToCoordination([command, ...args]);
      return;
    }

    printUsage();
    process.exitCode = 1;
  } catch (error: unknown) {
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
