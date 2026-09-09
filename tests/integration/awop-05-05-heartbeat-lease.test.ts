import assert from "node:assert/strict";
import test from "node:test";

import {
  RUNNER_HEARTBEAT_INTERVAL_MS,
  RUNNER_LEASE_INTERVAL_MS,
  RunnerHeartbeatLease,
  type RunnerHeartbeatLeaseClock,
  type RunnerHeartbeatLeaseLossReason,
  type RunnerHeartbeatLeaseTimer,
} from "@/src/local-runner/heartbeat-lease.js";
import {
  RunnerTransportError,
  RunnerTransportSession,
  type RunnerTransportChannel,
  type RunnerTransportConnectRequest,
  type RunnerTransportConnectResponse,
  type RunnerTransportConnector,
  type RunnerTransportCredentialGate,
  type RunnerTransportLease,
  type RunnerTransportLeaseInput,
  type RunnerTransportMessage,
  type RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import {
  parseExecutionId,
  parseRunnerId,
  type RunnerId,
} from "@/src/awop-protocol/contracts";

type ScheduledTimer = Readonly<{
  dueAt: number;
  callback: () => void;
}>;

class FakeClock implements RunnerHeartbeatLeaseClock {
  nowValue = 0;
  #nextTimerId = 1;
  readonly #timers = new Map<number, ScheduledTimer>();

  now(): number {
    return this.nowValue;
  }

  setTimeout(
    callback: () => void,
    delayMs: number,
  ): RunnerHeartbeatLeaseTimer {
    const id = this.#nextTimerId++;
    this.#timers.set(id, { dueAt: this.nowValue + delayMs, callback });
    return id;
  }

  clearTimeout(timer: RunnerHeartbeatLeaseTimer): void {
    if (typeof timer === "number") this.#timers.delete(timer);
  }

  advance(milliseconds: number): void {
    this.nowValue += milliseconds;
    while (true) {
      const next = [...this.#timers.entries()]
        .filter(([, timer]) => timer.dueAt <= this.nowValue)
        .sort((left, right) => left[1].dueAt - right[1].dueAt)[0];
      if (next === undefined) return;
      this.#timers.delete(next[0]);
      next[1].callback();
    }
  }
}

class IntegrationCredentialGate implements RunnerTransportCredentialGate {
  readonly runnerId: RunnerId;
  available = true;
  inspectCalls = 0;

  constructor(runnerId: RunnerId) {
    this.runnerId = runnerId;
  }

  async inspect(restoreGeneration: unknown): Promise<unknown> {
    assert.equal(restoreGeneration, 0);
    this.inspectCalls += 1;
    return {
      status: this.available ? "AVAILABLE" : "PAUSED",
      runnerId: this.runnerId,
      renewalRequired: false,
      reauthenticationRequired: !this.available,
    };
  }

  async authorizeOperation(
    operation: unknown,
    restoreGeneration: unknown,
  ): Promise<unknown> {
    assert.equal(restoreGeneration, 0);
    return {
      accepted: this.available,
      operation,
      status: this.available ? "AVAILABLE" : "PAUSED",
      runnerId: this.runnerId,
      renewalRequired: false,
      reauthenticationRequired: !this.available,
    };
  }
}

class IntegrationChannel implements RunnerTransportChannel {
  readonly sent: RunnerTransportMessage[] = [];
  closed = false;

  send(message: RunnerTransportMessage): void {
    if (this.closed) throw new Error("closed channel");
    this.sent.push(message);
  }

  close(): void {
    this.closed = true;
  }
}

class IntegrationConnector implements RunnerTransportConnector {
  readonly requests: RunnerTransportConnectRequest[] = [];
  readonly channels: IntegrationChannel[] = [];

  async connect(
    input: RunnerTransportConnectRequest,
  ): Promise<RunnerTransportConnectResponse> {
    this.requests.push(input);
    const channel = new IntegrationChannel();
    this.channels.push(channel);
    return { channel, schemaVersion: 1, principal: Symbol("server-principal") };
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
    assert.equal(typeof value, "object");
    const request = value as {
      operationKey: string;
      projectId: string;
    };
    return {
      outcome: "ALLOWED",
      recordProjectId: request.projectId,
      operationKey: request.operationKey,
      restoreGeneration: 0,
    };
  }
}

const RUNNER_ID = parseRunnerId("runner-heartbeat-integration");
const LEASE_INPUT: RunnerTransportLeaseInput = Object.freeze({
  projectId: "project-heartbeat-integration",
  repositoryId: "repository-heartbeat-integration",
  taskId: "task-heartbeat-integration",
  executionId: parseExecutionId("execution-heartbeat-integration"),
});

function createFixture(
  onLeaseLost?: (
    lease: RunnerTransportLease,
    reason: RunnerHeartbeatLeaseLossReason,
  ) => void,
) {
  const credential = new IntegrationCredentialGate(RUNNER_ID);
  const projectScope = new IntegrationProjectScope();
  const connector = new IntegrationConnector();
  const sessionIds = ["heartbeat-integration-session-1", "heartbeat-integration-session-2"];
  const session = new RunnerTransportSession({
    controlServerOrigin: "https://control.heartbeat.integration.test",
    protocol: "wss",
    restoreGeneration: 0,
    credentialLifecycle: credential,
    projectScopeAuthorization: projectScope,
    connector,
    createSessionId: () => {
      const sessionId = sessionIds.shift();
      if (sessionId === undefined) throw new Error("session fixture exhausted");
      return sessionId;
    },
  });
  const clock = new FakeClock();
  const heartbeatLease = new RunnerHeartbeatLease({
    transport: session,
    clock,
    ...(onLeaseLost === undefined ? {} : { onLeaseLost }),
  });
  return { clock, connector, credential, heartbeatLease, projectScope, session };
}

async function flushAsyncWork(): Promise<void> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

function messageKind(message: RunnerTransportMessage): unknown {
  if (typeof message.envelope.payload !== "object" || message.envelope.payload === null) {
    return undefined;
  }
  return (message.envelope.payload as { kind?: unknown }).kind;
}

test("keeps Heartbeat and Lease updates alive during an independent heavy Execution", async () => {
  const fixture = createFixture();
  await fixture.session.connect();
  const channel = fixture.connector.channels[0];
  assert.ok(channel);

  fixture.heartbeatLease.start();
  fixture.heartbeatLease.startLease(LEASE_INPUT);
  const heavyExecutionIsBlocked = true;
  fixture.clock.advance(RUNNER_HEARTBEAT_INTERVAL_MS - 1);
  assert.equal(channel.sent.length, 0);
  fixture.clock.advance(1);
  await flushAsyncWork();

  assert.equal(heavyExecutionIsBlocked, true);
  assert.deepEqual(channel.sent.map(messageKind), ["heartbeat", "lease"]);
  assert.equal(fixture.projectScope.requests.length, 1);
  assert.equal(fixture.credential.inspectCalls >= 3, true);

  fixture.heartbeatLease.dispose();
});

test("reconnect closes the old channel, clears its Lease timer, and rejects delayed stale updates", async () => {
  const fixture = createFixture();
  const first = await fixture.session.connect();
  fixture.heartbeatLease.start();
  fixture.heartbeatLease.startLease(LEASE_INPUT);
  fixture.clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await flushAsyncWork();
  const firstChannel = fixture.connector.channels[0];
  assert.ok(firstChannel);
  assert.deepEqual(firstChannel.sent.map(messageKind), ["heartbeat", "lease"]);

  const second = await fixture.session.connect();
  const secondChannel = fixture.connector.channels[1];
  assert.ok(secondChannel);
  assert.notEqual(first.sessionId, second.sessionId);
  assert.equal(firstChannel.closed, true);
  assert.equal(fixture.heartbeatLease.activeLease, undefined);

  fixture.clock.advance(RUNNER_HEARTBEAT_INTERVAL_MS);
  await flushAsyncWork();
  assert.deepEqual(secondChannel.sent.map(messageKind), ["heartbeat"]);
  await assert.rejects(
    () => fixture.session.sendLease(LEASE_INPUT, first.sessionId),
    (error: unknown) => {
      assert.ok(error instanceof RunnerTransportError);
      assert.equal(error.code, "STALE_SESSION");
      return true;
    },
  );
  assert.deepEqual(secondChannel.sent.map(messageKind), ["heartbeat"]);

  fixture.heartbeatLease.startLease(LEASE_INPUT);
  fixture.clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await flushAsyncWork();
  assert.deepEqual(secondChannel.sent.map(messageKind), ["heartbeat", "heartbeat", "lease"]);

  fixture.heartbeatLease.dispose();
});

test("stops Lease after Project permission loss and stops the Session after Credential loss", async () => {
  const fixture = createFixture();
  await fixture.session.connect();
  const channel = fixture.connector.channels[0];
  assert.ok(channel);
  fixture.heartbeatLease.start();
  fixture.heartbeatLease.startLease(LEASE_INPUT);

  fixture.projectScope.allowed = false;
  for (let elapsed = RUNNER_LEASE_INTERVAL_MS; elapsed < 60_000; elapsed += RUNNER_LEASE_INTERVAL_MS) {
    fixture.clock.advance(RUNNER_LEASE_INTERVAL_MS);
    await flushAsyncWork();
    assert.ok(fixture.heartbeatLease.activeLease);
  }
  fixture.clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await flushAsyncWork();
  assert.equal(channel.sent.every((message) => messageKind(message) === "heartbeat"), true);
  assert.equal(channel.sent.length, 6);
  assert.equal(fixture.heartbeatLease.activeLease, undefined);
  assert.equal(fixture.session.connected, true);

  fixture.projectScope.allowed = true;
  fixture.heartbeatLease.startLease(LEASE_INPUT);
  fixture.credential.available = false;
  fixture.clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await flushAsyncWork();
  assert.equal(fixture.session.connected, false);
  assert.equal(fixture.heartbeatLease.activeLease, undefined);
  assert.equal(channel.sent.every((message) => messageKind(message) === "heartbeat"), true);
  assert.equal(channel.sent.length, 6);

  fixture.heartbeatLease.dispose();
});

test("notifies the Runner composition when Lease renewal is lost", async () => {
  const leaseLosses: Array<{
    taskId: string;
    executionId: string;
    reason: RunnerHeartbeatLeaseLossReason;
  }> = [];
  const fixture = createFixture((lease, reason) => {
    leaseLosses.push({
      taskId: lease.taskId,
      executionId: lease.executionId,
      reason,
    });
  });
  await fixture.session.connect();
  fixture.heartbeatLease.start();
  fixture.heartbeatLease.startLease(LEASE_INPUT);

  fixture.projectScope.allowed = false;
  for (let elapsed = RUNNER_LEASE_INTERVAL_MS; elapsed <= 60_000; elapsed += RUNNER_LEASE_INTERVAL_MS) {
    fixture.clock.advance(RUNNER_LEASE_INTERVAL_MS);
    await flushAsyncWork();
  }

  assert.deepEqual(leaseLosses, [
    {
      taskId: LEASE_INPUT.taskId,
      executionId: LEASE_INPUT.executionId,
      reason: "RENEWAL_FAILED",
    },
  ]);
  assert.equal(fixture.heartbeatLease.activeLease, undefined);
  fixture.heartbeatLease.dispose();
});
