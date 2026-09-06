import assert from "node:assert/strict";
import test from "node:test";

import {
  CHECKPOINT_SCHEMA_VERSION,
  CheckpointError,
  CheckpointStore,
  checkpointChecksum,
  classifyCheckpointReadError,
  createCheckpoint,
  isCheckpointWaitingCandidate,
  validateCheckpointRecord,
  type CheckpointFileSystem,
} from "@/src/local-runner/checkpoint.js";

const BASE_INPUT = {
  taskId: "task-checkpoint-unit",
  executionId: "execution-checkpoint-unit",
  runnerId: "runner-checkpoint-unit",
  sessionId: "session-checkpoint-unit",
  restoreGeneration: 4,
  internalPhase: "STOPPING",
  taskContract: {
    contractVersion: 1,
    taskKind: "IMPLEMENTATION",
  },
  evidence: [{ kind: "TEST", reference: "unit-result" }],
  gitState: {
    baseCommit: "base-commit",
    branch: "task/checkpoint",
    worktree: "/runner/worktrees/task-checkpoint",
    status: "DIRTY" as const,
  },
  commands: {
    completed: [{ command: "npm test", result: { exitCode: 0 } }],
    pending: [{ command: "npm run build" }],
    unconfirmedExternal: [{ command: "git push", status: "UNKNOWN" }],
  },
  summary: "Lease was lost while the task was running.",
  decisions: { stopReason: "LEASE_LOST" },
  nextAction: "Compare the checkpoint with the current worktree before resuming.",
};

function assertCheckpointError(code: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof CheckpointError);
    assert.equal(error.code, code);
    return true;
  };
}

class MemoryFileSystem implements CheckpointFileSystem {
  readonly files = new Map<string, string>();
  failWrite = false;
  failRename = false;

  async readFile(path: string): Promise<string> {
    const data = this.files.get(path);
    if (data === undefined) throw Object.assign(new Error("missing"), { code: "ENOENT" });
    return data;
  }

  async writeFile(
    path: string,
    data: string,
    options: Readonly<{ encoding: "utf8"; flag: "wx"; mode: number }>,
  ): Promise<void> {
    assert.deepEqual(options, { encoding: "utf8", flag: "wx", mode: 0o600 });
    if (this.failWrite) {
      this.failWrite = false;
      this.files.set(path, data.slice(0, Math.max(1, Math.floor(data.length / 2))));
      throw new Error("simulated partial write");
    }
    this.files.set(path, data);
  }

  async mkdir(): Promise<void> {}

  async rename(oldPath: string, newPath: string): Promise<void> {
    if (this.failRename) {
      this.failRename = false;
      throw new Error("simulated rename failure");
    }
    const data = this.files.get(oldPath);
    if (data === undefined) throw new Error("temporary file missing");
    this.files.set(newPath, data);
    this.files.delete(oldPath);
  }

  async unlink(path: string): Promise<void> {
    this.files.delete(path);
  }

  temporaryFiles(destination: string): readonly string[] {
    return [...this.files.keys()].filter((path) => path !== destination);
  }
}

test("creates a versioned checkpoint containing resume identity and all required state", () => {
  const checkpoint = createCheckpoint(BASE_INPUT, () => 1_000);
  assert.equal(checkpoint.schemaVersion, CHECKPOINT_SCHEMA_VERSION);
  assert.equal(checkpoint.taskId, BASE_INPUT.taskId);
  assert.equal(checkpoint.executionId, BASE_INPUT.executionId);
  assert.equal(checkpoint.runnerId, BASE_INPUT.runnerId);
  assert.equal(checkpoint.gitState.baseCommit, BASE_INPUT.gitState.baseCommit);
  assert.deepEqual(checkpoint.commands.pending, BASE_INPUT.commands.pending);
  assert.equal(checkpoint.savedAt, 1_000);
  assert.match(checkpoint.checksum, /^sha256:[0-9a-f]{64}$/u);
  assert.equal(validateCheckpointRecord(checkpoint).checksum, checkpoint.checksum);
});

test("rejects malformed input and unsafe JSON before a checkpoint is created", () => {
  assert.throws(
    () => createCheckpoint({ ...BASE_INPUT, runnerId: "runner id" }),
    assertCheckpointError("CHECKPOINT_INPUT_INVALID"),
  );
  const cyclic: Record<string, unknown> = {};
  cyclic.self = cyclic;
  assert.throws(
    () => createCheckpoint({ ...BASE_INPUT, decisions: cyclic }),
    assertCheckpointError("CHECKPOINT_INPUT_INVALID"),
  );
  assert.throws(
    () => createCheckpoint({ ...BASE_INPUT, evidence: [undefined] }),
    assertCheckpointError("CHECKPOINT_INPUT_INVALID"),
  );
  assert.throws(
    () => createCheckpoint({
      ...BASE_INPUT,
      commands: {
        ...BASE_INPUT.commands,
        pending: [{ command: "npm run build", commandDigest: "not-a-digest" }],
      },
    }),
    assertCheckpointError("CHECKPOINT_INPUT_INVALID"),
  );
});

test("detects checksum tampering without accepting the checkpoint", () => {
  const checkpoint = createCheckpoint(BASE_INPUT, () => 1_000);
  assert.throws(
    () => validateCheckpointRecord({ ...checkpoint, summary: "tampered" }),
    assertCheckpointError("CHECKPOINT_CHECKSUM_MISMATCH"),
  );
  const error = new CheckpointError("CHECKPOINT_CHECKSUM_MISMATCH");
  assert.equal(isCheckpointWaitingCandidate(error), true);
  assert.deepEqual(classifyCheckpointReadError(error), {
    state: "WAITING",
    reason: "CHECKSUM_MISMATCH",
  });
});

test("uses canonical key ordering for a stable checksum", () => {
  const left = createCheckpoint(
    { ...BASE_INPUT, decisions: { z: 1, a: { b: 2, a: 1 } } },
    () => 1_000,
  );
  const right = createCheckpoint(
    { ...BASE_INPUT, decisions: { a: { a: 1, b: 2 }, z: 1 } },
    () => 1_000,
  );
  assert.equal(left.checksum, right.checksum);
  assert.equal(checkpointChecksum(left), left.checksum);
});

test("stores atomically and reads the last complete checkpoint after a partial write", async () => {
  const destination = "checkpoint-unit.json";
  const fileSystem = new MemoryFileSystem();
  const store = new CheckpointStore({
    filePath: destination,
    fileSystem,
    now: () => 1_000,
  });
  const first = await store.save(BASE_INPUT);
  const persisted = fileSystem.files.get(destination);
  assert.ok(persisted);
  fileSystem.failWrite = true;
  await assert.rejects(
    () => store.save({ ...BASE_INPUT, internalPhase: "FORCED_STOP" }),
    assertCheckpointError("CHECKPOINT_WRITE_FAILED"),
  );
  assert.equal(fileSystem.files.get(destination), persisted);
  assert.deepEqual(fileSystem.temporaryFiles(destination), []);
  assert.equal((await store.read())?.checksum, first.checksum);
});

test("rename failure preserves the primary checkpoint and cleans temporary storage", async () => {
  const destination = "checkpoint-rename-unit.json";
  const fileSystem = new MemoryFileSystem();
  const store = new CheckpointStore({ filePath: destination, fileSystem, now: () => 1_000 });
  const first = await store.save(BASE_INPUT);
  fileSystem.failRename = true;
  await assert.rejects(
    () => store.save({ ...BASE_INPUT, internalPhase: "FORCED_STOP" }),
    assertCheckpointError("CHECKPOINT_WRITE_FAILED"),
  );
  assert.equal((await store.read())?.checksum, first.checksum);
  assert.deepEqual(fileSystem.temporaryFiles(destination), []);
});

test("does not return malformed or checksum-invalid storage as a valid checkpoint", async () => {
  const destination = "checkpoint-invalid-unit.json";
  const fileSystem = new MemoryFileSystem();
  const store = new CheckpointStore({ filePath: destination, fileSystem });
  fileSystem.files.set(destination, "{\"schemaVersion\":1");
  await assert.rejects(
    () => store.read(),
    assertCheckpointError("CHECKPOINT_STORAGE_INVALID"),
  );
  assert.deepEqual(await store.readCandidate(), {
    state: "WAITING",
    reason: "STORAGE_INVALID",
  });
});

test("classifies a persisted checksum mismatch as a WAITING candidate", async () => {
  const destination = "checkpoint-checksum-unit.json";
  const fileSystem = new MemoryFileSystem();
  const store = new CheckpointStore({ filePath: destination, fileSystem });
  const checkpoint = createCheckpoint(BASE_INPUT, () => 1_000);
  fileSystem.files.set(
    destination,
    `${JSON.stringify({ ...checkpoint, checksum: `sha256:${"0".repeat(64)}` })}\n`,
  );
  await assert.rejects(
    () => store.read(),
    assertCheckpointError("CHECKPOINT_CHECKSUM_MISMATCH"),
  );
  assert.deepEqual(await store.readCandidate(), {
    state: "WAITING",
    reason: "CHECKSUM_MISMATCH",
  });
});

test("returns null for an absent checkpoint without manufacturing resume state", async () => {
  const store = new CheckpointStore({
    filePath: "checkpoint-missing-unit.json",
    fileSystem: new MemoryFileSystem(),
  });
  assert.equal(await store.read(), null);
});
