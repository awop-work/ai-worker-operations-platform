import assert from "node:assert/strict";
import { test } from "node:test";

import {
  assertTaskExecutionOsBoundary,
  createTaskExecutionBoundary,
  type TaskExecutionOsBoundary,
} from "@/src/local-runner/task-execution.js";

function availableOsBoundary(): TaskExecutionOsBoundary {
  const boundary: TaskExecutionOsBoundary = {
    status: "AVAILABLE",
    fileBoundary: "ENFORCED",
    credentialBoundary: "ENFORCED",
    egressBoundary: "ENFORCED",
    descendantBoundary: "INHERIT",
    assertValid: () => undefined,
    assertTaskStartAllowed: () => undefined,
    inheritForDescendant: () => boundary,
  };
  return Object.freeze(boundary);
}

test("rejects a mutable or incomplete OS boundary capability", () => {
  assert.throws(
    () => assertTaskExecutionOsBoundary({
      status: "AVAILABLE",
      fileBoundary: "ENFORCED",
      credentialBoundary: "ENFORCED",
      egressBoundary: "ENFORCED",
      descendantBoundary: "INHERIT",
      assertValid: () => undefined,
      assertTaskStartAllowed: () => undefined,
      inheritForDescendant: () => undefined,
    }),
    { name: "TypeError", message: "os-boundary-unavailable" },
  );
  assert.doesNotThrow(() => assertTaskExecutionOsBoundary(availableOsBoundary()));
});

test("returns a disabled result before child start when OS containment is unavailable", async () => {
  const executor = createTaskExecutionBoundary({
    resourceGate: undefined,
    osBoundary: undefined,
    stopCapability: undefined,
  });
  const result = await executor.execute({
    taskId: "task-composition-preflight",
    kind: "AI_CLI",
    command: "/outside/command-without-start",
    args: ["--credential=secret-value"],
    executionScope: {
      projectId: "project-composition",
      repositoryId: "repository-composition",
      taskId: "task-composition-preflight",
    },
    worktree: Object.freeze({}),
    sourceEnvironment: {
      HOME: "/runner-owner-home",
      AWOP_SECRET: "secret-value",
    },
    egressPolicy: "unissued-policy",
  });

  assert.deepEqual(result, {
    taskId: "task-composition-preflight",
    kind: "AI_CLI",
    status: "DISABLED",
    started: false,
    exitCode: null,
    signal: null,
    timedOut: false,
    stop: null,
    reason: "os-boundary-unavailable",
  });
  assert.equal(result.started, false);
  assert.deepEqual(executor.activeTaskIds(), []);
  assert.equal(JSON.stringify(result).includes("/outside"), false);
  assert.equal(JSON.stringify(result).includes("secret-value"), false);
});

test("does not echo a path-shaped task identity from malformed input", async () => {
  const executor = createTaskExecutionBoundary({});
  const result = await executor.execute({
    taskId: "/outside/task-id",
    kind: "REPOSITORY_COMMAND",
    command: "/outside/command",
    executionScope: {
      projectId: "project-composition",
      repositoryId: "repository-composition",
      taskId: "/outside/task-id",
    },
    worktree: Object.freeze({}),
    sourceEnvironment: {},
    egressPolicy: {},
  });

  assert.equal(result.status, "DISABLED");
  assert.equal(result.reason, "task-input-invalid");
  assert.equal("taskId" in result, false);
  assert.equal(JSON.stringify(result).includes("/outside"), false);
});
