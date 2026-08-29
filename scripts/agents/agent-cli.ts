#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const launcherScript = fileURLToPath(new URL("./launcher.js", import.meta.url));
const riskDispatchScript = fileURLToPath(new URL("./risk-dispatch.js", import.meta.url));
const nativeSessionScript = fileURLToPath(new URL("./native-session.js", import.meta.url));
const nativeSubagentsScript = fileURLToPath(new URL("./native-subagents.js", import.meta.url));

export type AgentCliInvocation = Readonly<{
  kind: "launcher" | "risk-dispatch" | "native-session" | "native-subagents";
  script: string;
  args: readonly string[];
}>;

export function resolveAgentCliInvocation(argv: readonly string[]): AgentCliInvocation {
  const [command, ...args] = argv;

  if (command === "start-native") {
    return Object.freeze({
      kind: "native-session",
      script: nativeSessionScript,
      args: Object.freeze([]),
    });
  }

  if (command === "_native-prepare" || command === "_native-submit" || command === "_native-fallback") {
    return Object.freeze({
      kind: "native-subagents",
      script: nativeSubagentsScript,
      args: Object.freeze([command.slice("_native-".length), ...args]),
    });
  }

  if (command === "_dispatch" && args.length >= 2) {
    return Object.freeze({
      kind: "risk-dispatch",
      script: riskDispatchScript,
      args: Object.freeze([args[1]]),
    });
  }

  if (command === "_dispatch-direct") {
    return Object.freeze({
      kind: "launcher",
      script: launcherScript,
      args: Object.freeze(["_dispatch", ...args]),
    });
  }

  return Object.freeze({
    kind: "launcher",
    script: launcherScript,
    args: Object.freeze([...argv]),
  });
}

export function main(argv = process.argv.slice(2)): void {
  try {
    const invocation = resolveAgentCliInvocation(argv);
    const result = spawnSync(
      process.execPath,
      [invocation.script, ...invocation.args],
      {
        cwd: process.cwd(),
        env: process.env,
        stdio: "inherit",
      },
    );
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
