import assert from "node:assert/strict";
import test from "node:test";

import {
  OperationJournal,
  OperationJournalError,
} from "@/src/local-runner/operation-journal.js";

const PAYLOAD_DIGEST = `sha256:${"a".repeat(64)}`;
const OTHER_PAYLOAD_DIGEST = `sha256:${"b".repeat(64)}`;

const CONTEXT = {
  executionId: "execution-receive-unit",
  sessionId: "session-receive-unit",
  restoreGeneration: 3,
} as const;

function operation(overrides: Record<string, unknown> = {}) {
  return {
    operationId: "operation-receive-unit",
    payloadDigest: PAYLOAD_DIGEST,
    taskId: "task-receive-unit",
    executionId: CONTEXT.executionId,
    sessionId: CONTEXT.sessionId,
    restoreGeneration: CONTEXT.restoreGeneration,
    status: "RECEIVED",
    operationKind: "COMMAND",
    intent: { command: "write", arguments: ["fixture"] },
    preState: { revision: "before" },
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

function createMemoryJournal() {
  let persisted: string | undefined;
  let writes = 0;
  const journal = new OperationJournal({
    filePath: "journal-receive-unit.json",
    fileSystem: {
      async readFile(): Promise<string> {
        if (persisted === undefined) {
          throw Object.assign(new Error("missing"), { code: "ENOENT" });
        }
        return persisted;
      },
      async writeFile(_path: string, data: string): Promise<void> {
        writes += 1;
        persisted = data;
      },
      async mkdir(): Promise<void> {},
      async rename(): Promise<void> {},
      async unlink(): Promise<void> {},
    },
    now: () => 500,
  });
  return {
    journal,
    readPersisted: () => persisted,
    writes: () => writes,
  };
}

test("normalizes operation identity and serializes concurrent duplicate receives", async () => {
  const { journal, writes } = createMemoryJournal();

  const [first, second] = await Promise.all([
    journal.receiveOperation(operation(), CONTEXT),
    journal.receiveOperation(operation(), CONTEXT),
  ]);

  assert.equal(first.outcome, "NEW");
  assert.equal(first.record.status, "STARTED");
  assert.equal(second.outcome, "DUPLICATE");
  assert.equal(writes(), 1);
  await assert.rejects(
    () => journal.receiveOperation(operation({ payloadDigest: `sha256:${"A".repeat(64)}` }), CONTEXT),
    assertJournalError("OPERATION_JOURNAL_INPUT_INVALID"),
  );
});

test("returns the durable Result on replay without writing or re-running the operation", async () => {
  const { journal, readPersisted, writes } = createMemoryJournal();
  const first = await journal.receive(operation(), CONTEXT);
  await journal.recordResult(first.record.operationId, {
    status: "SUCCEEDED",
    result: { exitCode: 0 },
    postState: { revision: "after" },
    notificationStatus: "NOTIFIED",
  });
  const persistedBeforeReplay = readPersisted();
  const writesBeforeReplay = writes();

  const replay = await journal.receiveOrReplay(operation(), {
    currentExecutionId: CONTEXT.executionId,
    currentSessionId: CONTEXT.sessionId,
    currentRestoreGeneration: CONTEXT.restoreGeneration,
  });
  assert.equal(replay.outcome, "REPLAY");
  if (replay.outcome === "REPLAY") {
    assert.deepEqual(replay.result, {
      status: "SUCCEEDED",
      result: { exitCode: 0 },
      preState: { revision: "before" },
      postState: { revision: "after" },
      notificationStatus: "NOTIFIED",
    });
  }
  assert.equal(readPersisted(), persistedBeforeReplay);
  assert.equal(writes(), writesBeforeReplay);
  assert.deepEqual(
    await journal.replayResult(
      { operationId: operation().operationId, payloadDigest: PAYLOAD_DIGEST },
      CONTEXT,
    ),
    {
      status: "SUCCEEDED",
      result: { exitCode: 0 },
      preState: { revision: "before" },
      postState: { revision: "after" },
      notificationStatus: "NOTIFIED",
    },
  );
});

test("runs a received operation once even when the same receive is concurrent", async () => {
  const { journal } = createMemoryJournal();
  let sideEffects = 0;
  const effect = async () => {
    sideEffects += 1;
    return {
      status: "SUCCEEDED" as const,
      result: { exitCode: 0 },
      postState: { revision: "after" },
      notificationStatus: "NOTIFIED" as const,
    };
  };

  const [first, second] = await Promise.all([
    journal.receiveAndRun(operation(), CONTEXT, effect),
    journal.receiveAndRun(operation(), CONTEXT, effect),
  ]);
  assert.equal(sideEffects, 1);
  assert.equal(
    [first, second].filter((received) => received.outcome === "NEW").length,
    1,
  );
  assert.equal(
    [first, second].every(
      (received) =>
        received.outcome === "NEW" ||
        received.outcome === "DUPLICATE" ||
        received.outcome === "REPLAY",
    ),
    true,
  );

  const replay = await journal.runWithIntent(operation(), effect, CONTEXT);
  assert.equal(replay.status, "SUCCEEDED");
  assert.equal(sideEffects, 1);
});

test("rejects a different payload before changing the durable Journal", async () => {
  const { journal, readPersisted, writes } = createMemoryJournal();
  const first = await journal.receive(operation(), CONTEXT);
  await journal.recordResult(first.record.operationId, {
    status: "FAILED",
    result: { exitCode: 7 },
    postState: { revision: "unchanged" },
    notificationStatus: "NOT_NOTIFIED",
  });
  const persistedBeforeMismatch = readPersisted();
  const writesBeforeMismatch = writes();

  await assert.rejects(
    () => journal.receive(operation({ payloadDigest: OTHER_PAYLOAD_DIGEST }), CONTEXT),
    assertJournalError("OPERATION_JOURNAL_PAYLOAD_MISMATCH"),
  );
  assert.equal(readPersisted(), persistedBeforeMismatch);
  assert.equal(writes(), writesBeforeMismatch);
});

test("does not replay a Result from an old Execution, Session, or restore generation", async () => {
  const { journal } = createMemoryJournal();
  const oldContext = {
    executionId: "execution-old-unit",
    sessionId: "session-old-unit",
    restoreGeneration: 2,
  } as const;
  const first = await journal.receive(
    operation({
      executionId: oldContext.executionId,
      sessionId: oldContext.sessionId,
      restoreGeneration: oldContext.restoreGeneration,
    }),
    oldContext,
  );
  await journal.recordResult(first.record.operationId, {
    status: "SUCCEEDED",
    result: { exitCode: 0 },
    postState: { revision: "old" },
    notificationStatus: "NOTIFIED",
  });

  await assert.rejects(
    () => journal.replayResult({ operationId: first.record.operationId, payloadDigest: PAYLOAD_DIGEST }, {
      executionId: "execution-current-unit",
      sessionId: oldContext.sessionId,
      restoreGeneration: oldContext.restoreGeneration,
    }),
    assertJournalError("OPERATION_JOURNAL_STALE_EXECUTION"),
  );
  await assert.rejects(
    () => journal.replayResult({ operationId: first.record.operationId, payloadDigest: PAYLOAD_DIGEST }, {
      executionId: oldContext.executionId,
      sessionId: "session-current-unit",
      restoreGeneration: oldContext.restoreGeneration,
    }),
    assertJournalError("OPERATION_JOURNAL_STALE_SESSION"),
  );
  await assert.rejects(
    () => journal.replayResult({ operationId: first.record.operationId, payloadDigest: PAYLOAD_DIGEST }, {
      executionId: oldContext.executionId,
      sessionId: oldContext.sessionId,
      restoreGeneration: 3,
    }),
    assertJournalError("OPERATION_JOURNAL_STALE_RESTORE_GENERATION"),
  );
});
