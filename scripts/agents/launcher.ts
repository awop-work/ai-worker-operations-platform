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
  DEFAULT_CODEX_MODELS,
  MODEL_PROFILE_WORKERS,
  type ModelProfile,
} from "./risk-routing.js";

interface SessionMetadata {
  version: number;
  transport: string;
  session_name?: string;
  agent_command?: string;
  worker_models?: Partial<Record<WorkerId, string>>;
  wezterm_command?: string;
  panes: Partial<Record<AgentId, string>>;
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

const WORKER_MODEL_PROFILES: Readonly<Record<WorkerId, ModelProfile>> = Object.freeze({
  "worker-1": "LOW",
  "worker-2": "MEDIUM",
  "worker-3": "HIGH",
});

const CLAUDE_DEFAULT_MODELS: Readonly<Record<ModelProfile, string>> = Object.freeze({
  LOW: "sonnet",
  MEDIUM: "sonnet",
  HIGH: "opus",
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isAgentId(value: string): value is AgentId {
  return (AGENT_IDS as readonly string[]).includes(value);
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

function commandExecutableName(command: string): string {
  const executable = command.trim().split(/\s+/u)[0] ?? "";
  return executable.split(/[\\/]/u).at(-1) ?? executable;
}

export function resolveRiskModel(
  profile: ModelProfile,
  agentCommand: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const configured = env[`AWOP_AGENT_MODEL_${profile}`]?.trim();
  if (configured) return configured;

  const executable = commandExecutableName(agentCommand);
  if (executable === "codex") return DEFAULT_CODEX_MODELS[profile];
  if (executable === "claude") return CLAUDE_DEFAULT_MODELS[profile];

  throw new Error(
    `AWOP_AGENT_MODEL_${profile} is required for custom agent command: ${executable || "<empty>"}`,
  );
}

export function buildModelAgentCommand(agentCommand: string, model: string): string {
  const base = agentCommand.trim();
  if (!base) throw new Error("agent command is required");
  if (!model.trim()) throw new Error("agent model is required");

  if (base.includes("{model}")) {
    return base.replaceAll("{model}", shellCommandQuote(model.trim()));
  }
  if (/(?:^|\s)(?:--model|-m)(?:=|\s)/u.test(base)) {
    throw new Error(
      "AWOP_AGENT_COMMAND must not pin --model/-m when risk model routing is enabled; use AWOP_AGENT_MODEL_LOW/MEDIUM/HIGH or a {model} placeholder.",
    );
  }
  return `${base} --model ${shellCommandQuote(model.trim())}`;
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
    const paneIds = parsed.flatMap((row: unknown) => {
      if (!isRecord(row) || (typeof row.pane_id !== "string" && typeof row.pane_id !== "number")) {
        return [];
      }
      return [String(row.pane_id)];
    });
    return new Set(paneIds);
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

function killWezTermPanes(metadata: SessionMetadata | null, wezTermCommand: string): void {
  if (!metadata?.panes) return;
  for (const agentId of [...WORKER_IDS, COORDINATOR_ID]) {
    const paneId = metadata.panes[agentId];
    if (!paneId) continue;
    execWezTerm(wezTermCommand, ["cli", "kill-pane", "--pane-id", String(paneId)], {
      allowFailure: true,
    });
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
  const workerModels = Object.fromEntries(
    WORKER_IDS.map((workerId) => {
      const profile = WORKER_MODEL_PROFILES[workerId];
      return [workerId, resolveRiskModel(profile, agentCommand)];
    }),
  ) as Record<WorkerId, string>;
  const workerCommands = Object.fromEntries(
    WORKER_IDS.map((workerId) => [
      workerId,
      buildModelAgentCommand(agentCommand, workerModels[workerId]),
    ]),
  ) as Record<WorkerId, string>;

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
  panes["worker-1"] = spawnWezTermPane(
    wezTermCommand,
    ["split-pane", "--pane-id", panes[COORDINATOR_ID], "--right", "--percent", "50"],
    "worker-1",
    workerCommands["worker-1"],
    runtime,
  );
  panes["worker-2"] = spawnWezTermPane(
    wezTermCommand,
    ["split-pane", "--pane-id", panes[COORDINATOR_ID], "--bottom", "--percent", "50"],
    "worker-2",
    workerCommands["worker-2"],
    runtime,
  );
  panes["worker-3"] = spawnWezTermPane(
    wezTermCommand,
    ["split-pane", "--pane-id", panes["worker-1"], "--bottom", "--percent", "50"],
    "worker-3",
    workerCommands["worker-3"],
    runtime,
  );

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
    worker_models: workerModels,
    wezterm_command: wezTermCommand,
    panes,
    started_at: now(),
    stopped_at: null,
  };
  saveSessionMetadata(metadata);

  const bootDelay = Number(process.env.AWOP_AGENT_BOOT_DELAY_MS ?? "1500");
  if (Number.isFinite(bootDelay) && bootDelay > 0) sleepSync(Math.min(bootDelay, 10_000));
  for (const agentId of AGENT_IDS) {
    sendWezTermMessage(wezTermCommand, panes[agentId], buildRolePrompt(agentId, runtime));
  }
  sendWezTermMessage(
    wezTermCommand,
    panes[COORDINATOR_ID],
    "Use npm run agents -- _route <task.json> as the normal assignment entrypoint. Risk routing selects exactly one model-profile Worker per task; do not create automatic review/verify stages.",
  );
  for (const profile of Object.keys(MODEL_PROFILE_WORKERS) as ModelProfile[]) {
    const workerId = MODEL_PROFILE_WORKERS[profile];
    sendWezTermMessage(
      wezTermCommand,
      panes[workerId],
      `Your fixed risk model profile is ${profile}; this pane runs model ${workerModels[workerId]}. Execute each assigned task once and do not spawn child Workers.`,
    );
  }

  console.log(`started Coordinator + 3 Workers using: ${agentCommand}`);
  for (const workerId of WORKER_IDS) {
    console.log(
      `  ${workerId}: profile=${WORKER_MODEL_PROFILES[workerId]} model=${workerModels[workerId]}`,
    );
  }
  console.log(`WezTerm session: ${sessionName()}`);

  if (process.env.AWOP_AGENTS_NO_ATTACH !== "1") {
    execWezTerm(
      wezTermCommand,
      ["cli", "activate-pane", "--pane-id", panes[COORDINATOR_ID]],
      { allowFailure: true },
    );
  }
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
  const state =
    metadata && wezTermCommand ? wezTermSessionState(metadata, wezTermCommand) : "stopped";

  const displayState = state === "running" ? "RUNNING" : state === "partial" ? "PARTIAL" : "STOPPED";
  console.log(
    `Session: ${displayState} (WezTerm)${
      metadata?.agent_command ? ` command=${metadata.agent_command}` : ""
    }`,
  );
  if (metadata?.worker_models) {
    for (const workerId of WORKER_IDS) {
      const model = metadata.worker_models[workerId];
      if (model) console.log(`  ${workerId} model=${model}`);
    }
  }
  console.log("Agents");
  console.log(`  coordinator: ${displayState}`);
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

Optional environment:
  AWOP_WEZTERM_COMMAND=/Applications/WezTerm.app/Contents/MacOS/wezterm
  AWOP_AGENT_COMMAND='codex'   # or claude / custom command; do not pin --model
  AWOP_AGENT_MODEL_LOW='gpt-5.6-luna'
  AWOP_AGENT_MODEL_MEDIUM='gpt-5.6-terra'
  AWOP_AGENT_MODEL_HIGH='gpt-5.6-sol'
  AWOP_AGENT_SESSION='awop-agents'
  AWOP_AGENTS_NO_ATTACH=1

Custom agent commands may use a {model} placeholder. Internal commands are used by the Coordinator/Workers automatically and are intentionally omitted from normal usage.`);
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
