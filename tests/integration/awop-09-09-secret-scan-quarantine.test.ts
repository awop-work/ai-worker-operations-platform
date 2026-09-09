import assert from "node:assert/strict";
import test from "node:test";

import {
  ArtifactSecretScannerBoundary,
  type ArtifactSecretScannerQueue,
} from "@/src/local-runner/artifact-secret-scanner.js";
import {
  RunnerExecutionSlotsQueue,
  type RunnerExecutionScopeInput,
} from "@/src/local-runner/execution-slots-queue.js";
import type {
  RunnerTransportCredentialGate,
  RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import { parseRunnerId, type RunnerId } from "@/src/awop-protocol/contracts";

const RUNNER_ID = parseRunnerId("runner-secret-scan-integration");
const SCOPE: RunnerExecutionScopeInput = {
  projectId: "project-secret-scan-integration",
  repositoryId: "repository-secret-scan-integration",
  taskId: "task-secret-scan-integration",
  executionId: "execution-secret-scan-integration",
  record: {
    projectId: "project-secret-scan-integration",
    taskId: "task-secret-scan-integration",
  },
};

class IntegrationCredentialLifecycle implements RunnerTransportCredentialGate {
  readonly runnerId: RunnerId = RUNNER_ID;
  available = true;

  async inspect(): Promise<unknown> {
    return this.decision(false);
  }

  async authorizeOperation(operation: unknown): Promise<unknown> {
    assert.equal(operation === "TASK" || operation === "ARTIFACT", true);
    return this.decision(true);
  }

  private decision(accepted: boolean): unknown {
    return {
      status: this.available ? "AVAILABLE" : "PAUSED",
      accepted: accepted && this.available,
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

  async authorize(value: unknown): Promise<unknown> {
    if (!this.allowed) return { outcome: "DENIED" };
    const request = value as { projectId: string; operationKey: string };
    return {
      outcome: "ALLOWED",
      recordProjectId: request.projectId,
      operationKey: request.operationKey,
      restoreGeneration: 0,
    };
  }
}

function createQueue(secretScannerConcurrency = 2): {
  queue: RunnerExecutionSlotsQueue;
  credentialLifecycle: IntegrationCredentialLifecycle;
} {
  const credentialLifecycle = new IntegrationCredentialLifecycle();
  const projectScopeAuthorization = new IntegrationProjectScope();
  const queue = new RunnerExecutionSlotsQueue({
    credentialLifecycle,
    projectScopeAuthorization,
    restoreGeneration: 0,
    principal: Symbol("authenticated-principal"),
    secretScannerConcurrency,
  });
  return { credentialLifecycle, queue };
}

async function flushAsyncWork(): Promise<void> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

test("runs selected Artifact scans on the dedicated Queue while heavy AI work continues", async () => {
  const { credentialLifecycle, queue } = createQueue();
  const scanner = new ArtifactSecretScannerBoundary({
    queue: queue satisfies ArtifactSecretScannerQueue,
  });
  let releaseHeavy!: () => void;
  const heavyGate = new Promise<void>((resolve) => {
    releaseHeavy = resolve;
  });
  const heavy = queue.startHeavyExecution(SCOPE, async () => {
    await heavyGate;
    return "heavy-complete";
  });
  await flushAsyncWork();
  assert.equal(queue.heavyExecutionActive, true);

  const sent: string[] = [];
  const safeSend = scanner.scanAndSend(
    SCOPE,
    { artifactId: "artifact-safe-integration", content: "selected safe excerpt" },
    (value) => {
      sent.push(value.artifactId);
      return { accepted: true };
    },
  );
  const blockedSend = scanner.scanAndSend(
    SCOPE,
    {
      artifactId: "artifact-secret-integration",
      content: "-----BEGIN PRIVATE KEY-----",
    },
    (value) => {
      sent.push(value.artifactId);
      return { accepted: true };
    },
  );

  const [safe, blocked] = await Promise.all([safeSend, blockedSend]);
  assert.equal(safe.sent, true);
  assert.equal(safe.scan.status, "PASSED");
  assert.equal(blocked.sent, false);
  assert.equal(blocked.scan.status, "DETECTED");
  assert.deepEqual(sent, ["artifact-safe-integration"]);
  assert.equal(queue.heavyExecutionActive, true);
  assert.equal(queue.activeSecretScannerCount, 0);
  assert.equal(scanner.quarantinedArtifacts.length, 1);
  assert.equal(credentialLifecycle.available, true);

  releaseHeavy();
  assert.equal(await heavy, "heavy-complete");
  queue.close();
});

test("keeps a scanner error quarantined and denies the send path", async () => {
  const { queue } = createQueue();
  const scanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: async () => {
      await Promise.resolve();
      throw new Error("injected scanner failure");
    },
  });
  let sent = false;

  const result = await scanner.scanAndSend(
    SCOPE,
    { artifactId: "artifact-failed-integration", content: "selected content" },
    () => {
      sent = true;
      return undefined;
    },
  );

  assert.equal(result.sent, false);
  assert.equal(result.scan.status, "FAILED");
  assert.equal(result.scan.failureCode, "DETECTOR_FAILED");
  assert.equal(result.scan.quarantined, true);
  assert.equal(sent, false);
  assert.equal(scanner.quarantinedArtifacts[0]?.reason, "SCAN_FAILED");
  queue.close();
});

test("does not start a queued scan after Runner authorization is lost", async () => {
  const { credentialLifecycle, queue } = createQueue(1);
  let releaseFirst!: () => void;
  const firstGate = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });
  let detectorCalls = 0;
  const gatedScanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: async () => {
      detectorCalls += 1;
      if (detectorCalls === 1) await firstGate;
      return [];
    },
  });

  const first = gatedScanner.scan(SCOPE, {
    artifactId: "artifact-first-integration",
    content: "selected first content",
  });
  await flushAsyncWork();
  assert.equal(queue.activeSecretScannerCount, 1);
  const secondPromise = gatedScanner.scan(SCOPE, {
    artifactId: "artifact-second-integration",
    content: "selected second content",
  });
  await flushAsyncWork();
  credentialLifecycle.available = false;
  releaseFirst();

  assert.equal((await first).status, "PASSED");
  const second = await secondPromise;
  assert.equal(second.status, "FAILED");
  assert.equal(second.failureCode, "QUEUE_FAILED");
  assert.equal(second.sendable, false);
  queue.close();
});
