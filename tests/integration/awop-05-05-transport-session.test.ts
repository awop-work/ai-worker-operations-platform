import assert from "node:assert/strict";
import test from "node:test";

import {
  CredentialLifecycle,
  type CredentialLifecycleStore,
} from "@/src/local-runner/credential-lifecycle.js";
import type {
  KeychainStoreGetResult,
  KeychainStoreOperationResult,
} from "@/src/local-runner/keychain-credential-store.js";
import {
  InMemoryRunnerTransportRotationStore,
  RunnerTransportAuthorityAdapter,
  RunnerTransportError,
  RunnerTransportSession,
  type RunnerTransportChannel,
  type RunnerTransportConnectRequest,
  type RunnerTransportConnectResponse,
  type RunnerTransportConnector,
  type RunnerTransportCredentialGate,
  type RunnerTransportProjectScopeAuthorizationPort,
  type RunnerTransportAuthorityClient,
  type RunnerTransportAuthorityRequest,
} from "@/src/local-runner/transport-session.js";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";
import {
  createEnvelope,
  parseRunnerId,
  parseRestoreGeneration,
  type RunnerId,
} from "@/src/awop-protocol/contracts";

const RUNNER_ID = parseRunnerId("runner-transport-integration");
const PRINCIPAL = Symbol("integration-server-principal");
const PROJECT_ID = "project-transport-integration";
const REPOSITORY_ID = "repository-transport-integration";
const AUTHORITY_ORIGIN = "https://control.integration.test";
const AUTHORITY_BINDING = Object.freeze({
  runnerId: RUNNER_ID,
  ownerUserId: "owner-transport-integration",
  canonicalControlServerOrigin: AUTHORITY_ORIGIN,
});
const CURRENT_CREDENTIAL = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const REPLACEMENT_CREDENTIAL = "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE";
const ROTATION_HANDLE = "rotation-handle-transport-integration";
const CREDENTIAL_ISSUED_AT = new Date("2026-01-01T00:00:00.000Z");
const RESTORE_GENERATION = parseRestoreGeneration(7);

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve;
  });
  return { promise, resolve };
}

function credentialMetadata(value: string) {
  return {
    value,
    issuedAt: CREDENTIAL_ISSUED_AT,
    expiresAt: new Date(CREDENTIAL_ISSUED_AT.getTime() + 30 * 24 * 60 * 60 * 1000),
  };
}

class IntegrationCredentialGate implements RunnerTransportCredentialGate {
  readonly runnerId: RunnerId = RUNNER_ID;
  available = true;

  async inspect(): Promise<unknown> {
    return this.decision();
  }

  async authorizeOperation(operation: unknown): Promise<unknown> {
    return {
      accepted: this.available,
      operation,
      status: this.available ? "AVAILABLE" : "PAUSED",
      runnerId: RUNNER_ID,
      renewalRequired: false,
      reauthenticationRequired: !this.available,
    };
  }

  private decision(): unknown {
    return {
      status: this.available ? "AVAILABLE" : "PAUSED",
      runnerId: RUNNER_ID,
      renewalRequired: false,
      reauthenticationRequired: !this.available,
    };
  }
}

class IntegrationChannel implements RunnerTransportChannel {
  readonly sent: unknown[] = [];
  closed = false;

  send(message: unknown): void {
    this.sent.push(message);
  }

  close(): void {
    this.closed = true;
  }
}

class IntegrationServer implements RunnerTransportConnector {
  readonly requests: RunnerTransportConnectRequest[] = [];
  readonly channels: IntegrationChannel[] = [];

  async connect(
    input: RunnerTransportConnectRequest,
  ): Promise<RunnerTransportConnectResponse> {
    this.requests.push(input);
    assert.equal(input.controlServerOrigin, "https://control.integration.test");
    assert.equal(input.runnerId, RUNNER_ID);
    assert.ok(input.supportedSchemaVersions.includes(1));
    const channel = new IntegrationChannel();
    this.channels.push(channel);
    return { channel, schemaVersion: 1, principal: PRINCIPAL };
  }
}

class IntegrationAuthorityClient implements RunnerTransportAuthorityClient {
  readonly requests: RunnerTransportAuthorityRequest[] = [];
  inspectResponse: unknown = {
    status: "CURRENT",
    metadata: credentialMetadata(CURRENT_CREDENTIAL),
  };
  verifyResponse: unknown = {
    status: "CURRENT",
    metadata: credentialMetadata(REPLACEMENT_CREDENTIAL),
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  };
  finalizeGate: Promise<void> | undefined;
  onFinalizeStarted: (() => void) | undefined;

  async request(
    input: RunnerTransportAuthorityRequest,
    signal?: AbortSignal,
  ): Promise<unknown> {
    this.requests.push(input);
    assert.equal(input.protocol, "wss");
    assert.equal(input.controlServerOrigin, AUTHORITY_ORIGIN);
    assert.equal(input.runnerId, RUNNER_ID);
    if (signal?.aborted) throw new Error("synthetic authority cancellation");

    if (input.operation === "finalizeCredentialRevocation") {
      this.onFinalizeStarted?.();
      await this.finalizeGate;
      this.inspectResponse = {
        status: "CURRENT",
        metadata: credentialMetadata(REPLACEMENT_CREDENTIAL),
      };
      return true;
    }
    if (input.operation === "inspect") return this.inspectResponse;
    if (input.operation === "verifyReplacement") return this.verifyResponse;
    return true;
  }
}

class IntegrationLifecycleStore implements CredentialLifecycleStore {
  value: string | undefined = CURRENT_CREDENTIAL;

  get(identity: unknown): KeychainStoreGetResult {
    assert.ok(identity);
    return this.value === undefined
      ? { ok: false, status: "PAUSED", reasonCode: "CREDENTIAL_NOT_FOUND" }
      : { ok: true, status: "OK", value: this.value };
  }

  save(identity: unknown, credential: unknown): KeychainStoreOperationResult {
    assert.ok(identity);
    if (this.value !== undefined || typeof credential !== "string") {
      return { ok: false, status: "PAUSED", reasonCode: "CREDENTIAL_UNAVAILABLE" };
    }
    this.value = credential;
    return { ok: true, status: "OK" };
  }

  update(identity: unknown, credential: unknown): KeychainStoreOperationResult {
    assert.ok(identity);
    if (this.value === undefined || typeof credential !== "string") {
      return { ok: false, status: "PAUSED", reasonCode: "CREDENTIAL_NOT_FOUND" };
    }
    this.value = credential;
    return { ok: true, status: "OK" };
  }
}

class IntegrationProjectScope
  implements RunnerTransportProjectScopeAuthorizationPort
{
  allowed = true;
  readonly requests: unknown[] = [];

  async authorize(value: unknown): Promise<unknown> {
    this.requests.push(value);
    if (!this.allowed) return { outcome: "DENIED" };
    assert.equal((value as { principal: unknown }).principal, PRINCIPAL);
    assert.equal((value as { projectId: string }).projectId, PROJECT_ID);
    return {
      outcome: "ALLOWED",
      recordProjectId: PROJECT_ID,
      operationKey: (value as { operationKey: string }).operationKey,
      restoreGeneration: 7,
    };
  }
}

async function resultEnvelope() {
  const payload = { kind: "result", status: "complete" };
  return createEnvelope({
    operationId: "operation-transport-integration",
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 7,
    runnerId: RUNNER_ID,
    resultId: "result-transport-integration",
    projectId: PROJECT_ID,
    payload,
  });
}

function resultMessage(sessionId: string, envelope: unknown): unknown {
  return {
    sessionId,
    kind: "result",
    envelope,
    scope: {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      operationKey: "TASK_EXECUTE",
      record: { projectId: PROJECT_ID, taskId: "task-transport-integration" },
    },
  };
}

async function commandEnvelope() {
  const payload = {
    kind: "REPOSITORY_COMMAND",
    command: "/usr/bin/printf",
    args: ["authenticated"],
  };
  return createEnvelope({
    operationId: "operation-command-dispatch-integration",
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 7,
    runnerId: RUNNER_ID,
    commandId: "command-command-dispatch-integration",
    projectId: PROJECT_ID,
    taskId: "task-command-dispatch-integration",
    executionId: "execution-command-dispatch-integration",
    payload,
  });
}

function commandMessage(sessionId: string, envelope: unknown): unknown {
  return {
    sessionId,
    kind: "command",
    envelope,
    scope: {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      operationKey: "TASK_EXECUTE",
      record: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        taskId: "task-command-dispatch-integration",
        executionId: "execution-command-dispatch-integration",
      },
    },
  };
}

test("integrates authenticated connect, reconnect, stale-session rejection, and revocation stop", async () => {
  const credential = new IntegrationCredentialGate();
  const projectScope = new IntegrationProjectScope();
  const server = new IntegrationServer();
  const sessionIds = ["integration-session-1", "integration-session-2"];
  const runner = new RunnerTransportSession({
    controlServerOrigin: "https://control.integration.test",
    protocol: "wss",
    restoreGeneration: 7,
    credentialLifecycle: credential,
    projectScopeAuthorization: projectScope,
    connector: server,
    createSessionId: () => {
      const sessionId = sessionIds.shift();
      if (sessionId === undefined) throw new Error("session fixture exhausted");
      return sessionId;
    },
  });

  const first = await runner.connect();
  await runner.sendResult(resultMessage(first.sessionId, await resultEnvelope()));
  assert.equal(server.channels[0]?.sent.length, 1);

  const second = await runner.connect();
  assert.notEqual(first.sessionId, second.sessionId);
  assert.equal(server.channels[0]?.closed, true);
  assert.equal(server.requests[1]?.previousSessionId, first.sessionId);

  await assert.rejects(
    () => runner.acceptResult({ sessionId: first.sessionId }),
    (error: unknown) => {
      assert.ok(error instanceof RunnerTransportError);
      assert.equal(error.code, "STALE_SESSION");
      return true;
    },
  );

  credential.available = false;
  await assert.rejects(
    async () =>
      runner.sendResult(resultMessage(second.sessionId, await resultEnvelope())),
    (error: unknown) => {
      assert.ok(error instanceof RunnerTransportError);
      assert.equal(error.code, "CREDENTIAL_UNAVAILABLE");
      return true;
    },
  );
  assert.equal(runner.connected, false);
  assert.equal(server.channels[1]?.closed, true);
  assert.equal(server.channels[1]?.sent.length, 0);
  assert.equal(projectScope.requests.length, 1);
});

test("dispatches a Command only after current Session and Project authorization", async () => {
  const credential = new IntegrationCredentialGate();
  const projectScope = new IntegrationProjectScope();
  const server = new IntegrationServer();
  const runner = new RunnerTransportSession({
    controlServerOrigin: AUTHORITY_ORIGIN,
    protocol: "wss",
    restoreGeneration: 7,
    credentialLifecycle: credential,
    projectScopeAuthorization: projectScope,
    connector: server,
    createSessionId: () => "command-dispatch-session-1",
  });
  const connected = await runner.connect();
  const message = commandMessage(connected.sessionId, await commandEnvelope());
  let dispatchCalls = 0;
  const dispatched = await runner.receiveCommandAndDispatch(
    message,
    async (accepted) => {
      dispatchCalls += 1;
      assert.equal(accepted.outcome, "ACCEPTED");
      assert.equal(accepted.kind, "command");
      return "dispatched";
    },
  );
  assert.equal(dispatched, "dispatched");
  assert.equal(dispatchCalls, 1);

  projectScope.allowed = false;
  await assert.rejects(
    () => runner.receiveCommandAndDispatch(message, () => "must-not-dispatch"),
    (error: unknown) => {
      assert.ok(error instanceof RunnerTransportError);
      assert.equal(error.code, "PROJECT_SCOPE_DENIED");
      return true;
    },
  );
  assert.equal(dispatchCalls, 1);

  projectScope.allowed = true;
  credential.available = false;
  await assert.rejects(
    () => runner.receiveCommandAndDispatch(message, () => "must-not-dispatch"),
    (error: unknown) => {
      assert.ok(error instanceof RunnerTransportError);
      assert.equal(error.code, "CREDENTIAL_UNAVAILABLE");
      return true;
    },
  );
  assert.equal(dispatchCalls, 1);
});

test("integrates recovered PREPARED rotation, delayed Finalize ACK, and Session gating", async () => {
  const authorityClient = new IntegrationAuthorityClient();
  const rotationStore = new InMemoryRunnerTransportRotationStore();
  const firstAuthority = new RunnerTransportAuthorityAdapter({
    binding: AUTHORITY_BINDING,
    controlServerOrigin: AUTHORITY_ORIGIN,
    protocol: "wss",
    client: authorityClient,
    networkDeadlineMs: 100,
    rotationStore,
  });

  const verified = await firstAuthority.verifyReplacement({
    binding: AUTHORITY_BINDING,
    currentCredential: CURRENT_CREDENTIAL,
    replacementCredential: REPLACEMENT_CREDENTIAL,
    restoreGeneration: RESTORE_GENERATION,
  });
  assert.equal(verified.rotationHandle, ROTATION_HANDLE);
  assert.equal(verified.phase, "PREPARED");

  const recoveredAuthority = new RunnerTransportAuthorityAdapter({
    binding: AUTHORITY_BINDING,
    controlServerOrigin: AUTHORITY_ORIGIN,
    protocol: "wss",
    client: authorityClient,
    networkDeadlineMs: 100,
    rotationStore,
  });
  authorityClient.inspectResponse = {
    status: "CURRENT",
    metadata: credentialMetadata(REPLACEMENT_CREDENTIAL),
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  };

  const store = new IntegrationLifecycleStore();
  store.value = REPLACEMENT_CREDENTIAL;
  const lifecycle = new CredentialLifecycle({
    binding: AUTHORITY_BINDING,
    store,
    authority: recoveredAuthority,
    now: () => new Date("2026-01-10T00:00:00.000Z"),
  });
  const finalizeGate = deferred<void>();
  authorityClient.finalizeGate = finalizeGate.promise;
  const finalizeStarted = deferred<void>();
  authorityClient.onFinalizeStarted = () => finalizeStarted.resolve(undefined);

  const inspectionPromise = lifecycle.inspect(7);
  await finalizeStarted.promise;
  assert.equal(recoveredAuthority.activeRotation?.rotationHandle, ROTATION_HANDLE);
  assert.equal(recoveredAuthority.activeRotation?.phase, "PREPARED");
  assert.equal(lifecycle.state, "PAUSED");

  const projectScope = new IntegrationProjectScope();
  const server = new IntegrationServer();
  const runner = new RunnerTransportSession({
    controlServerOrigin: AUTHORITY_ORIGIN,
    protocol: "wss",
    restoreGeneration: 7,
    credentialLifecycle: lifecycle,
    projectScopeAuthorization: projectScope,
    connector: server,
    createSessionId: () => "recovered-session-1",
  });
  const connectPromise = runner.connect();
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(runner.connected, false);
  assert.equal(server.requests.length, 0);

  finalizeGate.resolve(undefined);
  const inspected = await inspectionPromise;
  assert.equal(inspected.status, "AVAILABLE");
  assert.equal(
    authorityClient.requests.filter(
      (request) => request.operation === "finalizeCredentialRevocation",
    ).length,
    1,
  );
  const finalizeRequest = authorityClient.requests.find(
    (request) => request.operation === "finalizeCredentialRevocation",
  );
  assert.equal(
    (finalizeRequest?.input as { rotationHandle: string }).rotationHandle,
    ROTATION_HANDLE,
  );
  assert.equal(
    (finalizeRequest?.input as { currentCredential: string }).currentCredential,
    REPLACEMENT_CREDENTIAL,
  );

  const connected = await connectPromise;
  assert.equal(connected.sessionId, "recovered-session-1");
  assert.equal(server.requests.length, 1);
  assert.equal(lifecycle.state, "AVAILABLE");
  assert.equal(rotationStore.read(RUNNER_ID, ROTATION_HANDLE)?.status, "FINALIZED");
});
