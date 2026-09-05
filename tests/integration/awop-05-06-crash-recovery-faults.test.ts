import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { OperationJournal } from "@/src/local-runner/operation-journal.js";

const CRASH_EXIT_CODE = 90;
const PAYLOAD_DIGEST = `sha256:${"0".repeat(64)}`;
const CONTEXT = {
  executionId: "execution-faults-integration",
  sessionId: "session-faults-integration",
  restoreGeneration: 4,
} as const;

function operation() {
  return {
    operationId: "operation-faults-integration",
    payloadDigest: PAYLOAD_DIGEST,
    taskId: "task-faults-integration",
    executionId: CONTEXT.executionId,
    sessionId: CONTEXT.sessionId,
    restoreGeneration: CONTEXT.restoreGeneration,
    status: "RECEIVED",
    operationKind: "TEST",
    intent: { command: "run", arguments: ["fixture"] },
    preState: { revision: "before" },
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

const CRASH_CHILD_SOURCE = `
import { appendFileSync } from "node:fs";
import { promises as fileSystem } from "node:fs";
import operationJournalModule from "./src/local-runner/operation-journal.js";

const { OperationJournal } = operationJournalModule;

const filePath = process.env.AWOP_JOURNAL_PATH;
const markerPath = process.env.AWOP_MARKER_PATH;
const scenario = process.env.AWOP_CRASH_SCENARIO;
if (typeof filePath !== "string" || typeof markerPath !== "string" || typeof scenario !== "string") {
  process.exit(91);
}

const context = {
  executionId: "execution-faults-integration",
  sessionId: "session-faults-integration",
  restoreGeneration: 4,
};
const operation = {
  operationId: "operation-faults-integration",
  payloadDigest: \`sha256:\${"0".repeat(64)}\`,
  taskId: "task-faults-integration",
  executionId: context.executionId,
  sessionId: context.sessionId,
  restoreGeneration: context.restoreGeneration,
  status: "RECEIVED",
  operationKind: "TEST",
  intent: { command: "run", arguments: ["fixture"] },
  preState: { revision: "before" },
};
const contextForReceive = context;
const savedResult = {
  status: "SUCCEEDED",
  result: { exitCode: 0 },
  postState: { revision: "after" },
  notificationStatus: "NOT_NOTIFIED",
};
const journal = new OperationJournal({ filePath });

if (scenario === "before-intent-rename") {
  const crashAfterTemporaryWrite = {
    readFile: (path) => fileSystem.readFile(path, { encoding: "utf8" }),
    writeFile: async (path, data, options) => {
      await fileSystem.writeFile(path, data, {
        encoding: options.encoding,
        flag: options.flag,
        mode: options.mode,
      });
      process.exit(90);
    },
    mkdir: (path, options) => fileSystem.mkdir(path, options),
    rename: (oldPath, newPath) => fileSystem.rename(oldPath, newPath),
    unlink: (path) => fileSystem.unlink(path),
  };
  await new OperationJournal({ filePath, fileSystem: crashAfterTemporaryWrite }).recordIntent(operation);
}

if (scenario === "after-intent-before-effect") {
  await journal.recordIntent(operation);
  process.exit(90);
}

if (scenario === "after-effect-before-result") {
  await journal.receiveAndRun(operation, contextForReceive, () => {
    appendFileSync(markerPath, "effect\\n", { encoding: "utf8" });
    process.exit(90);
    return savedResult;
  });
}

if (scenario === "after-result-before-notification") {
  const received = await journal.receiveOperation(operation, contextForReceive);
  if (received.outcome !== "NEW") process.exit(92);
  appendFileSync(markerPath, "effect\\n", { encoding: "utf8" });
  await journal.recordResult(received.record.operationId, savedResult);
  process.exit(90);
}

if (scenario === "after-notification-before-result") {
  const received = await journal.receiveOperation(operation, contextForReceive);
  if (received.outcome !== "NEW") process.exit(92);
  appendFileSync(markerPath, "notification\\n", { encoding: "utf8" });
  process.exit(90);
}
`;

function runCrashChild(
  journalPath: string,
  markerPath: string,
  scenario:
    | "before-intent-rename"
    | "after-intent-before-effect"
    | "after-effect-before-result"
    | "after-result-before-notification"
    | "after-notification-before-result",
): void {
  const child = spawnSync(
    process.execPath,
    [
      "--import",
      "./node_modules/jiti/lib/jiti-register.mjs",
      "--eval",
      CRASH_CHILD_SOURCE,
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        AWOP_JOURNAL_PATH: journalPath,
        AWOP_MARKER_PATH: markerPath,
        AWOP_CRASH_SCENARIO: scenario,
      },
      stdio: "ignore",
      timeout: 30_000,
    },
  );
  assert.equal(child.status, CRASH_EXIT_CODE);
}

async function markerLines(path: string): Promise<readonly string[]> {
  try {
    const content = await readFile(path, "utf8");
    return content.trim().split("\\n").filter(Boolean);
  } catch {
    return [];
  }
}

test("crash before Intent rename leaves no primary record and permits one receive after restart", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-journal-crash-before-intent-"));
  const journalPath = join(root, "state", "operation-journal.json");
  const markerPath = join(root, "marker.txt");

  try {
    runCrashChild(journalPath, markerPath, "before-intent-rename");
    await assert.rejects(() => access(journalPath));

    const restarted = new OperationJournal({ filePath: journalPath, now: () => 2_000 });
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
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("crashes after Intent or effect keep restart classification from rerunning the side effect", async () => {
  for (const scenario of ["after-intent-before-effect", "after-effect-before-result"] as const) {
    const root = await mkdtemp(join(tmpdir(), `awop-journal-${scenario}-`));
    const journalPath = join(root, "state", "operation-journal.json");
    const markerPath = join(root, "marker.txt");

    try {
      runCrashChild(journalPath, markerPath, scenario);
      const restarted = new OperationJournal({ filePath: journalPath, now: () => 2_000 });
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
      assert.deepEqual(
        await markerLines(markerPath),
        scenario === "after-effect-before-result" ? ["effect"] : [],
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
});

test("crashes on both sides of notification preserve Result replay or a non-replayable unknown", async () => {
  const beforeNotificationRoot = await mkdtemp(
    join(tmpdir(), "awop-journal-result-before-notification-"),
  );
  const beforeNotificationJournalPath = join(
    beforeNotificationRoot,
    "state",
    "operation-journal.json",
  );
  const beforeNotificationMarkerPath = join(beforeNotificationRoot, "marker.txt");

  try {
    runCrashChild(
      beforeNotificationJournalPath,
      beforeNotificationMarkerPath,
      "after-result-before-notification",
    );
    const restarted = new OperationJournal({
      filePath: beforeNotificationJournalPath,
      now: () => 2_000,
    });
    let sideEffects = 0;
    const replay = await restarted.receiveAndRun(
      operation(),
      CONTEXT,
      async () => {
        sideEffects += 1;
        return result("NOTIFIED");
      },
    );

    assert.equal(replay.outcome, "REPLAY");
    if (replay.outcome === "REPLAY") {
      assert.equal(replay.result.notificationStatus, "NOT_NOTIFIED");
    }
    assert.equal(sideEffects, 0);
    assert.deepEqual(await markerLines(beforeNotificationMarkerPath), ["effect"]);
  } finally {
    await rm(beforeNotificationRoot, { recursive: true, force: true });
  }

  const afterNotificationRoot = await mkdtemp(
    join(tmpdir(), "awop-journal-notification-before-result-"),
  );
  const afterNotificationJournalPath = join(
    afterNotificationRoot,
    "state",
    "operation-journal.json",
  );
  const afterNotificationMarkerPath = join(afterNotificationRoot, "marker.txt");

  try {
    runCrashChild(
      afterNotificationJournalPath,
      afterNotificationMarkerPath,
      "after-notification-before-result",
    );
    const restarted = new OperationJournal({
      filePath: afterNotificationJournalPath,
      now: () => 2_000,
    });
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
    assert.equal(await restarted.getResult(operation().operationId), null);
    assert.deepEqual(await markerLines(afterNotificationMarkerPath), ["notification"]);
  } finally {
    await rm(afterNotificationRoot, { recursive: true, force: true });
  }
});
