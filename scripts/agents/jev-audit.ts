#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

type Counts = Record<string, number>;
type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function parseJson(path: string): JsonRecord | null {
  try {
    const raw: unknown = JSON.parse(readFileSync(path, "utf8"));
    return isRecord(raw) ? raw : null;
  } catch {
    return null;
  }
}
function count(map: Counts, key: string): void {
  map[key] = (map[key] ?? 0) + 1;
}
function listFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listFiles(path);
    if (entry.isFile() && path.endsWith(".json")) return [path];
    return [];
  });
}
function repositoryRoot(): string {
  let current = dirname(fileURLToPath(import.meta.url));
  while (true) {
    if (existsSync(join(current, "package.json")) && existsSync(join(current, "scripts", "agents"))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) return process.cwd();
    current = parent;
  }
}
export function summarizeJevRuntime(runtime: string): Readonly<{
  shadow: { total: number; jev: Counts; network: Counts; attempts: Counts; canary: Counts; actual_routes: Counts; execution: Counts; decisions: Counts };
  assessment: { total: number; jev: Counts; kinds: Counts; outcomes: Counts };
  invocations: { total: number; statuses: Counts };
}> {
  const shadow = {
    total: 0, jev: {} as Counts, network: {} as Counts, attempts: {} as Counts,
    canary: {} as Counts, actual_routes: {} as Counts,
    execution: {} as Counts, decisions: {} as Counts,
  };
  const assessment = { total: 0, jev: {} as Counts, kinds: {} as Counts, outcomes: {} as Counts };
  const invocations = { total: 0, statuses: {} as Counts };
  const state = parseJson(join(runtime, "state.json"));
  const activeAttempts: JsonRecord = isRecord(state?.attempts) ? state.attempts : {};

  for (const path of listFiles(join(runtime, "jev-shadow"))) {
    const record = parseJson(path);
    if (!record || typeof record.ticket_id !== "string" || typeof record.attempt !== "number") continue;
    shadow.total += 1;
    const jev = isRecord(record.jev) ? record.jev : {};
    count(shadow.jev, typeof jev.status === "string" ? jev.status : "unavailable-record");
    if (jev.status === "error") count(shadow.network,
      typeof jev.network_code === "string" ? jev.network_code :
      typeof jev.reason === "string" ? `legacy:${jev.reason}` : "unknown");
    count(shadow.attempts, String(jev.attempts ?? (jev.status === "skipped" ? 0 : 1)));
    const canary = isRecord(record.canary) ? record.canary : {};
    count(shadow.canary, canary.applied === true ? "applied" :
      canary.enabled === true ? `not-applied:${String(canary.reason ?? "unspecified")}` : "disabled-or-unrecorded");

    const execution = isRecord(record.execution) ? record.execution : null;
    const route = isRecord(execution?.route) ? execution.route : null;
    if (execution && execution.codex_started === true) {
      count(shadow.execution, "codex-started");
      const routeKey = `${String(execution.actual_model ?? "?")}/${String(execution.actual_reasoning_effort ?? "?")}`;
      count(shadow.actual_routes, routeKey);
      if (route && route.logical_reasoning_effort === "max" && execution.actual_reasoning_effort === "medium") {
        count(shadow.actual_routes, "logical-max-to-sol-medium");
      }
    } else {
      count(shadow.execution, execution ? "not-started" : "execution-not-recorded");
    }

    const decision = isRecord(record.coordinator_decision) ? record.coordinator_decision : null;
    if (typeof decision?.decision === "string") {
      count(shadow.decisions, `recorded:${decision.decision}`);
      continue;
    }
    const current = activeAttempts[record.ticket_id];
    if (isRecord(current) && current.attempt === record.attempt) {
      count(shadow.decisions, current.phase === "REVIEW" ? "pending-review" :
        current.phase === "CLOSED" ? "closed-without-decision-record" :
        current.phase === "RUNNING" || current.phase === "ASSIGNED" ? "active-attempt" :
        "unknown-current-phase");
    } else if (isRecord(current) && typeof current.attempt === "number" && current.attempt > record.attempt) {
      count(shadow.decisions, "prior-attempt-unknown");
    } else {
      count(shadow.decisions, "history-unavailable");
    }
  }
  const root = join(runtime, "jev-assess");
  for (const path of listFiles(root)) {
    if (path.endsWith("/helper.json")) continue;
    if (path.includes("/invocations/")) {
      const record = parseJson(path);
      if (!record) continue;
      invocations.total += 1;
      count(invocations.statuses, typeof record.status === "string" ? record.status : "invalid-record");
      continue;
    }
    const record = parseJson(path);
    if (!record || typeof record.assessment !== "string" || !isRecord(record.jev)) continue;
    assessment.total += 1;
    count(assessment.kinds, record.assessment);
    count(assessment.jev, String(record.jev.status ?? "unknown"));
    const outcome = isRecord(record.coordinator_outcome) ? record.coordinator_outcome : null;
    count(assessment.outcomes, outcome ? 
      outcome.agreed_with_jev === true ? "recorded-agreed" : 
      outcome.agreed_with_jev === false ? "recorded-disagreed" : "recorded-without-jev" :
      "not-yet-recorded");
  }
  return { shadow, assessment, invocations };
}

export function main(): void {
  const root = repositoryRoot();
  const configured = process.env.AWOP_RUNTIME_ROOT?.trim();
  const runtime = configured
    ? isAbsolute(configured) ? resolve(configured) : resolve(root, configured)
    : join(root, "implementation-tasks/runtime");
  console.log(JSON.stringify(summarizeJevRuntime(runtime), null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
