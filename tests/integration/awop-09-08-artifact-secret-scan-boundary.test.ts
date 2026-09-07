import assert from "node:assert/strict";
import test from "node:test";

import {
  ArtifactPreviewShareBoundary,
  ArtifactPreviewShareError,
  type ArtifactPreviewSelectionInput,
  type ArtifactPreviewShareScanInput,
  type ArtifactPreviewShareTransportInput,
} from "@/src/local-runner/artifact-preview-share.js";

const createdAt = new Date("2026-09-06T00:00:00.000Z");

function selection(
  overrides: Record<string, unknown> = {},
): ArtifactPreviewSelectionInput {
  return {
    projectId: "project-a",
    artifactId: "artifact-secret-boundary",
    taskId: "task-a",
    artifactKind: "DIFF_EXCERPT",
    mediaType: "text/plain",
    content: "selected diff hunk",
    createdByUserId: "user-a",
    restoreGeneration: 0,
    createdAt,
    publicationScope: "PROJECT_READERS",
    ...overrides,
  } as ArtifactPreviewSelectionInput;
}

class RecordingScanner {
  readonly requests: ArtifactPreviewShareScanInput[] = [];
  response?: (input: ArtifactPreviewShareScanInput) => unknown;

  async scan(input: ArtifactPreviewShareScanInput): Promise<unknown> {
    this.requests.push(input);
    if (this.response !== undefined) {
      return this.response(input);
    }
    return {
      status: "PASSED",
      contentDigest: input.contentDigest,
      metadataDigest: input.metadataDigest,
    };
  }
}

class RecordingControlServerTransport {
  readonly requests: ArtifactPreviewShareTransportInput[] = [];

  async send(input: ArtifactPreviewShareTransportInput): Promise<unknown> {
    this.requests.push(input);
    return Object.freeze({ accepted: true });
  }
}

function pass(input: ArtifactPreviewShareScanInput): Record<string, unknown> {
  return {
    status: "PASSED",
    contentDigest: input.contentDigest,
    metadataDigest: input.metadataDigest,
  };
}

function expectScanRequired(error: unknown): boolean {
  return (
    error instanceof ArtifactPreviewShareError &&
    error.code === "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED"
  );
}

test("Secret scan is the last local gate before the Control Server transport", async () => {
  const scanner = new RecordingScanner();
  const transport = new RecordingControlServerTransport();
  const boundary = new ArtifactPreviewShareBoundary({ transport, scanner });
  const preview = boundary.preview(selection());

  await assert.rejects(
    () => boundary.confirm(preview.previewId, false),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_CONFIRMATION_REQUIRED",
  );
  assert.equal(scanner.requests.length, 0);
  assert.equal(transport.requests.length, 0);

  await boundary.confirm(preview.previewId);
  const scanRequest = scanner.requests[0];
  const transportRequest = transport.requests[0];
  assert.ok(scanRequest);
  assert.ok(transportRequest);
  assert.deepEqual(scanRequest.body, transportRequest.body);
  assert.equal(scanRequest.contentDigest, transportRequest.contentDigest);
  assert.equal(scanRequest.metadataDigest.length > 0, true);
  assert.equal(scanRequest.projectId, transportRequest.projectId);
  assert.equal(scanRequest.taskId, transportRequest.taskId);
  assert.equal(scanRequest.artifactKind, transportRequest.artifactKind);
  assert.equal(scanRequest.mediaType, transportRequest.mediaType);
  assert.equal(transportRequest.scanStatus, "PASSED");
  assert.equal(transportRequest.confirmed, true);
});

test("Caller scanStatus is rejected and cannot stand in for the Scanner Port", async () => {
  const scanner = new RecordingScanner();
  const transport = new RecordingControlServerTransport();
  const boundary = new ArtifactPreviewShareBoundary({ transport, scanner });

  assert.throws(
    () => boundary.preview(selection({ scanStatus: "PASSED" })),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_INPUT_INVALID",
  );
  assert.equal(scanner.requests.length, 0);
  assert.equal(transport.requests.length, 0);

  const unavailable = new ArtifactPreviewShareBoundary({ transport });
  const preview = unavailable.preview(selection());
  await assert.rejects(
    () => unavailable.confirm(preview.previewId),
    expectScanRequired,
  );
  assert.equal(transport.requests.length, 0);
});

test("Detection, failure, exception, invalid receipt, and stale receipt are fail-closed", async () => {
  const scanner = new RecordingScanner();
  const transport = new RecordingControlServerTransport();
  let oldReceipt: unknown;
  let call = 0;
  scanner.response = (input) => {
    call += 1;
    if (call === 1) {
      return {
        status: "DETECTED",
        contentDigest: input.contentDigest,
        metadataDigest: input.metadataDigest,
      };
    }
    if (call === 2) {
      return {
        status: "FAILED",
        contentDigest: input.contentDigest,
        metadataDigest: input.metadataDigest,
      };
    }
    if (call === 3) {
      throw new Error("scanner unavailable");
    }
    if (call === 4) {
      return { status: "PASSED" };
    }
    if (oldReceipt === undefined) {
      oldReceipt = pass(input);
    }
    return oldReceipt;
  };
  const boundary = new ArtifactPreviewShareBoundary({ transport, scanner });

  for (const body of ["detected", "failed", "exception", "invalid"]) {
    const preview = boundary.preview(selection({ content: body }));
    await assert.rejects(() => boundary.confirm(preview.previewId), expectScanRequired);
  }

  const first = boundary.preview(selection({ content: "receipt source" }));
  await boundary.confirm(first.previewId);
  const changed = boundary.preview(
    selection({ content: "receipt target", mediaType: "text/markdown" }),
  );
  await assert.rejects(() => boundary.confirm(changed.previewId), expectScanRequired);
  assert.equal(transport.requests.length, 1);
});
