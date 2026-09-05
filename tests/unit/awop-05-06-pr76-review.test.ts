import assert from "node:assert/strict";
import test from "node:test";

import {
  OperationJournal,
  OperationJournalError,
  validateOperationJournalRecord,
} from "@/src/local-runner/operation-journal.js";

const PAYLOAD_DIGEST = `sha256:${"9".repeat(64)}`;

const CONTEXT = {
  executionId: "execution-pr76-review-unit",
  sessionId: "session-pr76-review-unit",
  restoreGeneration: 4,
} as const;

function received(overrides: Record<string, unknown> = {}) {
  return {
    operationId: "operation-pr76-review-unit",
    payloadDigest: PAYLOAD_DIGEST,
    taskId: "task-pr76-review-unit",
    ...CONTEXT,
    status: "RECEIVED",
    createdAt: 100,
    updatedAt: 100,
    ...overrides,
  };
}

function started(overrides: Record<string, unknown> = {}) {
  return {
    ...received(),
    status: "STARTED",
    operationKind: "COMMAND",
    intent: { command: "write" },
    preState: { revision: "before" },
    ...overrides,
  };
}

function terminal(overrides: Record<string, unknown> = {}) {
  return {
    ...started(),
    status: "SUCCEEDED",
    result: { exitCode: 0 },
    postState: { revision: "after" },
    notificationStatus: "NOTIFIED",
    ...overrides,
  };
}

function resultInput() {
  return {
    status: "SUCCEEDED",
    result: { exitCode: 0 },
    postState: { revision: "after" },
    notificationStatus: "NOTIFIED",
  };
}

function assertJournalError(code: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof OperationJournalError);
    assert.equal(error.code, code);
    return true;
  };
}

function createMemoryJournal(initial?: string) {
  let persisted = initial;
  const journal = new OperationJournal({
    filePath: "journal-pr76-review-unit.json",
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
  return { journal, readPersisted: () => persisted };
}

test("enforces the lifecycle field matrix at the parser boundary", () => {
  assert.equal(validateOperationJournalRecord(received()).status, "RECEIVED");
  assert.equal(validateOperationJournalRecord(started()).status, "STARTED");
  assert.equal(validateOperationJournalRecord(terminal()).status, "SUCCEEDED");

  assert.throws(
    () =>
      validateOperationJournalRecord(
        received({
          operationKind: "COMMAND",
          intent: { command: "write" },
          preState: {},
        }),
      ),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
  assert.throws(
    () => validateOperationJournalRecord(received({ status: "STARTED" })),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
  assert.throws(
    () => validateOperationJournalRecord(started({ intent: undefined })),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
  assert.throws(
    () =>
      validateOperationJournalRecord(
        started({ result: { exitCode: 0 } }),
      ),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
  assert.throws(
    () => validateOperationJournalRecord(terminal({ result: undefined })),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
});

test("requires Intent/Result lifecycle APIs and rejects backward transitions", async () => {
  const { journal } = createMemoryJournal();
  const receivedRecord = await journal.create(received());

  await assert.rejects(
    () => journal.create(started({ operationId: "operation-invalid-create" })),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );

  await assert.rejects(
    () => journal.recordResult(receivedRecord.operationId, resultInput()),
    assertJournalError("OPERATION_JOURNAL_INTENT_REQUIRED"),
  );
  await assert.rejects(
    () => journal.update(receivedRecord.operationId, { status: "STARTED" }),
    assertJournalError("OPERATION_JOURNAL_STATE_TRANSITION_INVALID"),
  );
  await assert.rejects(
    () => journal.update(receivedRecord.operationId, { status: "SUCCEEDED" }),
    assertJournalError("OPERATION_JOURNAL_STATE_TRANSITION_INVALID"),
  );

  const startedRecord = await journal.recordIntent({
    ...received(),
    operationKind: "COMMAND",
    intent: { command: "write" },
    preState: { revision: "before" },
  });
  assert.equal(startedRecord.status, "STARTED");
  assert.deepEqual(startedRecord.intent, { command: "write" });

  await assert.rejects(
    () => journal.update(startedRecord.operationId, { status: "RECEIVED" }),
    assertJournalError("OPERATION_JOURNAL_STATE_TRANSITION_INVALID"),
  );
  await assert.rejects(
    () => journal.update(startedRecord.operationId, { status: "SUCCEEDED" }),
    assertJournalError("OPERATION_JOURNAL_STATE_TRANSITION_INVALID"),
  );

  const completed = await journal.recordResult(
    startedRecord.operationId,
    resultInput(),
  );
  assert.equal(completed.status, "SUCCEEDED");
  await assert.rejects(
    () => journal.update(completed.operationId, { status: "STARTED" }),
    assertJournalError("OPERATION_JOURNAL_RESULT_FINALIZED"),
  );
});

test("rejects an invalid lifecycle shape when restoring durable storage", async () => {
  const invalidDocument = JSON.stringify({
    schemaVersion: 1,
    records: {
      [received().operationId]: received({
        operationKind: "COMMAND",
        intent: { command: "write" },
        preState: { revision: "before" },
      }),
    },
  });
  const { journal } = createMemoryJournal(invalidDocument);

  await assert.rejects(
    () => journal.get(received().operationId),
    assertJournalError("OPERATION_JOURNAL_STORAGE_INVALID"),
  );
});
