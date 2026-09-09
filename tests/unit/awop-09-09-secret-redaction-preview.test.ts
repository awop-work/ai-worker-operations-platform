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
import { parseArtifactId } from "@/src/awop-protocol/contracts";

const SCOPE: RunnerExecutionScopeInput = {
  projectId: "project-secret-redaction-unit",
  repositoryId: "repository-secret-redaction-unit",
  taskId: "task-secret-redaction-unit",
  executionId: "execution-secret-redaction-unit",
};

const PEM_PAYLOAD = [
  "QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo=",
  "YWJjZGVmZ2hpamtsbW5vcHFyc3R1dnd4eXo=",
].join("\n");
const PEM_BLOCK = [
  "-----BEGIN RSA PRIVATE KEY-----",
  PEM_PAYLOAD,
  "-----END RSA PRIVATE KEY-----",
].join("\n");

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

function pemSource(
  body: string,
  metadata: string | undefined,
  locations: readonly ("body" | "metadata")[],
) {
  return {
    quarantineId: "quarantine-secret-redaction-unit-pem",
    artifactId: parseArtifactId("artifact-secret-redaction-unit-pem"),
    status: "DETECTED" as const,
    reason: "SECRET_DETECTED" as const,
    body: new TextEncoder().encode(body),
    metadata,
    findings: locations.map((location) => ({
      format: "PEM_PRIVATE_KEY" as const,
      location,
    })),
    failureCode: undefined,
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

test("redacts a complete multiline PEM block from body, content, and metadata", () => {
  const { boundary } = createBoundary();
  const sourceBody = `before\n${PEM_BLOCK}\nseparator\n${PEM_BLOCK}\nafter`;
  const metadata = JSON.stringify({
    kind: "LOG_EXCERPT",
    excerpt: sourceBody,
  });
  const preview = boundary.createPreview(
    pemSource(sourceBody, metadata, ["body", "metadata"]),
  );
  const redactedBody = new TextDecoder().decode(preview.body);
  const content =
    typeof preview.content === "string"
      ? preview.content
      : new TextDecoder().decode(preview.content);

  for (const value of [redactedBody, content, preview.metadata ?? ""]) {
    assert.doesNotMatch(value, /-----BEGIN|-----END|QUJDREVGR0hJSktM/gu);
  }
  assert.equal(redactedBody.match(/\[REDACTED:PEM_PRIVATE_KEY\]/gu)?.length, 2);
  assert.equal(content.match(/\[REDACTED:PEM_PRIVATE_KEY\]/gu)?.length, 2);
  assert.equal(
    preview.metadata?.match(/\[REDACTED:PEM_PRIVATE_KEY\]/gu)?.length,
    2,
  );
  assert.match(redactedBody, /\[REDACTED:PEM_PRIVATE_KEY\]/u);
  assert.match(content, /\[REDACTED:PEM_PRIVATE_KEY\]/u);
  assert.match(preview.metadata ?? "", /\[REDACTED:PEM_PRIVATE_KEY\]/u);
});

test("rejects incomplete, mismatched, and inconsistently repeated PEM blocks", () => {
  const malformedBodies = [
    `before\n-----BEGIN RSA PRIVATE KEY-----\n${PEM_PAYLOAD}\nafter`,
    [
      "before",
      "-----BEGIN RSA PRIVATE KEY-----",
      PEM_PAYLOAD,
      "-----END EC PRIVATE KEY-----",
      "after",
    ].join("\n"),
    [
      PEM_BLOCK,
      "-----BEGIN EC PRIVATE KEY-----",
      PEM_PAYLOAD,
      "after",
    ].join("\n"),
  ];

  for (const body of malformedBodies) {
    const { boundary } = createBoundary();
    assert.throws(
      () => boundary.createPreview(pemSource(body, undefined, ["body"])),
      (error: unknown) =>
        error instanceof ArtifactSecretRedactionError &&
        error.code === "ARTIFACT_SECRET_REDACTION_SOURCE_NOT_REDACTABLE" &&
        !error.message.includes("QUJDREVGR0hJSktM") &&
        !error.message.includes("-----BEGIN") &&
        !error.message.includes("-----END"),
    );
  }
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
