import assert from "node:assert/strict";
import test from "node:test";

import {
  OPERATION_JOURNAL_STATUSES,
  OperationJournal,
  OperationJournalError,
  validateOperationJournalRecord,
} from "@/src/local-runner/operation-journal.js";

const PAYLOAD_DIGEST = `sha256:${"a".repeat(64)}`;

function record(overrides: Record<string, unknown> = {}) {
  return {
    operationId: "operation-journal-unit",
    payloadDigest: PAYLOAD_DIGEST,
    taskId: "task-journal-unit",
    executionId: "execution-journal-unit",
    sessionId: "session-journal-unit",
    restoreGeneration: 3,
    status: "RECEIVED",
    createdAt: 100,
    updatedAt: 100,
    ...overrides,
  };
}

function recordWithoutTimestamps() {
  return {
    operationId: "operation-journal-unit",
    payloadDigest: PAYLOAD_DIGEST,
    taskId: "task-journal-unit",
    executionId: "execution-journal-unit",
    sessionId: "session-journal-unit",
    restoreGeneration: 3,
    status: "RECEIVED",
  };
}

function assertJournalError(code: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof OperationJournalError);
    assert.equal(error.code, code);
    return true;
  };
}

test("validates the Journal identity schema and all lifecycle statuses", () => {
  const validated = validateOperationJournalRecord(record());
  assert.equal(validated.operationId, "operation-journal-unit");
  assert.equal(validated.payloadDigest, PAYLOAD_DIGEST);
  assert.equal(Object.isFrozen(validated), true);

  for (const status of OPERATION_JOURNAL_STATUSES) {
    assert.equal(validateOperationJournalRecord(record({ status })).status, status);
  }
});

test("rejects malformed status and missing execution identity before persistence", () => {
  assert.throws(
    () => validateOperationJournalRecord(record({ status: "NOT_A_STATUS" })),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
  assert.throws(
    () => validateOperationJournalRecord(record({ executionId: undefined })),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
  assert.throws(
    () => validateOperationJournalRecord(record({ restoreGeneration: -1 })),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
  assert.throws(
    () => validateOperationJournalRecord(record({ updatedAt: 99 })),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
});

test("creates, reads, and updates a Journal record without changing its identity", async () => {
  let persisted: string | undefined;
  const journal = new OperationJournal({
    filePath: "journal-unit.json",
    fileSystem: {
      async readFile(): Promise<string> {
        if (persisted === undefined) {
          throw Object.assign(new Error("missing"), { code: "ENOENT" });
        }
        return persisted;
      },
      async writeFile(_path: string, data: string): Promise<void> {
        persisted = data;
      },
      async mkdir(): Promise<void> {},
      async rename(): Promise<void> {},
      async unlink(): Promise<void> {},
    },
    now: () => 200,
  });

  const created = await journal.create(recordWithoutTimestamps());
  assert.equal(created.createdAt, 200);
  assert.equal((await journal.read(created.operationId))?.status, "RECEIVED");

  const updated = await journal.update(created.operationId, { status: "STARTED" });
  assert.equal(updated.status, "STARTED");
  assert.equal(updated.operationId, created.operationId);
  assert.equal(updated.payloadDigest, created.payloadDigest);
  assert.equal(updated.updatedAt, 200);

  await assert.rejects(
    () => journal.create(recordWithoutTimestamps()),
    assertJournalError("OPERATION_JOURNAL_DUPLICATE"),
  );
  await assert.rejects(
    () => journal.create({ ...recordWithoutTimestamps(), status: "INVALID" }),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
});
