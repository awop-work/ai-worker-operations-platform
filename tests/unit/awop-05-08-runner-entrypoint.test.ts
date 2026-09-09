import assert from "node:assert/strict";
import { test } from "node:test";

import {
  createRunnerMainLifecycleAdapter,
  createRunnerMainStartupReport,
  runRunnerMain,
  runRunnerProductionEntrypoint,
  type RunnerMainLifecycleHandlers,
  type RunnerMainLifecycleAdapterOptions,
} from "@/src/local-runner/main.js";
import { OperationJournal } from "@/src/local-runner/operation-journal.js";
import { RunnerTransportError } from "@/src/local-runner/transport-session.js";
import {
  createEnvelope,
  type VersionedEnvelope,
} from "@/src/awop-protocol/contracts";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";

const SESSION_ID = "entrypoint-unit-session";
const TASK_ID = "entrypoint-unit-task";
const EXECUTION_ID = "entrypoint-unit-execution";
const PROJECT_ID = "entrypoint-unit-project";
const REPOSITORY_ID = "entrypoint-unit-repository";

type AcceptedCommand = Readonly<{
  outcome: "ACCEPTED";
  direction: "INBOUND";
  sessionId: string;
  kind: "command";
  envelope: VersionedEnvelope<Readonly<{
    kind: "REPOSITORY_COMMAND";
    command: string;
    args: readonly string[];
  }>>;
  scope: Readonly<{
    projectId: string;
    repositoryId: string;
    operationKey: "TASK_EXECUTE";
    record: Readonly<{
      projectId: string;
      repositoryId: string;
      taskId: string;
      executionId: string;
    }>;
  }>;
}>;

class AcceptedCommandTransport {
  readonly currentSession = Object.freeze({
    sessionId: SESSION_ID,
    restoreGeneration: 1,
  });
  connectCalls = 0;
  disconnectCalls = 0;
  dispatchCalls = 0;
  readonly #message: AcceptedCommand;

  constructor(message: AcceptedCommand) {
    this.#message = message;
  }

  async connect(): Promise<void> {
    this.connectCalls += 1;
  }

  async disconnect(): Promise<void> {
    this.disconnectCalls += 1;
  }

  async receiveCommandAndDispatch<Result>(
    value: unknown,
    dispatcher: (message: AcceptedCommand) => Result | PromiseLike<Result>,
  ): Promise<Result> {
    assert.equal(value, this.#message);
    this.dispatchCalls += 1;
    return await dispatcher(this.#message);
  }
}

function createAcceptedCommand(): Promise<AcceptedCommand> {
  const payload = Object.freeze({
    kind: "REPOSITORY_COMMAND" as const,
    command: "synthetic-command",
    args: Object.freeze(["--entrypoint-test"]),
    taskId: TASK_ID,
    executionId: EXECUTION_ID,
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
  });
  return computePayloadDigest(payload).then((payloadDigest) => {
    const envelope = createEnvelope({
      operationId: "entrypoint-unit-operation",
      payloadDigest,
      restoreGeneration: 1,
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      executionId: EXECUTION_ID,
      payload,
    });
    return Object.freeze({
      outcome: "ACCEPTED" as const,
      direction: "INBOUND" as const,
      sessionId: SESSION_ID,
      kind: "command" as const,
      envelope,
      scope: Object.freeze({
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        operationKey: "TASK_EXECUTE" as const,
        record: Object.freeze({
          projectId: PROJECT_ID,
          repositoryId: REPOSITORY_ID,
          taskId: TASK_ID,
          executionId: EXECUTION_ID,
        }),
      }),
    });
  });
}

function createMemoryOperationJournal(): OperationJournal {
  let persisted: string | undefined;
  return new OperationJournal({
    filePath: "runner-entrypoint-operation-journal.json",
    fileSystem: {
      async readFile(): Promise<string> {
        if (persisted === undefined) {
          throw Object.assign(new Error("missing"), { code: "ENOENT" });
        }
        return persisted;
      },
      async writeFile(_path: string, data: string): Promise<void> {
        persisted = data;
      },
      async mkdir(): Promise<void> {},
      async rename(): Promise<void> {},
      async unlink(): Promise<void> {},
    },
    now: () => 1_000,
  });
}

function disabledIngressOptions(
  transport: unknown,
  run: RunnerMainLifecycleAdapterOptions["run"],
  resolver: unknown = { resolve: () => Object.freeze({}) },
): RunnerMainLifecycleAdapterOptions {
  return {
    transport,
    boundaryOptions: Object.freeze({}),
    taskInputResolver: resolver,
    operationJournal: createMemoryOperationJournal(),
    run,
  };
}

test("production entrypoint constructs one lifecycle composition and safely disables missing OS capability", async () => {
  const message = await createAcceptedCommand();
  const transport = new AcceptedCommandTransport(message);
  let resolverCalls = 0;
  let runCalls = 0;
  let observedResult: unknown;
  const adapterOptions = disabledIngressOptions(
    transport,
    async (handlers: RunnerMainLifecycleHandlers) => {
      runCalls += 1;
      observedResult = await handlers.receiveCommand(message);
    },
    {
      resolve: () => {
        resolverCalls += 1;
        return Object.freeze({});
      },
    },
  );

  await runRunnerMain(adapterOptions);

  assert.equal(transport.connectCalls, 1);
  assert.equal(transport.disconnectCalls, 1);
  assert.equal(transport.dispatchCalls, 1);
  assert.equal(runCalls, 1);
  assert.equal(resolverCalls, 1);
  assert.deepEqual(observedResult, {
    taskId: TASK_ID,
    kind: "REPOSITORY_COMMAND",
    status: "DISABLED",
    started: false,
    exitCode: null,
    signal: null,
    timedOut: false,
    stop: null,
    reason: "os-boundary-unavailable",
  });
});

test("explicit production entrypoint accepts the normalized adapter and keeps lifecycle callbacks on it", async () => {
  const message = await createAcceptedCommand();
  const transport = new AcceptedCommandTransport(message);
  const adapter = createRunnerMainLifecycleAdapter(
    disabledIngressOptions(transport, async (handlers) => {
      const result = await handlers.receiveCommand(message);
      assert.equal(result.status, "DISABLED");
    }),
  );

  await runRunnerProductionEntrypoint(adapter);

  assert.equal(transport.connectCalls, 1);
  assert.equal(transport.disconnectCalls, 1);
});

test("rejects an incomplete production adapter before connecting or starting a task", async () => {
  const message = await createAcceptedCommand();
  const transport = new AcceptedCommandTransport(message);
  let runCalls = 0;

  await assert.rejects(
    () =>
      runRunnerMain({
        transport,
        boundaryOptions: Object.freeze({}),
        taskInputResolver: { resolve: () => Object.freeze({}) },
        run: (() => {
          runCalls += 1;
        }) as unknown as RunnerMainLifecycleAdapterOptions["run"],
        extra: "not-allowed",
        operationJournal: createMemoryOperationJournal(),
      } as unknown as RunnerMainLifecycleAdapterOptions),
    (error: unknown) =>
      error instanceof TypeError &&
      error.message === "Runner lifecycle adapter is unavailable.",
  );

  assert.equal(transport.connectCalls, 0);
  assert.equal(transport.disconnectCalls, 0);
  assert.equal(runCalls, 0);
});

test("does not invoke the lifecycle callback when transport is not connected", async () => {
  const message = await createAcceptedCommand();
  const transport = {
    currentSession: Object.freeze({
      sessionId: SESSION_ID,
      restoreGeneration: 1,
    }),
    receiveCommandAndDispatch: async <Result>(
      _value: unknown,
      dispatcher: (accepted: AcceptedCommand) => Result | PromiseLike<Result>,
    ): Promise<Result> => await dispatcher(message),
  };
  let runCalls = 0;

  await assert.rejects(
    () =>
      runRunnerMain(
        disabledIngressOptions(transport, async () => {
          runCalls += 1;
        }),
      ),
    (error: unknown) =>
      error instanceof RunnerTransportError &&
      error.code === "TRANSPORT_DEPENDENCY_UNAVAILABLE",
  );

  assert.equal(runCalls, 0);
});

test("declares direct startup disabled until the concrete production wire exists", () => {
  assert.deepEqual(createRunnerMainStartupReport(), {
    service: "local-runner",
    status: "DISABLED",
    taskReceipt: "DISABLED",
    releaseStatus: "RELEASE_BLOCKER",
    reason: "production-wire-unavailable",
  });
});
