#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AGENT_IDS,
  COORDINATOR_ID,
  type AgentId,
  type WorkerId,
} from "./coordination-lib.js";
import {
  WORKER_MODEL,
  WORKER_REASONING_EFFORTS,
  type ReasoningEffort,
} from "./risk-routing.js";

export type AgentInvocation = Readonly<{
  command: string;
  args: readonly string[];
  model: string | null;
  reasoningEffort: ReasoningEffort | null;
}>;

function isAgentId(value: unknown): value is AgentId {
  return (
    typeof value === "string" &&
    (AGENT_IDS as readonly string[]).includes(value)
  );
}

function baseAgentCommand(env: NodeJS.ProcessEnv): string {
  const value = String(env.AWOP_BASE_AGENT_COMMAND ?? "codex").trim();
  if (!value) throw new Error("AWOP_BASE_AGENT_COMMAND must not be empty");
  if (/\s/u.test(value)) {
    throw new Error(
      "AWOP_BASE_AGENT_COMMAND must be one executable path/name without arguments",
    );
  }
  return value;
}

export function buildAgentInvocation(
  agentIdInput: unknown,
  env: NodeJS.ProcessEnv = process.env,
): AgentInvocation {
  if (!isAgentId(agentIdInput)) throw new Error("AWOP_AGENT_ID is invalid");
  const command = baseAgentCommand(env);

  if (agentIdInput === COORDINATOR_ID) {
    return Object.freeze({
      command,
      args: Object.freeze([]),
      model: null,
      reasoningEffort: null,
    });
  }

  const workerId = agentIdInput as WorkerId;
  const reasoningEffort = WORKER_REASONING_EFFORTS[workerId];
  return Object.freeze({
    command,
    args: Object.freeze([
      "--model",
      WORKER_MODEL,
      "-c",
      `model_reasoning_effort=${reasoningEffort}`,
    ]),
    model: WORKER_MODEL,
    reasoningEffort,
  });
}

export function main(): void {
  try {
    const invocation = buildAgentInvocation(process.env.AWOP_AGENT_ID);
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
