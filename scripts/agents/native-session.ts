#!/usr/bin/env node
import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { COORDINATOR_ID } from "./coordination-lib.js";
import { WORKER_MODEL } from "./risk-routing.js";
import { NATIVE_MAX_CONCURRENT_THREADS } from "./native-subagents.js";

export interface NativeSessionInvocation {
  command: string;
  args: readonly string[];
  env: NodeJS.ProcessEnv;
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
const coordinationScript = fileURLToPath(new URL("./coordination.js", import.meta.url));

export function resolveRuntimeRoot(configured = process.env.AWOP_RUNTIME_ROOT): string {
  const value = String(configured ?? "").trim();
  if (!value) return join(root, "implementation-tasks/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(root, value);
}

function baseCodexCommand(env: NodeJS.ProcessEnv): string {
  const value = String(env.AWOP_BASE_AGENT_COMMAND ?? "codex").trim();
  if (!value) throw new Error("AWOP_BASE_AGENT_COMMAND must not be empty");
  if (/\s/u.test(value)) {
    throw new Error("AWOP_BASE_AGENT_COMMAND must be one executable path/name without arguments");
  }
  return value;
}

function isWithinDirectory(parent: string, candidate: string): boolean {
  const rel = relative(resolve(parent), resolve(candidate));
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function coordinatorPrompt(runtimeRoot: string): string {
  return [
    "You are the single AWOP Coordinator running the experimental Codex Native Subagents execution mode.",
    "Read AGENTS.md, .agents/coordination/coordinator.md, and .agents/coordination/native-subagents.md before handling development work.",
    `AWOP_RUNTIME_ROOT is ${runtimeRoot}.`,
    "Keep AWOP Task state, dependency checks, write_scope reservation, Risk/Complexity routing, Report validation, and ACCEPTED decisions authoritative.",
    "Use logical worker-1 through worker-3 only as AWOP scheduling slots; execute their Tasks with ephemeral Native Subagents according to native-subagents.md.",
    "Every Native Subagent must use fork_turns=none and the model/reasoning values returned by _native-prepare.",
    "Do not let a Native Subagent spawn descendants or directly run AWOP lifecycle commands.",
    "If Native Subagent spawn, delivery, execution, or result handoff fails, use the documented task-level codex exec fallback from the current repository state.",
    "Wait for the user's development request after completing this startup read.",
  ].join(" ");
}

function initializeRuntime(repositoryRoot: string, runtimeRoot: string, env: NodeJS.ProcessEnv): void {
  const result = spawnSync(process.execPath, [coordinationScript, "_validate"], {
    cwd: repositoryRoot,
    env: {
      ...env,
      AWOP_AGENT_ID: COORDINATOR_ID,
      AWOP_RUNTIME_ROOT: runtimeRoot,
    },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `failed to initialize AWOP coordination runtime: ${String(result.stderr || result.stdout || "unknown error").trim()}`,
    );
  }
}

export function buildNativeSessionInvocation(
  repositoryRoot = root,
  runtimeRoot = resolveRuntimeRoot(),
  env: NodeJS.ProcessEnv = process.env,
): NativeSessionInvocation {
  const args: string[] = [
    "--cd",
    repositoryRoot,
    "--sandbox",
    "workspace-write",
    "-c",
    "features.multi_agent_v2.enabled=true",
    "-c",
    `features.multi_agent_v2.max_concurrent_threads_per_session=${NATIVE_MAX_CONCURRENT_THREADS}`,
    "-c",
    "features.multi_agent_v2.expose_spawn_agent_model_overrides=true",
    "-c",
    "features.multi_agent_v2.wait_agent_enabled=true",
    "-c",
    "agents.enabled=true",
    "-c",
    `agents.default_subagent_model=\"${WORKER_MODEL}\"`,
    "-c",
    'agents.default_subagent_reasoning_effort="medium"',
  ];
  if (!isWithinDirectory(repositoryRoot, runtimeRoot)) {
    args.push("--add-dir", runtimeRoot);
  }
  args.push(coordinatorPrompt(runtimeRoot));

  return Object.freeze({
    command: baseCodexCommand(env),
    args: Object.freeze(args),
    env: Object.freeze({
      ...env,
      AWOP_AGENT_ID: COORDINATOR_ID,
      AWOP_RUNTIME_ROOT: runtimeRoot,
      AWOP_WORKER_EXECUTION: "native-subagents",
    }),
  });
}

export function main(): void {
  try {
    const runtimeRoot = resolveRuntimeRoot();
    initializeRuntime(root, runtimeRoot, process.env);
    const invocation = buildNativeSessionInvocation(root, runtimeRoot, process.env);
    console.log(
      `starting AWOP Coordinator with Codex Native Subagents: ${WORKER_MODEL}, up to ${NATIVE_MAX_CONCURRENT_THREADS - 1} child agents`,
    );
    const result = spawnSync(invocation.command, invocation.args, {
      cwd: root,
      env: invocation.env,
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
