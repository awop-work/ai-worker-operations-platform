#!/usr/bin/env node
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  WORKER_IDS,
  type WorkerId,
} from "./coordination-lib.js";
import {
  formatRiskRoute,
  materializeRoutedTask,
  readRiskRouting,
  routeTaskByRisk,
} from "./risk-routing.js";

const coordinationScript = fileURLToPath(new URL("./coordination.js", import.meta.url));
const launcherScript = fileURLToPath(new URL("./launcher.js", import.meta.url));

function runtimeRoot(configured = process.env.AWOP_RUNTIME_ROOT): string {
  const value = String(configured ?? "").trim();
  if (!value) return resolve(process.cwd(), ".agents/runtime");
  return isAbsolute(value) ? resolve(value) : resolve(process.cwd(), value);
}

type RuntimeState = Readonly<{
  workers?: Partial<Record<WorkerId, Readonly<{ status?: string }>>>;
}>;

function selectIdleWorker(): WorkerId {
  const statePath = join(runtimeRoot(), "state.json");
  if (!existsSync(statePath)) return WORKER_IDS[0];

  const state = JSON.parse(readFileSync(statePath, "utf8")) as RuntimeState;
  for (const workerId of WORKER_IDS) {
    if (state.workers?.[workerId]?.status === "IDLE") return workerId;
  }
  throw new Error("no IDLE worker is available for risk-based dispatch");
}

function retuneWorkerIfRunning(workerId: WorkerId, effort: string): void {
  const sessionPath = join(runtimeRoot(), "session.json");
  if (!existsSync(sessionPath)) return;

  const result = spawnSync(
    process.execPath,
    [launcherScript, "_restart-worker", workerId, effort],
    {
      cwd: process.cwd(),
      env: process.env,
      encoding: "utf8",
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `failed to retune ${workerId}: ${String(result.stderr || result.stdout || "unknown error").trim()}`,
    );
  }
}

export function routeDefinitionFile(definitionPath: string): {
  workerId: WorkerId;
  routedPath: string;
  summary: string;
  reasoningEffort: string;
} {
  const sourcePath = resolve(definitionPath);
  const source: unknown = JSON.parse(readFileSync(sourcePath, "utf8"));
  const route = routeTaskByRisk(source);
  const workerId = selectIdleWorker();
  const routed = materializeRoutedTask(source, workerId);
  const metadata = readRiskRouting(routed);
  if (metadata === null) throw new Error("risk routing metadata is missing");

  const inbox = join(runtimeRoot(), "inbox");
  mkdirSync(inbox, { recursive: true });
  const routedPath = join(inbox, `.routed-${routed.id}-${process.pid}.json`);
  writeFileSync(routedPath, `${JSON.stringify(routed, null, 2)}\n`, "utf8");

  return {
    workerId,
    routedPath,
    summary: formatRiskRoute(routed),
    reasoningEffort: route.reasoningEffort,
  };
}

export function main(argv = process.argv.slice(2)): void {
  try {
    if (process.env.AWOP_AGENT_ID !== "coordinator") {
      throw new Error("risk dispatch may only be run by the coordinator");
    }
    const definitionPath = argv[0];
    if (!definitionPath) throw new Error("usage: risk-dispatch <task.json>");

    const routed = routeDefinitionFile(definitionPath);
    console.log(`risk route: ${routed.summary}`);
    try {
      retuneWorkerIfRunning(routed.workerId, routed.reasoningEffort);
      const result = spawnSync(
        process.execPath,
        [coordinationScript, "_dispatch", routed.workerId, routed.routedPath],
        {
          cwd: process.cwd(),
          env: process.env,
          stdio: "inherit",
        },
      );
      if (result.error) throw result.error;
      process.exitCode = result.status ?? 1;
    } finally {
      rmSync(routed.routedPath, { force: true });
    }
  } catch (error: unknown) {
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
