import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { OperationJournal } from "@/src/local-runner/operation-journal.js";

const PAYLOAD_DIGEST = `sha256:${"d".repeat(64)}`;

test("persists Intent, Result, pre/post state, and notification across Runner restart", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-intent-result-"));
  const filePath = join(root, "state", "operation-journal.json");

  try {
    const firstRunner = new OperationJournal({ filePath, now: () => 1_000 });
    const started = await firstRunner.recordIntent({
      operationId: "operation-lifecycle-integration",
      payloadDigest: PAYLOAD_DIGEST,
      taskId: "task-lifecycle-integration",
      executionId: "execution-lifecycle-integration",
      sessionId: "session-lifecycle-integration",
      restoreGeneration: 4,
      status: "RECEIVED",
      operationKind: "TEST",
      intent: { command: "npm", arguments: ["test"] },
      preState: { commit: "before" },
    });
    assert.equal(started.status, "STARTED");

    await firstRunner.recordResult(started.operationId, {
      status: "FAILED",
      result: { exitCode: 1 },
      postState: { commit: "after" },
      notificationStatus: "NOTIFIED",
    });

    const restartedRunner = new OperationJournal({ filePath, now: () => 2_000 });
    assert.deepEqual(await restartedRunner.getResult(started.operationId), {
      status: "FAILED",
      result: { exitCode: 1 },
      preState: { commit: "before" },
      postState: { commit: "after" },
      notificationStatus: "NOTIFIED",
    });
    assert.equal((await restartedRunner.get(started.operationId))?.operationKind, "TEST");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("restart preserves UNKNOWN for an unconfirmed Git external operation", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-git-unknown-"));
  const filePath = join(root, "operation-journal.json");

  try {
    const runner = new OperationJournal({ filePath, now: () => 3_000 });
    const started = await runner.beginOperation({
      operationId: "operation-git-unknown-integration",
      payloadDigest: PAYLOAD_DIGEST,
      taskId: "task-git-unknown-integration",
      executionId: "execution-git-unknown-integration",
      sessionId: "session-git-unknown-integration",
      restoreGeneration: 8,
      status: "RECEIVED",
      operationKind: "GIT_EXTERNAL",
      intent: { operation: "push" },
      preState: { remote: "before" },
    });
    await runner.recordResult(started.operationId, {
      status: "UNKNOWN",
      result: { acknowledged: false },
      postState: { remote: "unconfirmed" },
      notificationStatus: "NOT_NOTIFIED",
    });

    const restarted = new OperationJournal({ filePath });
    const result = await restarted.readResult(started.operationId);
    assert.equal(result?.status, "UNKNOWN");
    assert.notEqual(result?.status, "SUCCEEDED");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
