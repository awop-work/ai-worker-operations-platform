import assert from "node:assert/strict";
import test from "node:test";

import {
  OperationJournal,
  OperationJournalError,
} from "@/src/local-runner/operation-journal.js";

const PAYLOAD_DIGEST = `sha256:${"c".repeat(64)}`;

function intent(overrides: Record<string, unknown> = {}) {
  return {
    operationId: "operation-lifecycle-unit",
    payloadDigest: PAYLOAD_DIGEST,
    taskId: "task-lifecycle-unit",
    executionId: "execution-lifecycle-unit",
    sessionId: "session-lifecycle-unit",
    restoreGeneration: 1,
    status: "RECEIVED",
    operationKind: "COMMAND",
    intent: { command: "write", argumentCount: 1 },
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
  const journal = new OperationJournal({
    filePath: "journal-lifecycle-unit.json",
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
  return {
    journal,
    readPersisted: () => persisted,
  };
}

test("persists Intent before invoking a side effect and then stores its Result", async () => {
  const { journal, readPersisted } = createMemoryJournal();
  const sideEffects: string[] = [];

  const completed = await journal.runWithIntent(intent(), async (savedIntent) => {
    sideEffects.push("effect");
    assert.equal(savedIntent.status, "STARTED");
    assert.equal(savedIntent.result, undefined);
    assert.match(readPersisted() ?? "", /"status":"STARTED"/u);
    return {
      status: "SUCCEEDED",
      result: { exitCode: 0 },
      postState: { revision: "after" },
      notificationStatus: "NOTIFIED",
    };
  });

  assert.deepEqual(sideEffects, ["effect"]);
  assert.equal(completed.status, "SUCCEEDED");
  assert.deepEqual(await journal.getResult(completed.operationId), {
    status: "SUCCEEDED",
    result: { exitCode: 0 },
    preState: { revision: "before" },
    postState: { revision: "after" },
    notificationStatus: "NOTIFIED",
  });
});

test("requires an Intent and keeps an UNKNOWN Git result non-successful", async () => {
  const { journal } = createMemoryJournal();

  await assert.rejects(
    () =>
      journal.recordResult("operation-without-intent", {
        status: "SUCCEEDED",
        result: null,
        postState: null,
        notificationStatus: "NOT_NOTIFIED",
      }),
    assertJournalError("OPERATION_JOURNAL_NOT_FOUND"),
  );

  const started = await journal.recordIntent(
    intent({
      operationId: "operation-git-unknown-unit",
      operationKind: "GIT_EXTERNAL",
    }),
  );
  const unknown = await journal.recordResult(started.operationId, {
    status: "UNKNOWN",
    result: { observed: false },
    postState: { repository: "unconfirmed" },
    notificationStatus: "NOTIFIED",
  });

  assert.equal(unknown.status, "UNKNOWN");
  assert.equal((await journal.getResult(started.operationId))?.status, "UNKNOWN");
  await assert.rejects(
    () => journal.update(started.operationId, { status: "SUCCEEDED" }),
    assertJournalError("OPERATION_JOURNAL_RESULT_FINALIZED"),
  );
});

test("records an uncertain effect as UNKNOWN when the effect throws", async () => {
  const { journal } = createMemoryJournal();

  await assert.rejects(
    () =>
      journal.runWithIntent(intent({ operationId: "operation-throwing-unit" }), async () => {
        throw new Error("effect failed after dispatch");
      }),
    /effect failed after dispatch/u,
  );

  assert.equal(
    (await journal.getResult("operation-throwing-unit"))?.status,
    "UNKNOWN",
  );
});
