import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import type { ChildProcess } from "node:child_process";

import {
  classifyKnownDescendants,
  isProcessGroupAlive,
  runSimpleProcessGroupSpike,
  signalProcessGroup,
  startProcessGroup,
  stopProcessGroup,
  waitForProcessExit,
  waitForProcessGroupExit,
} from "../../scripts/spikes/awop-05-01-process-control/index.js";

const activeGroups = new Set<number>();
const SYNTHETIC_READY_TOKEN = "AWOP_TEST_READY";

function waitForSyntheticReady(child: ChildProcess, timeoutMs = 2_000): Promise<void> {
  const stdout = child.stdout;
  if (!stdout) return Promise.reject(new Error("fixture-ready-channel-unavailable"));
  if (child.exitCode !== null || child.signalCode !== null) {
    return Promise.reject(new Error("fixture-early-exit"));
  }

  stdout.setEncoding("utf8");
  return new Promise<void>((resolveResult, rejectResult) => {
    let settled = false;
    let output = "";
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      stdout.removeListener("data", onData);
      stdout.removeListener("error", onStdoutError);
      child.removeListener("error", onError);
      child.removeListener("exit", onExit);
      if (error) rejectResult(error);
      else resolveResult();
    };
    const onData = (chunk: Buffer | string) => {
      output += chunk.toString();
      if (output.includes(SYNTHETIC_READY_TOKEN)) finish();
    };
    const onError = () => finish(new Error("fixture-child-error"));
    const onStdoutError = () => finish(new Error("fixture-ready-channel-error"));
    const onExit = () => finish(new Error("fixture-early-exit"));

    stdout.on("data", onData);
    stdout.once("error", onStdoutError);
    child.once("error", onError);
    child.once("exit", onExit);
    const timer = setTimeout(() => finish(new Error("fixture-ready-timeout")), timeoutMs);
  });
}

function launchSyntheticProcess(signalBehavior: "graceful" | "ignore") {
  const signalHandler = signalBehavior === "graceful"
    ? "process.on('SIGTERM', () => process.exit(0));"
    : "process.on('SIGTERM', () => {});";
  const child = startProcessGroup(
    process.execPath,
    [
      "-e",
      `${signalHandler} process.stdout.write('${SYNTHETIC_READY_TOKEN}\\n'); setInterval(() => {}, 1000)`,
    ],
    { stdio: ["ignore", "pipe", "ignore"] },
  );
  activeGroups.add(child.pid);
  return child;
}

afterEach(async () => {
  for (const pid of activeGroups) {
    if (isProcessGroupAlive(pid)) {
      await stopProcessGroup(pid, { graceMs: 0, forceMs: 1_000 });
    }
  }
  activeGroups.clear();
});

test("process-group input validation rejects empty commands and non-string arguments", () => {
  assert.throws(() => startProcessGroup(""), {
    name: "TypeError",
    message: "command-required",
  });
  assert.throws(() => startProcessGroup(process.execPath, ["-e", 42]), {
    name: "TypeError",
    message: "string-arguments-required",
  });
});

test("unsupported signals and the current process are rejected before signaling", () => {
  assert.throws(() => signalProcessGroup(1, "SIGINT"), {
    name: "TypeError",
    message: "unsupported-process-group-signal",
  });
  assert.throws(() => signalProcessGroup(process.pid, "SIGTERM"), {
    name: "Error",
    message: "refuse-current-process",
  });
});

test("invalid grace, force, and polling windows reject without starting a process", async () => {
  await assert.rejects(stopProcessGroup(1, { graceMs: -1 }), {
    name: "TypeError",
    message: "invalid-process-group-stop-window",
  });
  await assert.rejects(stopProcessGroup(1, { forceMs: Number.NaN }), {
    name: "TypeError",
    message: "invalid-process-group-stop-window",
  });
  await assert.rejects(waitForProcessGroupExit(1, { timeoutMs: -1 }), {
    name: "TypeError",
    message: "invalid-process-group-wait-window",
  });
  await assert.rejects(waitForProcessGroupExit(1, { intervalMs: 0 }), {
    name: "TypeError",
    message: "invalid-process-group-wait-window",
  });
  assert.throws(() => waitForProcessExit({ exitCode: null, signalCode: null }, -1), {
    name: "TypeError",
    message: "invalid-process-wait-window",
  });
});

test("a process that honors SIGTERM stops inside the grace window", async () => {
  const child = launchSyntheticProcess("graceful");
  await waitForSyntheticReady(child);
  const result = await stopProcessGroup(child.pid, { graceMs: 500, forceMs: 500 });

  assert.deepEqual(result, {
    status: "SAFE_STOP",
    signal: "SIGTERM",
    reason: "stopped-within-grace",
  });
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  activeGroups.delete(child.pid);
});

test("a SIGTERM-ignoring process uses the force window and SIGKILL", async () => {
  const child = launchSyntheticProcess("ignore");
  await waitForSyntheticReady(child);
  const result = await stopProcessGroup(child.pid, { graceMs: 20, forceMs: 1_000 });

  assert.deepEqual(result, {
    status: "SAFE_STOP",
    signal: "SIGKILL",
    reason: "stopped-after-grace",
  });
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  activeGroups.delete(child.pid);
});

test("a stopped group is idempotently classified as safe, while a known survivor is a release blocker", async () => {
  const child = launchSyntheticProcess("graceful");
  await waitForSyntheticReady(child);
  const firstStop = await stopProcessGroup(child.pid, { graceMs: 500, forceMs: 500 });
  assert.equal(firstStop.status, "SAFE_STOP");
  assert.equal(await waitForProcessExit(child), true);

  const secondStop = await stopProcessGroup(child.pid, { graceMs: 0, forceMs: 500 });
  assert.deepEqual(secondStop, {
    status: "SAFE_STOP",
    signal: null,
    reason: "group-not-running",
  });
  assert.deepEqual(classifyKnownDescendants([]), {
    status: "SAFE_STOP",
    knownDescendantCount: 0,
    remainingCount: 0,
  });
  assert.equal(classifyKnownDescendants([process.pid]).status, "RELEASE_BLOCKER");
  activeGroups.delete(child.pid);
});

test(
  "non-macOS environments are reported as unsupported instead of being treated as a pass",
  { skip: process.platform === "darwin" ? "macOS is the supported spike platform" : false },
  async () => {
    const result = await runSimpleProcessGroupSpike();
    assert.deepEqual(result, {
      status: "RELEASE_BLOCKER",
      platform: process.platform,
      reason: "macos-required",
    });
  },
);
