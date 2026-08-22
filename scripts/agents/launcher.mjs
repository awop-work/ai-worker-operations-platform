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
  buildPaneShellCommand,
  buildRolePrompt,
  selectAgentCommand,
} from "./coordination-lib.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export function resolveRuntimeRoot(configured = process.env.AWOP_RUNTIME_ROOT) {
  const value = String(configured ?? "").trim();
  if (!value) return join(root, ".agents/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(root, value);
}

const runtime = resolveRuntimeRoot();
const sessionPath = join(runtime, "session.json");
const coordinationScript = join(root, "scripts/agents/coordination.mjs");
const defaultSessionName = "awop-agents";

function now() {
  return new Date().toISOString();
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function shellCommandQuote(value) {
  return `'${String(value).replaceAll("'", `'"'"'`)}'`;
}

function commandExists(command) {
  const result = spawnSync("sh", ["-c", `command -v ${shellCommandQuote(command)} >/dev/null 2>&1`], {
    stdio: "ignore",
  });
  return result.status === 0;
}

function sessionName() {
  return process.env.AWOP_AGENT_SESSION?.trim() || defaultSessionName;
}

function loadSessionMetadata() {
  if (!existsSync(sessionPath)) return null;
  try {
    return JSON.parse(readFileSync(sessionPath, "utf8"));
  } catch {
    return null;
  }
}

function saveSessionMetadata(metadata) {
  mkdirSync(runtime, { recursive: true });
  writeFileSync(sessionPath, `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
}

function availableAgentCommands() {
  return ["codex", "claude"].filter(commandExists);
}

export function resolveWezTermCommand({
  configured = process.env.AWOP_WEZTERM_COMMAND,
  pathAvailable = commandExists("wezterm"),
  macAppExists = existsSync("/Applications/WezTerm.app/Contents/MacOS/wezterm"),
} = {}) {
  const explicit = String(configured ?? "").trim();
  if (explicit) return explicit;
  if (pathAvailable) return "wezterm";
  if (macAppExists) return "/Applications/WezTerm.app/Contents/MacOS/wezterm";
  return null;
}

function requireWezTermCommand() {
  const command = resolveWezTermCommand();
  if (!command) {
    throw new Error(
      "WezTerm CLI was not found. Run this command from WezTerm or set AWOP_WEZTERM_COMMAND=/Applications/WezTerm.app/Contents/MacOS/wezterm.",
    );
  }
  return command;
}

function execWezTerm(wezTermCommand, args, options = {}) {
  const result = spawnSync(wezTermCommand, args, {
    cwd: root,
    encoding: "utf8",
    stdio: options.stdio ?? "pipe",
  });
  if (result.error) throw result.error;
  if (result.status !== 0 && !options.allowFailure) {
    throw new Error(
      `wezterm ${args.join(" ")} failed: ${(result.stderr || result.stdout || "unknown error").trim()}`,
    );
  }
  return result;
}

function listWezTermPaneIds(wezTermCommand) {
  const result = execWezTerm(wezTermCommand, ["cli", "list", "--format", "json"], {
    allowFailure: true,
  });
  if (result.status !== 0) return new Set();
  try {
    const rows = JSON.parse(result.stdout || "[]");
    return new Set(rows.map((row) => String(row.pane_id)));
  } catch {
    return new Set();
  }
}

function wezTermSessionState(metadata, wezTermCommand) {
  if (!metadata || metadata.transport !== "wezterm" || !metadata.panes) return "stopped";
  const live = listWezTermPaneIds(wezTermCommand);
  const expected = AGENT_IDS.map((agentId) => String(metadata.panes[agentId] ?? ""));
  const count = expected.filter((paneId) => paneId && live.has(paneId)).length;
  if (count === expected.length) return "running";
  if (count > 0) return "partial";
  return "stopped";
}

function sendWezTermMessage(wezTermCommand, paneId, message) {
  if (!paneId) return false;
  const result = execWezTerm(
    wezTermCommand,
    ["cli", "send-text", "--pane-id", String(paneId), "--no-paste", `${message}\n`],
    { allowFailure: true },
  );
  return result.status === 0;
}

function killWezTermPanes(metadata, wezTermCommand) {
  if (!metadata?.panes) return;
  for (const agentId of [...WORKER_IDS, COORDINATOR_ID]) {
    const paneId = metadata.panes[agentId];
    if (!paneId) continue;
    execWezTerm(wezTermCommand, ["cli", "kill-pane", "--pane-id", String(paneId)], {
      allowFailure: true,
    });
  }
}

function spawnWezTermPane(wezTermCommand, args, agentId, agentCommand, runtimeRoot) {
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
  const paneId = result.stdout.trim();
  if (!/^\d+$/.test(paneId)) {
    throw new Error(`WezTerm returned an invalid pane id: ${paneId || "<empty>"}`);
  }
  return paneId;
}

function initializeCoordinationRuntime() {
  const result = spawnSync(process.execPath, [coordinationScript, "_validate"], {
    cwd: root,
    env: process.env,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`failed to initialize agent runtime: ${(result.stderr || result.stdout).trim()}`);
  }
}

function startAgents() {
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
  const panes = {};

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
    agentCommand,
    runtime,
  );
  panes["worker-2"] = spawnWezTermPane(
    wezTermCommand,
    ["split-pane", "--pane-id", panes[COORDINATOR_ID], "--bottom", "--percent", "50"],
    "worker-2",
    agentCommand,
    runtime,
  );
  panes["worker-3"] = spawnWezTermPane(
    wezTermCommand,
    ["split-pane", "--pane-id", panes["worker-1"], "--bottom", "--percent", "50"],
    "worker-3",
    agentCommand,
    runtime,
  );

  execWezTerm(
    wezTermCommand,
    ["cli", "set-tab-title", "--pane-id", panes[COORDINATOR_ID], "AWOP Agents"],
    { allowFailure: true },
  );

  const metadata = {
    version: 3,
    transport: "wezterm",
    session_name: sessionName(),
    agent_command: agentCommand,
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

  console.log(`started Coordinator + 3 Workers using: ${agentCommand}`);
  console.log(`WezTerm session: ${sessionName()}`);

  if (process.env.AWOP_AGENTS_NO_ATTACH !== "1") {
    execWezTerm(
      wezTermCommand,
      ["cli", "activate-pane", "--pane-id", panes[COORDINATOR_ID]],
      { allowFailure: true },
    );
  }
}

function stopAgents() {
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

function statusAgents() {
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
  console.log("Agents");
  console.log(`  coordinator: ${displayState}`);
  delegateToCoordination(["_status"]);
}

function notifyAgent(agentId, message) {
  if (!AGENT_IDS.includes(agentId)) return false;
  const metadata = loadSessionMetadata();
  if (!metadata?.panes?.[agentId]) return false;

  const wezTermCommand = metadata.wezterm_command || resolveWezTermCommand();
  if (!wezTermCommand) return false;
  if (wezTermSessionState(metadata, wezTermCommand) === "stopped") return false;

  return sendWezTermMessage(wezTermCommand, metadata.panes[agentId], message);
}

function delegateToCoordination(args) {
  const result = spawnSync(process.execPath, [coordinationScript, ...args], {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
}

function printUsage() {
  console.log(`Usage:
  npm run agents -- start
  npm run agents -- status
  npm run agents -- stop

Requirements:
  WezTerm with its CLI available.

Optional environment:
  AWOP_WEZTERM_COMMAND=/Applications/WezTerm.app/Contents/MacOS/wezterm
  AWOP_AGENT_COMMAND='codex'   # or claude / custom command
  AWOP_AGENT_SESSION='awop-agents'
  AWOP_AGENTS_NO_ATTACH=1

Internal commands are used by the Coordinator/Workers automatically and are intentionally omitted from normal usage.`);
}

function main() {
  const [command, ...args] = process.argv.slice(2);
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

    if (["help", "--help", "-h"].includes(command)) {
      printUsage();
      return;
    }

    if (command?.startsWith("_")) {
      delegateToCoordination([command, ...args]);
      return;
    }

    printUsage();
    process.exitCode = 1;
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
