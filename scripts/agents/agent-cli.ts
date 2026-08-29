#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const launcherScript = fileURLToPath(new URL("./launcher.js", import.meta.url));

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
    const invocation = resolveAgentCliInvocation(argv);
    const result = spawnSync(process.execPath, [invocation.script, ...invocation.args], {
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
