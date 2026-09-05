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
    start: () => {
      throw new Error("test-start-not-configured");
    },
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

test("rejects an ENFORCED declaration without an OS-owned process start", () => {
  const capability = {
    status: "AVAILABLE" as const,
    fileBoundary: "ENFORCED" as const,
    credentialBoundary: "ENFORCED" as const,
    egressBoundary: "ENFORCED" as const,
    descendantBoundary: "INHERIT" as const,
    assertValid: () => undefined,
    assertTaskStartAllowed: () => undefined,
    inheritForDescendant: () => capability,
  };

  assert.throws(
    () => assertTaskExecutionOsBoundary(Object.freeze(capability)),
    { name: "TypeError", message: "os-boundary-unavailable" },
  );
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
  });

  assert.equal(result.status, "DISABLED");
  assert.equal(result.reason, "task-input-invalid");
  assert.equal("taskId" in result, false);
  assert.equal(JSON.stringify(result).includes("/outside"), false);
});

test("does not accept Runner Owner environment or egress policy from Task input", async () => {
  let resolverCalls = 0;
  const executor = createTaskExecutionBoundary({
    ownerPolicyResolver: {
      resolve: () => {
        resolverCalls += 1;
        return {
          sourceEnvironment: {},
          allowedEnvironmentKeys: [],
          egressPolicy: {},
        };
      },
    },
  });
  const result = await executor.execute({
    taskId: "task-untrusted-policy",
    kind: "REPOSITORY_COMMAND",
    command: "/outside/command",
    executionScope: {
      projectId: "project-composition",
      repositoryId: "repository-composition",
      taskId: "task-untrusted-policy",
    },
    worktree: Object.freeze({}),
    sourceEnvironment: { OPENAI_API_KEY: "provider-secret" },
    allowedEnvironmentKeys: ["OPENAI_API_KEY"],
    egressPolicy: {},
  });

  assert.equal(result.status, "DISABLED");
  assert.equal(result.reason, "task-input-invalid");
  assert.equal(resolverCalls, 0);
});
