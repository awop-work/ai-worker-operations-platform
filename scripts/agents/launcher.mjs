#!/usr/bin/env node
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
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
const runtime = join(root, ".agents/runtime");
const sessionPath = join(runtime, "session.json");
const runtimeBin = join(runtime, "bin");
const coordinationScript = join(root, "scripts/agents/coordination.mjs");
const wezTermShimScript = join(root, "scripts/agents/wezterm-tmux-shim.mjs");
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

function resolveWezTermCommand() {
  const configured = process.env.AWOP_WEZTERM_COMMAND?.trim();
  if (configured) return configured;
  if (commandExists("wezterm")) return "wezterm";
  const macApp = "/Applications/WezTerm.app/Contents/MacOS/wezterm";
  if (existsSync(macApp)) return macApp;
  return null;
}

export function selectTerminalTransport({
  configured = process.env.AWOP_AGENT_TERMINAL,
  wezTermDetected = Boolean(process.env.WEZTERM_PANE || process.env.TERM_PROGRAM === "WezTerm"),
  wezTermCommand = resolveWezTermCommand(),
  tmuxAvailable = commandExists("tmux"),
} = {}) {
  const requested = String(configured ?? "auto").trim().toLowerCase() || "auto";
  if (!["auto", "wezterm", "tmux"].includes(requested)) {
    throw new Error("AWOP_AGENT_TERMINAL must be auto, wezterm, or tmux");
  }

  if (requested === "wezterm") {
    if (!wezTermCommand) {
      throw new Error(
        "WezTerm launcher requested but WezTerm CLI was not found. Set AWOP_WEZTERM_COMMAND or ensure the wezterm CLI is installed.",
      );
    }
    return { transport: "wezterm", wezTermCommand };
  }

  if (requested === "tmux") {
    if (!tmuxAvailable) {
      throw new Error("tmux launcher requested but tmux was not found. On macOS install it with: brew install tmux");
    }
    return { transport: "tmux", wezTermCommand: null };
  }

  if (wezTermDetected) {
    if (!wezTermCommand) {
      throw new Error(
        "WezTerm is the current terminal, but its CLI was not found. Set AWOP_WEZTERM_COMMAND=/Applications/WezTerm.app/Contents/MacOS/wezterm if needed.",
      );
    }
    return { transport: "wezterm", wezTermCommand };
  }

  if (tmuxAvailable) return { transport: "tmux", wezTermCommand: null };
  if (wezTermCommand) return { transport: "wezterm", wezTermCommand };

  throw new Error(
    "No supported terminal multiplexer found. Run inside WezTerm or install tmux; you can also set AWOP_AGENT_TERMINAL and AWOP_WEZTERM_COMMAND explicitly.",
  );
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
  const result = execWezTerm(wezTermCommand, ["cli", "list", "--format", "json"], { allowFailure: true });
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

function killWezTermPanes(metadata, wezTermCommand) {
  if (!metadata?.panes) return;
  const order = [...WORKER_IDS, COORDINATOR_ID];
  for (const agentId of order) {
    const paneId = metadata.panes[agentId];
    if (!paneId) continue;
    execWezTerm(wezTermCommand, ["cli", "kill-pane", "--pane-id", String(paneId)], {
      allowFailure: true,
    });
  }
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

function paneCommand(agentId, agentCommand) {
  return buildPaneShellCommand(root, agentId, agentCommand);
}

function spawnWezTermPane(wezTermCommand, args, agentId, agentCommand) {
  const result = execWezTerm(wezTermCommand, [
    "cli",
    ...args,
    "--cwd",
    root,
    "--",
    "sh",
    "-lc",
    paneCommand(agentId, agentCommand),
  ]);
  const paneId = result.stdout.trim();
  if (!/^\d+$/.test(paneId)) throw new Error(`WezTerm returned an invalid pane id: ${paneId || "<empty>"}`);
  return paneId;
}

function ensureWezTermShim() {
  mkdirSync(runtimeBin, { recursive: true });
  const shimPath = join(runtimeBin, "tmux");
  const body = `#!/bin/sh\nexec ${shellCommandQuote(process.execPath)} ${shellCommandQuote(wezTermShimScript)} "$@"\n`;
  writeFileSync(shimPath, body, "utf8");
  chmodSync(shimPath, 0o755);
  return shimPath;
}

function withWezTermShimEnv(env = process.env) {
  ensureWezTermShim();
  return {
    ...env,
    PATH: `${runtimeBin}:${env.PATH ?? ""}`,
  };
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

function startWezTerm(wezTermCommand) {
  initializeCoordinationRuntime();
  const existing = loadSessionMetadata();
  if (existing?.transport === "wezterm") {
    const state = wezTermSessionState(existing, wezTermCommand);
    if (state === "running") {
      console.log(`agent session already running with WezTerm: ${existing.session_name ?? sessionName()}`);
      if (process.env.AWOP_AGENTS_NO_ATTACH !== "1") {
        execWezTerm(wezTermCommand, ["cli", "activate-pane", "--pane-id", String(existing.panes[COORDINATOR_ID])], {
          allowFailure: true,
        });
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
  );
  panes["worker-1"] = spawnWezTermPane(
    wezTermCommand,
    ["split-pane", "--pane-id", panes[COORDINATOR_ID], "--right", "--percent", "50"],
    "worker-1",
    agentCommand,
  );
  panes["worker-2"] = spawnWezTermPane(
    wezTermCommand,
    ["split-pane", "--pane-id", panes[COORDINATOR_ID], "--bottom", "--percent", "50"],
    "worker-2",
    agentCommand,
  );
  panes["worker-3"] = spawnWezTermPane(
    wezTermCommand,
    ["split-pane", "--pane-id", panes["worker-1"], "--bottom", "--percent", "50"],
    "worker-3",
    agentCommand,
  );

  execWezTerm(
    wezTermCommand,
    ["cli", "set-tab-title", "--pane-id", panes[COORDINATOR_ID], "AWOP Agents"],
    { allowFailure: true },
  );

  ensureWezTermShim();
  const metadata = {
    version: 2,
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
  for (const agentId of AGENT_IDS) sendWezTermMessage(wezTermCommand, panes[agentId], buildRolePrompt(agentId));

  console.log(`started Coordinator + 3 Workers using: ${agentCommand}`);
  console.log(`transport: wezterm (${sessionName()})`);
  if (process.env.AWOP_AGENTS_NO_ATTACH !== "1") {
    execWezTerm(wezTermCommand, ["cli", "activate-pane", "--pane-id", panes[COORDINATOR_ID]], {
      allowFailure: true,
    });
  }
}

function stopWezTerm(metadata, wezTermCommand) {
  const state = wezTermSessionState(metadata, wezTermCommand);
  if (state === "stopped") {
    console.log(`agent session is not running: ${metadata?.session_name ?? sessionName()}`);
    return;
  }
  killWezTermPanes(metadata, wezTermCommand);
  saveSessionMetadata({ ...metadata, stopped_at: now() });
  console.log(`stopped agent session: ${metadata.session_name ?? sessionName()} (wezterm)`);
}

function delegateToCoordination(args, env = process.env) {
  const result = spawnSync(process.execPath, [coordinationScript, ...args], {
    cwd: root,
    env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

function delegateWithCurrentTransport(args) {
  const metadata = loadSessionMetadata();
  if (metadata?.transport === "wezterm") {
    delegateToCoordination(args, withWezTermShimEnv());
    return;
  }
  delegateToCoordination(args);
}

function printUsage() {
  console.log(`Usage:\n  npm run agents -- start\n  npm run agents -- status\n  npm run agents -- stop\n\nTerminal selection:\n  WezTerm is used natively when the command runs inside WezTerm.\n  tmux is used as the fallback outside WezTerm.\n\nOptional environment:\n  AWOP_AGENT_TERMINAL=auto|wezterm|tmux\n  AWOP_WEZTERM_COMMAND=/Applications/WezTerm.app/Contents/MacOS/wezterm\n  AWOP_AGENT_COMMAND='codex'   # or claude / custom command\n  AWOP_AGENT_SESSION='awop-agents'\n  AWOP_AGENTS_NO_ATTACH=1\n\nInternal commands are used by the Coordinator/Workers automatically and are intentionally omitted from normal usage.`);
}

function main() {
  const [command, ...args] = process.argv.slice(2);
  try {
    if (command === "start") {
      const selected = selectTerminalTransport();
      if (selected.transport === "wezterm") startWezTerm(selected.wezTermCommand);
      else delegateToCoordination(["start"]);
      return;
    }

    if (command === "stop") {
      const metadata = loadSessionMetadata();
      if (metadata?.transport === "wezterm") {
        const wezTermCommand = metadata.wezterm_command || resolveWezTermCommand();
        if (!wezTermCommand) throw new Error("cannot stop WezTerm agent panes because the WezTerm CLI is unavailable");
        stopWezTerm(metadata, wezTermCommand);
      } else {
        delegateToCoordination(["stop"]);
      }
      return;
    }

    if (command === "status") {
      const metadata = loadSessionMetadata();
      if (metadata?.transport === "wezterm") console.log("Transport: wezterm");
      else if (metadata) console.log("Transport: tmux");
      delegateWithCurrentTransport(["status"]);
      return;
    }

    if (["help", "--help", "-h"].includes(command)) {
      printUsage();
      return;
    }

    if (command?.startsWith("_")) {
      delegateWithCurrentTransport([command, ...args]);
      return;
    }

    printUsage();
    process.exitCode = 1;
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
