import assert from "node:assert/strict";
import test from "node:test";

import {
  buildCodexExecInvocation,
  buildWorkerTaskPrompt,
  resolveTaskReasoningEffort,
} from "../../scripts/agents/worker-host.js";
import {
  materializeRoutedTask,
} from "../../scripts/agents/risk-routing.js";
import {
  type TaskRecord,
  validateTaskDefinition,
} from "../../scripts/agents/coordination-lib.js";

function record(overrides: Record<string, unknown> = {}): TaskRecord {
  const definition = validateTaskDefinition({
    id: "worker-host-task",
    mode: "implement",
    goal: "Update a shared API contract",
    acceptance_criteria: ["targeted validation passes"],
    dependencies: [],
    validation: ["npm test"],
    context: [],
    constraints: [],
    read_scope: ["src/example"],
    write_scope: ["src/example"],
    risk: { level: "HIGH", factors: [] },
    ...overrides,
  });
  return {
    id: definition.id,
    status: "ASSIGNED",
    definition,
    assigned_worker: "worker-2",
    attempt: 1,
    last_report: null,
    review_note: null,
    archived_at: null,
    created_at: "2026-08-28T00:00:00.000Z",
    updated_at: "2026-08-28T00:00:00.000Z",
  };
}

test("worker host runs one Task through codex exec with routed Luna effort", () => {
  const base = record();
  const routed = materializeRoutedTask(base.definition, "worker-2");
  const task = { ...base, definition: routed };
  const invocation = buildCodexExecInvocation(
    task,
    "worker-2",
    "/repo",
    "/repo/.agents/runtime",
    { AWOP_BASE_AGENT_COMMAND: "codex-custom" },
  );

  assert.equal(invocation.command, "codex-custom");
  assert.equal(invocation.model, "gpt-5.6-luna");
  assert.equal(invocation.reasoningEffort, "high");
  assert.deepEqual(invocation.args.slice(0, 9), [
    "exec",
    "--model",
    "gpt-5.6-luna",
    "--sandbox",
    "workspace-write",
    "--cd",
    "/repo",
    "-c",
    "model_reasoning_effort=\"high\"",
  ]);
  assert.equal(invocation.args.includes("--add-dir"), false);
  assert.match(invocation.prompt, /exactly one assigned Task/);
  assert.match(invocation.prompt, /Do not run _begin/);
  assert.match(invocation.prompt, /_report worker-2/);
});

test("worker host adds an external Runtime Root for report access", () => {
  const base = record({
    id: "worker-host-external-runtime",
    goal: "Update documentation text",
    write_scope: ["docs"],
    read_scope: ["docs"],
    risk: { level: "LOW", factors: [] },
  });
  const routed = materializeRoutedTask(base.definition, "worker-2");
  const invocation = buildCodexExecInvocation(
    { ...base, definition: routed },
    "worker-2",
    "/repo",
    "/tmp/awop-runtime",
    { AWOP_BASE_AGENT_COMMAND: "codex" },
  );

  assert.equal(invocation.reasoningEffort, "low");
  const addDir = invocation.args.indexOf("--add-dir");
  assert.ok(addDir >= 0);
  assert.equal(invocation.args[addDir + 1], "/tmp/awop-runtime");
});

test("read-only Task prompt forbids repository mutation while report remains available", () => {
  const definition = validateTaskDefinition({
    id: "worker-host-review",
    mode: "review",
    goal: "Review the implementation",
    acceptance_criteria: ["findings are reported"],
    dependencies: [],
    validation: [],
    context: [],
    constraints: [],
    read_scope: ["src/example"],
    write_scope: [],
    risk: { level: "MEDIUM", factors: [] },
  });
  const routed = materializeRoutedTask(definition, "worker-1");
  const task: TaskRecord = {
    id: routed.id,
    status: "IN_PROGRESS",
    definition: routed,
    assigned_worker: "worker-1",
    attempt: 2,
    last_report: null,
    review_note: null,
    archived_at: null,
    created_at: "2026-08-28T00:00:00.000Z",
    updated_at: "2026-08-28T00:00:00.000Z",
  };
  const prompt = buildWorkerTaskPrompt(
    task,
    "worker-1",
    "/repo/.agents/runtime/tasks/worker-host-review.json",
    "/repo/.agents/runtime",
  );
  assert.match(prompt, /mode review/);
  assert.match(prompt, /read-only: do not modify repository files/);
  assert.match(prompt, /_report worker-1/);
});

test("worker host rejects routing metadata assigned to another Worker", () => {
  const base = record();
  const routed = materializeRoutedTask(base.definition, "worker-3");
  assert.throws(
    () => resolveTaskReasoningEffort(routed, "worker-2"),
    /does not match fixed host/,
  );
});

test("direct recovery Task still derives Risk effort without routing metadata", () => {
  const definition = validateTaskDefinition({
    id: "worker-host-direct-max",
    mode: "implement",
    goal: "Change authentication token persistence",
    acceptance_criteria: ["security checks pass"],
    dependencies: [],
    validation: [],
    context: [],
    constraints: [],
    read_scope: ["src/auth"],
    write_scope: ["src/auth"],
  });
  assert.equal(resolveTaskReasoningEffort(definition, "worker-1"), "max");
});
