import assert from "node:assert/strict";
import type { ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";

import {
  classifyKnownDescendants,
  isProcessAlive,
  isProcessGroupAlive,
  runSimpleProcessGroupSpike,
  startProcessGroup,
  stopProcessGroup,
  waitForProcessExit,
  waitForProcessGroupExit,
} from "../../../scripts/spikes/awop-05-01-process-control/index.js";

const macOnly = process.platform !== "darwin" ? "requires macOS process groups" : false;
const FIXTURE_READY_TOKEN = "AWOP_PROCESS_FIXTURE_READY";
const fixtureSource = `
import { appendFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";

const marker = process.argv[2];
const mode = process.argv[3];
const descendantMarker = \`\${marker}.\${mode}-child.marker\`;

process.on("SIGTERM", () => {
  if (mode === "graceful") process.exit(0);
});
writeFileSync(marker, \`parent=\${process.pid}\\n\`, "utf8");

if (mode === "grandchild") {
  const grandchild = spawn(process.execPath, [process.argv[1], descendantMarker, "leaf"], { stdio: "ignore" });
  appendFileSync(marker, \`grandchild=\${grandchild.pid}\\n\`, "utf8");
}

if (mode === "daemon") {
  const daemon = spawn(process.execPath, [process.argv[1], descendantMarker, "daemon-leaf"], {
    detached: true,
    stdio: "ignore",
  });
  daemon.unref();
  appendFileSync(marker, \`daemon=\${daemon.pid}\\n\`, "utf8");
}

process.stdout.write("${FIXTURE_READY_TOKEN}\\n");
setInterval(() => {}, 1_000);
`;

let fixtureRoot!: string;
let launchedGroups: Set<number> = new Set();

function waitForFixtureReady(child: ChildProcess, timeoutMs = 2_000): Promise<void> {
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
      if (output.includes(FIXTURE_READY_TOKEN)) finish();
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

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolveResult) => setTimeout(resolveResult, delayMs));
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

function launchFixture(mode: string) {
  const marker = join(fixtureRoot, `${mode}.marker`);
  const fixture = join(fixtureRoot, "process-fixture.mjs");
  const child = startProcessGroup(process.execPath, [fixture, marker, mode], {
    stdio: ["ignore", "pipe", "ignore"],
  });
  launchedGroups.add(child.pid);
  return { child, marker };
}

async function stopAndForget(pid: number): Promise<void> {
  if (!pid || !isProcessGroupAlive(pid)) return;
  await stopProcessGroup(pid, { graceMs: 50, forceMs: 1_000 });
  launchedGroups.delete(pid);
}

function retainFixturePids() {
  for (const file of readdirSync(fixtureRoot)) {
    if (!file.endsWith(".marker")) continue;
    const content = readFileSync(join(fixtureRoot, file), "utf8");
    for (const match of content.matchAll(/=(\d+)/g)) {
      launchedGroups.add(Number(match[1]));
    }
  }
}

beforeEach(() => {
  fixtureRoot = mkdtempSync(join(tmpdir(), "awop-05-01-process-control-"));
  writeFileSync(join(fixtureRoot, "process-fixture.mjs"), fixtureSource, "utf8");
  launchedGroups = new Set();
});

afterEach(async () => {
  retainFixturePids();
  for (const pid of launchedGroups) {
    await stopAndForget(pid);
  }
  rmSync(fixtureRoot, { recursive: true, force: true });
});

test("the minimal command probe starts a dedicated process group", { skip: macOnly }, async () => {
  const result = await runSimpleProcessGroupSpike();
  assert.equal(result.status, "PASS");
  assert.equal(result.platform, "darwin");
  assert.equal(result.dedicatedGroup, true);
  assert.equal(result.stopStatus, "SAFE_STOP");
  assert.equal(result.stopSignal, "SIGKILL");
  assert.equal(result.groupAliveAfterStop, false);
});

test("SIGTERM-ignoring child is force-stopped as a whole process group", { skip: macOnly }, async () => {
  const { child, marker } = launchFixture("ignore");
  await waitForFixtureReady(child);
  const parentPid = await waitForMarker(marker, "parent");

  assert.equal(parentPid, child.pid);
  assert.equal(isProcessGroupAlive(child.pid), true);

  const stop = await stopProcessGroup(child.pid, { graceMs: 80, forceMs: 1_000 });
  assert.deepEqual(stop, { status: "SAFE_STOP", signal: "SIGKILL", reason: "stopped-after-grace" });
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(parentPid), false);
  assert.equal(classifyKnownDescendants([parentPid]).status, "SAFE_STOP");
  launchedGroups.delete(child.pid);
});

test("SIGTERM-ignoring grandchild is included in the forced process-group stop", { skip: macOnly }, async () => {
  const { child, marker } = launchFixture("grandchild");
  await waitForFixtureReady(child);
  const parentPid = await waitForMarker(marker, "parent");
  const grandchildPid = await waitForMarker(marker, "grandchild");

  assert.equal(parentPid, child.pid);
  assert.notEqual(grandchildPid, parentPid);
  assert.equal(isProcessGroupAlive(child.pid), true);
  assert.equal(isProcessAlive(grandchildPid), true);

  const stop = await stopProcessGroup(child.pid, { graceMs: 80, forceMs: 1_000 });
  assert.equal(stop.status, "SAFE_STOP");
  assert.equal(stop.signal, "SIGKILL");
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(parentPid), false);
  assert.equal(isProcessAlive(grandchildPid), false);
  assert.equal(classifyKnownDescendants([parentPid, grandchildPid]).status, "SAFE_STOP");
  launchedGroups.delete(child.pid);
});

test("detached daemon escape is a release blocker until the escaped group is stopped", { skip: macOnly }, async () => {
  const { child, marker } = launchFixture("daemon");
  await waitForFixtureReady(child);
  const parentPid = await waitForMarker(marker, "parent");
  const daemonPid = await waitForMarker(marker, "daemon");

  assert.equal(parentPid, child.pid);
  assert.equal(isProcessGroupAlive(child.pid), true);
  assert.equal(isProcessGroupAlive(daemonPid), true);
  assert.notEqual(daemonPid, child.pid);
  assert.equal(isProcessAlive(daemonPid), true);

  const stop = await stopProcessGroup(child.pid, { graceMs: 80, forceMs: 1_000 });
  assert.equal(stop.status, "SAFE_STOP");
  assert.equal(await waitForProcessExit(child), true);
  assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(parentPid), false);

  const escapedVerdict = classifyKnownDescendants([daemonPid]);
  assert.equal(escapedVerdict.status, "RELEASE_BLOCKER");
  assert.equal(escapedVerdict.remainingCount, 1);

  const daemonStop = await stopProcessGroup(daemonPid, { graceMs: 80, forceMs: 1_000 });
  assert.equal(daemonStop.status, "SAFE_STOP");
  assert.equal(await waitForProcessGroupExit(daemonPid, { timeoutMs: 500 }), true);
  assert.equal(isProcessAlive(daemonPid), false);
  assert.equal(classifyKnownDescendants([daemonPid]).status, "SAFE_STOP");
  launchedGroups.delete(child.pid);
  launchedGroups.delete(daemonPid);
});
