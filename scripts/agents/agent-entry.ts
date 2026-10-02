#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AGENT_IDS,
  COORDINATOR_ID,
  type AgentId,
  buildRolePrompt,
} from "./coordination-lib.js";

const workerHostScript = fileURLToPath(new URL("./worker-host.js", import.meta.url));

export type AgentInvocation = Readonly<{
  kind: "coordinator" | "worker-host";
  command: string;
  args: readonly string[];
}>;

function isAgentId(value: unknown): value is AgentId {
  return typeof value === "string" && (AGENT_IDS as readonly string[]).includes(value);
}

function baseAgentCommand(env: NodeJS.ProcessEnv): string {
  const value = String(env.AWOP_BASE_AGENT_COMMAND ?? "codex").trim();
  if (!value) throw new Error("AWOP_BASE_AGENT_COMMAND must not be empty");
  if (/\s/u.test(value)) {
    throw new Error("AWOP_BASE_AGENT_COMMAND must be one executable path/name without arguments");
  }
  return value;
}

export function buildAgentInvocation(
  agentIdInput: unknown,
  env: NodeJS.ProcessEnv = process.env,
): AgentInvocation {
  if (!isAgentId(agentIdInput)) throw new Error("AWOP_AGENT_ID is invalid");

  if (agentIdInput === COORDINATOR_ID) {
    return Object.freeze({
      kind: "coordinator",
      command: baseAgentCommand(env),
      args: Object.freeze([
        buildRolePrompt(COORDINATOR_ID, env.AWOP_RUNTIME_ROOT),
      ]),
    });
  }

  return Object.freeze({
    kind: "worker-host",
    command: process.execPath,
    args: Object.freeze([workerHostScript]),
  });
}

export function resolveCoordinatorNotificationCommand(
  launchCommand: unknown,
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const command = String(launchCommand ?? "").trim();
  if (!command) return undefined;

  const entryPoint = command
    .split(/\s+/u)
    .at(-1)
    ?.replace(/^['"]|['"]$/gu, "");
  if (!entryPoint || basename(entryPoint) !== "agent-entry.js") return command;

  return buildAgentInvocation(COORDINATOR_ID, env).command;
}

export function main(): void {
  try {
    const invocation = buildAgentInvocation(process.env.AWOP_AGENT_ID, process.env);
    const result = spawnSync(invocation.command, invocation.args, {
      cwd: process.cwd(),
      env: process.env,
      stdio: "inherit",
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } catch (error: unknown) {
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
