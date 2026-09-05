import assert from "node:assert/strict";
import { test } from "node:test";

import {
  assertTaskExecutionOsBoundary,
  createTaskExecutionBoundary,
  type TaskExecutionOsBoundary,
} from "@/src/local-runner/task-execution.js";
import {
  createLocalRunnerComposition,
  executeLocalRunnerTask,
} from "@/src/local-runner/main.js";
import type {
  RunnerTransportAcceptedMessage,
  RunnerTransportCommandDispatcher,
} from "@/src/local-runner/transport-session.js";
import {
  createEnvelope,
  parseProjectId,
} from "@/src/shared/contracts.js";
import { computePayloadDigest } from "@/src/shared/operation-identity.js";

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

class AuthenticatedCommandTransport {
  readonly #accepted: RunnerTransportAcceptedMessage;
  readonly currentSession = Object.freeze({
    runnerId: "runner-ingress-unit",
    sessionId: "session-ingress-unit",
    protocol: "wss" as const,
    schemaVersion: 1,
    restoreGeneration: 1,
  });
  calls = 0;

  constructor(accepted: RunnerTransportAcceptedMessage) {
    this.#accepted = accepted;
  }

  async receiveCommandAndDispatch<Result>(
    value: unknown,
    dispatcher: RunnerTransportCommandDispatcher<Result>,
  ): Promise<Result> {
    assert.equal(value, "authenticated-command");
    this.calls += 1;
    return await dispatcher(this.#accepted);
  }
}

test("dispatches an authenticated Task through the composed ingress and returns a safe disabled result", async () => {
  const payload = Object.freeze({
    kind: "REPOSITORY_COMMAND",
    command: "/outside/command",
    args: Object.freeze(["--untrusted"]),
  });
  const envelope = createEnvelope({
    operationId: "operation-ingress-unit",
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 1,
    runnerId: "runner-ingress-unit",
    commandId: "command-ingress-unit",
    projectId: "project-ingress-unit",
    taskId: "task-ingress-unit",
    executionId: "execution-ingress-unit",
    payload,
  });
  const projectId = parseProjectId("project-ingress-unit");
  const accepted: RunnerTransportAcceptedMessage = Object.freeze({
    outcome: "ACCEPTED",
    direction: "INBOUND",
    sessionId: "session-ingress-unit",
    kind: "command",
    envelope,
    scope: Object.freeze({
      projectId,
      repositoryId: "repository-ingress-unit",
      operationKey: "TASK_EXECUTE",
      record: Object.freeze({
        projectId,
        repositoryId: "repository-ingress-unit",
        taskId: "task-ingress-unit",
        executionId: "execution-ingress-unit",
      }),
    }),
  });
  const transport = new AuthenticatedCommandTransport(accepted);
  let resolverCalls = 0;
  const ingress = createLocalRunnerComposition({
    transport,
    boundaryOptions: {},
    taskInputResolver: {
      resolve: () => {
        resolverCalls += 1;
        return Object.freeze({});
      },
    },
  });

  const result = await executeLocalRunnerTask(ingress, "authenticated-command");
  assert.equal(transport.calls, 1);
  assert.equal(resolverCalls, 1);
  assert.deepEqual(result, {
    taskId: "task-ingress-unit",
    kind: "REPOSITORY_COMMAND",
    status: "DISABLED",
    started: false,
    exitCode: null,
    signal: null,
    timedOut: false,
    stop: null,
    reason: "os-boundary-unavailable",
  });
  assert.deepEqual(ingress.activeTaskIds(), []);
});
