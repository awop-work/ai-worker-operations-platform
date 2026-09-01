import assert from "node:assert/strict";
import type { ChildProcess } from "node:child_process";
import { afterEach, test } from "node:test";

import {
  classifyKnownDescendants,
  isProcessAlive,
  isProcessGroupAlive,
  signalProcessGroup,
  startProcessGroup,
  stopProcessGroup,
  waitForProcessExit,
  waitForProcessGroupExit,
} from "@/src/local-runner/process-group.js";

const posixOnly = process.platform === "win32" ? "requires POSIX process groups" : false;
const READY_TOKEN = "AWOP_PROCESS_GROUP_TEST_READY";
const activeGroups = new Set<number>();

function waitForReady(child: ChildProcess, timeoutMs = 2_000): Promise<void> {
  const stdout = child.stdout;
  if (!stdout) return Promise.reject(new Error("ready-channel-unavailable"));
  if (child.exitCode !== null || child.signalCode !== null) {
    return Promise.reject(new Error("process-exited-before-ready"));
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
      if (output.includes(READY_TOKEN)) finish();
    };
    const onError = () => finish(new Error("process-error"));
    const onStdoutError = () => finish(new Error("ready-channel-error"));
    const onExit = () => finish(new Error("process-exited-before-ready"));

    stdout.on("data", onData);
    stdout.once("error", onStdoutError);
    child.once("error", onError);
    child.once("exit", onExit);
    const timer = setTimeout(() => finish(new Error("ready-timeout")), timeoutMs);
  });
}

function launchProcess(signalBehavior: "graceful" | "ignore") {
  const signalHandler = signalBehavior === "graceful"
    ? "process.on('SIGTERM', () => process.exit(0));"
    : "process.on('SIGTERM', () => {});";
  const child = startProcessGroup(
    process.execPath,
    [
      "-e",
      `${signalHandler} process.stdout.write('${READY_TOKEN}\\n'); setInterval(() => {}, 1000)`,
    ],
    { stdio: ["ignore", "pipe", "ignore"] },
  );
  activeGroups.add(child.pid);
  return child;
}

afterEach(async () => {
  for (const pid of activeGroups) {
    if (!isProcessGroupAlive(pid)) continue;
    await stopProcessGroup(pid, {
      graceMs: 0,
      forceMs: 1_000,
      stopCapability: {
        observeDescendants: () => ({ status: "COMPLETE", pids: [] }),
      },
    });
  }
  activeGroups.clear();
});

test("process-group start validates commands, arguments, and options", () => {
  assert.throws(() => startProcessGroup(""), {
    name: "TypeError",
    message: "command-required",
  });
  assert.throws(() => startProcessGroup(process.execPath, ["-e", 42]), {
    name: "TypeError",
    message: "string-arguments-required",
  });
  assert.throws(() => startProcessGroup(process.execPath, ["-e", "bad\u0000argument"]), {
    name: "TypeError",
    message: "argument-invalid",
  });
  assert.throws(() => startProcessGroup(process.execPath, [], null as never), {
    name: "TypeError",
    message: "options-object-required",
  });
  assert.throws(
    () => startProcessGroup(process.execPath, [], { env: {} } as never),
    {
      name: "TypeError",
      message: "process-group-isolation-controls-immutable",
    },
  );
  assert.throws(
    () => startProcessGroup(process.execPath, [], { cwd: "/tmp" } as never),
    {
      name: "TypeError",
      message: "process-group-isolation-controls-immutable",
    },
  );
});

test("only group signals are accepted and the current process is protected", () => {
  assert.throws(() => signalProcessGroup(1, "SIGINT"), {
    name: "TypeError",
    message: "unsupported-process-group-signal",
  });
  assert.throws(() => signalProcessGroup(process.pid, "SIGTERM"), {
    name: "Error",
    message: "refuse-current-process",
  });
});

test("stop and wait windows reject invalid values before touching a process", async () => {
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

test("an omitted descendant observation is a release blocker after group exit", {
  skip: posixOnly,
}, async () => {
  const child = launchProcess("graceful");
  await waitForReady(child);

  const stop = await stopProcessGroup(child.pid, {
    graceMs: 500,
    forceMs: 500,
    descendantObservation: { status: "COMPLETE", pids: [] },
  });
  assert.deepEqual(stop, {
    status: "RELEASE_BLOCKER",
    reason: "descendant-observation-unavailable",
    signal: "SIGTERM",
  });
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  activeGroups.delete(child.pid);
});

test("an incomplete descendant observation is a release blocker after group exit", {
  skip: posixOnly,
}, async () => {
  const child = launchProcess("graceful");
  await waitForReady(child);

  const stop = await stopProcessGroup(child.pid, {
    graceMs: 500,
    forceMs: 500,
    descendantObservation: { status: "INCOMPLETE", pids: [] },
  });
  assert.deepEqual(stop, {
    status: "RELEASE_BLOCKER",
    reason: "descendant-observation-incomplete",
    signal: "SIGTERM",
  });
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  activeGroups.delete(child.pid);
});

test("a SIGTERM-aware command stops as a complete group during the grace window", {
  skip: posixOnly,
}, async () => {
  const child = launchProcess("graceful");
  await waitForReady(child);
  assert.equal(isProcessGroupAlive(child.pid), true);

  const phases: string[] = [];
  const stop = await stopProcessGroup(child.pid, {
    graceMs: 500,
    forceMs: 500,
    stopCapability: {
      observeDescendants: (phase) => {
        phases.push(phase);
        return { status: "COMPLETE", pids: [] };
      },
    },
  });
  assert.deepEqual(stop, {
    status: "SAFE_STOP",
    signal: "SIGTERM",
    reason: "stopped-within-grace",
  });
  assert.deepEqual(phases, ["after-sigterm"]);
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(child.pid), false);
  activeGroups.delete(child.pid);
});

test("a SIGTERM-ignoring command requires group-wide SIGKILL", {
  skip: posixOnly,
}, async () => {
  const child = launchProcess("ignore");
  await waitForReady(child);
  assert.equal(isProcessGroupAlive(child.pid), true);

  const phases: string[] = [];
  const stop = await stopProcessGroup(child.pid, {
    graceMs: 20,
    forceMs: 1_000,
    stopCapability: {
      observeDescendants: (phase) => {
        phases.push(phase);
        return { status: "COMPLETE", pids: [] };
      },
    },
  });
  assert.deepEqual(stop, {
    status: "SAFE_STOP",
    signal: "SIGKILL",
    reason: "stopped-after-grace",
  });
  assert.deepEqual(phases, ["after-sigterm", "after-sigkill"]);
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(child.pid), false);
  activeGroups.delete(child.pid);
});

test("known descendants remain a release blocker while alive", {
  skip: posixOnly,
}, async () => {
  const child = launchProcess("graceful");
  await waitForReady(child);
  const verdict = classifyKnownDescendants([process.pid, process.pid]);
  assert.deepEqual(verdict, {
    status: "RELEASE_BLOCKER",
    knownDescendantCount: 1,
    remainingCount: 1,
  });

  const stop = await stopProcessGroup(child.pid, {
    graceMs: 500,
    forceMs: 500,
    stopCapability: {
      observeDescendants: () => ({ status: "COMPLETE", pids: [process.pid] }),
    },
  });
  assert.deepEqual(stop, {
    status: "RELEASE_BLOCKER",
    reason: "known-descendant-survived",
    signal: "SIGTERM",
  });
  assert.equal(await waitForProcessExit(child), true);
  activeGroups.delete(child.pid);
});

test("a descendant found by the final re-observation remains a release blocker", {
  skip: posixOnly,
}, async () => {
  const child = launchProcess("ignore");
  await waitForReady(child);
  const phases: string[] = [];

  const stop = await stopProcessGroup(child.pid, {
    graceMs: 20,
    forceMs: 1_000,
    stopCapability: {
      observeDescendants: (phase) => {
        phases.push(phase);
        return {
          status: "COMPLETE",
          pids: phase === "after-sigkill" ? [process.pid] : [],
        };
      },
    },
  });
  assert.deepEqual(stop, {
    status: "RELEASE_BLOCKER",
    reason: "known-descendant-survived",
    signal: "SIGKILL",
  });
  assert.deepEqual(phases, ["after-sigterm", "after-sigkill"]);
  assert.equal(await waitForProcessExit(child), true);
  activeGroups.delete(child.pid);
});

test("observation provider exceptions block both stop stages", {
  skip: posixOnly,
}, async () => {
  const child = launchProcess("ignore");
  await waitForReady(child);
  const phases: string[] = [];

  const stop = await stopProcessGroup(child.pid, {
    graceMs: 20,
    forceMs: 1_000,
    stopCapability: {
      observeDescendants: (phase) => {
        phases.push(phase);
        throw new Error("synthetic-observation-failure");
      },
    },
  });
  assert.deepEqual(stop, {
    status: "RELEASE_BLOCKER",
    reason: "descendant-observation-failed",
    signal: "SIGKILL",
  });
  assert.deepEqual(phases, ["after-sigterm", "after-sigkill"]);
  assert.equal(await waitForProcessExit(child), true);
  activeGroups.delete(child.pid);
});
