import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";

import {
  runRunnerMain,
  type RunnerMainStartupReport,
} from "@/src/local-runner/main.js";
import { OperationJournal } from "@/src/local-runner/operation-journal.js";
import {
  RunnerTransportSession,
  type RunnerTransportChannel,
  type RunnerTransportConnectRequest,
  type RunnerTransportConnectResponse,
  type RunnerTransportConnector,
  type RunnerTransportCredentialGate,
  type RunnerTransportMessage,
  type RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import { createEnvelope, parseRunnerId } from "@/src/awop-protocol/contracts";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";

const RUNNER_ID = parseRunnerId("entrypoint-integration-runner");
const SESSION_ID = "entrypoint-integration-session";
const PROJECT_ID = "entrypoint-integration-project";
const REPOSITORY_ID = "entrypoint-integration-repository";
const TASK_ID = "entrypoint-integration-task";
const EXECUTION_ID = "entrypoint-integration-execution";

function createMemoryOperationJournal(): OperationJournal {
  let persisted: string | undefined;
  return new OperationJournal({
    filePath: "runner-entrypoint-integration-operation-journal.json",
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
    now: () => 2_000,
  });
}

class IntegrationCredentialGate implements RunnerTransportCredentialGate {
  readonly runnerId = RUNNER_ID;
  inspectCalls = 0;
  authorizeCalls = 0;

  async inspect(restoreGeneration: unknown): Promise<unknown> {
    assert.equal(restoreGeneration, 1);
    this.inspectCalls += 1;
    return Object.freeze({
      status: "AVAILABLE",
      runnerId: this.runnerId,
    });
  }

  async authorizeOperation(
    operation: unknown,
    restoreGeneration: unknown,
  ): Promise<unknown> {
    assert.equal(operation, "TASK");
    assert.equal(restoreGeneration, 1);
    this.authorizeCalls += 1;
    return Object.freeze({
      status: "AVAILABLE",
      runnerId: this.runnerId,
      accepted: true,
    });
  }
}

class IntegrationChannel implements RunnerTransportChannel {
  closed = false;
  readonly sent: RunnerTransportMessage[] = [];

  send(message: RunnerTransportMessage): void {
    if (this.closed) throw new Error("closed-channel");
    this.sent.push(message);
  }

  close(): void {
    this.closed = true;
  }
}

class IntegrationConnector implements RunnerTransportConnector {
  connectCalls = 0;
  readonly channels: IntegrationChannel[] = [];

  async connect(
    input: RunnerTransportConnectRequest,
  ): Promise<RunnerTransportConnectResponse> {
    assert.equal(input.runnerId, RUNNER_ID);
    this.connectCalls += 1;
    const channel = new IntegrationChannel();
    this.channels.push(channel);
    return Object.freeze({
      channel,
      schemaVersion: 1,
      principal: Object.freeze({ kind: "integration-principal" }),
    });
  }
}

class IntegrationProjectScope
  implements RunnerTransportProjectScopeAuthorizationPort
{
  authorizeCalls = 0;

  async authorize(value: unknown): Promise<unknown> {
    this.authorizeCalls += 1;
    assert.equal(Reflect.get(value, "projectId"), PROJECT_ID);
    assert.equal(Reflect.get(value, "operationKey"), "TASK_EXECUTE");
    return Object.freeze({
      outcome: "ALLOWED",
      recordProjectId: PROJECT_ID,
      operationKey: "TASK_EXECUTE",
      restoreGeneration: 1,
    });
  }
}

async function createCommand(
  session: RunnerTransportSession,
  kind: "EXECUTE" | "CANCEL",
): Promise<Record<string, unknown>> {
  const payload = kind === "CANCEL"
    ? Object.freeze({
      kind,
      taskId: TASK_ID,
      executionId: EXECUTION_ID,
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
    })
    : Object.freeze({
      kind: "REPOSITORY_COMMAND" as const,
      command: "synthetic-entrypoint-command",
      args: Object.freeze(["--integration"]),
      taskId: TASK_ID,
      executionId: EXECUTION_ID,
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
    });
  const currentSession = session.currentSession;
  assert.ok(currentSession);
  const operationId = kind === "CANCEL"
    ? "entrypoint-integration-cancel-operation"
    : "entrypoint-integration-execute-operation";
  const envelope = createEnvelope({
    operationId,
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 1,
    runnerId: RUNNER_ID,
    commandId: `${operationId}-command`,
    projectId: PROJECT_ID,
    taskId: TASK_ID,
    executionId: EXECUTION_ID,
    payload,
  });
  return Object.freeze({
    sessionId: currentSession.sessionId,
    kind: "command",
    envelope,
    scope: Object.freeze({
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      operationKey: "TASK_EXECUTE",
      record: Object.freeze({
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        taskId: TASK_ID,
        executionId: EXECUTION_ID,
      }),
    }),
  });
}

test("direct production entrypoint authenticates execute and cancel on one safe composition", async () => {
  const credential = new IntegrationCredentialGate();
  const connector = new IntegrationConnector();
  const projectScope = new IntegrationProjectScope();
  const session = new RunnerTransportSession({
    controlServerOrigin: "https://entrypoint.integration.test",
    protocol: "wss",
    restoreGeneration: 1,
    credentialLifecycle: credential,
    projectScopeAuthorization: projectScope,
    connector,
    createSessionId: () => SESSION_ID,
  });
  let runCalls = 0;
  let resolverCalls = 0;
  let executeResult: unknown;
  let cancelResult: unknown;

  await runRunnerMain({
    transport: session,
    boundaryOptions: {},
    taskInputResolver: {
      resolve: () => {
        resolverCalls += 1;
        return Object.freeze({});
      },
    },
    operationJournal: createMemoryOperationJournal(),
    run: async (handlers) => {
      runCalls += 1;
      executeResult = await handlers.receiveCommand(
        await createCommand(session, "EXECUTE"),
      );
      cancelResult = await handlers.receiveCommand(
        await createCommand(session, "CANCEL"),
      );
    },
  });

  assert.equal(connector.connectCalls, 1);
  assert.equal(connector.channels.length, 1);
  assert.equal(connector.channels[0]?.closed, true);
  assert.equal(credential.inspectCalls, 1);
  assert.equal(credential.authorizeCalls, 2);
  assert.equal(projectScope.authorizeCalls, 2);
  assert.equal(runCalls, 1);
  assert.equal(resolverCalls, 1);
  assert.deepEqual(executeResult, {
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
  assert.deepEqual(cancelResult, {
    taskId: TASK_ID,
    status: "DISABLED",
    started: false,
    exitCode: null,
    signal: null,
    timedOut: false,
    stop: null,
    reason: "execution-authorization-denied",
  });
});

test("direct executable entrypoint reports a release blocker instead of normal health when the host wire is unavailable", () => {
  const result = spawnSync(
    process.execPath,
    [
      "--import",
      join(process.cwd(), "node_modules/jiti/lib/jiti-register.mjs"),
      join(process.cwd(), "src/local-runner/main.ts"),
    ],
    {
      cwd: process.cwd(),
      encoding: "utf8",
      env: {
        ...process.env,
        JITI_TSCONFIG_PATHS: "true",
      },
    },
  );

  assert.equal(result.error, undefined);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");

  const report: RunnerMainStartupReport = JSON.parse(result.stderr.trim()) as RunnerMainStartupReport;
  assert.deepEqual(report, {
    service: "local-runner",
    status: "DISABLED",
    taskReceipt: "DISABLED",
    releaseStatus: "RELEASE_BLOCKER",
    reason: "production-wire-unavailable",
  });
});
