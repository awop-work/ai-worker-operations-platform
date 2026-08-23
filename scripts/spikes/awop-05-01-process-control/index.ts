#!/usr/bin/env node

import { spawn, type ChildProcess, type SpawnOptions } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SUPPORTED_SPIKE_PLATFORM = "darwin";
const PROBE_READY_TOKEN = "AWOP_PROBE_READY";
const PROBE_READY_TIMEOUT_MS = 2_000;

type ProcessGroupSignal = "SIGTERM" | "SIGKILL";
type ProcessGroupChild = ChildProcess & { pid: number };

interface StartProcessOptions extends SpawnOptions {
  stdio?: SpawnOptions["stdio"];
}

interface ProcessGroupWaitOptions {
  timeoutMs?: number;
  intervalMs?: number;
}

interface ProcessGroupStopOptions {
  graceMs?: number;
  forceMs?: number;
}

type SignalResult =
  | { status: "SIGNALED" | "NOT_FOUND"; signal: ProcessGroupSignal }
  | { status: "RELEASE_BLOCKER"; reason: string; signal?: ProcessGroupSignal };

type StopResult =
  | { status: "SAFE_STOP"; signal: ProcessGroupSignal | null; reason: string }
  | { status: "RELEASE_BLOCKER"; reason: string; signal?: ProcessGroupSignal };

function assertPositivePid(pid: unknown): asserts pid is number {
  if (typeof pid !== "number" || !Number.isSafeInteger(pid) || pid <= 0) {
    throw new TypeError("positive-pid-required");
  }
}

function assertSignalPid(pid: unknown): asserts pid is number {
  assertPositivePid(pid);
  if (pid === process.pid) {
    throw new Error("refuse-current-process");
  }
}

function errorCode(error: unknown): string {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return "UNKNOWN";
  }
  const code = error.code;
  return typeof code === "string" ? code : "UNKNOWN";
}

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolveResult) => setTimeout(resolveResult, delayMs));
}

function waitForProbeReady(
  child: ProcessGroupChild,
  timeoutMs = PROBE_READY_TIMEOUT_MS,
): Promise<void> {
  if (!Number.isFinite(timeoutMs) || timeoutMs < 0) {
    throw new TypeError("invalid-probe-ready-window");
  }
  const stdout = child.stdout;
  if (!stdout) return Promise.reject(new Error("probe-ready-channel-unavailable"));
  if (child.exitCode !== null || child.signalCode !== null) {
    return Promise.reject(new Error("probe-early-exit"));
  }

  stdout.setEncoding("utf8");
  return new Promise<void>((resolveResult, rejectResult) => {
    let settled = false;
    let output = "";
    let timer: NodeJS.Timeout | undefined;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      stdout.removeListener("data", onData);
      stdout.removeListener("error", onStdoutError);
      child.removeListener("error", onError);
      child.removeListener("exit", onExit);
      if (error) {
        rejectResult(error);
      } else {
        resolveResult();
      }
    };
    const onData = (chunk: Buffer | string) => {
      output += chunk.toString();
      if (output.includes(PROBE_READY_TOKEN)) finish();
    };
    const onError = () => finish(new Error("probe-child-error"));
    const onStdoutError = () => finish(new Error("probe-ready-channel-error"));
    const onExit = () => finish(new Error("probe-early-exit"));

    stdout.on("data", onData);
    stdout.once("error", onStdoutError);
    child.once("error", onError);
    child.once("exit", onExit);
    timer = setTimeout(() => finish(new Error("probe-ready-timeout")), timeoutMs);
  });
}

/**
 * Start the command as a new process-group leader.
 *
 * This deliberately follows the AWOP-13-04 spike: detached spawn is paired
 * with a negative-pid signal, and the stop path never falls back to killing
 * only the parent process.
 */
export function startProcessGroup(
  command: unknown,
  args: readonly unknown[] = [],
  options: StartProcessOptions = {},
): ProcessGroupChild {
  if (typeof command !== "string" || command.length === 0) {
    throw new TypeError("command-required");
  }
  if (!Array.isArray(args) || args.some((argument) => typeof argument !== "string")) {
    throw new TypeError("string-arguments-required");
  }
  if (process.platform === "win32") {
    throw new Error("process-group-spike-requires-posix");
  }

  const stringArgs = args.filter((argument): argument is string => typeof argument === "string");
  if (stringArgs.length !== args.length) {
    throw new TypeError("string-arguments-required");
  }

  const child = spawn(command, stringArgs, {
    ...options,
    detached: true,
    shell: false,
    stdio: options.stdio ?? "ignore",
  });
  assertPositivePid(child.pid);
  if (!Number.isSafeInteger(child.pid) || child.pid <= 0) {
    throw new Error("process-group-leader-not-started");
  }
  return child as ProcessGroupChild;
}

/** Check whether one process is still visible to this user. */
export function isProcessAlive(pid: number): boolean {
  assertPositivePid(pid);
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    const code = errorCode(error);
    if (code === "ESRCH") return false;
    if (code === "EPERM") return true;
    throw error;
  }
}

/** Check the whole process group, rather than only its original parent. */
export function isProcessGroupAlive(pid: number): boolean {
  assertPositivePid(pid);
  if (process.platform === "win32") return false;
  try {
    process.kill(-pid, 0);
    return true;
  } catch (error) {
    const code = errorCode(error);
    if (code === "ESRCH") return false;
    if (code === "EPERM") return true;
    throw error;
  }
}

/** Signal only the dedicated process group. */
export function signalProcessGroup(pid: number, signal: unknown): SignalResult {
  assertSignalPid(pid);
  if (signal !== "SIGTERM" && signal !== "SIGKILL") {
    throw new TypeError("unsupported-process-group-signal");
  }
  if (process.platform === "win32") {
    return { status: "RELEASE_BLOCKER", reason: "process-group-unsupported" };
  }

  try {
    process.kill(-pid, signal);
    return { status: "SIGNALED", signal };
  } catch (error) {
    const code = errorCode(error);
    if (code === "ESRCH") return { status: "NOT_FOUND", signal };
    if (code === "EPERM") {
      return { status: "RELEASE_BLOCKER", reason: "signal-permission-denied", signal };
    }
    return { status: "RELEASE_BLOCKER", reason: "signal-failed", signal };
  }
}

/** Wait until every member visible in the target process group is gone. */
export async function waitForProcessGroupExit(
  pid: number,
  options: ProcessGroupWaitOptions = {},
): Promise<boolean> {
  assertPositivePid(pid);
  const timeoutMs = options.timeoutMs ?? 1_000;
  const intervalMs = options.intervalMs ?? 20;
  if (!Number.isFinite(timeoutMs) || timeoutMs < 0 || !Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw new TypeError("invalid-process-group-wait-window");
  }

  const deadline = Date.now() + timeoutMs;
  while (isProcessGroupAlive(pid)) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) return false;
    await sleep(Math.min(intervalMs, remainingMs));
  }
  return true;
}

/** Wait for the original ChildProcess to be reaped after group termination. */
type ProcessExitChild = Pick<ChildProcess, "exitCode" | "signalCode">;

export function waitForProcessExit(child: ProcessExitChild, timeoutMs = 1_000): Promise<boolean> {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve(true);
  if (!Number.isFinite(timeoutMs) || timeoutMs < 0) {
    throw new TypeError("invalid-process-wait-window");
  }

  const eventChild = child as ChildProcess;
  return new Promise<boolean>((resolveResult) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      eventChild.removeListener("exit", onExit);
      eventChild.removeListener("error", onError);
      resolveResult(value);
    };
    const onExit = () => finish(true);
    const onError = () => finish(true);
    const timer = setTimeout(() => finish(false), timeoutMs);
    eventChild.once("exit", onExit);
    eventChild.once("error", onError);
  });
}

/**
 * Apply the AWOP-13-04 grace-then-force policy to the complete process group.
 * A signal or observation failure is a release blocker, never a warning-only
 * success.
 */
export async function stopProcessGroup(
  pid: number,
  options: ProcessGroupStopOptions = {},
): Promise<StopResult> {
  assertSignalPid(pid);
  const graceMs = options.graceMs ?? 300;
  const forceMs = options.forceMs ?? 1_000;
  if (!Number.isFinite(graceMs) || graceMs < 0 || !Number.isFinite(forceMs) || forceMs < 0) {
    throw new TypeError("invalid-process-group-stop-window");
  }
  if (process.platform === "win32") {
    return { status: "RELEASE_BLOCKER", reason: "process-group-unsupported" };
  }
  if (!isProcessGroupAlive(pid)) {
    return { status: "SAFE_STOP", signal: null, reason: "group-not-running" };
  }

  const gracefulSignal = signalProcessGroup(pid, "SIGTERM");
  if (gracefulSignal.status === "RELEASE_BLOCKER") return gracefulSignal;
  if (await waitForProcessGroupExit(pid, { timeoutMs: graceMs })) {
    return { status: "SAFE_STOP", signal: "SIGTERM", reason: "stopped-within-grace" };
  }

  const forceSignal = signalProcessGroup(pid, "SIGKILL");
  if (forceSignal.status === "RELEASE_BLOCKER") return forceSignal;
  if (await waitForProcessGroupExit(pid, { timeoutMs: forceMs })) {
    return { status: "SAFE_STOP", signal: "SIGKILL", reason: "stopped-after-grace" };
  }
  return { status: "RELEASE_BLOCKER", reason: "group-survived-force" };
}

/**
 * A process group cannot see descendants that call setsid()/detach. Callers
 * must retain the PIDs they create and classify any known survivor explicitly.
 */
export function classifyKnownDescendants(pids: readonly unknown[]): {
  status: "SAFE_STOP" | "RELEASE_BLOCKER";
  knownDescendantCount: number;
  remainingCount: number;
} {
  if (!Array.isArray(pids)) throw new TypeError("pid-list-required");
  const uniquePids = [...new Set(pids)];
  uniquePids.forEach(assertPositivePid);
  const normalizedPids = uniquePids as number[];
  const remainingCount = normalizedPids.filter((pid) => isProcessAlive(pid)).length;
  return {
    status: remainingCount === 0 ? "SAFE_STOP" : "RELEASE_BLOCKER",
    knownDescendantCount: normalizedPids.length,
    remainingCount,
  };
}

/** Run the command-agnostic minimal process-group probe used by the docs. */
export async function runSimpleProcessGroupSpike() {
  if (process.platform !== SUPPORTED_SPIKE_PLATFORM) {
    return {
      status: "RELEASE_BLOCKER",
      platform: process.platform,
      reason: "macos-required",
    };
  }

  let child: ProcessGroupChild | undefined;
  try {
    child = startProcessGroup(
      process.execPath,
      [
        "-e",
        "process.on('SIGTERM', () => {}); process.stdout.write('AWOP_PROBE_READY\\n'); setInterval(() => {}, 1000)",
      ],
      { stdio: ["ignore", "pipe", "ignore"] },
    );
    await waitForProbeReady(child);
    assertPositivePid(child.pid);
    const childPid = child.pid;
    const dedicatedGroup = isProcessGroupAlive(childPid);
    const stop = await stopProcessGroup(childPid, { graceMs: 300, forceMs: 1_000 });
    const groupAliveAfterStop = isProcessGroupAlive(childPid);
    return {
      status: dedicatedGroup && stop.status === "SAFE_STOP" && !groupAliveAfterStop ? "PASS" : "RELEASE_BLOCKER",
      platform: process.platform,
      dedicatedGroup,
      stopStatus: stop.status,
      stopSignal: stop.signal ?? null,
      groupAliveAfterStop,
    };
  } catch (error) {
    return {
      status: "RELEASE_BLOCKER",
      platform: process.platform,
      reason:
        error instanceof Error && error.message.startsWith("probe-")
          ? error.message
          : "probe-failed",
    };
  } finally {
    if (child?.pid && isProcessGroupAlive(child.pid)) {
      await stopProcessGroup(child.pid, { graceMs: 0, forceMs: 1_000 });
    }
  }
}

async function main() {
  const result = await runSimpleProcessGroupSpike();
  process.stdout.write(`${JSON.stringify(result)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main().catch(() => {
    process.stdout.write('{"status":"RELEASE_BLOCKER","reason":"unexpected-probe-failure"}\n');
    process.exitCode = 1;
  });
}
