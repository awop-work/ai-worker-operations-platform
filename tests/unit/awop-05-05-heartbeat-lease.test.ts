import assert from "node:assert/strict";
import test from "node:test";

import {
  RUNNER_HEARTBEAT_INTERVAL_MS,
  RUNNER_LEASE_INTERVAL_MS,
  RUNNER_LEASE_RENEWAL_FAILURE_MS,
  RunnerHeartbeatLease,
  type RunnerHeartbeatLeaseClock,
  type RunnerHeartbeatLeaseLossReason,
  type RunnerHeartbeatLeaseTimer,
  type RunnerHeartbeatLeaseTransport,
} from "@/src/local-runner/heartbeat-lease.js";
import {
  parseExecutionId,
  parseRunnerId,
  parseRestoreGeneration,
  parseSchemaVersion,
} from "@/src/awop-protocol/contracts";
import type {
  RunnerSession,
  RunnerTransportLease,
  RunnerTransportLeaseInput,
} from "@/src/local-runner/transport-session.js";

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

  fireNextEarly(): void {
    const next = [...this.#timers.entries()].sort(
      (left, right) => left[1].dueAt - right[1].dueAt,
    )[0];
    assert.ok(next);
    this.#timers.delete(next[0]);
    next[1].callback();
  }

  get pendingTimerCount(): number {
    return this.#timers.size;
  }
}

const RUNNER_ID = parseRunnerId("runner-heartbeat-unit");
const FIRST_SESSION: RunnerSession = Object.freeze({
  runnerId: RUNNER_ID,
  sessionId: "heartbeat-unit-session-1",
  protocol: "wss",
  schemaVersion: parseSchemaVersion(1),
  restoreGeneration: parseRestoreGeneration(0),
});
const SECOND_SESSION: RunnerSession = Object.freeze({
  ...FIRST_SESSION,
  sessionId: "heartbeat-unit-session-2",
});
const LEASE_INPUT: RunnerTransportLeaseInput = Object.freeze({
  projectId: "project-heartbeat-unit",
  repositoryId: "repository-heartbeat-unit",
  taskId: "task-heartbeat-unit",
  executionId: parseExecutionId("execution-heartbeat-unit"),
});

class FakeTransport implements RunnerHeartbeatLeaseTransport {
  currentSession: RunnerSession | undefined = FIRST_SESSION;
  readonly heartbeatSessionIds: string[] = [];
  readonly leaseCalls: Array<{
    input: RunnerTransportLeaseInput;
    sessionId: unknown;
  }> = [];
  readonly #listeners = new Set<
    (session: RunnerSession | undefined) => void
  >();
  heartbeatGate: Promise<void> | undefined;
  leaseAvailable = true;

  sendHeartbeat(expectedSessionId?: unknown): Promise<unknown> {
    assert.equal(expectedSessionId, this.currentSession?.sessionId);
    this.heartbeatSessionIds.push(this.currentSession?.sessionId ?? "");
    return this.heartbeatGate ?? Promise.resolve();
  }

  sendLease(
    input: RunnerTransportLeaseInput,
    expectedSessionId?: unknown,
  ): Promise<unknown> {
    assert.equal(expectedSessionId, this.currentSession?.sessionId);
    this.leaseCalls.push({ input, sessionId: expectedSessionId });
    return this.leaseAvailable
      ? Promise.resolve()
      : Promise.reject(new Error("lease unavailable"));
  }

  onSessionChange(
    listener: (session: RunnerSession | undefined) => void,
  ): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  promote(session: RunnerSession): void {
    this.currentSession = session;
    for (const listener of this.#listeners) listener(session);
  }
}

function createController(clock: FakeClock, transport = new FakeTransport()) {
  const controller = new RunnerHeartbeatLease({ transport, clock });
  return { controller, transport };
}

test("sends Heartbeat and Lease every 10 seconds without consuming a heavy execution slot", async () => {
  const clock = new FakeClock();
  const { controller, transport } = createController(clock);

  controller.start();
  controller.startLease(LEASE_INPUT);
  clock.advance(RUNNER_HEARTBEAT_INTERVAL_MS - 1);
  assert.deepEqual(transport.heartbeatSessionIds, []);
  assert.equal(transport.leaseCalls.length, 0);

  clock.advance(1);
  await Promise.resolve();
  assert.deepEqual(transport.heartbeatSessionIds, [FIRST_SESSION.sessionId]);
  assert.equal(transport.leaseCalls.length, 1);
  assert.equal(transport.leaseCalls[0]?.input.executionId, LEASE_INPUT.executionId);

  clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await Promise.resolve();
  assert.equal(transport.heartbeatSessionIds.length, 2);
  assert.equal(transport.leaseCalls.length, 2);

  controller.stopLease(LEASE_INPUT.executionId);
  clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await Promise.resolve();
  assert.equal(transport.heartbeatSessionIds.length, 3);
  assert.equal(transport.leaseCalls.length, 2);

  controller.stop();
  assert.equal(controller.started, false);
  assert.equal(clock.pendingTimerCount, 0);
});

test("an early timer callback is rescheduled at the clock boundary", async () => {
  const clock = new FakeClock();
  const { controller, transport } = createController(clock);

  controller.start();
  clock.fireNextEarly();
  assert.deepEqual(transport.heartbeatSessionIds, []);
  assert.equal(clock.pendingTimerCount, 1);

  clock.advance(RUNNER_HEARTBEAT_INTERVAL_MS);
  await Promise.resolve();
  assert.deepEqual(transport.heartbeatSessionIds, [FIRST_SESSION.sessionId]);
  controller.stop();
});

test("a delayed Heartbeat send never overlaps and skips missed deadlines", async () => {
  const clock = new FakeClock();
  const { controller, transport } = createController(clock);
  let releaseHeartbeat!: () => void;
  transport.heartbeatGate = new Promise<void>((resolve) => {
    releaseHeartbeat = resolve;
  });

  controller.start();
  clock.advance(RUNNER_HEARTBEAT_INTERVAL_MS);
  assert.equal(transport.heartbeatSessionIds.length, 1);

  clock.advance(RUNNER_HEARTBEAT_INTERVAL_MS);
  assert.equal(transport.heartbeatSessionIds.length, 1);

  releaseHeartbeat();
  await Promise.resolve();
  clock.advance(RUNNER_HEARTBEAT_INTERVAL_MS - 1);
  assert.equal(transport.heartbeatSessionIds.length, 1);
  clock.advance(1);
  assert.equal(transport.heartbeatSessionIds.length, 2);

  controller.stop();
});

test("Session promotion clears the old Lease timer and requires an explicit Lease for the new Session", async () => {
  const clock = new FakeClock();
  const { controller, transport } = createController(clock);

  controller.start();
  controller.startLease(LEASE_INPUT);
  clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await Promise.resolve();
  assert.equal(transport.leaseCalls.length, 1);

  transport.promote(SECOND_SESSION);
  assert.equal(controller.activeLease, undefined);
  clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await Promise.resolve();
  assert.equal(transport.leaseCalls.length, 1);

  controller.startLease(LEASE_INPUT);
  assert.deepEqual(controller.activeLease, {
    executionId: LEASE_INPUT.executionId,
    sessionId: SECOND_SESSION.sessionId,
  });
  clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await Promise.resolve();
  assert.equal(transport.leaseCalls.length, 2);
  assert.equal(transport.leaseCalls[1]?.sessionId, SECOND_SESSION.sessionId);

  controller.dispose();
});

test("keeps the Lease through 10-50 seconds of renewal failures and loses it at 60 seconds", async () => {
  const clock = new FakeClock();
  const transport = new FakeTransport();
  transport.leaseAvailable = false;
  const losses: string[] = [];
  const controller = new RunnerHeartbeatLease({
    transport,
    clock,
    onLeaseLost: (
      _lease: RunnerTransportLease,
      reason: RunnerHeartbeatLeaseLossReason,
    ) => losses.push(reason),
  });

  controller.start();
  controller.startLease(LEASE_INPUT);
  for (let elapsed = RUNNER_LEASE_INTERVAL_MS; elapsed < RUNNER_LEASE_RENEWAL_FAILURE_MS; elapsed += RUNNER_LEASE_INTERVAL_MS) {
    clock.advance(RUNNER_LEASE_INTERVAL_MS);
    await Promise.resolve();
    assert.ok(controller.activeLease, `Lease was lost at ${elapsed}ms`);
    assert.deepEqual(losses, []);
  }

  clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await Promise.resolve();
  assert.equal(controller.activeLease, undefined);
  assert.deepEqual(losses, ["RENEWAL_FAILED"]);
  controller.dispose();
});

test("a successful renewal resets the continuous failure window", async () => {
  const clock = new FakeClock();
  const transport = new FakeTransport();
  transport.leaseAvailable = false;
  const losses: string[] = [];
  const controller = new RunnerHeartbeatLease({
    transport,
    clock,
    onLeaseLost: (
      _lease: RunnerTransportLease,
      reason: RunnerHeartbeatLeaseLossReason,
    ) => losses.push(reason),
  });

  controller.start();
  controller.startLease(LEASE_INPUT);
  for (let elapsed = RUNNER_LEASE_INTERVAL_MS; elapsed <= 50_000; elapsed += RUNNER_LEASE_INTERVAL_MS) {
    clock.advance(RUNNER_LEASE_INTERVAL_MS);
    await Promise.resolve();
  }
  transport.leaseAvailable = true;
  clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await Promise.resolve();
  transport.leaseAvailable = false;
  for (let elapsed = RUNNER_LEASE_INTERVAL_MS; elapsed < RUNNER_LEASE_RENEWAL_FAILURE_MS; elapsed += RUNNER_LEASE_INTERVAL_MS) {
    clock.advance(RUNNER_LEASE_INTERVAL_MS);
    await Promise.resolve();
    assert.ok(controller.activeLease, `reset Lease was lost at ${elapsed}ms`);
  }

  clock.advance(RUNNER_LEASE_INTERVAL_MS);
  await Promise.resolve();
  assert.equal(controller.activeLease, undefined);
  assert.deepEqual(losses, ["RENEWAL_FAILED"]);
  controller.dispose();
});

test("rejects malformed Lease identity before scheduling it", () => {
  const clock = new FakeClock();
  const { controller } = createController(clock);

  assert.throws(
    () =>
      controller.startLease({
        ...LEASE_INPUT,
        executionId: "",
      }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /invalid/u);
      return true;
    },
  );
  assert.equal(controller.activeLease, undefined);
  controller.dispose();
});
