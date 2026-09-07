import assert from "node:assert/strict";
import test from "node:test";

import {
  ArtifactSecretScannerBoundary,
  type ArtifactSecretScannerQueue,
} from "@/src/local-runner/artifact-secret-scanner.js";
import {
  ArtifactSecretRedactionBoundary,
  ArtifactSecretRedactionError,
} from "@/src/local-runner/artifact-secret-redaction.js";
import type { RunnerExecutionScopeInput } from "@/src/local-runner/execution-slots-queue.js";
import { parseArtifactId } from "@/src/shared/contracts.js";

const SCOPE: RunnerExecutionScopeInput = {
  projectId: "project-secret-redaction-unit",
  repositoryId: "repository-secret-redaction-unit",
  taskId: "task-secret-redaction-unit",
  executionId: "execution-secret-redaction-unit",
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

function detectedSource() {
  return {
    quarantineId: "quarantine-secret-redaction-unit",
    artifactId: parseArtifactId("artifact-secret-redaction-unit"),
    status: "DETECTED" as const,
    reason: "SECRET_DETECTED" as const,
    body: new TextEncoder().encode(
      "Authorization: Bearer " + "s".repeat(24) + "\nselected excerpt",
    ),
    metadata: JSON.stringify({ token: "g".repeat(30), kind: "LOG_EXCERPT" }),
    findings: [
      { format: "BEARER_TOKEN" as const, location: "body" as const },
      { format: "GENERIC_CREDENTIAL_ASSIGNMENT" as const, location: "metadata" as const },
    ],
    failureCode: undefined,
  };
}

function createBoundary(queue = new ImmediateQueue()) {
  const scanner = new ArtifactSecretScannerBoundary({ queue });
  return {
    queue,
    boundary: new ArtifactSecretRedactionBoundary({ scanner }),
  };
}

test("creates a displayable redacted Preview without exposing the quarantined Secret", () => {
  const { boundary } = createBoundary();
  const source = detectedSource();
  const preview = boundary.createPreview(source);

  assert.equal(preview.source, "REDACTED_QUARANTINED_ARTIFACT");
  assert.equal(preview.scanStatus, "UNSCANNED");
  assert.equal(preview.sendable, false);
  assert.equal(typeof preview.content, "string");
  assert.doesNotMatch(preview.content as string, /Bearer\s+s{24}/u);
  assert.doesNotMatch(preview.metadata ?? "", /g{30}/u);
  assert.equal("quarantineBody" in preview, false);
  assert.equal("originalBody" in preview, false);
});

test("rescans only the new redacted candidate and makes it sendable after PASSED", async () => {
  const { boundary, queue } = createBoundary();
  const preview = boundary.createPreview(detectedSource());
  const rescanned = await boundary.rescan(SCOPE, preview.candidateId);

  assert.equal(queue.calls, 1);
  assert.equal(rescanned.candidateId, preview.candidateId);
  assert.equal(rescanned.source, "REDACTED_QUARANTINED_ARTIFACT");
  assert.equal(rescanned.scanStatus, "PASSED");
  assert.equal(rescanned.sendable, true);
  assert.equal(rescanned.sendableArtifact?.scanStatus, "PASSED");
  assert.equal(rescanned.sendableArtifact?.artifactId, preview.artifactId);
});

test("edits create a distinct unscanned candidate and do not make the source candidate sendable", async () => {
  const { boundary } = createBoundary();
  const preview = boundary.createPreview(detectedSource());
  const edited = boundary.editCandidate(preview.candidateId, {
    content: "edited safe excerpt",
    metadata: JSON.stringify({ kind: "LOG_EXCERPT", reviewed: true }),
  });

  assert.notEqual(edited.candidateId, preview.candidateId);
  assert.equal(edited.parentCandidateId, preview.candidateId);
  assert.equal(edited.source, "EDITED_REDACTED_CANDIDATE");
  assert.equal(edited.scanStatus, "UNSCANNED");
  assert.equal(edited.sendable, false);
  const passed = await boundary.rescan(SCOPE, edited.candidateId);
  assert.equal(passed.scanStatus, "PASSED");
  assert.equal(passed.sendable, true);
  assert.equal(preview.scanStatus, "UNSCANNED");
});

test("does not manufacture a Preview for an unredactable failed quarantine", () => {
  const { boundary } = createBoundary();
  assert.throws(
    () =>
      boundary.createPreview({
        ...detectedSource(),
        status: "FAILED",
        reason: "SCAN_FAILED",
        findings: [],
        failureCode: "DETECTOR_FAILED",
      }),
    (error: unknown) =>
      error instanceof ArtifactSecretRedactionError &&
      error.code === "ARTIFACT_SECRET_REDACTION_SOURCE_NOT_REDACTABLE" &&
      !error.message.includes("ssss"),
  );
});
