#!/usr/bin/env node
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import { resolveCoordinatorNotificationCommand } from "./agent-entry.js";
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
import { WORKER_MODEL_POLICY } from "./risk-routing.js";
import type { JevAssessmentHelperEndpoint } from "./jev-assessment.js";

export interface SessionMetadata {
  version: number;
  transport: string;
  session_name?: string;
  agent_command?: string;
  coordinator_command?: string;
  wezterm_command?: string;
  worker_mode?: "codex-exec";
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
  timeoutMs?: number;
}

export type WezTermSessionState =
  | "running"
  | "partial"
  | "stopped"
  | "unavailable";

const DEFAULT_WEZTERM_CLI_TIMEOUT_MS = 2_000;
const MIN_WEZTERM_CLI_TIMEOUT_MS = 100;
const MAX_WEZTERM_CLI_TIMEOUT_MS = 10_000;
const COORDINATOR_PROMPT_SEND_ATTEMPTS = 4;
const COORDINATOR_PROMPT_RETRY_DELAY_MS = 500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isAgentId(value: string): value is AgentId {
  return (AGENT_IDS as readonly string[]).includes(value);
}

function isWorkerId(value: unknown): value is WorkerId {
  return typeof value === "string" && (WORKER_IDS as readonly string[]).includes(value);
}

function errorCode(error: unknown): string | undefined {
  return isRecord(error) && typeof error.code === "string"
    ? error.code
    : undefined;
}

export function resolveRepositoryRoot(
  startDir = dirname(fileURLToPath(import.meta.url)),
): string {
  let candidate = resolve(startDir);
  while (true) {
    if (
      existsSync(join(candidate, "package.json")) &&
      existsSync(join(candidate, "scripts", "agents"))
    ) {
      return candidate;
    }
    const parent = dirname(candidate);
    if (parent === candidate) {
      throw new Error("repository root could not be resolved");
    }
    candidate = parent;
  }
}

const root = resolveRepositoryRoot();

export function resolveRuntimeRoot(
  configured = process.env.AWOP_RUNTIME_ROOT,
): string {
  const value = String(configured ?? "").trim();
  if (!value) return join(root, "implementation-tasks/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(root, value);
}

const runtime = resolveRuntimeRoot();
const sessionPath = join(runtime, "session.json");
const coordinationScript = fileURLToPath(
  new URL("./coordination.js", import.meta.url),
);
const jevDecisionHelperScript = fileURLToPath(
  new URL("./jev-decision-helper.js", import.meta.url),
);
const jevAssessClientScript = fileURLToPath(
  new URL("./jev-assess-client.js", import.meta.url),
);
const jevAuditScript = fileURLToPath(
  new URL("./jev-audit.js", import.meta.url),
);
const jevHelperEndpointPath = join(runtime, "jev-assess", "helper.json");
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
  if (
    !isRecord(value) ||
    typeof value.transport !== "string" ||
    !isRecord(value.panes)
  ) {
    return false;
  }
  if (
    value.coordinator_command !== undefined &&
    typeof value.coordinator_command !== "string"
  ) {
    return false;
  }
  return Object.values(value.panes).every(
    (paneId) => typeof paneId === "string",
  );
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

function processAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readJevHelperEndpoint(): JevAssessmentHelperEndpoint | null {
  if (!existsSync(jevHelperEndpointPath)) return null;
  try {
    const value: unknown = JSON.parse(readFileSync(jevHelperEndpointPath, "utf8"));
    if (
      !isRecord(value) ||
      value.version !== 1 ||
      !Number.isInteger(value.pid) ||
      value.host !== "127.0.0.1" ||
      !Number.isInteger(value.port) ||
      typeof value.token !== "string" ||
      !value.token
    ) {
      return null;
    }
    return value as unknown as JevAssessmentHelperEndpoint;
  } catch {
    return null;
  }
}

function jevHelperEnvironment(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return {
    AWOP_RUNTIME_ROOT: runtime,
    ...(env.TYPESAFE_API_KEY ? { TYPESAFE_API_KEY: env.TYPESAFE_API_KEY } : {}),
    ...(env.TYPESAFE_BASE_URL ? { TYPESAFE_BASE_URL: env.TYPESAFE_BASE_URL } : {}),
    ...(env.TYPESAFE_DEFAULT_MODEL
      ? { TYPESAFE_DEFAULT_MODEL: env.TYPESAFE_DEFAULT_MODEL }
      : {}),
    ...(env.AWOP_JEV_TIMEOUT_MS
      ? { AWOP_JEV_TIMEOUT_MS: env.AWOP_JEV_TIMEOUT_MS }
      : {}),
    ...(env.AWOP_JEV_RETRY_COUNT
      ? { AWOP_JEV_RETRY_COUNT: env.AWOP_JEV_RETRY_COUNT }
      : {}),
  };
}

function ensureJevDecisionHelper(): JevAssessmentHelperEndpoint | null {
  const existing = readJevHelperEndpoint();
  if (existing && processAlive(existing.pid)) return existing;
  if (existsSync(jevHelperEndpointPath)) rmSync(jevHelperEndpointPath, { force: true });

  if (!String(process.env.TYPESAFE_API_KEY ?? "").trim()) {
    console.log(
      "Jev decision helper: disabled (TYPESAFE_API_KEY is not set in the session-starting shell)",
    );
    return null;
  }

  mkdirSync(dirname(jevHelperEndpointPath), { recursive: true });
  const child = spawn(process.execPath, [jevDecisionHelperScript], {
    cwd: root,
    env: jevHelperEnvironment(process.env),
    detached: true,
    stdio: "ignore",
  });
  child.unref();

  for (let attempt = 0; attempt < 40; attempt += 1) {
    sleepSync(50);
    const endpoint = readJevHelperEndpoint();
    if (endpoint && endpoint.pid === child.pid && processAlive(endpoint.pid)) {
      console.log(`Jev decision helper: RUNNING pid=${endpoint.pid}`);
      return endpoint;
    }
    if (!processAlive(child.pid ?? -1)) break;
  }

  if (child.pid && processAlive(child.pid)) {
    try {
      process.kill(child.pid, "SIGTERM");
    } catch {
      // Best effort cleanup.
    }
  }
  console.warn(
    "Jev decision helper could not start; Coordinator assessments will fail open.",
  );
  return null;
}

function stopJevDecisionHelper(): void {
  const endpoint = readJevHelperEndpoint();
  if (!endpoint) {
    rmSync(jevHelperEndpointPath, { force: true });
    return;
  }
  if (processAlive(endpoint.pid)) {
    try {
      process.kill(endpoint.pid, "SIGTERM");
    } catch {
      // Best effort cleanup.
    }
    for (let attempt = 0; attempt < 20 && processAlive(endpoint.pid); attempt += 1) {
      sleepSync(50);
    }
  }
  rmSync(jevHelperEndpointPath, { force: true });
}

function jevHelperStatus(): "RUNNING" | "STOPPED" | "STALE" {
  const endpoint = readJevHelperEndpoint();
  if (!endpoint) return "STOPPED";
  return processAlive(endpoint.pid) ? "RUNNING" : "STALE";
}

function runJevAssessment(args: string[]): void {
  const result = spawnSync(process.execPath, [jevAssessClientScript, ...args], {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
}

function availableAgentCommands(): string[] {
  return ["codex", "claude"].filter(commandExists);
}

export function resolveWezTermCommand({
  configured = process.env.AWOP_WEZTERM_COMMAND,
  pathAvailable = commandExists("wezterm"),
  macAppExists = existsSync(
    "/Applications/WezTerm.app/Contents/MacOS/wezterm",
  ),
}: ResolveWezTermOptions = {}): string | null {
  const explicit = String(configured ?? "").trim();
  if (explicit) return explicit;
  if (pathAvailable) return "wezterm";
  if (macAppExists) {
    return "/Applications/WezTerm.app/Contents/MacOS/wezterm";
  }
  return null;
}

export function resolveWezTermCliTimeoutMs(
  configured: unknown = process.env.AWOP_WEZTERM_CLI_TIMEOUT_MS,
): number {
  if (configured === undefined || configured === null || configured === "") {
    return DEFAULT_WEZTERM_CLI_TIMEOUT_MS;
  }
  const parsed = Number(configured);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_WEZTERM_CLI_TIMEOUT_MS;
  }
  return Math.min(
    Math.max(Math.trunc(parsed), MIN_WEZTERM_CLI_TIMEOUT_MS),
    MAX_WEZTERM_CLI_TIMEOUT_MS,
  );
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

export function execWezTerm(
  wezTermCommand: string,
  args: string[],
  options: ExecOptions = {},
) {
  const timeoutMs = resolveWezTermCliTimeoutMs(options.timeoutMs);
  const result = spawnSync(wezTermCommand, args, {
    cwd: root,
    encoding: "utf8",
    stdio: options.stdio ?? "pipe",
    timeout: timeoutMs,
    killSignal: "SIGTERM",
  });
  if (result.error) {
    if (options.allowFailure) return result;
    if (errorCode(result.error) === "ETIMEDOUT") {
      throw new Error(`WezTerm CLI timed out after ${timeoutMs}ms.`);
    }
    throw new Error("WezTerm CLI could not be executed.");
  }
  if (result.status !== 0 && !options.allowFailure) {
    throw new Error(
      `WezTerm CLI command failed with exit status ${result.status ?? "unknown"}.`,
    );
  }
  return result;
}

function listWezTermPaneIds(wezTermCommand: string): Set<string> | null {
  const result = execWezTerm(
    wezTermCommand,
    ["cli", "list", "--format", "json"],
    { allowFailure: true },
  );
  if (result.error || result.status !== 0) return null;
  try {
    const parsed: unknown = JSON.parse(String(result.stdout || "[]"));
    if (!Array.isArray(parsed)) return null;
    return new Set(
      parsed.flatMap((row: unknown) => {
        if (
          !isRecord(row) ||
          (typeof row.pane_id !== "string" &&
            typeof row.pane_id !== "number")
        ) {
          return [];
        }
        return [String(row.pane_id)];
      }),
    );
  } catch {
    return null;
  }
}

export function classifyWezTermSessionState(
  metadata: SessionMetadata | null,
  livePaneIds: ReadonlySet<string> | null,
): WezTermSessionState {
  if (!metadata || metadata.transport !== "wezterm" || !metadata.panes) {
    return "stopped";
  }
  if (livePaneIds === null) return "unavailable";
  const expected = AGENT_IDS.map((agentId) =>
    String(metadata.panes[agentId] ?? ""),
  );
  const count = expected.filter(
    (paneId) => paneId && livePaneIds.has(paneId),
  ).length;
  if (count === expected.length) return "running";
  if (count > 0) return "partial";
  return "stopped";
}

function wezTermSessionState(
  metadata: SessionMetadata | null,
  wezTermCommand: string,
): WezTermSessionState {
  return classifyWezTermSessionState(
    metadata,
    listWezTermPaneIds(wezTermCommand),
  );
}

export function isManagedSessionPane(
  metadata: SessionMetadata | null,
  paneId: unknown,
): boolean {
  const current = String(paneId ?? "").trim();
  if (!metadata || !current) return false;
  return Object.values(metadata.panes).some(
    (managedPaneId) => managedPaneId === current,
  );
}

const LEGACY_TUI_SUBMIT_INPUT = "\r";
const CODEX_KITTY_ENTER_INPUT = "\x1b[13u";

interface WezTermMessageInput {
  text: string;
  paste: boolean;
}

interface WezTermMessageResult {
  error?: unknown;
  status: number | null;
}

function isCodexAgentCommand(agentCommand: string | undefined): boolean {
  const command = String(agentCommand ?? "").trim();
  return command !== "" && basename(command) === "codex";
}

export function buildWezTermMessageInputs(
  message: string,
  agentCommand: string | undefined,
): readonly WezTermMessageInput[] {
  // Codex enables the kitty keyboard protocol in its TUI. A real Enter key is
  // encoded as CSI 13 u there; raw CR is only the legacy terminal encoding.
  const codex = isCodexAgentCommand(agentCommand);
  const submitInput = codex ? CODEX_KITTY_ENTER_INPUT : LEGACY_TUI_SUBMIT_INPUT;
  return Object.freeze([
    Object.freeze({ text: message, paste: codex }),
    Object.freeze({ text: submitInput, paste: false }),
  ]);
}

export function sendWezTermMessage(
  wezTermCommand: string,
  paneId: string | undefined,
  message: string,
  agentCommand: string | undefined,
  execute: (args: string[]) => WezTermMessageResult = (args) =>
    execWezTerm(wezTermCommand, args, { allowFailure: true }),
): boolean {
  if (!paneId) return false;
  for (const input of buildWezTermMessageInputs(message, agentCommand)) {
    const args = ["cli", "send-text", "--pane-id", String(paneId)];
    if (!input.paste) args.push("--no-paste");
    args.push(input.text);
    const result = execute(args);
    if (result.error || result.status !== 0) return false;
  }
  return true;
}

export function retrySuccessfulSend(
  send: () => boolean,
  attempts = COORDINATOR_PROMPT_SEND_ATTEMPTS,
  retryDelayMs = COORDINATOR_PROMPT_RETRY_DELAY_MS,
  sleep: (ms: number) => void = sleepSync,
): boolean {
  const maxAttempts = Math.max(1, Math.trunc(attempts));
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (send()) return true;
    if (attempt < maxAttempts && retryDelayMs > 0) sleep(retryDelayMs);
  }
  return false;
}

function sendCoordinatorRolePrompt(
  wezTermCommand: string,
  paneId: string | undefined,
  agentCommand: string | undefined,
): void {
  const prompt = buildRolePrompt(COORDINATOR_ID, runtime);
  const delivered = retrySuccessfulSend(() =>
    sendWezTermMessage(wezTermCommand, paneId, prompt, agentCommand),
  );
  if (!delivered) {
    throw new Error(
      `Coordinator initial prompt could not be delivered after ${COORDINATOR_PROMPT_SEND_ATTEMPTS} attempts. Session metadata was preserved; run start again to retry initialization.`,
    );
  }
}

function sessionCoordinatorCommand(metadata: SessionMetadata): string | undefined {
  return (
    metadata.coordinator_command ??
    resolveCoordinatorNotificationCommand(metadata.agent_command)
  );
}

function killWezTermPane(
  wezTermCommand: string,
  paneId: string | undefined,
): boolean {
  if (!paneId) return true;
  const result = execWezTerm(
    wezTermCommand,
    ["cli", "kill-pane", "--pane-id", String(paneId)],
    { allowFailure: true },
  );
  return !result.error && result.status === 0;
}

function killWezTermPanes(
  metadata: SessionMetadata | null,
  wezTermCommand: string,
): boolean {
  if (!metadata?.panes) return true;
  let succeeded = true;
  for (const agentId of [...WORKER_IDS, COORDINATOR_ID]) {
    if (!killWezTermPane(wezTermCommand, metadata.panes[agentId])) {
      succeeded = false;
    }
  }
  return succeeded;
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
    throw new Error(
      `WezTerm returned an invalid pane id: ${paneId || "<empty>"}`,
    );
  }
  return paneId;
}

function workerSplitArgs(
  panes: Partial<Record<AgentId, string>>,
  workerId: WorkerId,
): string[] {
  const coordinatorPane = panes[COORDINATOR_ID];
  if (!coordinatorPane) throw new Error("coordinator pane is unavailable");
  if (workerId === "worker-1") {
    return [
      "split-pane",
      "--pane-id",
      coordinatorPane,
      "--right",
      "--percent",
      "50",
    ];
  }
  if (workerId === "worker-2") {
    return [
      "split-pane",
      "--pane-id",
      coordinatorPane,
      "--bottom",
      "--percent",
      "50",
    ];
  }
  const anchor = panes["worker-1"] || coordinatorPane;
  return [
    "split-pane",
    "--pane-id",
    anchor,
    "--bottom",
    "--percent",
    "50",
  ];
}

function initializeCoordinationRuntime(): void {
  const result = spawnSync(process.execPath, [coordinationScript, "_validate"], {
    cwd: root,
    env: process.env,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(
      `failed to initialize agent runtime: ${String(result.stderr || result.stdout).trim()}`,
    );
  }
}

function startAgents(): void {
  const wezTermCommand = requireWezTermCommand();
  const existing = loadSessionMetadata();
  const transportState = wezTermSessionState(existing, wezTermCommand);
  if (transportState === "unavailable") {
    throw new Error(
      "WezTerm transport is unavailable. Check the WezTerm multiplexer/socket permission and retry; existing session metadata was preserved.",
    );
  }

  initializeCoordinationRuntime();
  ensureJevDecisionHelper();

  if (existing?.transport === "wezterm") {
    if (transportState === "running") {
      sendCoordinatorRolePrompt(
        wezTermCommand,
        existing.panes[COORDINATOR_ID],
        sessionCoordinatorCommand(existing),
      );
      console.log(
        `agent session already running with WezTerm: ${existing.session_name ?? sessionName()}`,
      );
      if (process.env.AWOP_AGENTS_NO_ATTACH !== "1") {
        execWezTerm(
          wezTermCommand,
          [
            "cli",
            "activate-pane",
            "--pane-id",
            String(existing.panes[COORDINATOR_ID]),
          ],
          { allowFailure: true },
        );
      }
      return;
    }
    if (transportState === "partial") {
      if (isManagedSessionPane(existing, process.env.WEZTERM_PANE)) {
        throw new Error(
          "Refusing to replace a PARTIAL agent session from inside one of its managed panes. Use an external shell after WezTerm transport is healthy.",
        );
      }
      if (!killWezTermPanes(existing, wezTermCommand)) {
        throw new Error(
          "Could not clean the PARTIAL WezTerm agent session; no new session was started.",
        );
      }
      const afterCleanup = wezTermSessionState(existing, wezTermCommand);
      if (afterCleanup !== "stopped") {
        throw new Error(
          "PARTIAL WezTerm agent session cleanup could not be verified; no new session was started.",
        );
      }
    }
  }

  const agentCommand = selectAgentCommand(
    process.env.AWOP_AGENT_COMMAND,
    availableAgentCommands(),
  );
  const coordinatorCommand = resolveCoordinatorNotificationCommand(agentCommand);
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
      agentCommand,
      runtime,
    );
  }

  execWezTerm(
    wezTermCommand,
    [
      "cli",
      "set-tab-title",
      "--pane-id",
      panes[COORDINATOR_ID],
      "AWOP Agents",
    ],
    { allowFailure: true },
  );

  const metadata: SessionMetadata = {
    version: 5,
    transport: "wezterm",
    session_name: sessionName(),
    agent_command: agentCommand,
    coordinator_command: coordinatorCommand,
    wezterm_command: wezTermCommand,
    worker_mode: "codex-exec",
    panes,
    started_at: now(),
    stopped_at: null,
  };
  saveSessionMetadata(metadata);

  console.log(
    `started Coordinator + 3 fixed Worker hosts using: ${agentCommand}`,
  );
  console.log(
    `Workers keep their panes; each Task runs through codex exec using ${WORKER_MODEL_POLICY}`,
  );
  console.log(`WezTerm session: ${sessionName()}`);

  if (process.env.AWOP_AGENTS_NO_ATTACH !== "1") {
    execWezTerm(
      wezTermCommand,
      [
        "cli",
        "activate-pane",
        "--pane-id",
        panes[COORDINATOR_ID],
      ],
      { allowFailure: true },
    );
  }
}

function stopAgents(): void {
  const metadata = loadSessionMetadata();
  if (!metadata) {
    stopJevDecisionHelper();
    console.log(`agent session is not running: ${sessionName()}`);
    return;
  }

  const wezTermCommand = metadata.wezterm_command || resolveWezTermCommand();
  if (!wezTermCommand) {
    throw new Error(
      "WezTerm CLI is unavailable; no panes were killed and session metadata was preserved.",
    );
  }

  const state = wezTermSessionState(metadata, wezTermCommand);
  if (state === "unavailable") {
    throw new Error(
      "WezTerm transport is unavailable; no panes were killed and session metadata was preserved. Fix the multiplexer/socket permission before retrying stop.",
    );
  }
  if (state === "stopped") {
    stopJevDecisionHelper();
    saveSessionMetadata({ ...metadata, stopped_at: now() });
    console.log(
      `agent panes are already stopped; stale session metadata marked stopped: ${metadata.session_name ?? sessionName()}`,
    );
    return;
  }
  if (isManagedSessionPane(metadata, process.env.WEZTERM_PANE)) {
    throw new Error(
      "Refusing to stop the managed agent session from inside one of its own panes. Run stop from an external shell.",
    );
  }
  if (!killWezTermPanes(metadata, wezTermCommand)) {
    throw new Error(
      "One or more WezTerm panes could not be stopped; session metadata was preserved for recovery.",
    );
  }
  stopJevDecisionHelper();
  saveSessionMetadata({ ...metadata, stopped_at: now() });
  console.log(
    `stopped agent session: ${metadata.session_name ?? sessionName()} (WezTerm)`,
  );
}

function statusAgents(): void {
  const metadata = loadSessionMetadata();
  const wezTermCommand = metadata?.wezterm_command || resolveWezTermCommand();
  const state: WezTermSessionState =
    metadata && wezTermCommand
      ? wezTermSessionState(metadata, wezTermCommand)
      : metadata
        ? "unavailable"
        : "stopped";

  const displayState =
    state === "running"
      ? "RUNNING"
      : state === "partial"
        ? "PARTIAL"
        : state === "unavailable"
          ? "UNAVAILABLE"
          : "STOPPED";
  console.log(
    `Session: ${displayState} (WezTerm)${metadata?.agent_command ? ` command=${metadata.agent_command}` : ""}`,
  );
  if (state === "unavailable") {
    console.log(
      "WezTerm transport cannot be inspected. Session metadata is preserved and STOPPED is not assumed.",
    );
  }
  console.log("Agents");
  console.log(`  coordinator: ${displayState}`);
  console.log(`  jev-decision-helper: ${jevHelperStatus()}`);
  for (const workerId of WORKER_IDS) {
    console.log(
      `  ${workerId}: host=${displayState} model-policy=${WORKER_MODEL_POLICY} execution=codex-exec`,
    );
  }
  delegateToCoordination(["_status"]);
}

function notifyAgent(
  agentIdArg: string | undefined,
  message: string,
): boolean {
  if (!agentIdArg || !isAgentId(agentIdArg)) return false;
  if (isWorkerId(agentIdArg)) {
    // Fixed Worker hosts poll coordination state. Do not write Task notifications into their TTY stdin.
    return true;
  }
  const metadata = loadSessionMetadata();
  const paneId = metadata?.panes?.[agentIdArg];
  if (!paneId) return false;

  const wezTermCommand = metadata.wezterm_command || resolveWezTermCommand();
  if (!wezTermCommand) return false;
  const state = wezTermSessionState(metadata, wezTermCommand);
  if (state === "stopped" || state === "unavailable") return false;

  return retrySuccessfulSend(() =>
    sendWezTermMessage(
      wezTermCommand,
      paneId,
      message,
      sessionCoordinatorCommand(metadata),
    ),
  );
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
  Codex CLI authenticated and available to AWOP_BASE_AGENT_COMMAND (default: codex).

Worker model:
  ${WORKER_MODEL_POLICY}

Optional environment:
  AWOP_WEZTERM_COMMAND=/Applications/WezTerm.app/Contents/MacOS/wezterm
  AWOP_WEZTERM_CLI_TIMEOUT_MS=2000
  AWOP_BASE_AGENT_COMMAND=codex
  AWOP_AGENT_SESSION='awop-agents'
  AWOP_AGENTS_NO_ATTACH=1
  AWOP_WORKER_POLL_MS=500
  AWOP_JEV_SHADOW=1
  AWOP_JEV_TIMEOUT_MS=2000
  AWOP_JEV_RETRY_COUNT=1
  AWOP_JEV_CANARY=1
  AWOP_JEV_CANARY_MIN_CONFIDENCE=0.80
  AWOP_JEV_EVALUATION=1
  TYPESAFE_API_KEY='<local secret>'
  TYPESAFE_DEFAULT_MODEL='jev-latest'
  TYPESAFE_BASE_URL='https://api.typesafe.ai'

Jev shadow mode records comparison telemetry under implementation-tasks/runtime/jev-shadow.
AWOP_JEV_CANARY=1 enables a guarded first-attempt max→high canary when Jev also selects high with sufficient confidence; retries revert to the persisted heuristic route.
When TYPESAFE_API_KEY is available at session start, a non-LLM Jev decision helper is also started for Coordinator-only on-demand assessments.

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
    if (command === "_notify") {
      const [agentId, ...messageParts] = args;
      const ok = notifyAgent(agentId, messageParts.join(" "));
      process.exitCode = ok ? 0 : 1;
      return;
    }
    if (command === "_jev-assess") {
      runJevAssessment(args);
      return;
    }
    if (command === "_jev-outcome") {
      runJevAssessment(["--outcome", ...args]);
      return;
    }
    if (command === "_jev-audit") {
      const result = spawnSync(process.execPath, [jevAuditScript], {
        cwd: root,
        env: process.env,
        stdio: "inherit",
      });
      if (result.error) throw result.error;
      if (result.status !== 0) process.exitCode = result.status ?? 1;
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

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
