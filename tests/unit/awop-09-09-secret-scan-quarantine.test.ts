import assert from "node:assert/strict";
import test from "node:test";

import {
  ArtifactSecretScannerBoundary,
  ArtifactSecretScannerError,
  type ArtifactSecretScanInput,
  type ArtifactSecretScannerQueue,
} from "@/src/local-runner/artifact-secret-scanner.js";
import type { RunnerExecutionScopeInput } from "@/src/local-runner/execution-slots-queue.js";

const SCOPE: RunnerExecutionScopeInput = {
  projectId: "project-secret-scan-unit",
  repositoryId: "repository-secret-scan-unit",
  taskId: "task-secret-scan-unit",
  executionId: "execution-secret-scan-unit",
};

class ImmediateQueue implements ArtifactSecretScannerQueue {
  calls = 0;

  async enqueueSecretScan<Result>(
    _input: RunnerExecutionScopeInput,
    operation: () => Result | PromiseLike<Result>,
  ): Promise<Result> {
    this.calls += 1;
    return await operation();
  }
}

class FailingQueue implements ArtifactSecretScannerQueue {
  async enqueueSecretScan<Result>(
    input: RunnerExecutionScopeInput,
    operation: () => Result | PromiseLike<Result>,
  ): Promise<Result> {
    void input;
    void operation;
    throw new Error("queue fixture failure");
  }
}

function artifact(
  content: string,
  overrides: Record<string, unknown> = {},
): ArtifactSecretScanInput {
  return {
    artifactId: "artifact-secret-scan-unit",
    content,
    ...overrides,
  };
}

test("detects known Secret formats in selected body and metadata, then quarantines", async () => {
  const queue = new ImmediateQueue();
  const scanner = new ArtifactSecretScannerBoundary({ queue });
  let sent = 0;

  const result = await scanner.scanAndSend(
    SCOPE,
    artifact("Authorization: Bearer " + "a".repeat(24), {
      metadata: {
        selectedField: "AKIA" + "A".repeat(16),
      },
    }),
    () => {
      sent += 1;
      return "must-not-send";
    },
  );

  assert.equal(result.sent, false);
  assert.equal(result.scan.status, "DETECTED");
  assert.equal(result.scan.sendable, false);
  assert.equal(result.scan.quarantined, true);
  assert.equal(sent, 0);
  assert.equal(queue.calls, 1);
  assert.equal(scanner.quarantinedArtifacts.length, 1);
  assert.deepEqual(
    scanner.quarantinedArtifacts[0]?.findings
      .map((finding) => finding.format)
      .sort(),
    ["AWS_ACCESS_KEY_ID", "BEARER_TOKEN"],
  );
});

test("sends only a cloned PASSED result after the selected Artifact scan", async () => {
  const queue = new ImmediateQueue();
  const scanner = new ArtifactSecretScannerBoundary({ queue });
  let receivedBody = new Uint8Array();

  const result = await scanner.scanAndSend(
    SCOPE,
    artifact("selected safe excerpt", { metadata: { kind: "CODE_SNIPPET" } }),
    (sendable) => {
      receivedBody = new Uint8Array(sendable.body);
      sendable.body[0] = 0;
      return { accepted: true };
    },
  );

  assert.equal(result.sent, true);
  assert.equal(result.scan.status, "PASSED");
  assert.equal(result.scan.sendable, true);
  assert.equal(result.scan.sendableArtifact.scanStatus, "PASSED");
  assert.equal(new TextDecoder().decode(receivedBody), "selected safe excerpt");
  assert.equal(new TextDecoder().decode(result.scan.sendableArtifact.body), "selected safe excerpt");
  assert.equal(scanner.quarantinedArtifacts.length, 0);
});

test("treats detector failure as FAILED and quarantines without sending", async () => {
  const scanner = new ArtifactSecretScannerBoundary({
    queue: new ImmediateQueue(),
    detector: () => {
      throw new Error("detector fixture failure");
    },
  });
  let sent = false;

  const result = await scanner.scanAndSend(
    SCOPE,
    artifact("selected content"),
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
  assert.equal(scanner.quarantinedArtifacts[0]?.status, "FAILED");
});

test("treats a Queue failure as FAILED and never treats it as a passed scan", async () => {
  const scanner = new ArtifactSecretScannerBoundary({
    queue: new FailingQueue(),
  });
  let sent = false;

  const result = await scanner.scanAndSend(
    SCOPE,
    artifact("selected content"),
    () => {
      sent = true;
      return undefined;
    },
  );

  assert.equal(result.sent, false);
  assert.equal(result.scan.status, "FAILED");
  assert.equal(result.scan.failureCode, "QUEUE_FAILED");
  assert.equal(result.scan.sendable, false);
  assert.equal(sent, false);
});

test("rejects Repository-wide or raw collection fields before Queue dispatch", async () => {
  const queue = new ImmediateQueue();
  const scanner = new ArtifactSecretScannerBoundary({ queue });

  await assert.rejects(
    () =>
      scanner.scan(
        SCOPE,
        {
          ...artifact("selected content"),
          repository: "must-not-be-read",
        } as unknown as ArtifactSecretScanInput,
      ),
    (error: unknown) =>
      error instanceof ArtifactSecretScannerError &&
      error.code === "ARTIFACT_SECRET_SCANNER_INPUT_INVALID",
  );
  assert.equal(queue.calls, 0);
});

test("isolates metadata serialization failure instead of sending unscanned data", async () => {
  const queue = new ImmediateQueue();
  const scanner = new ArtifactSecretScannerBoundary({ queue });
  const circular: Record<string, unknown> = {};
  circular.self = circular;

  await assert.rejects(
    () => scanner.scan(SCOPE, artifact("selected content", { metadata: circular })),
    (error: unknown) =>
      error instanceof ArtifactSecretScannerError &&
      error.code === "ARTIFACT_SECRET_SCANNER_INPUT_INVALID",
  );
  assert.equal(queue.calls, 0);
  assert.equal(scanner.quarantinedArtifacts.length, 0);
});
