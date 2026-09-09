import assert from "node:assert/strict";
import test from "node:test";

import {
  ArtifactSecretScannerBoundary,
  type ArtifactSecretScannerQueue,
} from "@/src/local-runner/artifact-secret-scanner.js";
import { ArtifactSecretRedactionBoundary } from "@/src/local-runner/artifact-secret-redaction.js";
import { ArtifactSecretSendRetryBoundary } from "@/src/local-runner/artifact-secret-send-retry.js";
import {
  RunnerExecutionSlotsQueue,
  type RunnerExecutionScopeInput,
} from "@/src/local-runner/execution-slots-queue.js";
import type {
  RunnerTransportCredentialGate,
  RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import { parseRunnerId, type RunnerId } from "@/src/awop-protocol/contracts";

const RUNNER_ID = parseRunnerId("runner-secret-retry-integration");
const SCOPE: RunnerExecutionScopeInput = {
  projectId: "project-secret-retry-integration",
  repositoryId: "repository-secret-retry-integration",
  taskId: "task-secret-retry-integration",
  executionId: "execution-secret-retry-integration",
  record: {
    projectId: "project-secret-retry-integration",
    taskId: "task-secret-retry-integration",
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

function createQueue(secretScannerConcurrency = 1): {
  credentialLifecycle: IntegrationCredentialLifecycle;
  queue: RunnerExecutionSlotsQueue;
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

test("queue saturation waits and preserves scan-before-send order", async () => {
  const { queue } = createQueue(1);
  const events: string[] = [];
  let releaseFirst!: () => void;
  let firstScanStarted!: () => void;
  const firstStarted = new Promise<void>((resolve) => {
    firstScanStarted = resolve;
  });
  const firstGate = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });
  const scanner = new ArtifactSecretScannerBoundary({
    queue: queue satisfies ArtifactSecretScannerQueue,
    detector: async ({ body }) => {
      const content = new TextDecoder().decode(body);
      events.push(`scan:${content}`);
      if (content === "first") firstScanStarted();
      if (content === "first") await firstGate;
      return [];
    },
  });
  const boundary = new ArtifactSecretSendRetryBoundary({ scanner });
  const sent: string[] = [];

  const first = boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-first", content: "first" },
    (value) => {
      sent.push(value.artifactId);
      events.push("send:first");
      return { accepted: true };
    },
  );
  await firstStarted;

  const second = boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-second", content: "second" },
    (value) => {
      sent.push(value.artifactId);
      events.push("send:second");
      return { accepted: true };
    },
  );
  await flushAsyncWork();
  assert.deepEqual(events, ["scan:first"]);
  assert.deepEqual(sent, []);
  assert.equal(queue.secretScannerQueueDepth, 1);

  releaseFirst();
  const results = await Promise.all([first, second]);
  assert.equal(results.every((result) => result.sent), true);
  assert.deepEqual(events, [
    "scan:first",
    "send:first",
    "scan:second",
    "send:second",
  ]);
  assert.deepEqual(sent, [
    "artifact-secret-retry-first",
    "artifact-secret-retry-second",
  ]);
  assert.equal(queue.activeSecretScannerCount, 0);
  queue.close();
});

test("serializes the same Artifact even when two Scanner slots are available", async () => {
  const { queue } = createQueue(2);
  let releaseScan!: () => void;
  let releaseSend!: () => void;
  let scanStarted!: () => void;
  let sendStarted!: () => void;
  const scanGate = new Promise<void>((resolve) => {
    releaseScan = resolve;
  });
  const sendGate = new Promise<void>((resolve) => {
    releaseSend = resolve;
  });
  const firstScanStarted = new Promise<void>((resolve) => {
    scanStarted = resolve;
  });
  const firstSendStarted = new Promise<void>((resolve) => {
    sendStarted = resolve;
  });
  let activeStages = 0;
  let maxActiveStages = 0;
  let scanCalls = 0;
  let sendCalls = 0;
  const scanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: async () => {
      scanCalls += 1;
      activeStages += 1;
      maxActiveStages = Math.max(maxActiveStages, activeStages);
      if (scanCalls === 1) {
        scanStarted();
        await scanGate;
      }
      activeStages -= 1;
      return [];
    },
  });
  const boundary = new ArtifactSecretSendRetryBoundary({ scanner });
  const send = async () => {
    sendCalls += 1;
    activeStages += 1;
    maxActiveStages = Math.max(maxActiveStages, activeStages);
    sendStarted();
    await sendGate;
    activeStages -= 1;
    return { accepted: true };
  };

  const first = boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-integration-serial", content: "safe" },
    send,
  );
  await firstScanStarted;
  const second = boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-integration-serial", content: "safe" },
    send,
  );
  await flushAsyncWork();

  assert.equal(scanCalls, 1);
  assert.equal(sendCalls, 0);
  assert.equal(queue.activeSecretScannerCount, 1);
  releaseScan();
  await firstSendStarted;
  assert.equal(scanCalls, 1);
  assert.equal(sendCalls, 1);
  assert.equal(maxActiveStages, 1);

  releaseSend();
  const results = await Promise.all([first, second]);
  assert.equal(results.every((result) => result.sent), true);
  assert.equal(results.every((result) => result.completionAllowed), true);
  assert.equal(sendCalls, 1);
  assert.equal(
    boundary.isArtifactComplete("artifact-secret-retry-integration-serial"),
    true,
  );
  assert.equal(queue.activeSecretScannerCount, 0);
  queue.close();
});

test("different Artifacts continue in parallel up to the configured Scanner concurrency", async () => {
  const { queue } = createQueue(2);
  let releaseA!: () => void;
  let releaseB!: () => void;
  let startedA!: () => void;
  let startedB!: () => void;
  const gateA = new Promise<void>((resolve) => {
    releaseA = resolve;
  });
  const gateB = new Promise<void>((resolve) => {
    releaseB = resolve;
  });
  const firstStarted = new Promise<void>((resolve) => {
    startedA = resolve;
  });
  const secondStarted = new Promise<void>((resolve) => {
    startedB = resolve;
  });
  let activeScans = 0;
  let maxActiveScans = 0;
  const scanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: async ({ body }) => {
      const artifact = new TextDecoder().decode(body);
      activeScans += 1;
      maxActiveScans = Math.max(maxActiveScans, activeScans);
      if (artifact === "artifact-a") {
        startedA();
        await gateA;
      } else {
        startedB();
        await gateB;
      }
      activeScans -= 1;
      return [];
    },
  });
  const boundary = new ArtifactSecretSendRetryBoundary({ scanner });

  const first = boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-integration-a", content: "artifact-a" },
    () => ({ accepted: true }),
  );
  await firstStarted;
  const second = boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-integration-b", content: "artifact-b" },
    () => ({ accepted: true }),
  );
  await secondStarted;

  assert.equal(maxActiveScans, 2);
  assert.equal(queue.activeSecretScannerCount, 2);
  releaseA();
  releaseB();
  const results = await Promise.all([first, second]);
  assert.equal(results.every((result) => result.sent), true);
  assert.equal(queue.activeSecretScannerCount, 0);
  queue.close();
});

test("scanner failure is retried locally and still blocks completion until send succeeds", async () => {
  const { queue } = createQueue(1);
  let detectorCalls = 0;
  let sendCalls = 0;
  const scanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: () => {
      detectorCalls += 1;
      if (detectorCalls === 1) throw new Error("transient scanner failure");
      return [];
    },
  });
  const boundary = new ArtifactSecretSendRetryBoundary({
    scanner,
    maxScanAttempts: 2,
    maxSendAttempts: 2,
  });

  const result = await boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-scanner-failure", content: "safe" },
    () => {
      sendCalls += 1;
      return { accepted: true };
    },
  );

  assert.equal(detectorCalls, 2);
  assert.equal(sendCalls, 1);
  assert.equal(result.status, "SENT");
  assert.equal(result.scanAttempts, 2);
  assert.equal(result.requiredArtifactComplete, true);
  assert.equal(boundary.canCompleteArtifact("artifact-secret-retry-scanner-failure"), true);
  assert.equal(scanner.quarantinedArtifacts.length, 1);
  queue.close();
});

test("C1 candidate rescan precedes bounded send retries and never sends a Secret", async () => {
  const { queue } = createQueue(1);
  let scanCalls = 0;
  let sendCalls = 0;
  const scanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: () => {
      scanCalls += 1;
      return [];
    },
  });
  const redaction = new ArtifactSecretRedactionBoundary({ scanner });
  const boundary = new ArtifactSecretSendRetryBoundary({ scanner, redaction });
  const preview = redaction.createPreview({
    quarantineId: "quarantine-secret-retry-integration",
    artifactId: "artifact-secret-retry-candidate",
    status: "DETECTED",
    reason: "SECRET_DETECTED",
    body: new TextEncoder().encode("token: " + "t".repeat(24)),
    metadata: undefined,
    findings: [
      {
        format: "GENERIC_CREDENTIAL_ASSIGNMENT",
        location: "body",
      },
    ],
    failureCode: undefined,
  });

  const result = await boundary.rescanAndSend(SCOPE, preview, (value) => {
    sendCalls += 1;
    assert.doesNotMatch(new TextDecoder().decode(value.body), /t{24}/u);
    if (sendCalls < 3) throw new Error("transient send failure");
    return { accepted: true };
  });

  assert.equal(scanCalls, 1);
  assert.equal(sendCalls, 3);
  assert.equal(result.status, "SENT");
  assert.equal(result.scanAttempts, 1);
  assert.equal(result.sendAttempts, 3);
  assert.equal(result.requiredArtifactComplete, true);
  assert.equal(queue.heavyExecutionActive, false);
  queue.close();
});

test("an edited candidate that fails C1 rescan remains incomplete", async () => {
  const { queue } = createQueue(1);
  const scanner = new ArtifactSecretScannerBoundary({ queue });
  const redaction = new ArtifactSecretRedactionBoundary({ scanner });
  const boundary = new ArtifactSecretSendRetryBoundary({ scanner, redaction });
  const preview = redaction.createPreview({
    quarantineId: "quarantine-secret-retry-blocked",
    artifactId: "artifact-secret-retry-blocked",
    status: "DETECTED",
    reason: "SECRET_DETECTED",
    body: new TextEncoder().encode("token: " + "u".repeat(24)),
    metadata: undefined,
    findings: [
      {
        format: "GENERIC_CREDENTIAL_ASSIGNMENT",
        location: "body",
      },
    ],
    failureCode: undefined,
  });
  const edited = redaction.editCandidate(preview, {
    content: "token: " + "v".repeat(24),
  });
  let sent = false;

  const result = await boundary.rescanAndSend(SCOPE, edited, () => {
    sent = true;
    return undefined;
  });

  assert.equal(sent, false);
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.sendAttempts, 0);
  assert.equal(result.requiredArtifactComplete, false);
  assert.equal(result.completionAllowed, false);
  queue.close();
});
