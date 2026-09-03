import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  OperationJournal,
  OperationJournalError,
} from "@/src/local-runner/operation-journal.js";

const PAYLOAD_DIGEST = `sha256:${"e".repeat(64)}`;

const CONTEXT = {
  executionId: "execution-replay-integration",
  sessionId: "session-replay-integration",
  restoreGeneration: 6,
} as const;

function operation(overrides: Record<string, unknown> = {}) {
  return {
    operationId: "operation-replay-integration",
    payloadDigest: PAYLOAD_DIGEST,
    taskId: "task-replay-integration",
    executionId: CONTEXT.executionId,
    sessionId: CONTEXT.sessionId,
    restoreGeneration: CONTEXT.restoreGeneration,
    status: "RECEIVED",
    operationKind: "TEST",
    intent: { command: "test" },
    preState: { commit: "before" },
    ...overrides,
  };
}

function assertJournalError(code: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof OperationJournalError);
    assert.equal(error.code, code);
    return true;
  };
}

test("replays a persisted Result after a Runner restart and excludes stale context", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-result-replay-"));
  const filePath = join(root, "state", "operation-journal.json");

  try {
    const firstRunner = new OperationJournal({ filePath, now: () => 1_000 });
    const first = await firstRunner.receiveOperation(operation(), CONTEXT);
    assert.equal(first.outcome, "NEW");
    await firstRunner.recordResult(first.record.operationId, {
      status: "FAILED",
      result: { exitCode: 1, summary: "test failed" },
      postState: { commit: "after" },
      notificationStatus: "NOTIFIED",
    });
    const persistedBeforeReplay = await readFile(filePath, "utf8");

    const restartedRunner = new OperationJournal({ filePath, now: () => 2_000 });
    const replay = await restartedRunner.receiveOperation(operation(), CONTEXT);
    assert.equal(replay.outcome, "REPLAY");
    if (replay.outcome === "REPLAY") {
      assert.deepEqual(replay.result, {
        status: "FAILED",
        result: { exitCode: 1, summary: "test failed" },
        preState: { commit: "before" },
        postState: { commit: "after" },
        notificationStatus: "NOTIFIED",
      });
    }
    assert.equal(await readFile(filePath, "utf8"), persistedBeforeReplay);

    await assert.rejects(
      () => restartedRunner.replayResult(
        { operationId: operation().operationId, payloadDigest: PAYLOAD_DIGEST },
        {
          executionId: CONTEXT.executionId,
          sessionId: "session-old-replay",
          restoreGeneration: CONTEXT.restoreGeneration,
        },
      ),
      assertJournalError("OPERATION_JOURNAL_STALE_SESSION"),
    );
    await assert.rejects(
      () => restartedRunner.replayResult(
        { operationId: operation().operationId, payloadDigest: `sha256:${"f".repeat(64)}` },
        CONTEXT,
      ),
      assertJournalError("OPERATION_JOURNAL_PAYLOAD_MISMATCH"),
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
