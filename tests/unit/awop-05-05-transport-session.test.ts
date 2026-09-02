import assert from "node:assert/strict";
import test from "node:test";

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
  type RunnerTransportErrorCode,
  type RunnerTransportMessage,
  type RunnerTransportProjectScopeAuthorizationPort,
  type RunnerTransportAuthorityAdapterOptions,
  type RunnerTransportAuthorityClient,
  type RunnerTransportAuthorityOperation,
  type RunnerTransportAuthorityRequest,
} from "@/src/local-runner/transport-session.js";
import { computePayloadDigest } from "@/src/shared/operation-identity.js";
import {
  createEnvelope,
  parseRunnerId,
  parseRestoreGeneration,
  type RunnerId,
} from "@/src/shared/contracts.js";

const RUNNER_ID = parseRunnerId("runner-transport-1");
const PROJECT_ID = "project-transport-1";
const REPOSITORY_ID = "repository-transport-1";
const PRINCIPAL = Symbol("server-authenticated-principal");
const AUTHORITY_ORIGIN = "https://control.example.test";
const AUTHORITY_BINDING = Object.freeze({
  runnerId: RUNNER_ID,
  ownerUserId: "owner-transport-1",
  canonicalControlServerOrigin: AUTHORITY_ORIGIN,
});
const CURRENT_CREDENTIAL = "current-credential-fixture";
const REPLACEMENT_CREDENTIAL = "replacement-credential-fixture";
const ROTATION_HANDLE = "rotation-handle-transport-1";
const RESTORE_GENERATION = parseRestoreGeneration(0);

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });
  return { promise, resolve, reject };
}

class FakeCredentialGate implements RunnerTransportCredentialGate {
  readonly runnerId: RunnerId = RUNNER_ID;
  available = true;
  inspectCalls = 0;
  inspectGate: Promise<void> | undefined;
  readonly authorizeCalls: string[] = [];
  authorizeGate: Promise<void> | undefined;

  async inspect(restoreGeneration: unknown): Promise<unknown> {
    assert.equal(restoreGeneration, 0);
    this.inspectCalls += 1;
    await this.inspectGate;
    return this.decision();
  }

  async authorizeOperation(
    operation: unknown,
    restoreGeneration: unknown,
  ): Promise<unknown> {
    assert.equal(restoreGeneration, 0);
    if (typeof operation !== "string") throw new Error("operation fixture invalid");
    this.authorizeCalls.push(operation);
    await this.authorizeGate;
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

class FakeProjectScope
  implements RunnerTransportProjectScopeAuthorizationPort
{
  allowed = true;
  calls: unknown[] = [];

  async authorize(value: unknown): Promise<unknown> {
    this.calls.push(value);
    if (!this.allowed) return { outcome: "DENIED" };
    assert.equal(typeof value, "object");
    assert.equal((value as { principal: unknown }).principal, PRINCIPAL);
    if ((value as { projectId: string }).projectId !== PROJECT_ID) {
      return { outcome: "DENIED" };
    }
    return {
      outcome: "ALLOWED",
      recordProjectId: (value as { projectId: string }).projectId,
      operationKey: (value as { operationKey: string }).operationKey,
      restoreGeneration: 0,
    };
  }
}

class FakeChannel implements RunnerTransportChannel {
  readonly sent: RunnerTransportMessage[] = [];
  closed = false;
  failSend = false;

  send(message: RunnerTransportMessage): void {
    if (this.failSend) throw new Error("synthetic channel failure");
    this.sent.push(message);
  }

  close(): void {
    this.closed = true;
  }
}

class FakeConnector implements RunnerTransportConnector {
  negotiatedSchemaVersion = 1;
  malformedResponse = false;
  readonly requests: RunnerTransportConnectRequest[] = [];
  readonly channels: FakeChannel[] = [];

  async connect(
    input: RunnerTransportConnectRequest,
  ): Promise<RunnerTransportConnectResponse> {
    this.requests.push(input);
    const channel = new FakeChannel();
    this.channels.push(channel);
    if (this.malformedResponse) {
      return {
        channel,
        schemaVersion: this.negotiatedSchemaVersion,
      } as unknown as RunnerTransportConnectResponse;
    }
    return {
      channel,
      schemaVersion: this.negotiatedSchemaVersion,
      principal: PRINCIPAL,
    };
  }
}

class FakeAuthorityClient implements RunnerTransportAuthorityClient {
  readonly requests: RunnerTransportAuthorityRequest[] = [];
  readonly responses = new Map<RunnerTransportAuthorityOperation, unknown[]>();
  inspectResponse: unknown = {
    status: "CURRENT",
    metadata: { revision: "current-fixture" },
  };
  verifyResponse: unknown = {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  };
  hang = false;
  requestGate: Promise<void> | undefined;
  abortedRequests = 0;

  queue(
    operation: RunnerTransportAuthorityOperation,
    ...responses: unknown[]
  ): void {
    this.responses.set(operation, responses);
  }

  async request(
    input: RunnerTransportAuthorityRequest,
    signal?: AbortSignal,
  ): Promise<unknown> {
    this.requests.push(input);
    if (this.hang) {
      if (signal === undefined) throw new Error("synthetic signal missing");
      await new Promise<never>((_resolve, reject) => {
        signal.addEventListener(
          "abort",
          () => {
            this.abortedRequests += 1;
            reject(new Error("synthetic request cancellation"));
          },
          { once: true },
        );
      });
    }
    if (signal?.aborted) {
      this.abortedRequests += 1;
      throw new Error("synthetic request cancellation");
    }
    await this.requestGate;

    const queued = this.responses.get(input.operation)?.shift();
    if (queued !== undefined) {
      if (queued instanceof Error) throw queued;
      return queued;
    }
    if (input.operation === "inspect") return this.inspectResponse;
    if (input.operation === "verifyReplacement") return this.verifyResponse;
    return true;
  }
}

function createAuthorityFixture(
  overrides: Partial<RunnerTransportAuthorityAdapterOptions> = {},
) {
  const client =
    (overrides.client as FakeAuthorityClient | undefined) ??
    (overrides.authorityClient as FakeAuthorityClient | undefined) ??
    new FakeAuthorityClient();
  const store =
    (overrides.rotationStore as InMemoryRunnerTransportRotationStore | undefined) ??
    (overrides.rotationJournal as InMemoryRunnerTransportRotationStore | undefined) ??
    new InMemoryRunnerTransportRotationStore();
  const adapter = new RunnerTransportAuthorityAdapter({
    binding: AUTHORITY_BINDING,
    controlServerOrigin: AUTHORITY_ORIGIN,
    protocol: "https",
    client,
    networkDeadlineMs: 25,
    rotationStore: store,
    ...overrides,
  });
  return { adapter, client, store };
}

function authorityInspectInput(credential: string | undefined) {
  return {
    binding: AUTHORITY_BINDING,
    credential,
    restoreGeneration: RESTORE_GENERATION,
  };
}

function authorityVerifyInput() {
  return {
    binding: AUTHORITY_BINDING,
    currentCredential: CURRENT_CREDENTIAL,
    replacementCredential: REPLACEMENT_CREDENTIAL,
    restoreGeneration: RESTORE_GENERATION,
  };
}

function authorityFinalizeInput() {
  return {
    binding: AUTHORITY_BINDING,
    rotationHandle: ROTATION_HANDLE,
    currentCredential: REPLACEMENT_CREDENTIAL,
    restoreGeneration: RESTORE_GENERATION,
  };
}

function authorityTerminalInput() {
  return {
    binding: AUTHORITY_BINDING,
    rotationHandle: ROTATION_HANDLE,
    restoreGeneration: RESTORE_GENERATION,
  };
}

function scope(overrides: Record<string, unknown> = {}): unknown {
  return {
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    operationKey: "TASK_EXECUTE",
    record: { projectId: PROJECT_ID, taskId: "task-transport-1" },
    ...overrides,
  };
}

async function envelope(
  kind: "command" | "result" | "event" | "artifact" | "heartbeat",
  overrides: Record<string, unknown> = {},
): Promise<unknown> {
  const payload = { kind, marker: "synthetic" };
  const payloadDigest = await computePayloadDigest(payload);
  return createEnvelope({
    operationId: "operation-" + kind,
    payloadDigest,
    restoreGeneration: 0,
    runnerId: RUNNER_ID,
    ...(kind === "command" ? { commandId: "command-transport-1" } : {}),
    ...(kind === "result" ? { resultId: "result-transport-1" } : {}),
    ...(kind === "event" ? { eventId: "event-transport-1" } : {}),
    ...(kind === "artifact" ? { artifactId: "artifact-transport-1" } : {}),
    payload,
    ...overrides,
  });
}

function createSession(overrides: Record<string, unknown> = {}) {
  const credential = new FakeCredentialGate();
  const projectScope = new FakeProjectScope();
  const connector = new FakeConnector();
  const sessionIds = [
    "session-transport-1",
    "session-transport-2",
    "session-transport-3",
  ];
  const session = new RunnerTransportSession({
    controlServerOrigin: "https://control.example.test",
    protocol: "https",
    restoreGeneration: 0,
    credentialLifecycle: credential,
    projectScopeAuthorization: projectScope,
    connector,
    createSessionId: () => {
      const sessionId = sessionIds.shift();
      if (sessionId === undefined) throw new Error("session fixture exhausted");
      return sessionId;
    },
    ...overrides,
  });
  return { session, credential, projectScope, connector };
}

async function message(
  sessionId: string,
  kind: "command" | "result" | "event" | "artifact" | "heartbeat",
  overrides: Record<string, unknown> = {},
): Promise<unknown> {
  return {
    sessionId,
    kind,
    envelope: await envelope(
      kind,
      overrides.envelope as Record<string, unknown> | undefined,
    ),
    ...(kind === "heartbeat" ? {} : { scope: overrides.scope ?? scope() }),
  };
}

function transportError(code: RunnerTransportErrorCode) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RunnerTransportError);
    assert.equal(error.code, code);
    return true;
  };
}

test("connects over HTTPS and negotiates the shared schema version", async () => {
  const { session, connector, credential } = createSession();

  const result = await session.connect();

  assert.equal(result.outcome, "CONNECTED");
  assert.equal(result.protocol, "https");
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.runnerId, RUNNER_ID);
  assert.equal(result.restoreGeneration, 0);
  assert.equal(result.sessionId, "session-transport-1");
  assert.equal(session.session?.sessionId, result.sessionId);
  assert.equal(credential.inspectCalls, 1);
  assert.deepEqual(connector.requests[0], {
    protocol: "https",
    controlServerOrigin: "https://control.example.test",
    runnerId: RUNNER_ID,
    sessionId: "session-transport-1",
    restoreGeneration: 0,
    supportedSchemaVersions: [1],
  });
});

test("supports WSS through the same injected transport boundary", async () => {
  const { session, connector } = createSession({
    protocol: "wss",
    createSessionId: () => "session-wss-1",
  });

  const result = await session.connect();

  assert.equal(result.protocol, "wss");
  assert.equal(connector.requests[0]?.protocol, "wss");
});

test("does not promote a Session before asynchronous credential inspection completes", async () => {
  const fixture = createSession();
  const gate = deferred<void>();
  fixture.credential.inspectGate = gate.promise;

  const connectPromise = fixture.session.connect();
  await new Promise<void>((resolve) => setImmediate(resolve));

  assert.equal(fixture.credential.inspectCalls, 1);
  assert.equal(fixture.connector.requests.length, 0);
  assert.equal(fixture.session.connected, false);

  gate.resolve(undefined);
  const connected = await connectPromise;
  assert.equal(connected.sessionId, "session-transport-1");
  assert.equal(fixture.session.connected, true);
});

test("does not issue a Session when credential inspection is unavailable", async () => {
  const fixture = createSession();
  fixture.credential.available = false;

  await assert.rejects(
    () => fixture.session.connect(),
    transportError("CREDENTIAL_UNAVAILABLE"),
  );
  assert.equal(fixture.connector.requests.length, 0);
  assert.equal(fixture.session.connected, false);
});

test("reconnection promotes a new Session and invalidates old Command and Result frames", async () => {
  const fixture = createSession();
  const first = await fixture.session.connect();
  const second = await fixture.session.connect();

  assert.notEqual(first.sessionId, second.sessionId);
  assert.equal(first.sessionId, "session-transport-1");
  assert.equal(second.sessionId, "session-transport-2");
  assert.equal(fixture.connector.channels[0]?.closed, true);
  assert.equal(fixture.connector.requests[1]?.previousSessionId, first.sessionId);

  await assert.rejects(
    () => fixture.session.acceptCommand({ sessionId: first.sessionId }),
    transportError("STALE_SESSION"),
  );
  await assert.rejects(
    () => fixture.session.acceptResult({ sessionId: first.sessionId }),
    transportError("STALE_SESSION"),
  );
  assert.equal(fixture.session.session?.sessionId, second.sessionId);
  assert.equal(fixture.credential.inspectCalls, 2);
});

test("rejects an unsupported negotiated schema and closes the candidate channel", async () => {
  const { session, connector } = createSession();
  connector.negotiatedSchemaVersion = 2;

  await assert.rejects(
    () => session.connect(),
    transportError("UNSUPPORTED_SCHEMA_VERSION"),
  );
  assert.equal(session.connected, false);
  assert.equal(connector.channels[0]?.closed, true);
});

test("closes a candidate channel when the handshake response is malformed", async () => {
  const { session, connector } = createSession();
  connector.malformedResponse = true;

  await assert.rejects(
    () => session.connect(),
    transportError("TRANSPORT_CONNECT_FAILED"),
  );
  assert.equal(connector.channels[0]?.closed, true);
  assert.equal(session.connected, false);
});

test("rejects malformed protocol and insecure origins before opening a channel", () => {
  const dependencies = createSession();

  assert.throws(
    () =>
      new RunnerTransportSession({
        controlServerOrigin: "https://control.example.test",
        protocol: "tcp",
        restoreGeneration: 0,
        credentialLifecycle: dependencies.credential,
        projectScopeAuthorization: dependencies.projectScope,
        connector: dependencies.connector,
      }),
    transportError("UNSUPPORTED_PROTOCOL"),
  );
  assert.throws(
    () =>
      new RunnerTransportSession({
        controlServerOrigin: "http://control.example.test",
        protocol: "https",
        restoreGeneration: 0,
        credentialLifecycle: dependencies.credential,
        projectScopeAuthorization: dependencies.projectScope,
        connector: dependencies.connector,
      }),
    transportError("INVALID_CONTROL_SERVER_ORIGIN"),
  );
});

test("authorizes a Versioned Command before accepting it and sends a Result only after both gates", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  const command = await message(connected.sessionId, "command");
  const result = await message(connected.sessionId, "result");

  const acceptedCommand = await fixture.session.acceptCommand(command);
  const acceptedResult = await fixture.session.sendResult(result);

  assert.equal(acceptedCommand.outcome, "ACCEPTED");
  assert.equal(acceptedCommand.direction, "INBOUND");
  assert.equal(acceptedResult.direction, "OUTBOUND");
  assert.deepEqual(fixture.credential.authorizeCalls, ["TASK", "RESULT"]);
  assert.equal(fixture.projectScope.calls.length, 2);
  assert.equal(fixture.connector.channels[0]?.sent.length, 1);
  assert.equal(fixture.connector.channels[0]?.sent[0]?.kind, "result");
});

test("waits for async credential authorization before channel send", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  const gate = deferred<void>();
  fixture.credential.authorizeGate = gate.promise;

  const resultPromise = fixture.session.sendResult(
    await message(connected.sessionId, "result"),
  );
  await Promise.resolve();
  assert.equal(fixture.connector.channels[0]?.sent.length, 0);

  gate.resolve(undefined);
  await resultPromise;
  assert.equal(fixture.connector.channels[0]?.sent.length, 1);
});

test("credential revocation closes the Session and blocks further domain messages", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  fixture.credential.available = false;

  await assert.rejects(
    async () =>
      fixture.session.sendResult(
        await message(connected.sessionId, "result"),
      ),
    transportError("CREDENTIAL_UNAVAILABLE"),
  );
  assert.equal(fixture.session.connected, false);
  assert.equal(fixture.connector.channels[0]?.closed, true);
  assert.equal(fixture.connector.channels[0]?.sent.length, 0);

  await assert.rejects(
    async () =>
      fixture.session.acceptCommand(
        await message(connected.sessionId, "command"),
      ),
    transportError("SESSION_NOT_CONNECTED"),
  );
});

test("Project permission loss rejects the message without allowing a channel send", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  fixture.projectScope.allowed = false;

  await assert.rejects(
    async () =>
      fixture.session.sendEvent(
        await message(connected.sessionId, "event"),
      ),
    transportError("PROJECT_SCOPE_DENIED"),
  );
  assert.equal(fixture.session.connected, true);
  assert.equal(fixture.connector.channels[0]?.sent.length, 0);
});

test("rejects stale generation, unsupported message version, missing scope, and cross-Project mismatch", async () => {
  let generation = 0;
  const fixture = createSession({
    getRestoreGeneration: () => generation,
    restoreGeneration: undefined,
  });
  const connected = await fixture.session.connect();

  generation = 1;
  await assert.rejects(
    async () =>
      fixture.session.acceptCommand(
        await message(connected.sessionId, "command"),
      ),
    transportError("RESTORE_GENERATION_MISMATCH"),
  );
  assert.equal(fixture.session.connected, false);

  const second = createSession();
  const secondConnected = await second.session.connect();
  await assert.rejects(
    async () =>
      second.session.acceptCommand(
        await message(secondConnected.sessionId, "command", {
          envelope: { schemaVersion: 2 },
        }),
      ),
    transportError("UNSUPPORTED_SCHEMA_VERSION"),
  );
  await assert.rejects(
    async () =>
      second.session.acceptCommand({
        sessionId: secondConnected.sessionId,
        kind: "command",
        envelope: await envelope("command"),
      }),
    transportError("INVALID_MESSAGE"),
  );
  await assert.rejects(
    async () =>
      second.session.acceptCommand(
        await message(secondConnected.sessionId, "command", {
          scope: scope({ projectId: "project-other" }),
        }),
      ),
    transportError("PROJECT_SCOPE_DENIED"),
  );
});

test("channel send failure invalidates the Session without exposing adapter errors", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  fixture.connector.channels[0]!.failSend = true;

  await assert.rejects(
    async () =>
      fixture.session.sendResult(
        await message(connected.sessionId, "result"),
      ),
    (error: unknown) => {
      assert.ok(error instanceof RunnerTransportError);
      assert.equal(error.code, "TRANSPORT_SEND_FAILED");
      assert.doesNotMatch(error.message, /synthetic channel failure/u);
      return true;
    },
  );
  assert.equal(fixture.session.connected, false);
});

test("does not accept a heartbeat with a Project scope or a malformed Session ID", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();

  await assert.rejects(
    async () =>
      fixture.session.acceptMessage({
        sessionId: connected.sessionId,
        kind: "heartbeat",
        envelope: await envelope("heartbeat"),
        scope: scope(),
      }),
    transportError("INVALID_MESSAGE"),
  );
  await assert.rejects(
    () => fixture.session.acceptMessage({ sessionId: "/tmp/session" }),
    transportError("INVALID_SESSION_ID"),
  );
});

test("verifyReplacement returns a PREPARED handle and keeps the rotation journal non-secret", async () => {
  const fixture = createAuthorityFixture();

  const decision = await fixture.adapter.verifyReplacement(
    authorityVerifyInput(),
  );

  assert.deepEqual(decision, {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  });
  assert.equal(fixture.client.requests.length, 1);
  assert.equal(fixture.client.requests[0]?.operation, "verifyReplacement");
  assert.equal(fixture.client.requests[0]?.requestId.length, 36);

  const record = fixture.store.readActive(RUNNER_ID);
  assert.ok(record);
  assert.deepEqual(Object.keys(record).sort(), [
    "abortRequestId",
    "controlServerOrigin",
    "finalizeRequestId",
    "phase",
    "resolveRequestId",
    "restoreGeneration",
    "rotationHandle",
    "runnerId",
    "status",
    "verifyRequestId",
  ]);
  assert.equal(record.rotationHandle, ROTATION_HANDLE);
  assert.equal(record.phase, "PREPARED");
  assert.equal(record.status, "ACTIVE");
  assert.equal(Object.isFrozen(record), true);
  assert.equal("metadata" in record, false);
  assert.equal("currentCredential" in record, false);
  assert.equal("replacementCredential" in record, false);
  assert.deepEqual(
    fixture.client.requests.map((request) => request.operation),
    ["verifyReplacement"],
  );
});

test("verifyReplacement propagates terminal authority loss without creating a rotation", async () => {
  const fixture = createAuthorityFixture();
  fixture.client.verifyResponse = { status: "PROJECT_PERMISSION_LOST" };

  const decision = await fixture.adapter.verifyReplacement(
    authorityVerifyInput(),
  );

  assert.deepEqual(decision, { status: "PROJECT_PERMISSION_LOST" });
  assert.equal(fixture.store.readActive(RUNNER_ID), undefined);
  assert.equal(fixture.client.requests.length, 1);
});

test("reconnected PREPARED currentness routes a saved replacement to Finalize and the old value to abort", async () => {
  const prepared = createAuthorityFixture();
  await prepared.adapter.verifyReplacement(authorityVerifyInput());

  const recovered = createAuthorityFixture({
    client: prepared.client,
    rotationStore: prepared.store,
  });
  recovered.client.inspectResponse = {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  };

  const currentness = await recovered.adapter.inspect(
    authorityInspectInput(REPLACEMENT_CREDENTIAL),
  );
  assert.equal(currentness.rotationHandle, ROTATION_HANDLE);
  assert.equal(currentness.phase, "PREPARED");
  assert.equal(
    await recovered.adapter.finalizeCredentialRevocation(
      authorityFinalizeInput(),
    ),
    true,
  );
  assert.equal(
    recovered.client.requests.filter(
      (request) => request.operation === "finalizeCredentialRevocation",
    ).length,
    1,
  );
  assert.equal(
    recovered.client.requests.filter(
      (request) => request.operation === "abortCredentialRotation",
    ).length,
    0,
  );
  assert.equal(recovered.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "FINALIZED");

  const oldValue = createAuthorityFixture();
  await oldValue.adapter.verifyReplacement(authorityVerifyInput());
  oldValue.client.inspectResponse = {
    status: "CURRENT",
    metadata: { revision: "old-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  };
  const oldCurrentness = await oldValue.adapter.inspect(
    authorityInspectInput(CURRENT_CREDENTIAL),
  );
  assert.equal(oldCurrentness.phase, "PREPARED");
  assert.equal(
    await oldValue.adapter.abortCredentialRotation(authorityTerminalInput()),
    true,
  );
  assert.equal(
    oldValue.client.requests.filter(
      (request) => request.operation === "finalizeCredentialRevocation",
    ).length,
    0,
  );
  const abortRequest = oldValue.client.requests.find(
    (request) => request.operation === "abortCredentialRotation",
  );
  assert.ok(abortRequest);
  assert.deepEqual(Object.keys(abortRequest.input as object).sort(), [
    "binding",
    "restoreGeneration",
    "rotationHandle",
  ]);
  assert.equal(
    await oldValue.adapter.abortCredentialRotation(authorityTerminalInput()),
    true,
  );
  assert.equal(
    oldValue.client.requests.filter(
      (request) => request.operation === "abortCredentialRotation",
    ).length,
    1,
  );
  assert.equal(oldValue.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "ABORTED");
});

test("reconnected PENDING_FINALIZE currentness permits only terminal resolution", async () => {
  const fixture = createAuthorityFixture();
  await fixture.adapter.verifyReplacement(authorityVerifyInput());
  fixture.client.inspectResponse = {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PENDING_FINALIZE",
  };

  const currentness = await fixture.adapter.inspect(
    authorityInspectInput(REPLACEMENT_CREDENTIAL),
  );
  assert.equal(currentness.phase, "PENDING_FINALIZE");
  assert.equal(
    await fixture.adapter.abortCredentialRotation(authorityTerminalInput()),
    false,
  );
  assert.equal(
    await fixture.adapter.resolveCredentialRotation(authorityTerminalInput()),
    true,
  );
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "abortCredentialRotation",
    ).length,
    0,
  );
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "resolveCredentialRotation",
    ).length,
    1,
  );
  assert.equal(
    await fixture.adapter.resolveCredentialRotation(authorityTerminalInput()),
    true,
  );
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "resolveCredentialRotation",
    ).length,
    1,
  );
  assert.equal(fixture.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "RESOLVED");
});

test("does not regress an active PENDING_FINALIZE rotation to PREPARED", async () => {
  const fixture = createAuthorityFixture();
  await fixture.adapter.verifyReplacement(authorityVerifyInput());
  fixture.client.inspectResponse = {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PENDING_FINALIZE",
  };
  await fixture.adapter.inspect(authorityInspectInput(REPLACEMENT_CREDENTIAL));
  fixture.client.verifyResponse = {
    status: "CURRENT",
    metadata: { revision: "replacement-fixture" },
    rotationHandle: ROTATION_HANDLE,
    phase: "PREPARED",
  };

  await assert.rejects(
    () => fixture.adapter.verifyReplacement(authorityVerifyInput()),
    transportError("CREDENTIAL_UNAVAILABLE"),
  );
  assert.equal(
    fixture.store.readActive(RUNNER_ID)?.phase,
    "PENDING_FINALIZE",
  );
});

test("expiry, missing item, and permanent authority loss resolve PENDING_FINALIZE by handle", async () => {
  const cases: ReadonlyArray<{
    name: string;
    credential: string | undefined;
    response: Record<string, unknown>;
  }> = [
    {
      name: "expired replacement",
      credential: REPLACEMENT_CREDENTIAL,
      response: {
        status: "CURRENT",
        metadata: { revision: "expired-fixture" },
        rotationHandle: ROTATION_HANDLE,
        phase: "PENDING_FINALIZE",
      },
    },
    {
      name: "missing Keychain item",
      credential: undefined,
      response: {
        status: "CURRENT",
        rotationHandle: ROTATION_HANDLE,
        phase: "PENDING_FINALIZE",
      },
    },
    {
      name: "permanent authority loss",
      credential: undefined,
      response: {
        status: "REVOKED",
        rotationHandle: ROTATION_HANDLE,
        phase: "PENDING_FINALIZE",
      },
    },
  ];

  for (const rotationCase of cases) {
    const fixture = createAuthorityFixture();
    await fixture.adapter.verifyReplacement(authorityVerifyInput());
    fixture.client.inspectResponse = rotationCase.response;

    const currentness = await fixture.adapter.inspect(
      authorityInspectInput(rotationCase.credential),
    );
    assert.equal(currentness.rotationHandle, ROTATION_HANDLE, rotationCase.name);
    assert.equal(currentness.phase, "PENDING_FINALIZE", rotationCase.name);
    assert.equal(
      await fixture.adapter.resolveCredentialRotation(authorityTerminalInput()),
      true,
      rotationCase.name,
    );
    assert.equal(
      fixture.client.requests.filter(
        (request) => request.operation === "finalizeCredentialRevocation",
      ).length,
      0,
      rotationCase.name,
    );
    assert.equal(
      fixture.client.requests.filter(
        (request) => request.operation === "resolveCredentialRotation",
      ).length,
      1,
      rotationCase.name,
    );
    assert.equal(
      fixture.store.read(RUNNER_ID, ROTATION_HANDLE)?.status,
      "RESOLVED",
      rotationCase.name,
    );
  }
});

test("Finalize ACK loss replays the same handle and request ID idempotently", async () => {
  const fixture = createAuthorityFixture();
  await fixture.adapter.verifyReplacement(authorityVerifyInput());
  fixture.client.queue(
    "finalizeCredentialRevocation",
    new Error("synthetic finalize ACK loss"),
    true,
  );

  await assert.rejects(
    () => fixture.adapter.finalizeCredentialRevocation(authorityFinalizeInput()),
    (error: unknown) => {
      assert.ok(error instanceof RunnerTransportError);
      assert.equal(error.code, "CREDENTIAL_UNAVAILABLE");
      assert.doesNotMatch(error.message, /synthetic finalize ACK loss/u);
      return true;
    },
  );
  assert.equal(fixture.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "ACTIVE");

  assert.equal(
    await fixture.adapter.finalizeCredentialRevocation(authorityFinalizeInput()),
    true,
  );
  const finalizeRequests = fixture.client.requests.filter(
    (request) => request.operation === "finalizeCredentialRevocation",
  );
  assert.equal(finalizeRequests.length, 2);
  assert.equal(finalizeRequests[0]?.requestId, finalizeRequests[1]?.requestId);
  assert.equal(
    (finalizeRequests[0]?.input as { rotationHandle: string }).rotationHandle,
    ROTATION_HANDLE,
  );
  assert.equal(fixture.store.read(RUNNER_ID, ROTATION_HANDLE)?.status, "FINALIZED");

  assert.equal(
    await fixture.adapter.finalizeCredentialRevocation(authorityFinalizeInput()),
    true,
  );
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "finalizeCredentialRevocation",
    ).length,
    2,
  );
});

test("authority timeout rejects within the adapter deadline and never leaves an active rotation", async () => {
  const fixture = createAuthorityFixture({ networkDeadlineMs: 10 });
  fixture.client.hang = true;
  const startedAt = Date.now();

  await assert.rejects(
    () => fixture.adapter.verifyReplacement(authorityVerifyInput()),
    transportError("CREDENTIAL_UNAVAILABLE"),
  );

  assert.ok(Date.now() - startedAt < 1_000);
  assert.equal(fixture.client.abortedRequests, 1);
  assert.equal(fixture.store.readActive(RUNNER_ID), undefined);
});

test("concurrent verifyReplacement calls share one flight and retries reuse one active rotation", async () => {
  const fixture = createAuthorityFixture();
  const gate = deferred<void>();
  fixture.client.requestGate = gate.promise;

  const first = fixture.adapter.verifyReplacement(authorityVerifyInput());
  await new Promise<void>((resolve) => setImmediate(resolve));
  const second = fixture.adapter.verifyReplacement(authorityVerifyInput());
  assert.equal(
    fixture.client.requests.filter(
      (request) => request.operation === "verifyReplacement",
    ).length,
    1,
  );

  gate.resolve(undefined);
  const [firstDecision, secondDecision] = await Promise.all([first, second]);
  assert.deepEqual(firstDecision, secondDecision);
  assert.equal(fixture.store.readActive(RUNNER_ID)?.rotationHandle, ROTATION_HANDLE);

  const retry = await fixture.adapter.verifyReplacement(authorityVerifyInput());
  assert.equal(retry.rotationHandle, ROTATION_HANDLE);
  const verifyRequests = fixture.client.requests.filter(
    (request) => request.operation === "verifyReplacement",
  );
  assert.equal(verifyRequests.length, 2);
  assert.equal(verifyRequests[0]?.requestId, verifyRequests[1]?.requestId);
  assert.equal(
    fixture.store.readActive(RUNNER_ID)?.status,
    "ACTIVE",
  );
});
