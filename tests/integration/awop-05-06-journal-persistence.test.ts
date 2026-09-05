import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  OperationJournal,
  OperationJournalError,
} from "@/src/local-runner/operation-journal.js";

const PAYLOAD_DIGEST = `sha256:${"b".repeat(64)}`;

test("a new Runner Journal instance reads records persisted by a previous instance", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-journal-"));
  const filePath = join(root, "state", "operation-journal.json");

  try {
    const firstRunner = new OperationJournal({ filePath, now: () => 1_000 });
    const created = await firstRunner.create({
      operationId: "operation-journal-integration",
      payloadDigest: PAYLOAD_DIGEST,
      taskId: "task-journal-integration",
      executionId: "execution-journal-integration",
      sessionId: "session-journal-integration",
      restoreGeneration: 7,
      status: "RECEIVED",
    });
    const started = await firstRunner.recordIntent({
      operationId: created.operationId,
      payloadDigest: PAYLOAD_DIGEST,
      taskId: "task-journal-integration",
      executionId: "execution-journal-integration",
      sessionId: "session-journal-integration",
      restoreGeneration: 7,
      status: "RECEIVED",
      operationKind: "COMMAND",
      intent: { command: "write" },
      preState: { revision: "before" },
    });
    await firstRunner.recordResult(started.operationId, {
      status: "SUCCEEDED",
      result: { exitCode: 0 },
      postState: { revision: "after" },
      notificationStatus: "NOTIFIED",
    });

    const persisted = await readFile(filePath, { encoding: "utf8" });
    assert.equal(persisted.includes("operation-journal-integration"), true);
    assert.equal(persisted.includes(PAYLOAD_DIGEST), true);

    const restartedRunner = new OperationJournal({ filePath, now: () => 2_000 });
    const restored = await restartedRunner.get(created.operationId);
    assert.deepEqual(restored, {
      operationId: "operation-journal-integration",
      payloadDigest: PAYLOAD_DIGEST,
      taskId: "task-journal-integration",
      executionId: "execution-journal-integration",
      sessionId: "session-journal-integration",
      restoreGeneration: 7,
      status: "SUCCEEDED",
      operationKind: "COMMAND",
      intent: { command: "write" },
      preState: { revision: "before" },
      result: { exitCode: 0 },
      postState: { revision: "after" },
      notificationStatus: "NOTIFIED",
      createdAt: 1_000,
      updatedAt: 1_000,
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("does not accept invalid persisted identity or status values", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-journal-invalid-"));
  const filePath = join(root, "operation-journal.json");

  try {
    await writeFile(
      filePath,
      JSON.stringify({
        schemaVersion: 1,
        records: {
          "operation-journal-invalid": {
            operationId: "operation-journal-invalid",
            payloadDigest: PAYLOAD_DIGEST,
            taskId: "task-journal-invalid",
            executionId: "execution-journal-invalid",
            sessionId: "session-journal-invalid",
            restoreGeneration: 0,
            status: "NOT_A_STATUS",
            createdAt: 1,
            updatedAt: 1,
          },
        },
      }),
      { encoding: "utf8" },
    );

    await assert.rejects(
      () => new OperationJournal({ filePath }).get("operation-journal-invalid"),
      (error: unknown) => {
        assert.ok(error instanceof OperationJournalError);
        assert.equal(error.code, "OPERATION_JOURNAL_STORAGE_INVALID");
        return true;
      },
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
