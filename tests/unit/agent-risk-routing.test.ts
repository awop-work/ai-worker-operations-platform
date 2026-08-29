import assert from "node:assert/strict";
import test from "node:test";

import { resolveAgentCliInvocation } from "../../scripts/agents/agent-cli.js";
import { buildAgentInvocation } from "../../scripts/agents/agent-entry.js";
import {
  WORKER_MODEL,
  materializeRoutedTask,
  readRiskRouting,
  routeTaskByRisk,
} from "../../scripts/agents/risk-routing.js";
import { validateTaskDefinition } from "../../scripts/agents/coordination-lib.js";

function task(overrides: Record<string, unknown> = {}) {
  return validateTaskDefinition({
    id: "reasoning-task-001",
    mode: "implement",
    goal: "Update a focused implementation",
    acceptance_criteria: ["targeted tests pass"],
    dependencies: [],
    validation: ["npm test"],
    context: [],
    constraints: [],
    read_scope: ["src/example"],
    write_scope: ["src/example"],
    ...overrides,
  });
}

test("one classifier selects low, medium, high, or max directly", () => {
  const mechanical = routeTaskByRisk(
    task({
      id: "reasoning-mechanical",
      goal: "Fix README documentation wording",
      acceptance_criteria: ["wording is corrected"],
      validation: [],
      read_scope: ["README.md"],
      write_scope: ["README.md"],
    }),
  );
  assert.deepEqual(mechanical, { reasoningEffort: "low", reason: "mechanical" });

  const standard = routeTaskByRisk(task({ id: "reasoning-standard" }));
  assert.deepEqual(standard, { reasoningEffort: "medium", reason: "standard" });

  const sensitive = routeTaskByRisk(
    task({
      id: "reasoning-sensitive",
      goal: "Update authentication session handling",
      write_scope: ["src/auth"],
    }),
  );
  assert.deepEqual(sensitive, {
    reasoningEffort: "high",
    reason: "complex-or-sensitive",
  });

  const extreme = routeTaskByRisk(
    task({
      id: "reasoning-extreme",
      goal: "Refactor cross-repository workflow integration",
      acceptance_criteria: ["case A", "case B", "case C", "case D"],
      dependencies: ["AWOP-01-01", "AWOP-01-02"],
      validation: ["test:a", "test:b", "test:c"],
      read_scope: ["src/a", "src/b", "src/c", "src/d"],
      write_scope: ["src/a", "src/b", "src/c"],
    }),
  );
  assert.deepEqual(extreme, {
    reasoningEffort: "max",
    reason: "extreme-cross-cutting",
  });
});

test("routing metadata stores only final effort, reason, model, and worker", () => {
  const routed = materializeRoutedTask(
    task({
      id: "reasoning-routing",
      goal: "Update shared API contract",
    }),
    "worker-2",
  );
  const metadata = readRiskRouting(routed);
  assert.deepEqual(metadata, {
    strategy: "reasoning-effort",
    model: WORKER_MODEL,
    reasoning_effort: "high",
    reason: "complex-or-sensitive",
    worker_id: "worker-2",
  });
  assert.equal("risk_level" in (metadata ?? {}), false);
  assert.equal("complexity_level" in (metadata ?? {}), false);
  assert.equal("routing_version" in (metadata ?? {}), false);
});

test("invalid reasoning routing metadata is rejected", () => {
  const invalid = validateTaskDefinition({
    ...task({ id: "reasoning-invalid-routing" }),
    routing: {
      strategy: "reasoning-effort",
      model: WORKER_MODEL,
      reasoning_effort: "high",
      reason: "unknown",
      worker_id: "worker-1",
    },
  });
  assert.throws(() => readRiskRouting(invalid), /metadata is invalid/);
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

test("agent CLI forwards formal Ticket dispatch directly to coordination", () => {
  const invocation = resolveAgentCliInvocation([
    "_dispatch",
    "implementation-tasks/02-project-access/tickets/AWOP-02-03-D0-role-permission-contract.md",
  ]);
  assert.equal(invocation.kind, "launcher");
  assert.deepEqual(invocation.args, [
    "_dispatch",
    "implementation-tasks/02-project-access/tickets/AWOP-02-03-D0-role-permission-contract.md",
  ]);
});
