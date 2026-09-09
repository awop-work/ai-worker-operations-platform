import assert from "node:assert/strict";
import test from "node:test";

import {
  RunnerExecutionSlotsQueue,
  type RunnerExecutionScopeInput,
} from "@/src/local-runner/execution-slots-queue.js";
import {
  RUNNER_HEARTBEAT_INTERVAL_MS,
  RunnerHeartbeatLease,
  type RunnerHeartbeatLeaseClock,
  type RunnerHeartbeatLeaseTimer,
  type RunnerHeartbeatLeaseTransport,
} from "@/src/local-runner/heartbeat-lease.js";
import type {
  RunnerSession,
  RunnerTransportCredentialGate,
  RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import {
  parseRestoreGeneration,
  parseRunnerId,
  parseSchemaVersion,
  type RunnerId,
} from "@/src/awop-protocol/contracts";

const RUNNER_ID = parseRunnerId("runner-execution-slots-integration");
const PROJECT_ID = "project-execution-slots-integration";
const REPOSITORY_ID = "repository-execution-slots-integration";
const PRINCIPAL = Symbol("server-authenticated-principal");

const SESSION: RunnerSession = Object.freeze({
  runnerId: RUNNER_ID,
  sessionId: "execution-slots-integration-session",
  protocol: "wss",
  schemaVersion: parseSchemaVersion(1),
  restoreGeneration: parseRestoreGeneration(0),
});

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
    const id = this.#nextTimerId;
    this.#nextTimerId += 1;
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

class IntegrationCredentialLifecycle implements RunnerTransportCredentialGate {
  readonly runnerId: RunnerId = RUNNER_ID;
  available = true;
  inspectCalls = 0;
  readonly operations: string[] = [];

  async inspect(restoreGeneration: unknown): Promise<unknown> {
    assert.equal(restoreGeneration, 0);
    this.inspectCalls += 1;
    return this.decision();
  }

  async authorizeOperation(
    operation: unknown,
    restoreGeneration: unknown,
  ): Promise<unknown> {
    assert.equal(restoreGeneration, 0);
    if (typeof operation !== "string") {
      throw new Error("operation fixture invalid");
    }
    this.operations.push(operation);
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
      projectId: string;
      operationKey: string;
    };
    return {
      outcome: "ALLOWED",
      recordProjectId: request.projectId,
      operationKey: request.operationKey,
      restoreGeneration: 0,
    };
  }
}

class IntegrationHeartbeatTransport implements RunnerHeartbeatLeaseTransport {
  currentSession: RunnerSession | undefined = SESSION;
  readonly heartbeatSessionIds: string[] = [];

  async sendHeartbeat(expectedSessionId?: unknown): Promise<unknown> {
    assert.equal(expectedSessionId, this.currentSession?.sessionId);
    this.heartbeatSessionIds.push(this.currentSession?.sessionId ?? "");
    return undefined;
  }

  async sendLease(): Promise<unknown> {
    return undefined;
  }
}

function scope(taskId = "task-execution-slots-integration"): RunnerExecutionScopeInput {
  return {
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    taskId,
    executionId: "execution-execution-slots-integration",
    record: { projectId: PROJECT_ID, taskId },
  };
}

function createFixture() {
  const credentialLifecycle = new IntegrationCredentialLifecycle();
  const projectScopeAuthorization = new IntegrationProjectScope();
  const queue = new RunnerExecutionSlotsQueue({
    credentialLifecycle,
    projectScopeAuthorization,
    restoreGeneration: 0,
    principal: PRINCIPAL,
    secretScannerConcurrency: 2,
  });
  const clock = new FakeClock();
  const heartbeatTransport = new IntegrationHeartbeatTransport();
  const heartbeatLease = new RunnerHeartbeatLease({
    transport: heartbeatTransport,
    clock,
  });
  return {
    clock,
    credentialLifecycle,
    heartbeatLease,
    heartbeatTransport,
    projectScopeAuthorization,
    queue,
  };
}

async function flushAsyncWork(): Promise<void> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

function queueAuthorizationError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === "RUNNER_EXECUTION_AUTHORIZATION_DENIED"
  );
}

test("keeps the C1 Heartbeat path and lightweight work active while heavy Execution is blocked", async () => {
  const fixture = createFixture();
  let releaseHeavy!: () => void;
  const heavyGate = new Promise<void>((resolve) => {
    releaseHeavy = resolve;
  });
  let heavyStarted = false;
  const heavy = fixture.queue.startHeavyExecution(scope(), async () => {
    heavyStarted = true;
    await heavyGate;
    return "heavy-complete";
  });

  await flushAsyncWork();
  assert.equal(heavyStarted, true);
  assert.equal(fixture.queue.heavyExecutionSlotsInUse, 1);

  fixture.heartbeatLease.start();
  const completedLightweightWork: string[] = [];
  const artifact = fixture.queue.runArtifactTransfer(scope(), async () => {
    completedLightweightWork.push("artifact");
    return "artifact-complete";
  });
  const scan = fixture.queue.enqueueSecretScan(scope(), async () => {
    completedLightweightWork.push("secret-scanner");
    return "scan-complete";
  });

  fixture.clock.advance(RUNNER_HEARTBEAT_INTERVAL_MS);
  await flushAsyncWork();
  assert.deepEqual(completedLightweightWork.sort(), ["artifact", "secret-scanner"]);
  assert.deepEqual(
    await Promise.all([artifact, scan]),
    ["artifact-complete", "scan-complete"],
  );
  assert.deepEqual(fixture.heartbeatTransport.heartbeatSessionIds, [SESSION.sessionId]);
  assert.equal(fixture.queue.heavyExecutionActive, true);
  assert.equal(fixture.queue.heavyExecutionSlotsInUse, 1);

  releaseHeavy();
  assert.equal(await heavy, "heavy-complete");
  assert.equal(fixture.queue.heavyExecutionActive, false);
  fixture.heartbeatLease.dispose();
  fixture.queue.close();
});

test("denies new heavy and lightweight starts after Project permission loss", async () => {
  const fixture = createFixture();
  fixture.projectScopeAuthorization.allowed = false;
  let heavyStarted = false;
  let artifactStarted = false;
  let scanStarted = false;

  await assert.rejects(
    fixture.queue.startHeavyExecution(scope(), () => {
      heavyStarted = true;
      return undefined;
    }),
    queueAuthorizationError,
  );
  await assert.rejects(
    fixture.queue.runArtifactTransfer(scope(), () => {
      artifactStarted = true;
      return undefined;
    }),
    queueAuthorizationError,
  );
  await assert.rejects(
    fixture.queue.enqueueSecretScan(scope(), () => {
      scanStarted = true;
      return undefined;
    }),
    queueAuthorizationError,
  );
  assert.equal(heavyStarted, false);
  assert.equal(artifactStarted, false);
  assert.equal(scanStarted, false);
  assert.equal(fixture.queue.heavyExecutionActive, false);
  assert.equal(fixture.queue.activeSecretScannerCount, 0);

  fixture.heartbeatLease.dispose();
  fixture.queue.close();
});
