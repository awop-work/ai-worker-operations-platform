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
  classifyTaskComplexity,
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
    reasoning: { effort: "AUTO" },
    ...overrides,
  });
}

test("reasoning effort is driven by complexity with risk acting as a safety floor", () => {
  const simple = routeTaskByRisk(
    task({
      id: "reasoning-simple",
      goal: "Fix README documentation wording",
      acceptance_criteria: ["wording is corrected"],
      validation: [],
      read_scope: ["README.md"],
      write_scope: ["README.md"],
    }),
  );
  assert.equal(simple.assessment.level, "LOW");
  assert.equal(simple.complexity.level, "SIMPLE");
  assert.equal(simple.reasoningEffort, "low");

  const standard = routeTaskByRisk(
    task({
      id: "reasoning-standard",
      goal: "Update a focused implementation",
    }),
  );
  assert.equal(standard.assessment.level, "LOW");
  assert.equal(standard.complexity.level, "STANDARD");
  assert.equal(standard.reasoningEffort, "medium");

  const complexLowRisk = routeTaskByRisk(
    task({
      id: "reasoning-complex-low-risk",
      goal: "Update processing behavior",
      acceptance_criteria: ["case A passes", "case B passes", "case C passes", "case D passes"],
      dependencies: ["task-a", "task-b"],
    }),
  );
  assert.equal(complexLowRisk.assessment.level, "LOW");
  assert.equal(complexLowRisk.complexity.level, "COMPLEX");
  assert.equal(complexLowRisk.reasoningEffort, "high");

  const maxRiskSimple = routeTaskByRisk(
    task({
      id: "reasoning-max-risk-simple",
      goal: "Update OAuth session documentation wording",
      acceptance_criteria: ["documentation is accurate"],
      validation: [],
      read_scope: ["docs/auth.md"],
      write_scope: ["docs/auth.md"],
    }),
  );
  assert.equal(maxRiskSimple.assessment.level, "MAX");
  assert.equal(maxRiskSimple.complexity.level, "SIMPLE");
  assert.equal(maxRiskSimple.reasoningEffort, "high");

  const extreme = routeTaskByRisk(
    task({
      id: "reasoning-extreme",
      goal: "Update processing behavior",
      acceptance_criteria: ["case A", "case B", "case C", "case D"],
      dependencies: ["task-a", "task-b"],
      validation: ["test:a", "test:b", "test:c"],
      write_scope: ["src/a", "src/b", "src/c"],
    }),
  );
  assert.equal(extreme.complexity.level, "EXTREME");
  assert.equal(extreme.reasoningEffort, "max");
});

test("explicit reasoning can raise effort but cannot bypass the risk safety floor", () => {
  const explicitMax = routeTaskByRisk(
    task({
      id: "reasoning-explicit-max",
      reasoning: { effort: "max" },
    }),
  );
  assert.equal(explicitMax.assessment.level, "LOW");
  assert.equal(explicitMax.reasoningEffort, "max");

  const attemptedDowngrade = routeTaskByRisk(
    task({
      id: "reasoning-risk-floor",
      goal: "Update authentication token documentation wording",
      acceptance_criteria: ["documentation is accurate"],
      validation: [],
      read_scope: ["docs/auth.md"],
      write_scope: ["docs/auth.md"],
      reasoning: { effort: "low" },
    }),
  );
  assert.equal(attemptedDowngrade.assessment.level, "MAX");
  assert.equal(attemptedDowngrade.reasoningEffort, "high");
});

test("explicit LOW risk cannot downgrade an inferred safety boundary", () => {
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

test("complexity classification defaults ordinary focused work to STANDARD", () => {
  const complexity = classifyTaskComplexity(task());
  assert.equal(complexity.level, "STANDARD");
  assert.deepEqual(complexity.factors, []);
});

test("routed task records v2 risk, complexity, requested effort, and selected worker", () => {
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
  assert.equal(metadata?.routing_version, 2);
  assert.equal(metadata?.model, WORKER_MODEL);
  assert.equal(metadata?.reasoning_effort, "high");
  assert.equal(metadata?.reasoning_request, "AUTO");
  assert.equal(metadata?.complexity_level, "STANDARD");
  assert.equal(metadata?.worker_id, "worker-2");
});

test("v2 routing metadata rejects an effort mismatch", () => {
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

test("legacy v1 routing metadata remains readable for existing runtime tasks", () => {
  const legacy = validateTaskDefinition({
    ...task({
      id: "risk-legacy-v1",
      goal: "Change authentication boundary",
      risk: { level: "MAX", factors: [] },
    }),
    routing: {
      strategy: "risk-effort",
      model: WORKER_MODEL,
      reasoning_effort: "max",
      risk_level: "MAX",
      risk_factors: ["security_boundary"],
      worker_id: "worker-3",
    },
  });
  const metadata = readRiskRouting(legacy);
  assert.equal(metadata?.routing_version, 1);
  assert.equal(metadata?.reasoning_effort, "max");
  assert.equal(metadata?.worker_id, "worker-3");
});

test("agent entry keeps Coordinator interactive and Workers on fixed hosts", () => {
  const coordinator = buildAgentInvocation("coordinator", {
    AWOP_BASE_AGENT_COMMAND: "codex",
  });
  assert.equal(coordinator.kind, "coordinator");
  assert.equal(coordinator.command, "codex");
  assert.deepEqual(coordinator.args, []);

  const worker = buildAgentInvocation("worker-1", {
    AWOP_BASE_AGENT_COMMAND: "codex",
  });
  assert.equal(worker.kind, "worker-host");
  assert.equal(worker.command, process.execPath);
  assert.equal(worker.args.length, 1);
  assert.match(worker.args[0] ?? "", /worker-host\.js$/);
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

test("risk-dispatch records MAX safety risk without forcing max reasoning", () => {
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
      reasoning: { effort: "AUTO" },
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
    assert.match(result.stdout, /complexity=COMPLEX/);
    assert.match(result.stdout, /effort=high/);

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
    assert.equal(readRiskRouting(routedTask.definition)?.routing_version, 2);
    assert.equal(readRiskRouting(routedTask.definition)?.reasoning_effort, "high");
    assert.equal(readRiskRouting(routedTask.definition)?.worker_id, "worker-1");
  } finally {
    rmSync(runtime, { recursive: true, force: true });
  }
});
