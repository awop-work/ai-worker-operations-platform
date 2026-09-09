import assert from "node:assert/strict";
import { test } from "node:test";

import {
  createRunnerProviderPermissionGate,
} from "@/src/local-runner/provider-permission.js";
import { RunnerTaskIngress } from "@/src/local-runner/runner-task-ingress.js";
import {
  createTaskExecutionBoundary,
  type TaskExecutionOsBoundary,
} from "@/src/local-runner/task-execution.js";
import type { RunnerTransportAcceptedMessage } from "@/src/local-runner/transport-session-contract.js";
import { parseMessage } from "@/src/local-runner/transport-session-protocol.js";
import { createEnvelope, parseProjectId } from "@/src/awop-protocol/contracts";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";

const macOnly = process.platform !== "darwin"
  ? "requires the macOS Runner process boundary"
  : false;

function providerPermissionEnvelope(
  projectId = "project-r3-unit",
): Record<string, unknown> {
  return Object.freeze({
    projectId,
    runnerOwnerUserId: "owner-r3-unit",
    providerId: "provider-r3-unit",
    adapterId: "adapter-r3-unit",
    accountId: "account-r3-unit",
    snapshot: Object.freeze({
      outcome: "ALLOWED",
      projectId,
      runnerOwnerUserId: "owner-r3-unit",
      providerId: "provider-r3-unit",
      adapterId: "adapter-r3-unit",
      accountId: "account-r3-unit",
      projectProviderPermissionId: "project-permission-r3-unit",
      runnerProviderAccountPermissionId: "owner-permission-r3-unit",
      policyVersion: Object.freeze({
        projectPermissionVersion: 3,
        runnerOwnerPermissionVersion: 5,
      }),
      policyVersionKey: "project:3;owner:5",
    }),
  });
}

function availableOsBoundary(startCalls: { value: number }): TaskExecutionOsBoundary {
  const boundary: TaskExecutionOsBoundary = {
    status: "AVAILABLE",
    fileBoundary: "ENFORCED",
    credentialBoundary: "ENFORCED",
    egressBoundary: "ENFORCED",
    descendantBoundary: "INHERIT",
    assertValid: () => undefined,
    assertTaskStartAllowed: () => undefined,
    start: () => {
      startCalls.value += 1;
      throw new Error("unit-start-not-configured");
    },
    inheritForDescendant: () => boundary,
  };
  return Object.freeze(boundary);
}

function validBoundaryParts(queueCalls: { value: number }, startCalls: { value: number }) {
  return {
    osBoundary: availableOsBoundary(startCalls),
    stopCapability: Object.freeze({
      observeDescendants: () => ({ status: "COMPLETE" as const, pids: [] }),
    }),
    runnerAvailability: {
      isTaskReceiptAllowed: () => true,
    },
    executionSlotsQueue: {
      startHeavyExecution: async <Result>(
        _scope: unknown,
        operation: () => Result | PromiseLike<Result>,
      ): Promise<Result> => {
        queueCalls.value += 1;
        return await operation();
      },
    },
  };
}

function taskInput(
  envelope: unknown,
  projectId = "project-r3-unit",
): Record<string, unknown> {
  return {
    taskId: "task-r3-unit",
    kind: "AI_CLI",
    command: "codex",
    args: [],
    executionScope: {
      projectId,
      repositoryId: "repository-r3-unit",
      taskId: "task-r3-unit",
      executionId: "execution-r3-unit",
      record: {
        projectId,
        repositoryId: "repository-r3-unit",
        taskId: "task-r3-unit",
        executionId: "execution-r3-unit",
      },
    },
    ...(envelope === undefined ? {} : { providerPermissionEnvelope: envelope }),
    worktree: {},
  };
}

function idleProviderPermissionMonitor() {
  return Object.freeze({
    readCurrent: () => providerPermissionEnvelope().snapshot,
    waitForRevocation: () => new Promise<never>(() => undefined),
  });
}

test("AI CLI fails closed before Queue callback when snapshot, gate, monitor, or State Port is missing", {
  skip: macOnly,
}, async () => {
  const cases: readonly Readonly<{
    name: string;
    envelope?: unknown;
    providerPermissionGate?: unknown;
    providerPermissionRevocationMonitor?: unknown;
    providerPermissionStatePort?: unknown;
  }>[] = [
    {
      name: "snapshot",
      providerPermissionGate: createRunnerProviderPermissionGate(),
      providerPermissionRevocationMonitor: idleProviderPermissionMonitor(),
      providerPermissionStatePort: {
        applyProviderPermissionRevocation: () => ({
          outcome: "STOP_WAITING",
          transaction: "COMMITTED",
        }),
      },
    },
    {
      name: "gate",
      envelope: providerPermissionEnvelope(),
      providerPermissionRevocationMonitor: idleProviderPermissionMonitor(),
      providerPermissionStatePort: {
        applyProviderPermissionRevocation: () => ({
          outcome: "STOP_WAITING",
          transaction: "COMMITTED",
        }),
      },
    },
    {
      name: "monitor",
      envelope: providerPermissionEnvelope(),
      providerPermissionGate: createRunnerProviderPermissionGate(),
      providerPermissionStatePort: {
        applyProviderPermissionRevocation: () => ({
          outcome: "STOP_WAITING",
          transaction: "COMMITTED",
        }),
      },
    },
    {
      name: "state-port",
      envelope: providerPermissionEnvelope(),
      providerPermissionGate: createRunnerProviderPermissionGate(),
      providerPermissionRevocationMonitor: idleProviderPermissionMonitor(),
    },
  ];

  for (const testCase of cases) {
    const queueCalls = { value: 0 };
    const startCalls = { value: 0 };
    const boundary = createTaskExecutionBoundary({
      ...validBoundaryParts(queueCalls, startCalls),
      ...(testCase.providerPermissionGate === undefined
        ? {}
        : { providerPermissionGate: testCase.providerPermissionGate }),
      ...(testCase.providerPermissionRevocationMonitor === undefined
        ? {}
        : {
          providerPermissionRevocationMonitor:
            testCase.providerPermissionRevocationMonitor,
        }),
      ...(testCase.providerPermissionStatePort === undefined
        ? {}
        : { providerPermissionStatePort: testCase.providerPermissionStatePort }),
    });
    const result = await boundary.execute(taskInput(testCase.envelope));
    assert.equal(result.status, "DISABLED", testCase.name);
    assert.equal(result.started, false, testCase.name);
    assert.equal(result.reason, "execution-authorization-denied", testCase.name);
    assert.equal(queueCalls.value, 0, testCase.name);
    assert.equal(startCalls.value, 0, testCase.name);
  }
});

test("AI CLI rejects cross-project or tampered provider snapshots before Queue", {
  skip: macOnly,
}, async () => {
  const queueCalls = { value: 0 };
  const startCalls = { value: 0 };
  const gate = createRunnerProviderPermissionGate();
  const boundary = createTaskExecutionBoundary({
    ...validBoundaryParts(queueCalls, startCalls),
    providerPermissionGate: gate,
    providerPermissionRevocationMonitor: idleProviderPermissionMonitor(),
    providerPermissionStatePort: {
      applyProviderPermissionRevocation: () => ({
        outcome: "STOP_WAITING",
        transaction: "COMMITTED",
      }),
    },
  });

  const crossed = await boundary.execute(
    taskInput(providerPermissionEnvelope("project-r3-other")),
  );
  assert.equal(crossed.status, "DISABLED");
  assert.equal(crossed.reason, "execution-authorization-denied");

  const tamperedSnapshot = providerPermissionEnvelope();
  const snapshot = tamperedSnapshot.snapshot as Record<string, unknown>;
  const tampered = Object.freeze({
    ...tamperedSnapshot,
    snapshot: Object.freeze({ ...snapshot, unexpected: "field" }),
  });
  const tamperedResult = await boundary.execute(taskInput(tampered));
  assert.equal(tamperedResult.status, "DISABLED");
  assert.equal(tamperedResult.reason, "execution-authorization-denied");
  assert.equal(queueCalls.value, 0);
  assert.equal(startCalls.value, 0);
});

test("transport and ingress preserve the provider envelope without widening Queue scope", {
  skip: macOnly,
}, async () => {
  const envelopeValue = providerPermissionEnvelope();
  const payload = Object.freeze({
    kind: "AI_CLI",
    command: "codex",
    args: Object.freeze([]),
    providerPermissionEnvelope: envelopeValue,
  });
  const envelope = createEnvelope({
    operationId: "operation-r3-transport",
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 1,
    runnerId: "runner-r3-unit",
    commandId: "command-r3-transport",
    projectId: "project-r3-unit",
    taskId: "task-r3-transport",
    executionId: "execution-r3-transport",
    payload,
  });
  const wireMessage = Object.freeze({
    sessionId: "session-r3-transport",
    kind: "command" as const,
    envelope,
    scope: Object.freeze({
      projectId: parseProjectId("project-r3-unit"),
      repositoryId: "repository-r3-unit",
      operationKey: "TASK_EXECUTE",
      record: Object.freeze({
        projectId: "project-r3-unit",
        repositoryId: "repository-r3-unit",
        taskId: "task-r3-transport",
        executionId: "execution-r3-transport",
      }),
    }),
  });
  const parsed = parseMessage(wireMessage);
  assert.equal(parsed.providerPermissionEnvelope, envelopeValue);

  const queueCalls = { value: 0 };
  const startCalls = { value: 0 };
  const accepted: RunnerTransportAcceptedMessage = Object.freeze({
    outcome: "ACCEPTED",
    direction: "INBOUND",
    sessionId: "session-r3-transport",
    kind: "command",
    envelope,
    scope: wireMessage.scope,
    providerPermissionEnvelope: envelopeValue,
  });
  const ingress = new RunnerTaskIngress({
    transport: {
      currentSession: Object.freeze({
        runnerId: "runner-r3-unit",
        sessionId: "session-r3-transport",
        protocol: "wss",
        schemaVersion: 1,
        restoreGeneration: 1,
      }),
      receiveCommandAndDispatch: async (
        _value: unknown,
        dispatcher: (message: RunnerTransportAcceptedMessage) => Promise<unknown>,
      ) => dispatcher(accepted),
    },
    boundaryOptions: {
    ...validBoundaryParts(queueCalls, startCalls),
    providerPermissionGate: createRunnerProviderPermissionGate(),
    providerPermissionRevocationMonitor: idleProviderPermissionMonitor(),
    providerPermissionStatePort: {
      applyProviderPermissionRevocation: () => ({
        outcome: "STOP_WAITING",
        transaction: "COMMITTED",
      }),
      },
    },
    taskInputResolver: { resolve: () => ({}) },
    operationJournal: {
      receiveAndRun: async (
        _intent: unknown,
        _context: unknown,
        effect: (intent: unknown) => Promise<Record<string, unknown>>,
      ) => {
        const result = await effect({});
        return {
          outcome: "NEW" as const,
          record: {
            status: result.status,
            result: result.result,
          },
        };
      },
    },
  });
  const result = await ingress.receiveCommand(wireMessage);
  assert.equal(result.reason, "resource-gate-unavailable");
  assert.equal(queueCalls.value, 0);
  assert.equal(startCalls.value, 0);
});

test("Repository commands reject a Provider envelope at the unchanged execution boundary", {
  skip: macOnly,
}, async () => {
  const queueCalls = { value: 0 };
  const startCalls = { value: 0 };
  const boundary = createTaskExecutionBoundary(validBoundaryParts(queueCalls, startCalls));
  const input = taskInput(providerPermissionEnvelope());
  input.kind = "REPOSITORY_COMMAND";
  const result = await boundary.execute(input);
  assert.equal(result.status, "DISABLED");
  assert.equal(result.reason, "task-input-invalid");
  assert.equal(queueCalls.value, 0);
  assert.equal(startCalls.value, 0);
});
