import { existsSync } from "node:fs";

import {
  isProcessGroupAlive,
  startProcessGroup,
  stopProcessGroup,
  waitForProcessExit,
  waitForProcessGroupExit,
  type ProcessGroupChild,
  type ProcessGroupDescendantObservation,
  type ProcessGroupStopCapability,
} from "./process-group.js";
import type {
  ResourceLimitPolicy,
  ResourceLimitProbeReport,
  ResourceLimitResult,
} from "./resource-limits.js";
import {
  evaluateRunnerEnablement,
  classifyMemoryEnforcementProbe,
} from "./resource-limit-policy.js";
import {
  appliedResource,
  blockerResource,
  createResourcePolicy,
  isIssuedPolicy,
  isPlainRecord,
  normalizePolicy,
  readOptional,
  readRecord,
  resourceResult,
  unavailableResource,
  unsupportedResource,
} from "./resource-limit-policy.js";

const SUPPORTED_PLATFORM = "darwin";
const TASKPOLICY_PATH = "/usr/sbin/taskpolicy";
const DD_PATH = "/bin/dd";
const RESOURCE_WRAPPER_PATH = "/bin/sh";
/**
 * The fixed probes below launch one command without a child-process fixture.
 * Keep this observation local to the probe paths; task callers must provide
 * their own observation or C0 will return RELEASE_BLOCKER.
 */
const FIXED_PROBE_DESCENDANT_OBSERVATION = Object.freeze({
  status: "COMPLETE",
  pids: Object.freeze([]),
} as const) satisfies ProcessGroupDescendantObservation;
const FIXED_PROBE_STOP_CAPABILITY = Object.freeze({
  observeDescendants: () => FIXED_PROBE_DESCENDANT_OBSERVATION,
}) satisfies ProcessGroupStopCapability;
const CPU_PROBE_SCRIPT = [
  'ulimit -t "$1" 2>/dev/null',
  "limit_status=$?",
  '[ "$limit_status" -eq 0 ] || exit 125',
  "while :; do :; done",
].join("; ");
const MEMORY_PROBE_EXTRA_MIB = 16;
const RESOURCE_PROBE_OPTIONS_FIELDS = new Set(["policy"]);
const RESOURCE_LIMIT_NAMES = [
  "cpu-limit",
  "memory-limit",
  "execution-time-limit",
] as const;

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolveResult) => setTimeout(resolveResult, delayMs));
}

async function cleanupProcessGroup(
  child: ProcessGroupChild | undefined,
): Promise<void> {
  if (child === undefined) return;
  try {
    if (isProcessGroupAlive(child.pid)) {
      await stopProcessGroup(child.pid, {
        graceMs: 0,
        forceMs: 1_000,
        stopCapability: FIXED_PROBE_STOP_CAPABILITY,
      });
    }
  } catch {
    // A failed cleanup is reflected by the probe's blocker result when the
    // target was still alive; cleanup never changes a successful observation.
  }
}

async function probeCpuLimit(policy: ResourceLimitPolicy): Promise<ResourceLimitResult> {
  if (process.platform !== SUPPORTED_PLATFORM) return unsupportedResource("cpu-limit");
  let child: ProcessGroupChild | undefined;
  try {
    child = startProcessGroup(
      RESOURCE_WRAPPER_PATH,
      ["-c", CPU_PROBE_SCRIPT, "awop-resource-cpu-probe", String(policy.cpuSeconds)],
      { stdio: "ignore" },
    );
    const exited = await waitForProcessGroupExit(child.pid, {
      timeoutMs: policy.cpuObservationMs,
    });
    if (!exited) return blockerResource("cpu-limit", "cpu-limit-not-observed");
    await waitForProcessExit(child, 250);
    if (child.exitCode === 125) {
      return unavailableResource("cpu-limit", "cpu-limit-unsupported");
    }
    if (child.exitCode === 0 && child.signalCode === null) {
      return blockerResource("cpu-limit", "cpu-overrun-not-terminated");
    }
    return appliedResource("cpu-limit", "cpu-overrun-terminated");
  } catch {
    return blockerResource("cpu-limit", "cpu-probe-failed");
  } finally {
    await cleanupProcessGroup(child);
  }
}

type MemoryWorkloadObservation = Readonly<{
  completed: boolean;
  terminated: boolean;
  timedOut: boolean;
}>;

async function runMemoryWorkload(
  limitMiB: number,
  workloadMiB: number,
  timeoutMs: number,
): Promise<MemoryWorkloadObservation> {
  let child: ProcessGroupChild | undefined;
  try {
    child = startProcessGroup(
      TASKPOLICY_PATH,
      [
        "-m",
        String(limitMiB),
        DD_PATH,
        "if=/dev/zero",
        "of=/dev/null",
        `bs=${workloadMiB}m`,
        "count=1",
      ],
      { stdio: "ignore" },
    );
    const exited = await waitForProcessGroupExit(child.pid, { timeoutMs });
    if (!exited) return { completed: false, terminated: false, timedOut: true };
    await waitForProcessExit(child, 250);
    return {
      completed: child.exitCode === 0 && child.signalCode === null,
      terminated: child.signalCode !== null,
      timedOut: false,
    };
  } catch {
    return { completed: false, terminated: false, timedOut: false };
  } finally {
    await cleanupProcessGroup(child);
  }
}

async function probeMemoryLimit(
  policy: ResourceLimitPolicy,
): Promise<ResourceLimitResult> {
  if (process.platform !== SUPPORTED_PLATFORM) return unsupportedResource("memory-limit");
  if (!existsSync(TASKPOLICY_PATH) || !existsSync(DD_PATH)) {
    return unavailableResource("memory-limit", "memory-policy-unavailable");
  }

  const memoryLimitMiB = Math.floor(policy.memoryKilobytes / 1024);
  const baseline = await runMemoryWorkload(
    memoryLimitMiB,
    Math.max(1, Math.floor(memoryLimitMiB / 4)),
    policy.memoryProbeTimeoutMs,
  );
  if (baseline.timedOut) {
    return blockerResource("memory-limit", "memory-policy-baseline-timeout");
  }
  if (!baseline.completed) {
    return unavailableResource("memory-limit", "memory-policy-unavailable");
  }

  const overrun = await runMemoryWorkload(
    memoryLimitMiB,
    memoryLimitMiB + MEMORY_PROBE_EXTRA_MIB,
    policy.memoryProbeTimeoutMs,
  );
  const classified = classifyMemoryEnforcementProbe({
    overrunTerminated: overrun.terminated,
    timedOut: overrun.timedOut,
    workloadCompleted: overrun.completed,
  });
  return resourceResult("memory-limit", classified.status, classified.reason);
}

async function probeExecutionTimeout(
  policy: ResourceLimitPolicy,
): Promise<ResourceLimitResult> {
  if (process.platform !== SUPPORTED_PLATFORM) {
    return unsupportedResource("execution-time-limit");
  }
  let child: ProcessGroupChild | undefined;
  try {
    child = startProcessGroup(
      process.execPath,
      ["-e", "setInterval(() => {}, 10_000)"],
      { stdio: "ignore" },
    );
    await sleep(policy.executionTimeoutMs);
    if (!isProcessGroupAlive(child.pid)) {
      return blockerResource(
        "execution-time-limit",
        "execution-ended-before-timeout",
      );
    }
    const stop = await stopProcessGroup(child.pid, {
      graceMs: 50,
      forceMs: policy.executionForceMs,
      stopCapability: FIXED_PROBE_STOP_CAPABILITY,
    });
    return stop.status === "SAFE_STOP"
      ? appliedResource("execution-time-limit", "execution-timeout-applied")
      : blockerResource("execution-time-limit", "execution-time-stop-failed");
  } catch {
    return blockerResource("execution-time-limit", "execution-time-probe-failed");
  } finally {
    await cleanupProcessGroup(child);
  }
}

/** Run the three C3 resource probes without external connections or credentials. */
export async function probeResourceLimits(
  policy: unknown = createResourcePolicy(),
): Promise<readonly ResourceLimitResult[]> {
  const normalizedPolicy = normalizePolicy(policy);
  const checks = [
    await probeCpuLimit(normalizedPolicy),
    await probeMemoryLimit(normalizedPolicy),
    await probeExecutionTimeout(normalizedPolicy),
  ];
  return Object.freeze(checks);
}

function readProbePolicy(input: unknown): ResourceLimitPolicy {
  if (isIssuedPolicy(input)) return input;
  if (isPlainRecord(input)) {
    const policy = readOptional(input, "policy");
    if (policy.present) {
      const options = readRecord(input, RESOURCE_PROBE_OPTIONS_FIELDS);
      const nestedPolicy = readOptional(options, "policy");
      if (nestedPolicy.present) return normalizePolicy(nestedPolicy.value);
    }
  }
  return normalizePolicy(input);
}

/** Produce the safe pre-receipt report used by the Runner boundary. */
export async function runResourceLimitsProbe(
  input: unknown = {},
): Promise<ResourceLimitProbeReport> {
  const policy = readProbePolicy(input);
  let checks: readonly ResourceLimitResult[];
  try {
    checks = await probeResourceLimits(policy);
  } catch {
    checks = Object.freeze(
      RESOURCE_LIMIT_NAMES.map((name) =>
        blockerResource(name, "resource-probe-failed"),
      ),
    );
  }
  const evaluatedDecision = evaluateRunnerEnablement(checks);
  const runnerDecision = Object.freeze({
    blockedChecks: Object.freeze([...evaluatedDecision.blockedChecks]),
    reason: evaluatedDecision.reason,
    status: evaluatedDecision.status,
  });
  return Object.freeze({
    checks,
    externalConnections: 0,
    outcome: runnerDecision.status === "ENABLED" ? "PASS" : "DISABLED",
    platform: process.platform,
    runnerDecision,
    syntheticFixture: true,
  });
}
