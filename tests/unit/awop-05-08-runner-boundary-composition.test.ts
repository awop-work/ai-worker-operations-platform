import assert from "node:assert/strict";
import { test } from "node:test";

import {
  assertTaskExecutionOsBoundary,
  createTaskExecutionBoundary,
  type TaskExecutionOsBoundary,
} from "@/src/local-runner/task-execution.js";
import {
  OperationJournal,
  OperationJournalError,
} from "@/src/local-runner/operation-journal.js";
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
} from "@/src/awop-protocol/contracts";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";

function createMemoryOperationJournal(failWriteAt?: number): {
  journal: OperationJournal;
  readPersisted: () => string | undefined;
  writes: () => number;
} {
  let persisted: string | undefined;
  let writes = 0;
  const journal = new OperationJournal({
    filePath: "runner-boundary-operation-journal.json",
    fileSystem: {
      async readFile(path: string): Promise<string> {
        void path;
        if (persisted === undefined) {
          throw Object.assign(new Error("missing"), { code: "ENOENT" });
        }
        return persisted;
      },
      async writeFile(_path: string, data: string): Promise<void> {
        writes += 1;
        if (failWriteAt === writes) throw new Error("write-failed");
        persisted = data;
      },
      async mkdir(): Promise<void> {},
      async rename(): Promise<void> {},
      async unlink(): Promise<void> {},
    },
    now: () => 500,
  });
  return {
    journal,
    readPersisted: () => persisted,
    writes: () => writes,
  };
}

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

type AcceptedTaskCommandOptions = Readonly<{
  operationId?: string;
  taskId?: string;
  executionId?: string;
  kind?: "AI_CLI" | "REPOSITORY_COMMAND";
  command?: string;
  args?: readonly string[];
}>;

async function createAcceptedTaskCommand(
  options: AcceptedTaskCommandOptions = {},
): Promise<RunnerTransportAcceptedMessage> {
  const operationId = options.operationId ?? "operation-journal-ingress-unit";
  const taskId = options.taskId ?? "task-journal-ingress-unit";
  const executionId = options.executionId ?? "execution-journal-ingress-unit";
  const kind = options.kind ?? "REPOSITORY_COMMAND";
  const command = options.command ?? "/outside/command";
  const args = Object.freeze([...(options.args ?? ["--fixture"])]);
  const payload = Object.freeze({ kind, command, args });
  const projectId = parseProjectId("project-journal-ingress-unit");
  const envelope = createEnvelope({
    operationId,
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 1,
    runnerId: "runner-ingress-unit",
    commandId: `${operationId}-command`,
    projectId,
    taskId,
    executionId,
    payload,
  });
  return Object.freeze({
    outcome: "ACCEPTED" as const,
    direction: "INBOUND" as const,
    sessionId: "session-ingress-unit",
    kind: "command" as const,
    envelope,
    scope: Object.freeze({
      projectId,
      repositoryId: "repository-journal-ingress-unit",
      operationKey: "TASK_EXECUTE",
      record: Object.freeze({
        projectId,
        repositoryId: "repository-journal-ingress-unit",
        taskId,
        executionId,
      }),
    }),
  });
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
  const operationJournal = createMemoryOperationJournal();
  const ingress = createLocalRunnerComposition({
    transport,
    boundaryOptions: {},
    operationJournal: operationJournal.journal,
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

test("persists the durable Intent before resolving the Task and stores its terminal Result", async () => {
  const accepted = await createAcceptedTaskCommand();
  const transport = new AuthenticatedCommandTransport(accepted);
  const storage = createMemoryOperationJournal();
  let resolverCalls = 0;
  let statusAtResolver: unknown;
  const ingress = createLocalRunnerComposition({
    transport,
    boundaryOptions: {},
    operationJournal: storage.journal,
    taskInputResolver: {
      resolve: () => {
        resolverCalls += 1;
        const persisted = storage.readPersisted();
        assert.ok(persisted);
        const document = JSON.parse(persisted) as {
          records: Record<string, { status: unknown }>;
        };
        statusAtResolver = document.records["operation-journal-ingress-unit"]?.status;
        return Object.freeze({});
      },
    },
  });

  const result = await executeLocalRunnerTask(ingress, "authenticated-command");
  assert.equal(result.status, "DISABLED");
  assert.equal(resolverCalls, 1);
  assert.equal(statusAtResolver, "STARTED");

  const record = await storage.journal.get("operation-journal-ingress-unit");
  assert.ok(record);
  assert.equal(record.status, "FAILED");
  assert.equal(record.operationKind, "COMMAND");
  assert.equal(record.notificationStatus, "NOT_NOTIFIED");
  assert.equal(record.result !== undefined, true);
  assert.equal(storage.writes(), 2);
});

test("does not resolve or start a Task when durable Intent persistence fails", async () => {
  const accepted = await createAcceptedTaskCommand({
    operationId: "operation-journal-intent-write-failure",
  });
  const storage = createMemoryOperationJournal(1);
  const transport = new AuthenticatedCommandTransport(accepted);
  let resolverCalls = 0;
  const ingress = createLocalRunnerComposition({
    transport,
    boundaryOptions: {},
    operationJournal: storage.journal,
    taskInputResolver: {
      resolve: () => {
        resolverCalls += 1;
        return Object.freeze({});
      },
    },
  });

  await assert.rejects(
    () => executeLocalRunnerTask(ingress, "authenticated-command"),
    (error: unknown) => {
      assert.ok(error instanceof OperationJournalError);
      assert.equal(error.code, "OPERATION_JOURNAL_WRITE_FAILED");
      return true;
    },
  );
  assert.equal(resolverCalls, 0);
  assert.equal(await storage.journal.get("operation-journal-intent-write-failure"), null);
});

test("does not report success when durable terminal Result persistence fails", async () => {
  const accepted = await createAcceptedTaskCommand({
    operationId: "operation-journal-result-write-failure",
  });
  const storage = createMemoryOperationJournal(2);
  const transport = new AuthenticatedCommandTransport(accepted);
  let resolverCalls = 0;
  const ingress = createLocalRunnerComposition({
    transport,
    boundaryOptions: {},
    operationJournal: storage.journal,
    taskInputResolver: {
      resolve: () => {
        resolverCalls += 1;
        return Object.freeze({});
      },
    },
  });

  await assert.rejects(
    () => executeLocalRunnerTask(ingress, "authenticated-command"),
    (error: unknown) => {
      assert.ok(error instanceof OperationJournalError);
      assert.equal(error.code, "OPERATION_JOURNAL_WRITE_FAILED");
      return true;
    },
  );
  assert.equal(resolverCalls, 1);
  const record = await storage.journal.get("operation-journal-result-write-failure");
  assert.ok(record);
  assert.equal(record.status, "STARTED");
  assert.equal(record.result, undefined);
});
