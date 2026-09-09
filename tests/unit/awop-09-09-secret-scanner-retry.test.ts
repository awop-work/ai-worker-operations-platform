import assert from "node:assert/strict";
import test from "node:test";

import {
  ArtifactSecretScannerBoundary,
  ArtifactSecretScannerError,
  type ArtifactSecretPassedScanInput,
  type ArtifactSecretScannerQueue,
} from "@/src/local-runner/artifact-secret-scanner.js";
import {
  ArtifactSecretSendRetryBoundary,
  ArtifactSecretSendRetryError,
} from "@/src/local-runner/artifact-secret-send-retry.js";
import { ArtifactSecretRedactionBoundary } from "@/src/local-runner/artifact-secret-redaction.js";
import type { RunnerExecutionScopeInput } from "@/src/local-runner/execution-slots-queue.js";
import { parseArtifactId } from "@/src/awop-protocol/contracts";

const SCOPE: RunnerExecutionScopeInput = {
  projectId: "project-secret-retry-unit",
  repositoryId: "repository-secret-retry-unit",
  taskId: "task-secret-retry-unit",
  executionId: "execution-secret-retry-unit",
};

class ImmediateQueue implements ArtifactSecretScannerQueue {
  calls = 0;

  async enqueueSecretScan<Result>(
    _scope: RunnerExecutionScopeInput,
    operation: () => Result | PromiseLike<Result>,
  ): Promise<Result> {
    this.calls += 1;
    return await operation();
  }
}

class FlakyQueue implements ArtifactSecretScannerQueue {
  calls = 0;

  constructor(private readonly failures: number) {}

  async enqueueSecretScan<Result>(
    _scope: RunnerExecutionScopeInput,
    operation: () => Result | PromiseLike<Result>,
  ): Promise<Result> {
    this.calls += 1;
    if (this.calls <= this.failures) {
      throw new Error("queue fixture failure");
    }
    return await operation();
  }
}

function detectedSource() {
  return {
    quarantineId: "quarantine-secret-retry-unit",
    artifactId: parseArtifactId("artifact-secret-retry-unit"),
    status: "DETECTED" as const,
    reason: "SECRET_DETECTED" as const,
    body: new TextEncoder().encode(
      "Authorization: Bearer " + "s".repeat(24),
    ),
    metadata: undefined,
    findings: [
      { format: "BEARER_TOKEN" as const, location: "body" as const },
    ],
    failureCode: undefined,
  };
}

test("retries scanner failures but sends only after one passed scan", async () => {
  const queue = new FlakyQueue(2);
  let detectorCalls = 0;
  let sends = 0;
  const scanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: () => {
      detectorCalls += 1;
      return [];
    },
  });
  const boundary = new ArtifactSecretSendRetryBoundary({
    scanner,
    maxScanAttempts: 3,
    maxSendAttempts: 2,
  });

  const result = await boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-unit", content: "safe selected body" },
    () => {
      sends += 1;
      return { accepted: true };
    },
  );

  assert.equal(queue.calls, 3);
  assert.equal(detectorCalls, 1);
  assert.equal(sends, 1);
  assert.equal(result.status, "SENT");
  assert.equal(result.scanAttempts, 3);
  assert.equal(result.sendAttempts, 1);
  assert.equal(result.requiredArtifactComplete, true);
  assert.equal(result.completionAllowed, true);
  assert.equal(boundary.isArtifactComplete("artifact-secret-retry-unit"), true);
});

test("keeps scan and bounded send retries in the same queue pipeline", async () => {
  const queue = new ImmediateQueue();
  const events: string[] = [];
  let sendCalls = 0;
  const scanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: () => {
      events.push("scan");
      return [];
    },
  });
  const boundary = new ArtifactSecretSendRetryBoundary({
    scanner,
    maxSendAttempts: 3,
  });

  const result = await boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-order", content: "safe body" },
    () => {
      events.push("send");
      sendCalls += 1;
      if (sendCalls < 3) throw new Error("temporary transport failure");
      return "accepted";
    },
  );

  assert.deepEqual(events, ["scan", "send", "send", "send"]);
  assert.equal(result.sent, true);
  assert.equal(result.sendAttempts, 3);
  assert.equal(result.response, "accepted");
  assert.equal(queue.calls, 1);
});

test("does not complete a required Artifact when all send retries fail", async () => {
  const scanner = new ArtifactSecretScannerBoundary({
    queue: new ImmediateQueue(),
  });
  const boundary = new ArtifactSecretSendRetryBoundary({
    scanner,
    maxSendAttempts: 2,
  });
  let sendCalls = 0;

  const result = await boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-failed", content: "safe body" },
    () => {
      sendCalls += 1;
      throw new Error("permanent transport failure");
    },
  );

  assert.equal(sendCalls, 2);
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.sent, false);
  assert.equal(result.sendAttempts, 2);
  assert.equal(result.requiredArtifactComplete, false);
  assert.equal(result.artifactComplete, false);
  assert.equal(result.completionAllowed, false);
  assert.equal(boundary.isArtifactComplete("artifact-secret-retry-failed"), false);
});

test("connects a C1 redaction candidate to rescan and send in order", async () => {
  const queue = new ImmediateQueue();
  const events: string[] = [];
  const scanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: (input) => {
      events.push(`scan:${new TextDecoder().decode(input.body)}`);
      return [];
    },
  });
  const redaction = new ArtifactSecretRedactionBoundary({ scanner });
  const boundary = new ArtifactSecretSendRetryBoundary({ scanner, redaction });
  const preview = redaction.createPreview(detectedSource());

  const result = await boundary.rescanAndSend(SCOPE, preview, (sendable) => {
    events.push(`send:${new TextDecoder().decode(sendable.body)}`);
    return { accepted: true };
  });

  assert.equal(result.status, "SENT");
  assert.equal(result.candidateId, preview.candidateId);
  assert.equal(result.requiredArtifactComplete, true);
  assert.equal(events.length, 2);
  assert.match(events[0] ?? "", /^scan:/u);
  assert.match(events[1] ?? "", /^send:/u);
  assert.doesNotMatch(events[1] ?? "", /s{24}/u);
});

test("never sends an unrescanned C1 candidate", async () => {
  const scanner = new ArtifactSecretScannerBoundary({
    queue: new ImmediateQueue(),
  });
  const boundary = new ArtifactSecretSendRetryBoundary({ scanner });
  let sent = false;

  const result = await boundary.sendCandidate(
    SCOPE,
    {
      candidateId: "candidate-secret-retry-unscanned",
      artifactId: "artifact-secret-retry-unscanned",
      scanStatus: "UNSCANNED",
      sendable: false,
    },
    () => {
      sent = true;
      return undefined;
    },
  );

  assert.equal(sent, false);
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.failureCode, "REDACTION_REQUIRED");
  assert.equal(result.requiredArtifactComplete, false);
});

test("rejects a forged PASSED payload at the Scanner send boundary", async () => {
  const scanner = new ArtifactSecretScannerBoundary({
    queue: new ImmediateQueue(),
  });
  const forged = {
    artifactId: "artifact-secret-retry-forged",
    body: new TextEncoder().encode("unverified body"),
    metadata: undefined,
    scanStatus: "PASSED" as const,
  } as unknown as ArtifactSecretPassedScanInput;
  let sent = false;

  await assert.rejects(
    () =>
      scanner.sendScanned(SCOPE, forged, () => {
        sent = true;
        return undefined;
      }),
    (error: unknown) =>
      error instanceof ArtifactSecretScannerError &&
      error.code === "ARTIFACT_SECRET_SCANNER_INPUT_INVALID",
  );
  assert.equal(sent, false);
});

test("serializes same-Artifact workflows and deduplicates successful sends", async () => {
  const queue = new ImmediateQueue();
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
    { artifactId: "artifact-secret-retry-serial", content: "safe body" },
    send,
  );
  await firstScanStarted;
  const second = boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-serial", content: "safe body" },
    send,
  );

  assert.equal(scanCalls, 1);
  assert.equal(sendCalls, 0);
  releaseScan();
  await firstSendStarted;
  assert.equal(scanCalls, 1);
  assert.equal(sendCalls, 1);
  assert.equal(maxActiveStages, 1);

  releaseSend();
  const results = await Promise.all([first, second]);
  assert.equal(results.every((result) => result.sent), true);
  assert.equal(results.every((result) => result.completionAllowed), true);
  assert.equal(boundary.isArtifactComplete("artifact-secret-retry-serial"), true);
  assert.equal(sendCalls, 1);
  assert.equal(queue.calls, 1);
});

test("a later failed duplicate cannot roll back successful completion", async () => {
  const scanner = new ArtifactSecretScannerBoundary({
    queue: new ImmediateQueue(),
  });
  const boundary = new ArtifactSecretSendRetryBoundary({
    scanner,
    maxSendAttempts: 1,
  });
  let releaseSuccess!: () => void;
  let successStarted!: () => void;
  const successGate = new Promise<void>((resolve) => {
    releaseSuccess = resolve;
  });
  const firstSuccessStarted = new Promise<void>((resolve) => {
    successStarted = resolve;
  });
  const first = boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-completion-fence", content: "safe body" },
    async () => {
      successStarted();
      await successGate;
      return { accepted: true };
    },
  );
  await firstSuccessStarted;
  let failedDuplicateCalls = 0;

  const duplicate = boundary.sendArtifact(
    SCOPE,
    { artifactId: "artifact-secret-retry-completion-fence", content: "safe body" },
    () => {
      failedDuplicateCalls += 1;
      throw new Error("duplicate transport failure");
    },
  );
  releaseSuccess();
  const firstResult = await first;
  const duplicateResult = await duplicate;

  assert.equal(firstResult.sent, true);
  assert.equal(duplicateResult.sent, true);
  assert.equal(failedDuplicateCalls, 0);
  assert.equal(boundary.isArtifactComplete("artifact-secret-retry-completion-fence"), true);
});

test("candidate resends for one Artifact share the same ownership", async () => {
  const queue = new ImmediateQueue();
  let releaseScan!: () => void;
  let scanStarted!: () => void;
  const scanGate = new Promise<void>((resolve) => {
    releaseScan = resolve;
  });
  const firstScanStarted = new Promise<void>((resolve) => {
    scanStarted = resolve;
  });
  let scanCalls = 0;
  let sendCalls = 0;
  const scanner = new ArtifactSecretScannerBoundary({
    queue,
    detector: async () => {
      scanCalls += 1;
      if (scanCalls === 1) {
        scanStarted();
        await scanGate;
      }
      return [];
    },
  });
  const redaction = new ArtifactSecretRedactionBoundary({ scanner });
  const boundary = new ArtifactSecretSendRetryBoundary({ scanner, redaction });
  const preview = redaction.createPreview(detectedSource());
  const send = () => {
    sendCalls += 1;
    return { accepted: true };
  };

  const first = boundary.rescanAndSend(SCOPE, preview, send);
  await firstScanStarted;
  const second = boundary.rescanAndSend(SCOPE, preview, send);
  assert.equal(scanCalls, 1);
  releaseScan();

  const results = await Promise.all([first, second]);
  assert.equal(results.every((result) => result.sent), true);
  assert.equal(scanCalls, 1);
  assert.equal(sendCalls, 1);
  assert.equal(boundary.isArtifactComplete(preview.artifactId), true);
});

test("caps configured retry attempts and exposes a stable configuration error", () => {
  const scanner = new ArtifactSecretScannerBoundary({
    queue: new ImmediateQueue(),
  });
  assert.throws(
    () =>
      new ArtifactSecretSendRetryBoundary({
        scanner,
        maxAttempts: 4,
      }),
    (error: unknown) =>
      error instanceof ArtifactSecretSendRetryError &&
      error.code === "ARTIFACT_SECRET_SEND_RETRY_CONFIGURATION_INVALID",
  );
});
