import assert from "node:assert/strict";
import test from "node:test";

import {
  RUNNER_HEAVY_EXECUTION_LIMIT,
  RUNNER_SECRET_SCANNER_DEFAULT_CONCURRENCY,
  RUNNER_SECRET_SCANNER_MAX_CONCURRENCY,
  RUNNER_SECRET_SCANNER_MIN_CONCURRENCY,
  RunnerExecutionSlotsQueue,
  RunnerExecutionSlotsQueueError,
  type RunnerExecutionScopeInput,
} from "@/src/local-runner/execution-slots-queue.js";
import type {
  RunnerTransportCredentialGate,
  RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import {
  parseRunnerId,
  type RunnerId,
} from "@/src/awop-protocol/contracts";

const RUNNER_ID = parseRunnerId("runner-execution-slots-unit");
const PROJECT_ID = "project-execution-slots-unit";
const REPOSITORY_ID = "repository-execution-slots-unit";
const PRINCIPAL = Symbol("server-authenticated-principal");

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });
  return { promise, resolve, reject };
}

async function flushAsyncWork(): Promise<void> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

class FakeCredentialLifecycle implements RunnerTransportCredentialGate {
  readonly runnerId: RunnerId = RUNNER_ID;
  available = true;
  readonly operations: string[] = [];
  inspectCalls = 0;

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

class FakeProjectScope
  implements RunnerTransportProjectScopeAuthorizationPort
{
  allowed = true;
  readonly requests: unknown[] = [];

  async authorize(value: unknown): Promise<unknown> {
    this.requests.push(value);
    if (!this.allowed) return { outcome: "DENIED" };
    assert.equal(typeof value, "object");
    assert.equal((value as { principal: unknown }).principal, PRINCIPAL);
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

function scope(overrides: Partial<RunnerExecutionScopeInput> = {}): RunnerExecutionScopeInput {
  return {
    projectId: overrides.projectId ?? PROJECT_ID,
    repositoryId: overrides.repositoryId ?? REPOSITORY_ID,
    taskId: overrides.taskId ?? "task-execution-slots-unit",
    executionId: overrides.executionId ?? "execution-execution-slots-unit",
    record:
      overrides.record ??
      {
        projectId: overrides.projectId ?? PROJECT_ID,
        taskId: overrides.taskId ?? "task-execution-slots-unit",
      },
  };
}

function createFixture(
  options: Readonly<{
    secretScannerConcurrency?: unknown;
  }> = {},
) {
  const credentialLifecycle = new FakeCredentialLifecycle();
  const projectScopeAuthorization = new FakeProjectScope();
  const queue = new RunnerExecutionSlotsQueue({
    credentialLifecycle,
    projectScopeAuthorization,
    restoreGeneration: 0,
    principal: PRINCIPAL,
    ...options,
  });
  return { credentialLifecycle, projectScopeAuthorization, queue };
}

function assertQueueError(code: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RunnerExecutionSlotsQueueError);
    assert.equal(error.code, code);
    return true;
  };
}

test("keeps Heartbeat and Artifact work outside the one heavy Execution slot", async () => {
  const fixture = createFixture();
  const heavyGate = deferred<void>();
  let heavyStarted = false;
  const heavy = fixture.queue.startHeavyExecution(scope(), async () => {
    heavyStarted = true;
    await heavyGate.promise;
    return "heavy-complete";
  });

  await flushAsyncWork();
  assert.equal(heavyStarted, true);
  assert.equal(fixture.queue.heavyExecutionActive, true);
  assert.equal(
    fixture.queue.heavyExecutionSlotsInUse,
    RUNNER_HEAVY_EXECUTION_LIMIT,
  );

  const heartbeat = fixture.queue.runHeartbeat(() => "heartbeat-complete");
  const artifact = fixture.queue.runArtifactTransfer(scope(), () => {
    assert.equal(fixture.queue.heavyExecutionActive, true);
    return "artifact-complete";
  });
  const scan = fixture.queue.enqueueSecretScan(scope(), () => "scan-complete");

  assert.deepEqual(
    await Promise.all([heartbeat, artifact, scan]),
    ["heartbeat-complete", "artifact-complete", "scan-complete"],
  );
  assert.equal(fixture.queue.heavyExecutionActive, true);

  heavyGate.resolve();
  assert.equal(await heavy, "heavy-complete");
  assert.equal(fixture.queue.heavyExecutionActive, false);
  fixture.queue.close();
});

test("rejects a second heavy Execution before its injected function starts", async () => {
  const fixture = createFixture();
  const heavyGate = deferred<void>();
  let secondStarted = false;
  const first = fixture.queue.startHeavyExecution(scope(), () => heavyGate.promise);

  await flushAsyncWork();
  await assert.rejects(
    fixture.queue.startHeavyExecution(scope(), () => {
      secondStarted = true;
      return undefined;
    }),
    assertQueueError("RUNNER_HEAVY_EXECUTION_BUSY"),
  );
  assert.equal(secondStarted, false);

  heavyGate.resolve();
  await first;
  assert.equal(fixture.queue.heavyExecutionActive, false);

  assert.equal(
    await fixture.queue.startHeavyExecution(scope(), () => "next-heavy"),
    "next-heavy",
  );
  fixture.queue.close();
});

test("limits the dedicated Secret Scanner queue to its configured concurrency", async () => {
  const fixture = createFixture({ secretScannerConcurrency: 2 });
  const releases: Array<() => void> = [];
  const started: number[] = [];
  let active = 0;
  let maximumActive = 0;

  const scans = [0, 1, 2, 3].map((index) =>
    fixture.queue.enqueueSecretScan(
      scope({
        taskId: `task-execution-slots-unit-${index}`,
        record: { projectId: PROJECT_ID, taskId: `task-execution-slots-unit-${index}` },
      }),
      async () => {
        started.push(index);
        active += 1;
        maximumActive = Math.max(maximumActive, active);
        await new Promise<void>((resolve) => {
          releases.push(() => {
            active -= 1;
            resolve();
          });
        });
        return index;
      },
    ),
  );

  await flushAsyncWork();
  assert.deepEqual(started, [0, 1]);
  assert.equal(maximumActive, 2);
  assert.equal(fixture.queue.activeSecretScannerCount, 2);
  assert.equal(fixture.queue.secretScannerQueueDepth, 2);

  releases[0]?.();
  await flushAsyncWork();
  assert.equal(started.includes(2), true);
  assert.equal(maximumActive, 2);

  releases[1]?.();
  await flushAsyncWork();
  assert.equal(started.includes(3), true);
  releases[2]?.();
  releases[3]?.();
  assert.deepEqual(await Promise.all(scans), [0, 1, 2, 3]);
  assert.equal(fixture.queue.activeSecretScannerCount, 0);
  assert.equal(fixture.queue.secretScannerQueueDepth, 0);
  fixture.queue.close();
});

test("uses the default scanner concurrency and accepts only the one-to-four range", () => {
  const defaultFixture = createFixture();
  assert.equal(
    defaultFixture.queue.secretScannerConcurrency,
    RUNNER_SECRET_SCANNER_DEFAULT_CONCURRENCY,
  );
  defaultFixture.queue.close();

  for (
    let concurrency = RUNNER_SECRET_SCANNER_MIN_CONCURRENCY;
    concurrency <= RUNNER_SECRET_SCANNER_MAX_CONCURRENCY;
    concurrency += 1
  ) {
    const fixture = createFixture({ secretScannerConcurrency: concurrency });
    assert.equal(fixture.queue.secretScannerConcurrency, concurrency);
    fixture.queue.close();
  }

  for (const invalid of [0, 5, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(
      () => createFixture({ secretScannerConcurrency: invalid }),
      (error: unknown) => {
        assert.ok(error instanceof RunnerExecutionSlotsQueueError);
        assert.equal(
          error.code,
          "RUNNER_SECRET_SCANNER_CONCURRENCY_INVALID",
        );
        return true;
      },
    );
  }
});

test("does not start new work after Credential or Project authorization is lost", async () => {
  const fixture = createFixture({ secretScannerConcurrency: 1 });
  fixture.credentialLifecycle.available = false;
  let credentialHeavyStarted = false;
  let credentialArtifactStarted = false;
  let credentialScanStarted = false;

  await assert.rejects(
    fixture.queue.startHeavyExecution(scope(), () => {
      credentialHeavyStarted = true;
      return undefined;
    }),
    assertQueueError("RUNNER_EXECUTION_AUTHORIZATION_DENIED"),
  );
  await assert.rejects(
    fixture.queue.runArtifactTransfer(scope(), () => {
      credentialArtifactStarted = true;
      return undefined;
    }),
    assertQueueError("RUNNER_EXECUTION_AUTHORIZATION_DENIED"),
  );
  await assert.rejects(
    fixture.queue.enqueueSecretScan(scope(), () => {
      credentialScanStarted = true;
      return undefined;
    }),
    assertQueueError("RUNNER_EXECUTION_AUTHORIZATION_DENIED"),
  );
  assert.equal(credentialHeavyStarted, false);
  assert.equal(credentialArtifactStarted, false);
  assert.equal(credentialScanStarted, false);

  fixture.credentialLifecycle.available = true;
  fixture.projectScopeAuthorization.allowed = false;
  let projectHeavyStarted = false;
  let projectArtifactStarted = false;
  let projectScanStarted = false;
  let projectHeartbeatStarted = false;

  await assert.rejects(
    fixture.queue.startHeavyExecution(scope(), () => {
      projectHeavyStarted = true;
      return undefined;
    }),
    assertQueueError("RUNNER_EXECUTION_AUTHORIZATION_DENIED"),
  );
  await assert.rejects(
    fixture.queue.runArtifactTransfer(scope(), () => {
      projectArtifactStarted = true;
      return undefined;
    }),
    assertQueueError("RUNNER_EXECUTION_AUTHORIZATION_DENIED"),
  );
  await assert.rejects(
    fixture.queue.enqueueSecretScan(scope(), () => {
      projectScanStarted = true;
      return undefined;
    }),
    assertQueueError("RUNNER_EXECUTION_AUTHORIZATION_DENIED"),
  );
  await assert.rejects(
    fixture.queue.runLightweight("heartbeat", scope(), () => {
      projectHeartbeatStarted = true;
      return undefined;
    }),
    assertQueueError("RUNNER_EXECUTION_AUTHORIZATION_DENIED"),
  );
  assert.equal(projectHeavyStarted, false);
  assert.equal(projectArtifactStarted, false);
  assert.equal(projectScanStarted, false);
  assert.equal(projectHeartbeatStarted, false);
  fixture.queue.close();
});

test("rechecks a queued scanner at dispatch after authorization changes", async () => {
  const fixture = createFixture({ secretScannerConcurrency: 1 });
  const firstGate = deferred<void>();
  let secondStarted = false;

  const first = fixture.queue.enqueueSecretScan(scope(), () => firstGate.promise);
  await flushAsyncWork();
  const second = fixture.queue.enqueueSecretScan(
    scope({
      taskId: "task-execution-slots-unit-queued",
      record: { projectId: PROJECT_ID, taskId: "task-execution-slots-unit-queued" },
    }),
    () => {
      secondStarted = true;
      return undefined;
    },
  );
  await flushAsyncWork();
  assert.equal(fixture.queue.secretScannerQueueDepth, 1);

  fixture.credentialLifecycle.available = false;
  firstGate.resolve();
  await first;
  await assert.rejects(second, assertQueueError("RUNNER_EXECUTION_AUTHORIZATION_DENIED"));
  assert.equal(secondStarted, false);
  assert.equal(fixture.queue.activeSecretScannerCount, 0);
  fixture.queue.close();
});

test("rejects a scope record from another Project before starting work", async () => {
  const fixture = createFixture();
  let started = false;
  await assert.rejects(
    fixture.queue.startHeavyExecution(
      scope({ record: { projectId: "project-other" } }),
      () => {
        started = true;
        return undefined;
      },
    ),
    assertQueueError("RUNNER_EXECUTION_SLOTS_QUEUE_INPUT_INVALID"),
  );
  assert.equal(started, false);
  assert.equal(fixture.projectScopeAuthorization.requests.length, 0);
  fixture.queue.close();
});
