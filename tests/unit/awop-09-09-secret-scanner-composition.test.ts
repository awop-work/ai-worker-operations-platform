import assert from "node:assert/strict";
import test from "node:test";

import {
  ArtifactPreviewShareBoundary,
  ArtifactPreviewShareError,
  serializeArtifactPreviewShareScanMetadata,
  type ArtifactPreviewShareScanInput,
  type ArtifactPreviewSelectionInput,
  type ArtifactPreviewShareTransportInput,
} from "@/src/local-runner/artifact-preview-share.js";
import {
  ArtifactSecretCompositionAdapter,
} from "@/src/local-runner/artifact-secret-composition.js";
import {
  ArtifactSecretScannerBoundary,
  type ArtifactSecretDetector,
  type ArtifactSecretDetectorInput,
  type ArtifactSecretScannerQueue,
} from "@/src/local-runner/artifact-secret-scanner.js";
import type { RunnerExecutionScopeInput } from "@/src/local-runner/execution-slots-queue.js";

const PREVIEW_SELECTION: ArtifactPreviewSelectionInput = {
  projectId: "project-composition-unit",
  artifactId: "artifact-composition-unit",
  taskId: "task-composition-unit",
  executionId: "execution-composition-unit",
  artifactKind: "DIFF_EXCERPT",
  mediaType: "text/plain",
  content: "selected body only",
  createdByUserId: "user-composition-unit",
  restoreGeneration: 0,
  createdAt: new Date("2026-09-08T00:00:00.000Z"),
  publicationScope: "PROJECT_READERS",
};

const SCOPE: RunnerExecutionScopeInput = {
  projectId: "project-composition-unit",
  repositoryId: "repository-composition-unit",
  taskId: "task-composition-unit",
  executionId: "execution-composition-unit",
  record: {
    projectId: "project-composition-unit",
    repositoryId: "repository-composition-unit",
  },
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

class FailingQueue implements ArtifactSecretScannerQueue {
  calls = 0;

  async enqueueSecretScan<Result>(
    _scope: RunnerExecutionScopeInput,
    _operation: () => Result | PromiseLike<Result>,
  ): Promise<Result> {
    void _scope;
    void _operation;
    this.calls += 1;
    throw new Error("queue fixture failure");
  }
}

function makeScanner(
  queue: ArtifactSecretScannerQueue,
  detector: ArtifactSecretDetector,
) {
  return new ArtifactSecretScannerBoundary({ queue, detector });
}

function makePreviewBoundary(
  scanner: ArtifactSecretCompositionAdapter,
  transport: { readonly requests: ArtifactPreviewShareTransportInput[] },
): ArtifactPreviewShareBoundary {
  return new ArtifactPreviewShareBoundary({
    scanner,
    transport: {
      send: async (input: ArtifactPreviewShareTransportInput) => {
        transport.requests.push(input);
        return { accepted: true };
      },
    },
  });
}

test("manual Preview confirm uses C0/C2 and passes the exact body plus metadata to Transport", async () => {
  const queue = new ImmediateQueue();
  const scanned: ArtifactSecretDetectorInput[] = [];
  const scanner = makeScanner(queue, (input) => {
    scanned.push({
      body: new Uint8Array(input.body),
      metadata: input.metadata,
    });
    return [] as const;
  });
  const composition = new ArtifactSecretCompositionAdapter({
    scanner,
    repositoryId: SCOPE.repositoryId,
  });
  const transport = { requests: [] as ArtifactPreviewShareTransportInput[] };
  const boundary = makePreviewBoundary(composition, transport);
  const preview = boundary.preview(PREVIEW_SELECTION);

  const result = await boundary.confirm(preview.previewId);

  assert.equal(queue.calls, 1);
  assert.equal(scanned.length, 1);
  assert.equal(new TextDecoder().decode(scanned[0]?.body), "selected body only");
  assert.equal(
    scanned[0]?.metadata,
    serializeArtifactPreviewShareScanMetadata({
      previewId: preview.previewId,
      projectId: preview.projectId,
      artifactId: preview.artifactId,
      taskId: preview.taskId,
      ...(preview.executionId === undefined
        ? {}
        : { executionId: preview.executionId }),
      artifactKind: preview.artifactKind,
      mediaType: preview.mediaType,
      body: new Uint8Array(preview.body),
      byteSize: preview.byteSize,
      contentDigest: preview.contentDigest,
      createdByUserId: preview.createdByUserId,
      restoreGeneration: preview.restoreGeneration,
      createdAt: new Date(preview.createdAt.getTime()),
      publicationScope: preview.publicationScope,
      confirmed: true,
      metadataDigest: preview.contentDigest,
    }),
  );
  assert.equal(transport.requests.length, 1);
  assert.equal(
    new TextDecoder().decode(transport.requests[0]?.body),
    "selected body only",
  );
  assert.equal(transport.requests[0]?.contentDigest, preview.contentDigest);
  assert.equal(result.response !== undefined, true);
});

test("DETECTED Preview data never reaches Transport", async () => {
  const queue = new ImmediateQueue();
  const scanner = makeScanner(queue, () => [
    { format: "BEARER_TOKEN", location: "body" },
  ] as const);
  const composition = new ArtifactSecretCompositionAdapter({
    scanner,
    repositoryId: SCOPE.repositoryId,
  });
  const transport = { requests: [] as ArtifactPreviewShareTransportInput[] };
  const boundary = makePreviewBoundary(composition, transport);
  const preview = boundary.preview({
    ...PREVIEW_SELECTION,
    content: "Authorization: Bearer " + "s".repeat(24),
  });

  await assert.rejects(
    () => boundary.confirm(preview.previewId),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED",
  );
  assert.equal(transport.requests.length, 0);
  assert.equal(queue.calls, 1);
});

test("mismatched Preview scan receipt never reaches Transport", async () => {
  const transport = { requests: [] as ArtifactPreviewShareTransportInput[] };
  const scanner = {
    scan: async (input: ArtifactPreviewShareScanInput) => ({
      status: "PASSED" as const,
      contentDigest: input.contentDigest,
      metadataDigest: `sha256:${"0".repeat(64)}`,
    }),
  };
  const boundary = new ArtifactPreviewShareBoundary({
    scanner,
    transport: {
      send: async (input: ArtifactPreviewShareTransportInput) => {
        transport.requests.push(input);
        return { accepted: true };
      },
    },
  });
  const preview = boundary.preview(PREVIEW_SELECTION);

  await assert.rejects(
    () => boundary.confirm(preview.previewId),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED",
  );
  assert.equal(transport.requests.length, 0);
});

test("FAILED detector results never reach Transport", async () => {
  const queue = new ImmediateQueue();
  const scanner = makeScanner(queue, () => {
    throw new Error("detector fixture failure");
  });
  const composition = new ArtifactSecretCompositionAdapter({
    scanner,
    repositoryId: SCOPE.repositoryId,
  });
  const transport = { requests: [] as ArtifactPreviewShareTransportInput[] };
  const boundary = makePreviewBoundary(composition, transport);
  const preview = boundary.preview(PREVIEW_SELECTION);

  await assert.rejects(
    () => boundary.confirm(preview.previewId),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED",
  );
  assert.equal(transport.requests.length, 0);
  assert.equal(queue.calls, 3);
});

test("Queue failure is fail-closed for manual Preview sharing", async () => {
  const queue = new FailingQueue();
  const scanner = makeScanner(queue, () => [] as const);
  const composition = new ArtifactSecretCompositionAdapter({
    scanner,
    repositoryId: SCOPE.repositoryId,
  });
  const transport = { requests: [] as ArtifactPreviewShareTransportInput[] };
  const boundary = makePreviewBoundary(composition, transport);
  const preview = boundary.preview(PREVIEW_SELECTION);

  await assert.rejects(
    () => boundary.confirm(preview.previewId),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED",
  );
  assert.equal(transport.requests.length, 0);
  assert.equal(queue.calls, 3);
});
