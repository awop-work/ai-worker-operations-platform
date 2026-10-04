#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync, mkdtempSync, realpathSync, renameSync, symlinkSync } from "node:fs";
import { join, relative } from "node:path";

const launcherScript = fileURLToPath(new URL("./launcher.js", import.meta.url));

// Each Host keeps its resolved generation for its entire lifetime. Publish only
// after tsc succeeds; never remove a generation that a running Host may use.
export function buildAgents(repositoryRoot = process.cwd()): number {
  const builds = join(repositoryRoot, "dist", "repository-agents-builds");
  mkdirSync(builds, { recursive: true });
  const generation = mkdtempSync(join(builds, "build-"));
  const result = spawnSync(process.execPath, [
    join(repositoryRoot, "node_modules", "typescript", "bin", "tsc"),
    "-p", join(repositoryRoot, "tsconfig.agents.json"), "--outDir", generation,
  ], { cwd: repositoryRoot, stdio: "inherit" });
  if (result.error || result.status !== 0) return result.status ?? 1;
  const pointer = join(repositoryRoot, "dist", "repository-agents-current");
  const temporaryPointer = `${generation}.link`;
  symlinkSync(relative(join(repositoryRoot, "dist"), generation), temporaryPointer);
  renameSync(temporaryPointer, pointer);
  return 0;
}

export type AgentCliInvocation = Readonly<{
  kind: "launcher";
  script: string;
  args: readonly string[];
}>;

export function resolveAgentCliInvocation(argv: readonly string[]): AgentCliInvocation {
  return Object.freeze({
    kind: "launcher",
    script: launcherScript,
    args: Object.freeze([...argv]),
  });
}

export function main(argv = process.argv.slice(2)): void {
  try {
    if (argv[0] === "_build") {
      process.exitCode = buildAgents();
      return;
    }
    const invocation = resolveAgentCliInvocation(argv);
    const result = spawnSync(process.execPath, [invocation.script, ...invocation.args], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        AWOP_AGENT_COMMAND: process.env.AWOP_AGENT_COMMAND ??
          `node '${fileURLToPath(new URL("./agent-entry.js", import.meta.url)).replaceAll("'", `'"'"'`)}'`,
      },
      stdio: "inherit",
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } catch (error: unknown) {
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === fileURLToPath(import.meta.url)) main();
