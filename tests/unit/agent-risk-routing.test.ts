import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

import { resolveAgentCliInvocation } from "../../scripts/agents/agent-cli.js";
import { buildAgentInvocation } from "../../scripts/agents/agent-entry.js";
import {
  WORKER_MODEL,
  classifyTaskRisk,
  materializeRoutedTask,
  readRiskRouting,
  routeTaskByRisk,
} from "../../scripts/agents/risk-routing.js";
import { validateTaskDefinition } from "../../scripts/agents/coordination-lib.js";

function task(overrides: Record<string, unknown> = {}) {
  return validateTaskDefinition({
    id: "risk-task-001",
    mode: "implement",
    goal: "Update a focused implementation",
    acceptance_criteria: ["targeted tests pass"],
    dependencies: [],
    validation: ["npm test"],
    context: [],
    constraints: [],
    read_scope: ["src/example"],
    write_scope: ["src/example"],
    risk: { level: "AUTO", factors: [] },
    ...overrides,
  });
}

test("risk routing keeps Luna fixed and scales four reasoning efforts", () => {
  const low = routeTaskByRisk(
    task({
      id: "risk-low",
      goal: "Update documentation text",
      read_scope: ["docs"],
      write_scope: ["docs"],
    }),
  );
  assert.equal(low.assessment.level, "LOW");
  assert.equal(low.reasoningEffort, "low");

  const medium = routeTaskByRisk(
    task({
      id: "risk-medium",
      goal: "Update several implementation files",
      write_scope: ["src/a", "src/b", "src/c", "src/d"],
    }),
  );
  assert.equal(medium.assessment.level, "MEDIUM");
  assert.equal(medium.reasoningEffort, "medium");

  const high = routeTaskByRisk(
    task({
      id: "risk-high",
      goal: "Update a shared API contract with concurrency behavior",
      risk: { level: "AUTO", factors: ["shared_contract"] },
    }),
  );
  assert.equal(high.assessment.level, "HIGH");
  assert.equal(high.reasoningEffort, "high");

  const max = routeTaskByRisk(
    task({
      id: "risk-max",
      goal: "Change OAuth session persistence and database migration",
      write_scope: ["src/auth", "prisma/migrations"],
    }),
  );
  assert.equal(max.assessment.level, "MAX");
  assert.equal(max.reasoningEffort, "max");
});

test("explicit LOW cannot downgrade an inferred safety boundary", () => {
  const assessment = classifyTaskRisk(
    task({
      goal: "Change authentication token handling",
      write_scope: ["src/auth"],
      risk: { level: "LOW", factors: [] },
    }),
  );
  assert.equal(assessment.level, "MAX");
  assert.ok(assessment.factors.includes("security_boundary"));
  assert.ok(assessment.factors.includes("credential_boundary"));
});

test("routed task remains one task and records selected worker and effort", () => {
  const original = task({
    id: "risk-single",
    goal: "Update shared contract",
    risk: { level: "HIGH", factors: [] },
  });
  const routed = materializeRoutedTask(original, "worker-2");
  assert.equal(routed.id, original.id);
  assert.equal(routed.mode, original.mode);
  const metadata = readRiskRouting(routed);
  assert.equal(metadata?.strategy, "risk-effort");
  assert.equal(metadata?.model, WORKER_MODEL);
  assert.equal(metadata?.reasoning_effort, "high");
  assert.equal(metadata?.worker_id, "worker-2");
});

test("routing metadata rejects an effort mismatch", () => {
  const routed = materializeRoutedTask(
    task({
      id: "risk-metadata-max",
      goal: "Change authentication boundary",
      risk: { level: "MAX", factors: [] },
    }),
    "worker-1",
  );
  assert(routed.routing && typeof routed.routing === "object" && !Array.isArray(routed.routing));
  const routing = routed.routing as Record<string, unknown>;
  const inconsistent = validateTaskDefinition({
    ...routed,
    routing: {
      ...routing,
      reasoning_effort: "low",
    },
  });
  assert.throws(() => readRiskRouting(inconsistent), /inconsistent/);
});

test("agent entry pins Luna and accepts task-selected effort", () => {
  const coordinator = buildAgentInvocation("coordinator", {
    AWOP_BASE_AGENT_COMMAND: "codex",
  });
  assert.deepEqual(coordinator.args, []);

  for (const effort of ["low", "medium", "high", "max"] as const) {
    const invocation = buildAgentInvocation(
      "worker-1",
      { AWOP_BASE_AGENT_COMMAND: "codex" },
      effort,
    );
    assert.equal(invocation.model, "gpt-5.6-luna");
    assert.equal(invocation.reasoningEffort, effort);
    assert.deepEqual(invocation.args, [
      "--model",
      "gpt-5.6-luna",
      "-c",
      `model_reasoning_effort=\"${effort}\"`,
    ]);
  }
});

test("legacy _dispatch command is forced through risk routing", () => {
  const routed = resolveAgentCliInvocation([
    "_dispatch",
    "worker-1",
    "/tmp/task.json",
  ]);
  assert.equal(routed.kind, "risk-dispatch");
  assert.deepEqual(routed.args, ["/tmp/task.json"]);

  const direct = resolveAgentCliInvocation([
    "_dispatch-direct",
    "worker-1",
    "/tmp/routed-task.json",
  ]);
  assert.equal(direct.kind, "launcher");
  assert.deepEqual(direct.args, [
    "_dispatch",
    "worker-1",
    "/tmp/routed-task.json",
  ]);
});

test("risk-dispatch keeps one task and records MAX effort on an idle worker", () => {
  const runtime = mkdtempSync(join(tmpdir(), "awop-risk-dispatch-"));
  const taskPath = join(runtime, "task.json");
  const riskDispatchScript = fileURLToPath(
    new URL("../../scripts/agents/risk-dispatch.js", import.meta.url),
  );

  writeFileSync(
    taskPath,
    JSON.stringify({
      id: "risk-dispatch-max",
      mode: "implement",
      goal: "Change authentication and database migration boundary",
      acceptance_criteria: ["safety checks pass"],
      dependencies: [],
      validation: [],
      context: [],
      constraints: [],
      read_scope: ["src/auth", "prisma/migrations"],
      write_scope: ["src/auth", "prisma/migrations"],
      risk: { level: "AUTO", factors: [] },
    }),
    "utf8",
  );

  try {
    const result = spawnSync(process.execPath, [riskDispatchScript, taskPath], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        AWOP_AGENT_ID: "coordinator",
        AWOP_RUNTIME_ROOT: runtime,
      },
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /risk=MAX/);
    assert.match(result.stdout, /effort=max/);

    const state = JSON.parse(readFileSync(join(runtime, "state.json"), "utf8")) as {
      tasks: Record<
        string,
        {
          assigned_worker: string | null;
          definition: ReturnType<typeof validateTaskDefinition>;
        }
      >;
    };
    const routedTask = state.tasks["risk-dispatch-max"];
    assert.equal(routedTask.assigned_worker, "worker-1");
    assert.equal(readRiskRouting(routedTask.definition)?.reasoning_effort, "max");
    assert.equal(readRiskRouting(routedTask.definition)?.worker_id, "worker-1");
  } finally {
    rmSync(runtime, { recursive: true, force: true });
  }
});
