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
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";
import {
  createEnvelope,
  parseRunnerId,
  parseRestoreGeneration,
  type RunnerId,
} from "@/src/awop-protocol/contracts";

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

export { assert, test, InMemoryRunnerTransportRotationStore, RunnerTransportAuthorityAdapter, RunnerTransportError, RunnerTransportSession, computePayloadDigest, createEnvelope, parseRunnerId, parseRestoreGeneration, RUNNER_ID, PROJECT_ID, REPOSITORY_ID, PRINCIPAL, AUTHORITY_ORIGIN, AUTHORITY_BINDING, CURRENT_CREDENTIAL, REPLACEMENT_CREDENTIAL, ROTATION_HANDLE, RESTORE_GENERATION, deferred, FakeCredentialGate, FakeProjectScope, FakeChannel, FakeConnector, FakeAuthorityClient, createAuthorityFixture, authorityInspectInput, authorityVerifyInput, authorityFinalizeInput, authorityTerminalInput, scope, envelope, createSession, message, transportError };
export type { RunnerTransportChannel, RunnerTransportConnectRequest, RunnerTransportConnectResponse, RunnerTransportConnector, RunnerTransportCredentialGate, RunnerTransportErrorCode, RunnerTransportMessage, RunnerTransportProjectScopeAuthorizationPort, RunnerTransportAuthorityAdapterOptions, RunnerTransportAuthorityClient, RunnerTransportAuthorityOperation, RunnerTransportAuthorityRequest, RunnerId };
