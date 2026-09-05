import assert from "node:assert/strict";
import test from "node:test";

import {
  OperationJournal,
  OperationJournalError,
  type OperationJournalFileSystem,
} from "@/src/local-runner/operation-journal.js";

const FILE_PATH = "operation-journal-faults-unit.json";
const PAYLOAD_DIGEST = `sha256:${"f".repeat(64)}`;

const CONTEXT = {
  executionId: "execution-faults-unit",
  sessionId: "session-faults-unit",
  restoreGeneration: 2,
} as const;

type WriteFault = "disk-error" | "partial-write" | "rename-error";

function operation(overrides: Record<string, unknown> = {}) {
  return {
    operationId: "operation-faults-unit",
    payloadDigest: PAYLOAD_DIGEST,
    taskId: "task-faults-unit",
    executionId: CONTEXT.executionId,
    sessionId: CONTEXT.sessionId,
    restoreGeneration: CONTEXT.restoreGeneration,
    status: "RECEIVED",
    operationKind: "COMMAND",
    intent: { command: "apply", arguments: ["fixture"] },
    preState: { revision: "before" },
    ...overrides,
  };
}

function result(notificationStatus: "NOT_NOTIFIED" | "NOTIFIED" = "NOT_NOTIFIED") {
  return {
    status: "SUCCEEDED" as const,
    result: { exitCode: 0 },
    postState: { revision: "after" },
    notificationStatus,
  };
}

function assertJournalError(code: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof OperationJournalError);
    assert.equal(error.code, code);
    return true;
  };
}

class FaultFileSystem implements OperationJournalFileSystem {
  readonly files = new Map<string, string>();
  fault: WriteFault | null = null;

  async readFile(path: string): Promise<string> {
    const data = this.files.get(path);
    if (data === undefined) {
      throw Object.assign(new Error("missing"), { code: "ENOENT" });
    }
    return data;
  }

  async writeFile(
    path: string,
    data: string,
    options: Readonly<{
      encoding: "utf8";
      flag: "wx";
      mode: number;
    }>,
  ): Promise<void> {
    assert.equal(options.encoding, "utf8");
    assert.equal(options.flag, "wx");
    assert.equal(options.mode, 0o600);

    const fault = this.fault;
    if (fault === "disk-error") {
      this.fault = null;
      throw new Error("simulated disk error");
    }
    if (fault === "partial-write") {
      this.fault = null;
      this.files.set(path, data.slice(0, Math.max(1, Math.floor(data.length / 2))));
      throw new Error("simulated partial write");
    }
    this.files.set(path, data);
  }

  async mkdir(): Promise<void> {}

  async rename(oldPath: string, newPath: string): Promise<void> {
    const fault = this.fault;
    if (fault === "rename-error") {
      this.fault = null;
      throw new Error("simulated rename error");
    }

    const data = this.files.get(oldPath);
    if (data === undefined) {
      throw new Error("temporary file missing");
    }
    this.files.set(newPath, data);
    this.files.delete(oldPath);
  }

  async unlink(path: string): Promise<void> {
    this.files.delete(path);
  }

  temporaryFiles(): readonly string[] {
    return [...this.files.keys()].filter((path) => path !== FILE_PATH);
  }
}

function createJournal(fileSystem: FaultFileSystem): OperationJournal {
  return new OperationJournal({
    filePath: FILE_PATH,
    fileSystem,
    now: () => 1_000,
  });
}

test("disk, partial-write, and rename faults preserve the last complete Intent", async () => {
  for (const fault of ["disk-error", "partial-write", "rename-error"] as const) {
    const fileSystem = new FaultFileSystem();
    const journal = createJournal(fileSystem);
    const received = await journal.receiveOperation(operation(), CONTEXT);
    assert.equal(received.outcome, "NEW");
    const persistedBeforeFault = fileSystem.files.get(FILE_PATH);
    assert.ok(persistedBeforeFault);

    fileSystem.fault = fault;
    await assert.rejects(
      () => journal.recordResult(received.record.operationId, result()),
      assertJournalError("OPERATION_JOURNAL_WRITE_FAILED"),
    );

    assert.equal(fileSystem.files.get(FILE_PATH), persistedBeforeFault);
    assert.deepEqual(fileSystem.temporaryFiles(), []);

    const restarted = createJournal(fileSystem);
    assert.equal(
      (await restarted.get(received.record.operationId))?.status,
      "STARTED",
    );

    let sideEffects = 0;
    const retry = await restarted.receiveAndRun(
      operation(),
      CONTEXT,
      async () => {
        sideEffects += 1;
        return result("NOTIFIED");
      },
    );
    assert.equal(retry.outcome, "DUPLICATE");
    assert.equal(sideEffects, 0);
  }
});

test("a failed Intent write leaves no durable operation and allows one safe receive after restart", async () => {
  const fileSystem = new FaultFileSystem();
  fileSystem.fault = "partial-write";
  const journal = createJournal(fileSystem);

  await assert.rejects(
    () => journal.recordIntent(operation()),
    assertJournalError("OPERATION_JOURNAL_WRITE_FAILED"),
  );
  assert.equal(fileSystem.files.get(FILE_PATH), undefined);
  assert.deepEqual(fileSystem.temporaryFiles(), []);

  const restarted = createJournal(fileSystem);
  let sideEffects = 0;
  const received = await restarted.receiveAndRun(
    operation(),
    CONTEXT,
    async () => {
      sideEffects += 1;
      return result("NOTIFIED");
    },
  );

  assert.equal(received.outcome, "NEW");
  assert.equal(received.record.status, "SUCCEEDED");
  assert.equal(sideEffects, 1);
});

test("UNKNOWN Git results survive restart and never rerun the external operation", async () => {
  const fileSystem = new FaultFileSystem();
  const journal = createJournal(fileSystem);
  let sideEffects = 0;

  await assert.rejects(
    () =>
      journal.receiveAndRun(
        operation({ operationKind: "GIT_EXTERNAL" }),
        CONTEXT,
        async () => {
          sideEffects += 1;
          throw new Error("external completion is unknown");
        },
      ),
    /external completion is unknown/u,
  );
  assert.equal(sideEffects, 1);

  const restarted = createJournal(fileSystem);
  const replay = await restarted.receiveAndRun(
    operation({ operationKind: "GIT_EXTERNAL" }),
    CONTEXT,
    async () => {
      sideEffects += 1;
      return result("NOTIFIED");
    },
  );

  assert.equal(replay.outcome, "REPLAY");
  if (replay.outcome === "REPLAY") {
    assert.equal(replay.result.status, "UNKNOWN");
  }
  assert.equal(sideEffects, 1);
});
