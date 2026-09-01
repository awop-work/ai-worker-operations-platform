import assert from "node:assert/strict";
import type { ChildProcess } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";

import {
  classifyKnownDescendants,
  isProcessAlive,
  isProcessGroupAlive,
  startProcessGroup,
  stopProcessGroup,
  waitForProcessExit,
  waitForProcessGroupExit,
} from "@/src/local-runner/process-group.js";

const macOnly = process.platform !== "darwin" ? "requires macOS process groups" : false;
const READY_TOKEN = "AWOP_PROCESS_GROUP_FIXTURE_READY";
const fixtureSource = `
import { appendFileSync, existsSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";

const marker = process.argv[2];
const mode = process.argv[3];
const cleanupMarker = process.argv[4];
const descendantMarker = marker + "." + mode + "-descendant.marker";

process.on("SIGTERM", () => {
  if (mode === "graceful") {
    process.exit(0);
  }
  if (mode === "detach-on-sigterm") {
    const detached = spawn(
      process.execPath,
      [process.argv[1], descendantMarker, "uncooperative-leaf", cleanupMarker],
      { detached: true, stdio: "ignore" },
    );
    detached.unref();
    process.exit(0);
  }
});

writeFileSync(marker, "parent=" + process.pid + "\\n", "utf8");

if (mode === "grandchild") {
  const grandchild = spawn(process.execPath, [process.argv[1], descendantMarker, "grandchild-leaf"], {
    stdio: "ignore",
  });
  appendFileSync(marker, "grandchild=" + grandchild.pid + "\\n", "utf8");
}

if (mode === "daemon") {
  const daemon = spawn(process.execPath, [process.argv[1], descendantMarker, "daemon-leaf"], {
    detached: true,
    stdio: "ignore",
  });
  daemon.unref();
  appendFileSync(marker, "daemon=" + daemon.pid + "\\n", "utf8");
}

if (mode === "uncooperative") {
  const detached = spawn(
    process.execPath,
    [process.argv[1], descendantMarker, "uncooperative-leaf", cleanupMarker],
    { detached: true, stdio: "ignore" },
  );
  detached.unref();
}

if (mode === "uncooperative-leaf") {
  appendFileSync(marker, "escaped=ready\\n", "utf8");
  const cleanup = setInterval(() => {
    if (!cleanupMarker || !existsSync(cleanupMarker)) return;
    appendFileSync(marker, "escaped=cleaned\\n", "utf8");
    clearInterval(cleanup);
    process.exit(0);
  }, 10);
}

process.stdout.write("${READY_TOKEN}\\n");
setInterval(() => {}, 1000);
`;

let fixtureRoot!: string;
let cleanupMarker!: string;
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

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolveResult) => setTimeout(resolveResult, delayMs));
}

function completeStopCapability() {
  return {
    observeDescendants: () => ({ status: "COMPLETE" as const, pids: [] }),
  };
}

async function waitForMarker(marker: string, key: string, timeoutMs = 2_000): Promise<number> {
  const deadline = Date.now() + timeoutMs;
  const pattern = new RegExp(`^${key}=(\\d+)$`, "m");
  while (Date.now() < deadline) {
    if (existsSync(marker)) {
      const match = readFileSync(marker, "utf8").match(pattern);
      if (match) return Number(match[1]);
    }
    await sleep(10);
  }
  throw new Error("fixture-marker-timeout");
}

async function waitForMarkerLine(
  marker: string,
  line: string,
  timeoutMs = 2_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (existsSync(marker) && readFileSync(marker, "utf8").includes(line)) return;
    await sleep(10);
  }
  throw new Error("fixture-marker-timeout");
}

function launchFixture(
  mode: "grandchild" | "daemon" | "uncooperative" | "detach-on-sigterm",
) {
  const marker = join(fixtureRoot, `${mode}.marker`);
  const fixture = join(fixtureRoot, "process-fixture.mjs");
  const child = startProcessGroup(
    process.execPath,
    [fixture, marker, mode, cleanupMarker],
    { stdio: ["ignore", "pipe", "ignore"] },
  );
  activeGroups.add(child.pid);
  return { child, marker, descendantMarker: `${marker}.${mode}-descendant.marker` };
}

function retainRecordedPids(): void {
  for (const file of readdirSync(fixtureRoot)) {
    if (!file.endsWith(".marker")) continue;
    const content = readFileSync(join(fixtureRoot, file), "utf8");
    for (const match of content.matchAll(/=(\d+)/g)) {
      activeGroups.add(Number(match[1]));
    }
  }
}

beforeEach(() => {
  fixtureRoot = mkdtempSync(join(tmpdir(), "awop-05-08-process-group-"));
  cleanupMarker = join(fixtureRoot, "cleanup.marker");
  writeFileSync(join(fixtureRoot, "process-fixture.mjs"), fixtureSource, "utf8");
  activeGroups.clear();
});

afterEach(async () => {
  writeFileSync(cleanupMarker, "cleanup\n", "utf8");
  await sleep(100);
  retainRecordedPids();
  for (const pid of activeGroups) {
    if (!isProcessGroupAlive(pid)) continue;
    await stopProcessGroup(pid, {
      graceMs: 0,
      forceMs: 1_000,
      stopCapability: completeStopCapability(),
    });
  }
  activeGroups.clear();
  rmSync(fixtureRoot, { recursive: true, force: true });
});

test("AI CLI and Repository command launches each receive a dedicated group", {
  skip: macOnly,
}, async () => {
  const commands = [
    startProcessGroup(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
      stdio: "ignore",
    }),
    startProcessGroup("/bin/sh", ["-c", "trap '' TERM; sleep 1000"], {
      stdio: "ignore",
    }),
  ];
  for (const child of commands) {
    activeGroups.add(child.pid);
    assert.equal(isProcessGroupAlive(child.pid), true);
  }

  for (const child of commands) {
    const stop = await stopProcessGroup(child.pid, {
      graceMs: 50,
      forceMs: 1_000,
      stopCapability: completeStopCapability(),
    });
    assert.equal(stop.status, "SAFE_STOP");
    assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
    activeGroups.delete(child.pid);
  }
});

test("a grandchild remains in the parent process group and is force-stopped", {
  skip: macOnly,
}, async () => {
  const { child, marker } = launchFixture("grandchild");
  await waitForReady(child);
  const parentPid = await waitForMarker(marker, "parent");
  const grandchildPid = await waitForMarker(
    marker,
    "grandchild",
  );

  assert.equal(parentPid, child.pid);
  assert.notEqual(grandchildPid, parentPid);
  assert.equal(isProcessGroupAlive(child.pid), true);
  assert.equal(isProcessAlive(grandchildPid), true);

  const stop = await stopProcessGroup(child.pid, {
    graceMs: 50,
    forceMs: 1_000,
    stopCapability: {
      observeDescendants: () => ({ status: "COMPLETE", pids: [grandchildPid] }),
    },
  });
  assert.deepEqual(stop, {
    status: "SAFE_STOP",
    signal: "SIGKILL",
    reason: "stopped-after-grace",
  });
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(parentPid), false);
  assert.equal(isProcessAlive(grandchildPid), false);
  assert.equal(classifyKnownDescendants([parentPid, grandchildPid]).status, "SAFE_STOP");
  activeGroups.delete(child.pid);
});

test("a detached daemon is rejected as escaped until its own group is stopped", {
  skip: macOnly,
}, async () => {
  const { child, marker } = launchFixture("daemon");
  await waitForReady(child);
  const parentPid = await waitForMarker(marker, "parent");
  const daemonPid = await waitForMarker(marker, "daemon");

  assert.equal(parentPid, child.pid);
  assert.equal(isProcessGroupAlive(child.pid), true);
  assert.equal(isProcessGroupAlive(daemonPid), true);
  assert.notEqual(daemonPid, child.pid);

  const stop = await stopProcessGroup(child.pid, {
    graceMs: 50,
    forceMs: 1_000,
    stopCapability: {
      observeDescendants: () => ({ status: "COMPLETE", pids: [daemonPid] }),
    },
  });
  assert.deepEqual(stop, {
    status: "RELEASE_BLOCKER",
    reason: "known-descendant-survived",
    signal: "SIGKILL",
  });
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(parentPid), false);
  assert.equal(isProcessAlive(daemonPid), true);
  assert.equal(classifyKnownDescendants([daemonPid]).status, "RELEASE_BLOCKER");

  const daemonStop = await stopProcessGroup(daemonPid, {
    graceMs: 50,
    forceMs: 1_000,
    stopCapability: completeStopCapability(),
  });
  assert.deepEqual(daemonStop, {
    status: "SAFE_STOP",
    signal: "SIGKILL",
    reason: "stopped-after-grace",
  });
  assert.equal(await waitForProcessGroupExit(daemonPid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(daemonPid), false);
  assert.equal(classifyKnownDescendants([daemonPid]).status, "SAFE_STOP");
  activeGroups.delete(child.pid);
  activeGroups.delete(daemonPid);
});

test("a PID-marker-free detached descendant is not treated as a safe stop", {
  skip: macOnly,
}, async () => {
  const { child, marker, descendantMarker } = launchFixture("uncooperative");
  await waitForReady(child);
  await waitForMarkerLine(descendantMarker, "escaped=ready");

  const stop = await stopProcessGroup(child.pid, {
    graceMs: 50,
    forceMs: 1_000,
    descendantObservation: { status: "COMPLETE", pids: [] },
  });
  assert.deepEqual(stop, {
    status: "RELEASE_BLOCKER",
    reason: "descendant-observation-unavailable",
    signal: "SIGKILL",
  });
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(child.pid), false);
  assert.equal(/=(\\d+)/u.test(readFileSync(descendantMarker, "utf8")), false);

  writeFileSync(cleanupMarker, "cleanup\n", "utf8");
  await waitForMarkerLine(descendantMarker, "escaped=cleaned");
  assert.equal(readFileSync(marker, "utf8").includes("parent="), true);
  activeGroups.delete(child.pid);
});

test("a detached descendant created during SIGTERM cannot be made safe without re-observation", {
  skip: macOnly,
}, async () => {
  const { child, marker, descendantMarker } = launchFixture("detach-on-sigterm");
  await waitForReady(child);

  const phases: string[] = [];
  const stop = await stopProcessGroup(child.pid, {
    graceMs: 50,
    forceMs: 1_000,
    descendantObservation: { status: "COMPLETE", pids: [] },
    stopCapability: {
      observeDescendants: async (phase) => {
        phases.push(phase);
        await waitForMarkerLine(descendantMarker, "escaped=ready");
        return { status: "UNAVAILABLE" as const };
      },
    },
  });
  assert.deepEqual(stop, {
    status: "RELEASE_BLOCKER",
    reason: "descendant-observation-unavailable",
    signal: "SIGTERM",
  });
  assert.deepEqual(phases, ["after-sigterm"]);
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(child.pid), false);
  assert.equal(/=(\\d+)/u.test(readFileSync(descendantMarker, "utf8")), false);

  writeFileSync(cleanupMarker, "cleanup\n", "utf8");
  await waitForMarkerLine(descendantMarker, "escaped=cleaned");
  assert.equal(readFileSync(marker, "utf8").includes("parent="), true);
  activeGroups.delete(child.pid);
});
