import assert from "node:assert/strict";
import test from "node:test";

import {
  buildWezTermMessageInputs,
  classifyWezTermSessionState,
  execWezTerm,
  isManagedSessionPane,
  resolveWezTermCliTimeoutMs,
  retrySuccessfulSend,
  type SessionMetadata,
} from "../../scripts/agents/launcher.js";

const metadata: SessionMetadata = {
  version: 5,
  transport: "wezterm",
  panes: {
    coordinator: "10",
    "worker-1": "11",
    "worker-2": "12",
    "worker-3": "13",
  },
};

test("WezTerm inspection failure is UNAVAILABLE instead of a false STOPPED state", () => {
  assert.equal(classifyWezTermSessionState(metadata, null), "unavailable");
});

test("WezTerm session state distinguishes running, partial, and stopped panes", () => {
  assert.equal(
    classifyWezTermSessionState(
      metadata,
      new Set(["10", "11", "12", "13"]),
    ),
    "running",
  );
  assert.equal(
    classifyWezTermSessionState(metadata, new Set(["10", "11"])),
    "partial",
  );
  assert.equal(
    classifyWezTermSessionState(metadata, new Set()),
    "stopped",
  );
});

test("managed panes are detected before destructive stop or replacement", () => {
  assert.equal(isManagedSessionPane(metadata, "10"), true);
  assert.equal(isManagedSessionPane(metadata, "13"), true);
  assert.equal(isManagedSessionPane(metadata, "999"), false);
  assert.equal(isManagedSessionPane(metadata, undefined), false);
});

test("agent messages send body and submit as separate terminal inputs", () => {
  assert.deepEqual(buildWezTermMessageInputs("initial coordinator prompt"), [
    "initial coordinator prompt",
    "\r",
  ]);
});

test("coordinator prompt delivery retries transient failures and stops after success", () => {
  let sends = 0;
  const sleeps: number[] = [];
  const delivered = retrySuccessfulSend(
    () => {
      sends += 1;
      return sends === 3;
    },
    4,
    25,
    (ms) => sleeps.push(ms),
  );

  assert.equal(delivered, true);
  assert.equal(sends, 3);
  assert.deepEqual(sleeps, [25, 25]);
});

test("coordinator prompt delivery reports failure after bounded retries", () => {
  let sends = 0;
  const delivered = retrySuccessfulSend(
    () => {
      sends += 1;
      return false;
    },
    3,
    0,
    () => assert.fail("sleep should not be called when retry delay is zero"),
  );

  assert.equal(delivered, false);
  assert.equal(sends, 3);
});

test("WezTerm CLI timeout is bounded and rejects unsafe configuration", () => {
  assert.equal(resolveWezTermCliTimeoutMs(undefined), 2_000);
  assert.equal(resolveWezTermCliTimeoutMs("invalid"), 2_000);
  assert.equal(resolveWezTermCliTimeoutMs(0), 2_000);
  assert.equal(resolveWezTermCliTimeoutMs(20), 100);
  assert.equal(resolveWezTermCliTimeoutMs(500), 500);
  assert.equal(resolveWezTermCliTimeoutMs(50_000), 10_000);
});

test("WezTerm command execution terminates a hung child at the configured timeout", () => {
  const result = execWezTerm(
    process.execPath,
    ["-e", "setTimeout(() => {}, 5000)"],
    { allowFailure: true, timeoutMs: 100 },
  );
  assert.equal((result.error as NodeJS.ErrnoException | undefined)?.code, "ETIMEDOUT");
});
