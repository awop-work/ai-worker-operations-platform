#!/usr/bin/env node
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const coordinationScript = fileURLToPath(new URL("./coordination.js", import.meta.url));

export function main(argv = process.argv.slice(2)): void {
  try {
    if (process.env.AWOP_AGENT_ID !== "coordinator") {
      throw new Error("Ticket dispatch may only be run by the coordinator");
    }
    const ticketPath = argv[0];
    if (!ticketPath) throw new Error("usage: risk-dispatch <ticket.md> [none|local-test-db]");
    const result = spawnSync(
      process.execPath,
      [coordinationScript, "_dispatch", ticketPath, ...(argv[1] ? [argv[1]] : [])],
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
