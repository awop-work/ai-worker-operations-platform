#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  isProcessGroupAlive,
  startProcessGroup,
  stopProcessGroup,
  waitForProcessExit,
  waitForProcessGroupExit,
} from "@/scripts/spikes/awop-05-01-process-control/index.js";
import type { SpawnSyncReturns } from "node:child_process";

const SUPPORTED_PLATFORM = "darwin";
const TASKPOLICY_PATH = "/usr/sbin/taskpolicy";
const DD_PATH = "/bin/dd";
const MEMORY_PROBE_TIMEOUT_MS = 3_000;
const MEMORY_PROBE_EXTRA_MIB = 16;
type ResourceStatus = "APPLIED" | "MEASURED" | "UNAVAILABLE" | "RELEASE_BLOCKER";
type ResourceResult = { name: string; status: ResourceStatus; reason: string };
type LimitProbeResult = { reason: string; status: ResourceStatus };
type ResourcePolicy = {
  cpuObservationMs: number;
  cpuSeconds: number;
  executionForceMs: number;
  executionTimeoutMs: number;
  fileDescriptorLimit: number;
  memoryKilobytes: number;
};
type LimitProbeInput = {
  supported?: boolean;
  applied?: boolean;
  measured?: boolean;
};
type MemoryEnforcementProbeInput = {
  supported?: boolean;
  overrunTerminated?: boolean;
  workloadCompleted?: boolean;
  timedOut?: boolean;
};
type EnvironmentBoundaryResult =
  | { reason: string; status: "PASS" }
  | { exposedKeys: string[]; reason: string; status: "RELEASE_BLOCKER" }
  | { reason: string; status: "RELEASE_BLOCKER" };
type ProcessGroupChild = ReturnType<typeof startProcessGroup>;

const RESOURCE_STATUSES: ReadonlySet<string> = new Set([
  "APPLIED",
  "MEASURED",
  "UNAVAILABLE",
  "RELEASE_BLOCKER",
]);
const ACCEPTED_RESOURCE_STATUSES: ReadonlySet<string> = new Set([
  "APPLIED",
  "MEASURED",
]);
const SYNTHETIC_CHILD_ENV = Object.freeze({
  LC_ALL: "C",
  PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
});
const CREDENTIAL_BOUNDARY_KEYS = new Set([
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_SESSION_TOKEN",
  "AZURE_CLIENT_ID",
  "AZURE_CLIENT_SECRET",
  "AZURE_TENANT_ID",
  "GIT_ASKPASS",
  "GIT_CONFIG_COUNT",
  "GIT_CONFIG_GLOBAL",
  "GIT_CONFIG_KEY_0",
  "GIT_CONFIG_SYSTEM",
  "GIT_CONFIG_VALUE_0",
  "GIT_SSH_COMMAND",
  "GH_TOKEN",
  "GITHUB_TOKEN",
  "GOOGLE_APPLICATION_CREDENTIALS",
  "HOME",
  "NPM_TOKEN",
  "NODE_AUTH_TOKEN",
  "SSH_AGENT_PID",
  "SSH_AUTH_SOCK",
  "USERPROFILE",
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertSafeInteger(
  value: unknown,
  code: string,
  { minimum = 0, maximum = Number.MAX_SAFE_INTEGER }: { minimum?: number; maximum?: number } = {},
): asserts value is number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new TypeError(code);
  }
}

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolveResult) => setTimeout(resolveResult, delayMs));
}

function resourceResult(name: string, status: ResourceStatus, reason: string): ResourceResult {
  if (!RESOURCE_STATUSES.has(status)) throw new TypeError("invalid-resource-status");
  return { name, reason, status };
}

/** Keep probe values short and bounded; these are not production capacity values. */
export function createResourcePolicy(overrides: unknown = {}): ResourcePolicy {
  if (!isRecord(overrides)) throw new TypeError("resource-policy-required");
  const policy = {
    cpuObservationMs: 2_200,
    cpuSeconds: 1,
    executionForceMs: 500,
    executionTimeoutMs: 150,
    fileDescriptorLimit: 64,
    memoryKilobytes: 64 * 1024,
    ...overrides,
  } as ResourcePolicy;

  assertSafeInteger(policy.cpuObservationMs, "invalid-cpu-observation-window", { minimum: 250, maximum: 5_000 });
  assertSafeInteger(policy.cpuSeconds, "invalid-cpu-limit", { minimum: 1, maximum: 2 });
  assertSafeInteger(policy.executionForceMs, "invalid-execution-force-window", { minimum: 100, maximum: 2_000 });
  assertSafeInteger(policy.executionTimeoutMs, "invalid-execution-timeout", { minimum: 25, maximum: 1_000 });
  assertSafeInteger(policy.fileDescriptorLimit, "invalid-file-descriptor-limit", { minimum: 32, maximum: 256 });
  assertSafeInteger(policy.memoryKilobytes, "invalid-memory-limit", { minimum: 16 * 1024, maximum: 128 * 1024 });
  return Object.freeze(policy);
}

/** Distinguish applied, measured-only, unsupported, and unproven outcomes. */
export function classifyLimitProbe({
  supported = true,
  applied = false,
  measured = false,
}: LimitProbeInput = {}): LimitProbeResult {
  if (!supported) return { reason: "limit-unsupported", status: "UNAVAILABLE" };
  if (applied) return { reason: "limit-applied", status: "APPLIED" };
  if (measured) return { reason: "limit-measured-only", status: "MEASURED" };
  return { reason: "limit-not-proven", status: "RELEASE_BLOCKER" };
}

/** Keep Memory fail-closed unless a bounded overrun is observed to terminate. */
export function classifyMemoryEnforcementProbe({
  supported = true,
  overrunTerminated = false,
  workloadCompleted = false,
  timedOut = false,
}: MemoryEnforcementProbeInput = {}): LimitProbeResult {
  if (!supported) return { reason: "memory-policy-unavailable", status: "UNAVAILABLE" };
  if (timedOut) return { reason: "memory-overrun-observation-timeout", status: "RELEASE_BLOCKER" };
  if (workloadCompleted) return { reason: "memory-overrun-not-terminated", status: "RELEASE_BLOCKER" };
  if (overrunTerminated) return { reason: "memory-overrun-terminated", status: "APPLIED" };
  return { reason: "memory-limit-not-proven", status: "RELEASE_BLOCKER" };
}

/** Build an environment from an explicit allowlist; never inherit the parent environment. */
export function buildRestrictedEnvironment(
  sourceEnvironment: unknown,
  allowedKeys: readonly unknown[] = [],
): Record<string, string> {
  if (!isRecord(sourceEnvironment)) throw new TypeError("environment-object-required");
  if (!Array.isArray(allowedKeys) || allowedKeys.some((key) => typeof key !== "string")) {
    throw new TypeError("environment-allowlist-required");
  }

  const selectedKeys = new Set<string>([
    "PATH",
    ...allowedKeys.filter((key): key is string => typeof key === "string"),
  ]);
  for (const key of selectedKeys) {
    if (CREDENTIAL_BOUNDARY_KEYS.has(key)) throw new Error("credential-key-not-allowlisted");
  }
  if (typeof sourceEnvironment.PATH !== "string" || sourceEnvironment.PATH.length === 0) {
    throw new Error("path-environment-required");
  }

  const environment: Record<string, string> = {};
  for (const key of selectedKeys) {
    if (typeof sourceEnvironment[key] === "string") environment[key] = sourceEnvironment[key];
  }
  return environment;
}

export function inspectEnvironmentBoundary(environment: unknown): EnvironmentBoundaryResult {
  if (!isRecord(environment)) return { reason: "invalid-environment", status: "RELEASE_BLOCKER" };
  const exposedKeys = Object.keys(environment).filter((key) => CREDENTIAL_BOUNDARY_KEYS.has(key));
  return exposedKeys.length === 0
    ? { reason: "credential-keys-absent", status: "PASS" }
    : { exposedKeys, reason: "credential-key-exposed", status: "RELEASE_BLOCKER" };
}

/** Any unproven required control disables Implementation Task receipt. */
export function evaluateRunnerEnablement(checks: unknown): {
  blockedChecks: string[];
  reason: string;
  status: "ENABLED" | "DISABLED";
} {
  if (!Array.isArray(checks) || checks.length === 0) {
    return { blockedChecks: [], reason: "required-probes-missing", status: "DISABLED" };
  }
  const blockedChecks = checks
    .filter(
      (check) =>
        !isRecord(check) ||
        typeof check.status !== "string" ||
        (!ACCEPTED_RESOURCE_STATUSES.has(check.status) && check.status !== "PASS"),
    )
    .map((check) => (isRecord(check) && typeof check.name === "string" ? check.name : "invalid-check"));
  return blockedChecks.length === 0
    ? { blockedChecks: [], reason: "required-probes-verified", status: "ENABLED" }
    : { blockedChecks, reason: "required-probe-unverified", status: "DISABLED" };
}

function runShell(command: string): SpawnSyncReturns<string> {
  return spawnSync("/bin/sh", ["-c", command], {
    encoding: "utf8",
    env: SYNTHETIC_CHILD_ENV,
    stdio: ["ignore", "pipe", "ignore"],
  });
}

function parseShellLimit(output: string): { actual: number; commandStatus: number } | null {
  const match = /^([0-9]+):([0-9]+)$/.exec(output.trim());
  if (match === null) return null;
  return { actual: Number(match[2]), commandStatus: Number(match[1]) };
}

function unsupportedResource(name: string): ResourceResult {
  return resourceResult(name, "UNAVAILABLE", "macos-required");
}

function unavailableResource(name: string, reason: string): ResourceResult {
  return resourceResult(name, "UNAVAILABLE", reason);
}

function blockerResource(name: string, reason: string): ResourceResult {
  return resourceResult(name, "RELEASE_BLOCKER", reason);
}

function appliedResource(name: string, reason: string): ResourceResult {
  return resourceResult(name, "APPLIED", reason);
}

function cleanupProcessGroup(child: ProcessGroupChild | undefined): Promise<void> {
  if (!child?.pid || !isProcessGroupAlive(child.pid)) return Promise.resolve();
  return stopProcessGroup(child.pid, { forceMs: 1_000, graceMs: 50 }).then(() => undefined).catch(() => undefined);
}

type MemoryWorkloadObservation = {
  completed: boolean;
  terminated: boolean;
  timedOut: boolean;
};

async function runMemoryWorkload(limitMiB: number, workloadMiB: number): Promise<MemoryWorkloadObservation> {
  let child: ProcessGroupChild | undefined;
  try {
    child = startProcessGroup(
      TASKPOLICY_PATH,
      ["-m", String(limitMiB), DD_PATH, "if=/dev/zero", "of=/dev/null", `bs=${workloadMiB}m`, "count=1"],
      { env: SYNTHETIC_CHILD_ENV, stdio: "ignore" },
    );
    const exited = await waitForProcessGroupExit(child.pid, { timeoutMs: MEMORY_PROBE_TIMEOUT_MS });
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

async function probeCpuLimit(policy: ResourcePolicy): Promise<ResourceResult> {
  if (process.platform !== SUPPORTED_PLATFORM) return unsupportedResource("cpu-limit");
  let child;
  try {
    child = startProcessGroup(
      "/bin/sh",
      [
        "-c",
        `ulimit -t ${policy.cpuSeconds}; limit_status=$?; test "$limit_status" -eq 0 || exit 125; while :; do :; done`,
      ],
      { env: SYNTHETIC_CHILD_ENV, stdio: "ignore" },
    );
    await sleep(50);
    const exited = await waitForProcessGroupExit(child.pid, { timeoutMs: policy.cpuObservationMs });
    if (!exited) {
      await cleanupProcessGroup(child);
      return blockerResource("cpu-limit", "cpu-limit-not-observed");
    }
    if (child.exitCode === 125) return unavailableResource("cpu-limit", "cpu-limit-unsupported");
    if (child.exitCode === 0 && child.signalCode === null) return blockerResource("cpu-limit", "cpu-overrun-not-terminated");
    return appliedResource("cpu-limit", "cpu-overrun-terminated");
  } catch {
    return blockerResource("cpu-limit", "cpu-probe-failed");
  } finally {
    await cleanupProcessGroup(child);
  }
}

function probeFileDescriptorLimit(policy: ResourcePolicy): ResourceResult {
  if (process.platform !== SUPPORTED_PLATFORM) return unsupportedResource("file-descriptor-limit");
  const command = `ulimit -n ${policy.fileDescriptorLimit}; limit_status=$?; actual=$(ulimit -n 2>/dev/null || printf ''); printf '%s:%s' "$limit_status" "$actual"`;
  const result = runShell(command);
  if (result.error) return blockerResource("file-descriptor-limit", "file-descriptor-probe-failed");
  const parsed = parseShellLimit(result.stdout);
  if (parsed === null || parsed.commandStatus !== 0) return unavailableResource("file-descriptor-limit", "file-descriptor-limit-unsupported");
  return parsed.actual > 0 && parsed.actual <= policy.fileDescriptorLimit
    ? appliedResource("file-descriptor-limit", "file-descriptor-limit-applied")
    : blockerResource("file-descriptor-limit", "file-descriptor-limit-not-applied");
}

async function probeMemoryLimit(policy: ResourcePolicy): Promise<ResourceResult> {
  if (process.platform !== SUPPORTED_PLATFORM) return unsupportedResource("memory-limit");
  if (!existsSync(TASKPOLICY_PATH) || !existsSync(DD_PATH)) {
    const fallback = classifyMemoryEnforcementProbe({ supported: false });
    return resourceResult("memory-limit", fallback.status, fallback.reason);
  }

  const memoryLimitMiB = Math.floor(policy.memoryKilobytes / 1024);
  const workloadMiB = memoryLimitMiB + MEMORY_PROBE_EXTRA_MIB;
  const baseline = await runMemoryWorkload(memoryLimitMiB, Math.max(1, Math.floor(memoryLimitMiB / 4)));
  if (baseline.timedOut) return blockerResource("memory-limit", "memory-policy-baseline-timeout");
  if (!baseline.completed) {
    const fallback = classifyMemoryEnforcementProbe({ supported: false });
    return resourceResult("memory-limit", fallback.status, fallback.reason);
  }
  const overrun = await runMemoryWorkload(memoryLimitMiB, workloadMiB);
  const classified = classifyMemoryEnforcementProbe({
    overrunTerminated: overrun.terminated,
    workloadCompleted: overrun.completed,
    timedOut: overrun.timedOut,
  });
  return resourceResult("memory-limit", classified.status, classified.reason);
}

async function probeExecutionTimeout(policy: ResourcePolicy): Promise<ResourceResult> {
  if (process.platform !== SUPPORTED_PLATFORM) return unsupportedResource("execution-time-limit");
  let child;
  const startedAt = Date.now();
  try {
    child = startProcessGroup(
      process.execPath,
      ["-e", "setTimeout(() => {}, 10_000)"],
      { env: SYNTHETIC_CHILD_ENV, stdio: "ignore" },
    );
    await sleep(policy.executionTimeoutMs);
    if (!isProcessGroupAlive(child.pid)) return blockerResource("execution-time-limit", "execution-ended-before-timeout");
    const stop = await stopProcessGroup(child.pid, { forceMs: policy.executionForceMs, graceMs: 50 });
    const elapsedMs = Date.now() - startedAt;
    if (stop.status !== "SAFE_STOP") return blockerResource("execution-time-limit", "execution-time-stop-failed");
    return elapsedMs <= policy.executionTimeoutMs + policy.executionForceMs + 500
      ? appliedResource("execution-time-limit", "execution-timeout-applied")
      : blockerResource("execution-time-limit", "execution-timeout-observation-late");
  } catch {
    return blockerResource("execution-time-limit", "execution-time-probe-failed");
  } finally {
    await cleanupProcessGroup(child);
  }
}

export function runEnvironmentBoundaryProbe(): ResourceResult {
  const sourceEnvironment = {
    AWOP_SYNTHETIC_ALLOWED: "present",
    AWOP_SYNTHETIC_DENIED: "not-forwarded",
    GIT_ASKPASS: "not-forwarded",
    HOME: "/synthetic-user-home",
    PATH: SYNTHETIC_CHILD_ENV.PATH,
    SSH_AUTH_SOCK: "/synthetic-agent.sock",
  };
  try {
    const environment = buildRestrictedEnvironment(sourceEnvironment, ["AWOP_SYNTHETIC_ALLOWED"]);
    const boundary = inspectEnvironmentBoundary(environment);
    if (boundary.status !== "PASS") return blockerResource("environment-allowlist", "credential-key-exposed");
    const child = spawnSync(
      process.execPath,
      ["-e", "process.stdout.write(`${process.env.AWOP_SYNTHETIC_ALLOWED ?? ''}:${process.env.AWOP_SYNTHETIC_DENIED ?? ''}:${process.env.HOME ?? ''}`)"],
      { encoding: "utf8", env: environment, stdio: ["ignore", "pipe", "ignore"] },
    );
    return child.error === undefined && child.status === 0 && child.stdout === "present::"
      ? appliedResource("environment-allowlist", "explicit-environment-allowlist-applied")
      : blockerResource("environment-allowlist", "environment-allowlist-probe-failed");
  } catch (error) {
    return blockerResource(
      "environment-allowlist",
      error instanceof Error && error.message === "credential-key-not-allowlisted"
        ? "credential-key-not-allowlisted"
        : "environment-allowlist-probe-failed",
    );
  }
}

export async function probeResourceLimits(
  policy: unknown = createResourcePolicy(),
): Promise<ResourceResult[]> {
  const normalizedPolicy = createResourcePolicy(policy);
  return [
    await probeCpuLimit(normalizedPolicy),
    await probeMemoryLimit(normalizedPolicy),
    probeFileDescriptorLimit(normalizedPolicy),
    await probeExecutionTimeout(normalizedPolicy),
  ];
}

export async function runResourceAndEnvironmentSpike(options: unknown = {}): Promise<{
  checks: ResourceResult[];
  externalConnections: 0;
  outcome: "PASS" | "DISABLED";
  platform: NodeJS.Platform;
  runnerDecision: {
    blockedChecks: string[];
    reason: string;
    status: "ENABLED" | "DISABLED";
  };
  syntheticFixture: true;
}> {
  const optionsRecord = isRecord(options) ? options : {};
  const policy = createResourcePolicy(optionsRecord.policy ?? {});
  const checks = [...await probeResourceLimits(policy), runEnvironmentBoundaryProbe()];
  const runnerDecision = evaluateRunnerEnablement(checks);
  return {
    checks,
    externalConnections: 0,
    outcome: runnerDecision.status === "ENABLED" ? "PASS" : "DISABLED",
    platform: process.platform,
    runnerDecision,
    syntheticFixture: true,
  };
}

async function main() {
  const report = await runResourceAndEnvironmentSpike();
  process.stdout.write(`${JSON.stringify(report)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => {
    process.stdout.write('{"outcome":"DISABLED","runnerDecision":{"reason":"unexpected-probe-failure","status":"DISABLED"}}\n');
    process.exitCode = 1;
  });
}
