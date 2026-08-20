import assert from "node:assert/strict";
import test from "node:test";

import {
  assertCanDispatch,
  assertChangedPathsWithinScope,
  createInitialState,
  scopesOverlap,
  validateReport,
  validateState,
  validateTaskDefinition,
} from "../../scripts/agents/coordination-lib.mjs";

function task(overrides = {}) {
  return validateTaskDefinition({
    id: "dev-task-001",
    mode: "implement",
    goal: "Add coordination behavior",
    acceptance_criteria: ["tests pass"],
    read_scope: ["scripts"],
    write_scope: ["scripts/agents"],
    dependencies: [],
    validation: ["npm test"],
    context: [],
    constraints: [],
    ...overrides,
  });
}

test("fixed state has one coordinator and three workers", () => {
  const state = createInitialState("2026-08-21T00:00:00.000Z");
  assert.deepEqual(Object.keys(state.workers), ["worker-1", "worker-2", "worker-3"]);
  assert.doesNotThrow(() => validateState(state));
});

test("nested repository write scopes overlap", () => {
  assert.equal(scopesOverlap(["src/shared"], ["src/shared/types"]), true);
  assert.equal(scopesOverlap(["src/web"], ["src/runner"]), false);
});

test("non-implementation tasks must stay read-only", () => {
  assert.throws(
    () => task({ mode: "review", write_scope: ["src"] }),
    /read-only/,
  );
});

test("dispatcher rejects concurrent write scope conflicts", () => {
  const state = createInitialState();
  const first = task();
  state.tasks[first.id] = {
    id: first.id,
    status: "REPORTED",
    definition: first,
    assigned_worker: null,
    attempt: 1,
    last_report: "x",
    review_note: null,
    archived_at: null,
    created_at: "x",
    updated_at: "x",
  };
  assert.throws(
    () => assertCanDispatch(state, task({ id: "dev-task-002", write_scope: ["scripts/agents/lib"] }), "worker-2"),
    /write_scope conflicts/,
  );
});

test("dispatcher requires accepted dependencies", () => {
  const state = createInitialState();
  state.tasks.dep = {
    id: "dep",
    status: "REPORTED",
    definition: task({ id: "dep", write_scope: ["src/dep"] }),
    assigned_worker: null,
    attempt: 1,
    last_report: "x",
    review_note: null,
    archived_at: null,
    created_at: "x",
    updated_at: "x",
  };
  assert.throws(
    () => assertCanDispatch(state, task({ id: "dev-task-002", write_scope: ["src/next"], dependencies: ["dep"] }), "worker-1"),
    /dependency is not ACCEPTED/,
  );
});

test("worker report cannot claim changes outside assigned write scope", () => {
  assert.throws(
    () => assertChangedPathsWithinScope(task(), ["package.json"]),
    /outside write_scope/,
  );
});

test("report identity is limited to the three workers", () => {
  assert.throws(
    () => validateReport({ task_id: "dev-task-001", worker_id: "worker-4", result: "completed", summary: "done" }),
    /worker_id/,
  );
});
