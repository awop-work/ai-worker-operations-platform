import {
  spawn,
  type ChildProcess,
  type SpawnOptions,
} from "node:child_process";
import {
  assertTaskProcessIsolationPolicy,
  type TaskProcessIsolationPolicy,
} from "./process-isolation.js";

/** Signals that are safe for the process-group stop policy. */
export type ProcessGroupSignal = "SIGTERM" | "SIGKILL";

/** A child whose PID is also the dedicated process-group identifier. */
export type ProcessGroupChild = ChildProcess & Readonly<{ pid: number }>;

export type ProcessGroupStartOptions = Readonly<
  Omit<SpawnOptions, "detached" | "shell" | "cwd" | "env">
> & {
  stdio?: SpawnOptions["stdio"];
  isolation?: TaskProcessIsolationPolicy;
};

export type ProcessGroupWaitOptions = Readonly<{
  timeoutMs?: number;
  intervalMs?: number;
}>;

/**
 * The command host's observation of descendants outside the dedicated group.
 * A complete empty list is meaningful: it says that enumeration succeeded and
 * found no escaped descendants. Missing or incomplete observations are never
 * enough to establish SAFE_STOP.
 */
export type ProcessGroupDescendantObservation =
  | Readonly<{
      status: "COMPLETE";
      pids: readonly unknown[];
    }>
  | Readonly<{
      status: "INCOMPLETE";
      pids: readonly unknown[];
    }>
  | Readonly<{
      status: "UNAVAILABLE";
    }>;

export type ProcessGroupStopOptions = Readonly<{
  graceMs?: number;
  forceMs?: number;
  /**
   * The complete, partial, or unavailable observation of descendants that may
   * have escaped with setsid()/detach. An omitted observation is unavailable.
   */
  descendantObservation?: ProcessGroupDescendantObservation;
}>;

export type ProcessGroupSignalResult =
  | Readonly<{
      status: "SIGNALED" | "NOT_FOUND";
      signal: ProcessGroupSignal;
    }>
  | Readonly<{
      status: "RELEASE_BLOCKER";
      reason:
        | "process-group-unsupported"
        | "signal-permission-denied"
        | "signal-failed";
      signal?: ProcessGroupSignal;
    }>;

export type ProcessGroupStopResult =
  | Readonly<{
      status: "SAFE_STOP";
      signal: ProcessGroupSignal | null;
      reason:
        | "group-not-running"
        | "stopped-within-grace"
        | "stopped-after-grace";
    }>
  | Readonly<{
      status: "RELEASE_BLOCKER";
      reason:
        | "process-group-unsupported"
        | "signal-permission-denied"
        | "signal-failed"
        | "descendant-observation-unavailable"
        | "descendant-observation-incomplete"
        | "group-observation-failed"
        | "known-descendant-observation-failed"
        | "known-descendant-survived"
        | "group-survived-force";
      signal?: ProcessGroupSignal;
    }>;

type ProcessExitChild = Pick<ChildProcess, "exitCode" | "signalCode">;

const DEFAULT_GRACE_MS = 300;
const DEFAULT_FORCE_MS = 1_000;
const DEFAULT_WAIT_INTERVAL_MS = 20;
const DEFAULT_WAIT_TIMEOUT_MS = 1_000;
const DEFAULT_PROCESS_ENVIRONMENT: NodeJS.ProcessEnv = {
  NODE_ENV: "production",
};
const FORBIDDEN_START_OPTION_KEYS = [
  "cwd",
  "env",
  "detached",
  "shell",
] as const;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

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
  if (!isObject(error)) return "UNKNOWN";
  const code = error.code;
  return typeof code === "string" ? code : "UNKNOWN";
}

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolveResult) => setTimeout(resolveResult, delayMs));
}

function readWindow(
  value: unknown,
  defaultValue: number,
  errorMessage: string,
  allowZero: boolean,
): number {
  const normalized = value === undefined ? defaultValue : value;
  if (
    typeof normalized !== "number" ||
    !Number.isFinite(normalized) ||
    normalized < 0 ||
    (!allowZero && normalized === 0)
  ) {
    throw new TypeError(errorMessage);
  }
  return normalized;
}

function normalizeKnownDescendantPids(
  pids: unknown,
): number[] {
  if (pids === undefined) return [];
  if (!Array.isArray(pids)) {
    throw new TypeError("pid-list-required");
  }

  const normalizedPids: number[] = [];
  const seen = new Set<number>();
  for (const pid of pids) {
    assertPositivePid(pid);
    if (seen.has(pid)) continue;
    seen.add(pid);
    normalizedPids.push(pid);
  }
  return normalizedPids;
}

type NormalizedDescendantObservation = Readonly<{
  status: "COMPLETE" | "INCOMPLETE" | "UNAVAILABLE";
  pids: readonly number[];
}>;

function normalizeDescendantObservation(
  observation: unknown,
): NormalizedDescendantObservation {
  if (observation === undefined) {
    return { status: "UNAVAILABLE", pids: [] };
  }
  if (!isObject(observation)) {
    throw new TypeError("descendant-observation-required");
  }

  const status = observation.status;
  if (status === "UNAVAILABLE") {
    return { status, pids: [] };
  }
  if (status !== "COMPLETE" && status !== "INCOMPLETE") {
    throw new TypeError("invalid-descendant-observation");
  }

  if (!Array.isArray(observation.pids)) {
    throw new TypeError("descendant-observation-pids-required");
  }
  return {
    status,
    pids: normalizeKnownDescendantPids(observation.pids),
  };
}

function readStopOptions(options: ProcessGroupStopOptions): {
  graceMs: number;
  forceMs: number;
  descendantObservation: NormalizedDescendantObservation;
} {
  if (!isObject(options)) {
    throw new TypeError("options-object-required");
  }

  return {
    graceMs: readWindow(
      options.graceMs,
      DEFAULT_GRACE_MS,
      "invalid-process-group-stop-window",
      true,
    ),
    forceMs: readWindow(
      options.forceMs,
      DEFAULT_FORCE_MS,
      "invalid-process-group-stop-window",
      true,
    ),
    descendantObservation: normalizeDescendantObservation(
      options.descendantObservation,
    ),
  };
}

function readStartOptions(options: ProcessGroupStartOptions): {
  isolation?: TaskProcessIsolationPolicy;
  spawnOptions: Omit<SpawnOptions, "detached" | "shell" | "cwd" | "env">;
} {
  if (!isObject(options)) {
    throw new TypeError("options-object-required");
  }
  for (const key of FORBIDDEN_START_OPTION_KEYS) {
    if (Object.prototype.hasOwnProperty.call(options, key)) {
      throw new TypeError("process-group-isolation-controls-immutable");
    }
  }

  const typedOptions = options as ProcessGroupStartOptions;
  const { isolation, ...spawnOptions } = typedOptions;
  if (isolation !== undefined) {
    assertTaskProcessIsolationPolicy(isolation);
  }
  return { isolation, spawnOptions };
}

/**
 * Start either an AI CLI or a Repository command as the leader of its own
 * process group. The caller cannot disable detached mode or opt into a shell
 * wrapper through this boundary.
 */
export function startProcessGroup(
  command: unknown,
  args: readonly unknown[] = [],
  options: ProcessGroupStartOptions = {},
): ProcessGroupChild {
  if (typeof command !== "string" || command.length === 0) {
    throw new TypeError("command-required");
  }
  if (command.includes("\u0000")) {
    throw new TypeError("command-invalid");
  }
  if (!Array.isArray(args) || args.some((argument) => typeof argument !== "string")) {
    throw new TypeError("string-arguments-required");
  }
  if (args.some((argument) => argument.includes("\u0000"))) {
    throw new TypeError("argument-invalid");
  }
  const { isolation, spawnOptions } = readStartOptions(options);
  if (process.platform === "win32") {
    throw new Error("process-group-requires-posix");
  }

  if (isolation !== undefined) isolation.assertValid();

  const spawnOptionsForChild: SpawnOptions = {
    ...spawnOptions,
    detached: true,
    shell: false,
    cwd: isolation?.cwd,
    // An absent isolation context must never trigger Node's implicit parent
    // environment inheritance. Isolated starts replace this with the
    // lifecycle-issued allowlist environment below.
    env: isolation?.environment ?? DEFAULT_PROCESS_ENVIRONMENT,
    stdio: spawnOptions.stdio ?? "ignore",
  };
  const child = spawn(command, [...args], spawnOptionsForChild);
  assertPositivePid(child.pid);
  return child as ProcessGroupChild;
}

/** Start a process group with an immutable Task Worktree isolation context. */
export function startIsolatedProcessGroup(
  command: unknown,
  args: readonly unknown[],
  isolation: unknown,
  options: Omit<ProcessGroupStartOptions, "isolation"> = {},
): ProcessGroupChild {
  assertTaskProcessIsolationPolicy(isolation);
  return startProcessGroup(command, args, { ...options, isolation });
}

/** Check whether one process is still visible to this user. */
export function isProcessAlive(pid: number): boolean {
  assertPositivePid(pid);
  try {
    process.kill(pid, 0);
    return true;
  } catch (error: unknown) {
    const code = errorCode(error);
    if (code === "ESRCH") return false;
    if (code === "EPERM") return true;
    throw error;
  }
}

/** Check the complete dedicated group, rather than only its leader. */
export function isProcessGroupAlive(pid: number): boolean {
  assertPositivePid(pid);
  if (process.platform === "win32") return false;
  try {
    process.kill(-pid, 0);
    return true;
  } catch (error: unknown) {
    const code = errorCode(error);
    if (code === "ESRCH") return false;
    if (code === "EPERM") return true;
    throw error;
  }
}

/** Signal only the dedicated process group. Parent-only termination is not a fallback. */
export function signalProcessGroup(
  pid: number,
  signal: unknown,
): ProcessGroupSignalResult {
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
  } catch (error: unknown) {
    const code = errorCode(error);
    if (code === "ESRCH") return { status: "NOT_FOUND", signal };
    if (code === "EPERM") {
      return {
        status: "RELEASE_BLOCKER",
        reason: "signal-permission-denied",
        signal,
      };
    }
    return { status: "RELEASE_BLOCKER", reason: "signal-failed", signal };
  }
}

/** Wait until every process visible in the target process group is gone. */
export async function waitForProcessGroupExit(
  pid: number,
  options: ProcessGroupWaitOptions = {},
): Promise<boolean> {
  assertPositivePid(pid);
  if (!isObject(options)) {
    throw new TypeError("options-object-required");
  }

  const timeoutMs = readWindow(
    options.timeoutMs,
    DEFAULT_WAIT_TIMEOUT_MS,
    "invalid-process-group-wait-window",
    true,
  );
  const intervalMs = readWindow(
    options.intervalMs,
    DEFAULT_WAIT_INTERVAL_MS,
    "invalid-process-group-wait-window",
    false,
  );

  const deadline = Date.now() + timeoutMs;
  while (isProcessGroupAlive(pid)) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) return false;
    await sleep(Math.min(intervalMs, remainingMs));
  }
  return true;
}

/** Wait for the original ChildProcess to be reaped after group termination. */
export function waitForProcessExit(
  child: ProcessExitChild,
  timeoutMs = DEFAULT_WAIT_TIMEOUT_MS,
): Promise<boolean> {
  if (!Number.isFinite(timeoutMs) || timeoutMs < 0) {
    throw new TypeError("invalid-process-wait-window");
  }
  if (child.exitCode !== null || child.signalCode !== null) {
    return Promise.resolve(true);
  }

  const eventChild = child as ChildProcess;
  if (
    typeof eventChild.once !== "function" ||
    typeof eventChild.removeListener !== "function"
  ) {
    throw new TypeError("process-event-source-required");
  }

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

    eventChild.once("exit", onExit);
    eventChild.once("error", onError);
    const timer = setTimeout(() => finish(false), timeoutMs);
  });
}

/**
 * Classify descendant PIDs that were recorded by the command host. A process
 * that escaped with setsid()/detach remains a blocker until its own group is
 * stopped and the PID is observed gone.
 */
export function classifyKnownDescendants(
  pids: readonly unknown[],
): Readonly<{
  status: "SAFE_STOP" | "RELEASE_BLOCKER";
  knownDescendantCount: number;
  remainingCount: number;
}> {
  const normalizedPids = normalizeKnownDescendantPids(pids);
  let remainingCount = 0;
  for (const pid of normalizedPids) {
    if (isProcessAlive(pid)) remainingCount += 1;
  }

  return {
    status: remainingCount === 0 ? "SAFE_STOP" : "RELEASE_BLOCKER",
    knownDescendantCount: normalizedPids.length,
    remainingCount,
  };
}

function finishSafeStop(
  signal: ProcessGroupSignal | null,
  reason: "group-not-running" | "stopped-within-grace" | "stopped-after-grace",
  descendantObservation: NormalizedDescendantObservation,
): ProcessGroupStopResult {
  if (descendantObservation.status === "UNAVAILABLE") {
    if (signal === null) {
      return {
        status: "RELEASE_BLOCKER",
        reason: "descendant-observation-unavailable",
      };
    }
    return {
      status: "RELEASE_BLOCKER",
      reason: "descendant-observation-unavailable",
      signal,
    };
  }

  if (descendantObservation.pids.length > 0) {
    try {
      const descendants = classifyKnownDescendants(descendantObservation.pids);
      if (descendants.status === "RELEASE_BLOCKER") {
        if (signal === null) {
          return {
            status: "RELEASE_BLOCKER",
            reason: "known-descendant-survived",
          };
        }
        return {
          status: "RELEASE_BLOCKER",
          reason: "known-descendant-survived",
          signal,
        };
      }
    } catch {
      if (signal === null) {
        return {
          status: "RELEASE_BLOCKER",
          reason: "known-descendant-observation-failed",
        };
      }
      return {
        status: "RELEASE_BLOCKER",
        reason: "known-descendant-observation-failed",
        signal,
      };
    }
  }

  if (descendantObservation.status === "INCOMPLETE") {
    if (signal === null) {
      return {
        status: "RELEASE_BLOCKER",
        reason: "descendant-observation-incomplete",
      };
    }
    return {
      status: "RELEASE_BLOCKER",
      reason: "descendant-observation-incomplete",
      signal,
    };
  }

  return { status: "SAFE_STOP", signal, reason };
}

function groupObservationFailed(signal?: ProcessGroupSignal): ProcessGroupStopResult {
  if (signal === undefined) {
    return {
      status: "RELEASE_BLOCKER",
      reason: "group-observation-failed",
    };
  }
  return {
    status: "RELEASE_BLOCKER",
    reason: "group-observation-failed",
    signal,
  };
}

/**
 * Stop the complete group with SIGTERM grace followed by SIGKILL. The group
 * must disappear before SAFE_STOP is returned; known detached descendants are
 * checked separately and keep the result blocked while they remain alive.
 */
export async function stopProcessGroup(
  pid: number,
  options: ProcessGroupStopOptions = {},
): Promise<ProcessGroupStopResult> {
  assertSignalPid(pid);
  const normalizedOptions = readStopOptions(options);

  if (process.platform === "win32") {
    return { status: "RELEASE_BLOCKER", reason: "process-group-unsupported" };
  }

  let groupAlive: boolean;
  try {
    groupAlive = isProcessGroupAlive(pid);
  } catch {
    return groupObservationFailed();
  }
  if (!groupAlive) {
    return finishSafeStop(
      null,
      "group-not-running",
      normalizedOptions.descendantObservation,
    );
  }

  const gracefulSignal = signalProcessGroup(pid, "SIGTERM");
  if (gracefulSignal.status === "RELEASE_BLOCKER") return gracefulSignal;

  let stoppedWithinGrace: boolean;
  try {
    stoppedWithinGrace = await waitForProcessGroupExit(pid, {
      timeoutMs: normalizedOptions.graceMs,
    });
  } catch {
    return groupObservationFailed("SIGTERM");
  }
  if (stoppedWithinGrace) {
    return finishSafeStop(
      "SIGTERM",
      "stopped-within-grace",
      normalizedOptions.descendantObservation,
    );
  }

  const forceSignal = signalProcessGroup(pid, "SIGKILL");
  if (forceSignal.status === "RELEASE_BLOCKER") return forceSignal;

  let stoppedAfterGrace: boolean;
  try {
    stoppedAfterGrace = await waitForProcessGroupExit(pid, {
      timeoutMs: normalizedOptions.forceMs,
    });
  } catch {
    return groupObservationFailed("SIGKILL");
  }
  if (stoppedAfterGrace) {
    return finishSafeStop(
      "SIGKILL",
      "stopped-after-grace",
      normalizedOptions.descendantObservation,
    );
  }
  return { status: "RELEASE_BLOCKER", reason: "group-survived-force" };
}
