import {
  startProcessGroup,
  stopProcessGroup,
  waitForProcessExit,
  waitForProcessGroupExit,
  type ProcessGroupChild,
  type ProcessGroupStartOptions,
  type ProcessGroupStopOptions,
  type ProcessGroupStopResult,
} from "./process-group.js";
import type {
  ResourceLimitGate,
  ResourceLimitName,
  ResourceLimitedExecutionResult,
} from "./resource-limits.js";
import {
  RESOURCE_LIMIT_NAMES,
  RESOURCE_LIMITS_DISABLED_CODE,
  RESOURCE_LIMITS_GATE_INVALID_CODE,
  ResourceLimitsError,
} from "./resource-limits.js";
import {
  assertResourcePolicy,
  createResourcePolicy,
  isIssuedPolicy,
  isPlainRecord,
  normalizePolicy,
} from "./resource-limit-policy.js";
import { runResourceLimitsProbe } from "./resource-limit-probe.js";

const SUPPORTED_PLATFORM = "darwin";
const TASKPOLICY_PATH = "/usr/sbin/taskpolicy";
const RESOURCE_WRAPPER_PATH = "/bin/sh";
const CPU_LIMIT_WRAPPER_SCRIPT = [
  'ulimit -t "$1" 2>/dev/null',
  "limit_status=$?",
  '[ "$limit_status" -eq 0 ] || exit 125',
  "shift",
  'exec "$@"',
].join("; ");
const RESOURCE_LIMIT_GATES = new WeakSet<object>();

function fail(code: "RESOURCE_LIMITS_GATE_INVALID" | "RESOURCE_LIMITS_INPUT_INVALID"): never {
  throw new ResourceLimitsError(code);
}

function validateCommandInput(
  command: unknown,
  args: readonly unknown[],
): asserts command is string {
  if (typeof command !== "string" || command.length === 0) {
    throw new TypeError("command-required");
  }
  if (command.includes("\u0000")) throw new TypeError("command-invalid");
  if (!Array.isArray(args) || args.some((argument) => typeof argument !== "string")) {
    throw new TypeError("string-arguments-required");
  }
  if (args.some((argument) => argument.includes("\u0000"))) {
    throw new TypeError("argument-invalid");
  }
}

function assertGateShape(value: ResourceLimitGate): void {
  if (
    !isPlainRecord(value) ||
    !Object.isFrozen(value) ||
    !RESOURCE_LIMIT_GATES.has(value) ||
    !isIssuedPolicy(value.policy) ||
    !Array.isArray(value.checks) ||
    !Object.isFrozen(value.checks) ||
    !isPlainRecord(value.decision) ||
    !Object.isFrozen(value.decision) ||
    (value.status !== "ENABLED" && value.status !== "DISABLED") ||
    typeof value.assertValid !== "function" ||
    typeof value.start !== "function" ||
    typeof value.stop !== "function"
  ) {
    return fail(RESOURCE_LIMITS_GATE_INVALID_CODE);
  }
  assertResourcePolicy(value.policy);
  if (value.decision.status !== value.status) {
    return fail(RESOURCE_LIMITS_GATE_INVALID_CODE);
  }
  for (const check of value.checks) {
    if (
      !isPlainRecord(check) ||
      !RESOURCE_LIMIT_NAMES.includes(check.name as ResourceLimitName) ||
      typeof check.status !== "string" ||
      typeof check.reason !== "string"
    ) {
      return fail(RESOURCE_LIMITS_GATE_INVALID_CODE);
    }
  }
}

/** Validate the immutable, module-issued gate accepted by the start boundary. */
export function assertResourceLimitGate(
  value: unknown,
): asserts value is ResourceLimitGate {
  if (!isPlainRecord(value)) return fail(RESOURCE_LIMITS_GATE_INVALID_CODE);
  assertGateShape(value as ResourceLimitGate);
}

function assertGateCanStart(gate: ResourceLimitGate): void {
  gate.assertValid();
  if (gate.status !== "ENABLED") {
    throw new ResourceLimitsError(
      RESOURCE_LIMITS_DISABLED_CODE,
      gate.decision.reason,
      gate.decision.blockedChecks,
    );
  }
}

function startWithGate(
  command: unknown,
  args: readonly unknown[],
  gate: ResourceLimitGate,
  options: ProcessGroupStartOptions = {},
): ProcessGroupChild {
  assertGateCanStart(gate);
  validateCommandInput(command, args);
  if (!isPlainRecord(options)) {
    throw new TypeError("options-object-required");
  }
  if (process.platform !== SUPPORTED_PLATFORM) {
    throw new ResourceLimitsError(
      RESOURCE_LIMITS_DISABLED_CODE,
      "macos-required",
      ["resource-platform"],
    );
  }

  const memoryLimitMiB = Math.floor(gate.policy.memoryKilobytes / 1024);
  const wrappedArguments = [
    "-m",
    String(memoryLimitMiB),
    RESOURCE_WRAPPER_PATH,
    "-c",
    CPU_LIMIT_WRAPPER_SCRIPT,
    "awop-resource-limit-wrapper",
    String(gate.policy.cpuSeconds),
    command,
    ...args,
  ];
  return startProcessGroup(TASKPOLICY_PATH, wrappedArguments, options);
}

/** Start only through an enabled, pre-probed resource gate. */
export function startResourceLimitedProcessGroup(
  command: unknown,
  args: readonly unknown[],
  gate: unknown,
  options: ProcessGroupStartOptions = {},
): ProcessGroupChild {
  assertResourceLimitGate(gate);
  return startWithGate(command, args, gate, options);
}

/** Stop a resource-limited process through C0's complete process-group contract. */
export async function stopResourceLimitedProcessGroup(
  child: ProcessGroupChild,
  gate: unknown,
  options: ProcessGroupStopOptions = {},
): Promise<ProcessGroupStopResult> {
  assertResourceLimitGate(gate);
  gate.assertValid();
  if (!isPlainRecord(options)) {
    throw new TypeError("options-object-required");
  }
  return stopProcessGroup(child.pid, {
    ...options,
    graceMs: options.graceMs ?? 50,
    forceMs: options.forceMs ?? gate.policy.executionForceMs,
  });
}

function waitForChildCompletion(child: ProcessGroupChild): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) {
    return Promise.resolve();
  }
  return new Promise<void>((resolveResult) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      child.removeListener("exit", onExit);
      child.removeListener("error", onError);
      resolveResult();
    };
    const onExit = () => finish();
    const onError = () => finish();
    child.once("exit", onExit);
    child.once("error", onError);
    if (child.exitCode !== null || child.signalCode !== null) finish();
  });
}

/**
 * Run a task and enforce its timeout by stopping the complete C0 process group.
 * `stopOptions` is supplied by the task boundary; it is intentionally not
 * inferred from the start options, and omission remains fail-closed.
 */
export async function runResourceLimitedProcessGroup(
  command: unknown,
  args: readonly unknown[],
  gate: unknown,
  options: ProcessGroupStartOptions = {},
  stopOptions: ProcessGroupStopOptions = {},
): Promise<ResourceLimitedExecutionResult> {
  assertResourceLimitGate(gate);
  assertGateCanStart(gate);
  const child = startWithGate(command, args, gate, options);
  let timeoutTimer: ReturnType<typeof setTimeout> | undefined;
  const completion = waitForChildCompletion(child).then(() => false);
  const timeout = new Promise<boolean>((resolveResult) => {
    timeoutTimer = setTimeout(() => resolveResult(true), gate.policy.executionTimeoutMs);
  });
  const timedOut = await Promise.race([completion, timeout]);
  if (timeoutTimer !== undefined) clearTimeout(timeoutTimer);

  if (!timedOut) {
    const groupExited = await waitForProcessGroupExit(child.pid, {
      timeoutMs: gate.policy.executionForceMs,
    });
    if (groupExited) {
      return {
        exitCode: child.exitCode,
        signal: child.signalCode,
        status: "COMPLETED",
        stop: null,
        timedOut: false,
      };
    }
    const stop = await stopResourceLimitedProcessGroup(child, gate, stopOptions);
    return {
      exitCode: child.exitCode,
      signal: child.signalCode,
      status: "RELEASE_BLOCKER",
      stop,
      timedOut: false,
    };
  }

  const stop = await stopResourceLimitedProcessGroup(child, gate, stopOptions);
  const childExited = await waitForProcessExit(
    child,
    gate.policy.executionForceMs + 250,
  );
  const groupExited = await waitForProcessGroupExit(child.pid, {
    timeoutMs: gate.policy.executionForceMs,
  });
  const safeStop = stop.status === "SAFE_STOP" && childExited && groupExited;
  return {
    exitCode: child.exitCode,
    signal: child.signalCode,
    status: safeStop ? "TIMED_OUT" : "RELEASE_BLOCKER",
    stop,
    timedOut: true,
  };
}

/** Probe and issue a gate; a failed probe yields a gate that cannot start tasks. */
export async function createResourceLimitGate(
  policy: unknown = createResourcePolicy(),
): Promise<ResourceLimitGate> {
  const normalizedPolicy = normalizePolicy(policy);
  const report = await runResourceLimitsProbe(normalizedPolicy);
  const checks = Object.freeze([...report.checks]);
  const decision = Object.freeze({
    blockedChecks: Object.freeze([...report.runnerDecision.blockedChecks]),
    reason: report.runnerDecision.reason,
    status: report.runnerDecision.status,
  });

  const gate: ResourceLimitGate = {
    policy: normalizedPolicy,
    checks,
    decision,
    status: decision.status,
    assertValid: () => {
      assertResourceLimitGate(gate);
    },
    start: (
      command: unknown,
      args: readonly unknown[],
      options: ProcessGroupStartOptions = {},
    ): ProcessGroupChild => startWithGate(command, args, gate, options),
    stop: (
      child: ProcessGroupChild,
      options: ProcessGroupStopOptions = {},
    ): Promise<ProcessGroupStopResult> =>
      stopResourceLimitedProcessGroup(child, gate, options),
  };
  RESOURCE_LIMIT_GATES.add(gate);
  Object.defineProperty(gate, "toJSON", {
    configurable: false,
    enumerable: false,
    value: () => ({
      policy: gate.policy,
      checks: gate.checks,
      decision: gate.decision,
      status: gate.status,
    }),
    writable: false,
  });
  Object.freeze(gate);
  assertResourceLimitGate(gate);
  return gate;
}
