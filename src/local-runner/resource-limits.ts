import { existsSync } from "node:fs";

import {
  isProcessGroupAlive,
  startProcessGroup,
  stopProcessGroup,
  waitForProcessExit,
  waitForProcessGroupExit,
  type ProcessGroupChild,
  type ProcessGroupDescendantObservation,
  type ProcessGroupStartOptions,
  type ProcessGroupStopCapability,
  type ProcessGroupStopOptions,
  type ProcessGroupStopResult,
} from "./process-group.js";

/** Stable error codes for the resource boundary. */
export const RESOURCE_LIMITS_INPUT_INVALID_CODE =
  "RESOURCE_LIMITS_INPUT_INVALID" as const;
export const RESOURCE_LIMITS_POLICY_INVALID_CODE =
  "RESOURCE_LIMITS_POLICY_INVALID" as const;
export const RESOURCE_LIMITS_GATE_INVALID_CODE =
  "RESOURCE_LIMITS_GATE_INVALID" as const;
export const RESOURCE_LIMITS_DISABLED_CODE =
  "RESOURCE_LIMITS_DISABLED" as const;

export type ResourceLimitsErrorCode =
  | typeof RESOURCE_LIMITS_INPUT_INVALID_CODE
  | typeof RESOURCE_LIMITS_POLICY_INVALID_CODE
  | typeof RESOURCE_LIMITS_GATE_INVALID_CODE
  | typeof RESOURCE_LIMITS_DISABLED_CODE;

const ERROR_MESSAGES: Readonly<Record<ResourceLimitsErrorCode, string>> = {
  [RESOURCE_LIMITS_INPUT_INVALID_CODE]: "Resource limits input is invalid.",
  [RESOURCE_LIMITS_POLICY_INVALID_CODE]: "Resource limits policy is invalid.",
  [RESOURCE_LIMITS_GATE_INVALID_CODE]: "Resource limits gate is invalid.",
  [RESOURCE_LIMITS_DISABLED_CODE]: "Resource limits are not verified.",
};

/** Errors never include a command, environment value, PID, or local Path. */
export class ResourceLimitsError extends Error {
  constructor(
    readonly code: ResourceLimitsErrorCode,
    readonly reason?: string,
    readonly blockedChecks: readonly string[] = [],
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ResourceLimitsError";
  }
}

export const RESOURCE_LIMIT_NAMES = [
  "cpu-limit",
  "memory-limit",
  "execution-time-limit",
] as const;
export type ResourceLimitName = (typeof RESOURCE_LIMIT_NAMES)[number];

export type ResourceLimitStatus =
  | "APPLIED"
  | "MEASURED"
  | "UNAVAILABLE"
  | "RELEASE_BLOCKER";

export type ResourceLimitResult = Readonly<{
  name: ResourceLimitName;
  status: ResourceLimitStatus;
  reason: string;
}>;

export type ResourceLimitPolicy = Readonly<{
  cpuObservationMs: number;
  cpuSeconds: number;
  executionForceMs: number;
  executionTimeoutMs: number;
  memoryKilobytes: number;
  memoryProbeTimeoutMs: number;
  assertValid: () => void;
}>;

/** Compatibility name for callers that use the spike's ResourcePolicy term. */
export type ResourcePolicy = ResourceLimitPolicy;

export type ResourceLimitDecision = Readonly<{
  blockedChecks: readonly string[];
  reason: string;
  status: "ENABLED" | "DISABLED";
}>;

export type ResourceLimitProbeReport = Readonly<{
  checks: readonly ResourceLimitResult[];
  externalConnections: 0;
  outcome: "PASS" | "DISABLED";
  platform: NodeJS.Platform;
  runnerDecision: ResourceLimitDecision;
  syntheticFixture: true;
}>;

export type ResourceLimitGate = Readonly<{
  policy: ResourceLimitPolicy;
  checks: readonly ResourceLimitResult[];
  decision: ResourceLimitDecision;
  status: ResourceLimitDecision["status"];
  assertValid: () => void;
  start: (
    command: unknown,
    args: readonly unknown[],
    options?: ProcessGroupStartOptions,
  ) => ProcessGroupChild;
  stop: (
    child: ProcessGroupChild,
    options?: ProcessGroupStopOptions,
  ) => Promise<ProcessGroupStopResult>;
}>;

export type ResourceLimitedExecutionResult = Readonly<{
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  status: "COMPLETED" | "TIMED_OUT" | "RELEASE_BLOCKER";
  stop: ProcessGroupStopResult | null;
  timedOut: boolean;
}>;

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
const CPU_LIMIT_WRAPPER_SCRIPT = [
  'ulimit -t "$1" 2>/dev/null',
  "limit_status=$?",
  '[ "$limit_status" -eq 0 ] || exit 125',
  "shift",
  'exec "$@"',
].join("; ");
const MEMORY_PROBE_EXTRA_MIB = 16;
const RESOURCE_POLICY_FIELDS = new Set([
  "cpuObservationMs",
  "cpuSeconds",
  "executionForceMs",
  "executionTimeoutMs",
  "memoryKilobytes",
  "memoryProbeTimeoutMs",
]);
const RESOURCE_PROBE_OPTIONS_FIELDS = new Set(["policy"]);
const RESOURCE_LIMIT_POLICIES = new WeakSet<object>();
const RESOURCE_LIMIT_GATES = new WeakSet<object>();
const ACCEPTED_GATE_STATUSES: ReadonlySet<string> = new Set([
  "APPLIED",
  "MEASURED",
  "PASS",
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function fail(code: ResourceLimitsErrorCode): never {
  throw new ResourceLimitsError(code);
}

function readRecord(
  value: unknown,
  allowedFields: ReadonlySet<string>,
): Record<string, unknown> {
  if (!isPlainRecord(value)) return fail(RESOURCE_LIMITS_INPUT_INVALID_CODE);

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail(RESOURCE_LIMITS_INPUT_INVALID_CODE);
  }
  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      return fail(RESOURCE_LIMITS_INPUT_INVALID_CODE);
    }
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return fail(RESOURCE_LIMITS_INPUT_INVALID_CODE);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(RESOURCE_LIMITS_INPUT_INVALID_CODE);
    }
  }
  return value;
}

function readOptional(
  record: Record<string, unknown>,
  field: string,
): { present: boolean; value?: unknown } {
  let present: boolean;
  try {
    present = Object.prototype.hasOwnProperty.call(record, field);
  } catch {
    return fail(RESOURCE_LIMITS_INPUT_INVALID_CODE);
  }
  if (!present) return { present: false };

  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, field);
  } catch {
    return fail(RESOURCE_LIMITS_INPUT_INVALID_CODE);
  }
  if (descriptor === undefined || !("value" in descriptor)) {
    return fail(RESOURCE_LIMITS_INPUT_INVALID_CODE);
  }
  if (descriptor.value === undefined) {
    return fail(RESOURCE_LIMITS_INPUT_INVALID_CODE);
  }
  return { present: true, value: descriptor.value };
}

function assertSafeInteger(
  value: unknown,
  code: ResourceLimitsErrorCode,
  minimum: number,
  maximum: number,
): asserts value is number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    return fail(code);
  }
}

function assertPolicyValues(policy: {
  cpuObservationMs: unknown;
  cpuSeconds: unknown;
  executionForceMs: unknown;
  executionTimeoutMs: unknown;
  memoryKilobytes: unknown;
  memoryProbeTimeoutMs: unknown;
}): asserts policy is {
  cpuObservationMs: number;
  cpuSeconds: number;
  executionForceMs: number;
  executionTimeoutMs: number;
  memoryKilobytes: number;
  memoryProbeTimeoutMs: number;
} {
  assertSafeInteger(
    policy.cpuObservationMs,
    RESOURCE_LIMITS_POLICY_INVALID_CODE,
    250,
    5_000,
  );
  assertSafeInteger(
    policy.cpuSeconds,
    RESOURCE_LIMITS_POLICY_INVALID_CODE,
    1,
    2,
  );
  assertSafeInteger(
    policy.executionForceMs,
    RESOURCE_LIMITS_POLICY_INVALID_CODE,
    100,
    2_000,
  );
  assertSafeInteger(
    policy.executionTimeoutMs,
    RESOURCE_LIMITS_POLICY_INVALID_CODE,
    25,
    1_000,
  );
  assertSafeInteger(
    policy.memoryKilobytes,
    RESOURCE_LIMITS_POLICY_INVALID_CODE,
    16 * 1024,
    128 * 1024,
  );
  assertSafeInteger(
    policy.memoryProbeTimeoutMs,
    RESOURCE_LIMITS_POLICY_INVALID_CODE,
    1_000,
    5_000,
  );
  if (policy.memoryKilobytes % 1024 !== 0) {
    return fail(RESOURCE_LIMITS_POLICY_INVALID_CODE);
  }
}

function attachPolicySafeJson(
  policy: ResourceLimitPolicy,
): ResourceLimitPolicy {
  Object.defineProperty(policy, "toJSON", {
    configurable: false,
    enumerable: false,
    value: () => ({
      cpuObservationMs: policy.cpuObservationMs,
      cpuSeconds: policy.cpuSeconds,
      executionForceMs: policy.executionForceMs,
      executionTimeoutMs: policy.executionTimeoutMs,
      memoryKilobytes: policy.memoryKilobytes,
      memoryProbeTimeoutMs: policy.memoryProbeTimeoutMs,
    }),
    writable: false,
  });
  return Object.freeze(policy);
}

function isIssuedPolicy(value: unknown): value is ResourceLimitPolicy {
  return (
    isPlainRecord(value) &&
    Object.isFrozen(value) &&
    RESOURCE_LIMIT_POLICIES.has(value)
  );
}

/** Create a bounded immutable policy; values are probe defaults, not capacity decisions. */
export function createResourcePolicy(
  overrides: unknown = {},
): ResourceLimitPolicy {
  const input = readRecord(overrides, RESOURCE_POLICY_FIELDS);
  const cpuObservationMs = readOptional(input, "cpuObservationMs");
  const cpuSeconds = readOptional(input, "cpuSeconds");
  const executionForceMs = readOptional(input, "executionForceMs");
  const executionTimeoutMs = readOptional(input, "executionTimeoutMs");
  const memoryKilobytes = readOptional(input, "memoryKilobytes");
  const memoryProbeTimeoutMs = readOptional(input, "memoryProbeTimeoutMs");
  const values = {
    cpuObservationMs: cpuObservationMs.present
      ? cpuObservationMs.value
      : 2_200,
    cpuSeconds: cpuSeconds.present ? cpuSeconds.value : 1,
    executionForceMs: executionForceMs.present ? executionForceMs.value : 500,
    executionTimeoutMs: executionTimeoutMs.present
      ? executionTimeoutMs.value
      : 150,
    memoryKilobytes: memoryKilobytes.present
      ? memoryKilobytes.value
      : 64 * 1024,
    memoryProbeTimeoutMs: memoryProbeTimeoutMs.present
      ? memoryProbeTimeoutMs.value
      : 3_000,
  };
  assertPolicyValues(values);

  const assertValid = (): void => {
    assertResourcePolicy(policy);
  };
  const policy = {
    ...values,
    assertValid,
  } satisfies ResourceLimitPolicy;
  RESOURCE_LIMIT_POLICIES.add(policy);
  return attachPolicySafeJson(policy);
}

/** Validate a policy issued by this module before it reaches a process boundary. */
export function assertResourcePolicy(
  value: unknown,
): asserts value is ResourceLimitPolicy {
  if (!isIssuedPolicy(value)) return fail(RESOURCE_LIMITS_POLICY_INVALID_CODE);
  if (
    typeof value.assertValid !== "function" ||
    typeof value.cpuObservationMs !== "number" ||
    typeof value.cpuSeconds !== "number" ||
    typeof value.executionForceMs !== "number" ||
    typeof value.executionTimeoutMs !== "number" ||
    typeof value.memoryKilobytes !== "number" ||
    typeof value.memoryProbeTimeoutMs !== "number"
  ) {
    return fail(RESOURCE_LIMITS_POLICY_INVALID_CODE);
  }
}

function normalizePolicy(value: unknown): ResourceLimitPolicy {
  if (isIssuedPolicy(value)) {
    assertResourcePolicy(value);
    return value;
  }
  return createResourcePolicy(value);
}

function readBooleanField(
  input: Record<string, unknown>,
  field: string,
  defaultValue: boolean,
): boolean | null {
  const value = readOptional(input, field);
  if (!value.present) return defaultValue;
  return typeof value.value === "boolean" ? value.value : null;
}

/** Distinguish an applied, measured-only, unsupported, or unproven limit. */
export function classifyLimitProbe(input: unknown = {}): Readonly<{
  reason: string;
  status: ResourceLimitStatus;
}> {
  if (!isPlainRecord(input)) {
    return { reason: "limit-input-invalid", status: "RELEASE_BLOCKER" };
  }
  const supported = readBooleanField(input, "supported", true);
  const applied = readBooleanField(input, "applied", false);
  const measured = readBooleanField(input, "measured", false);
  if (supported === null || applied === null || measured === null) {
    return { reason: "limit-input-invalid", status: "RELEASE_BLOCKER" };
  }
  if (!supported) return { reason: "limit-unsupported", status: "UNAVAILABLE" };
  if (applied) return { reason: "limit-applied", status: "APPLIED" };
  if (measured) return { reason: "limit-measured-only", status: "MEASURED" };
  return { reason: "limit-not-proven", status: "RELEASE_BLOCKER" };
}

/** Memory is accepted only after an over-limit workload is observed to terminate. */
export function classifyMemoryEnforcementProbe(input: unknown = {}): Readonly<{
  reason: string;
  status: ResourceLimitStatus;
}> {
  if (!isPlainRecord(input)) {
    return { reason: "memory-input-invalid", status: "RELEASE_BLOCKER" };
  }
  const supported = readBooleanField(input, "supported", true);
  const overrunTerminated = readBooleanField(input, "overrunTerminated", false);
  const workloadCompleted = readBooleanField(input, "workloadCompleted", false);
  const timedOut = readBooleanField(input, "timedOut", false);
  if (
    supported === null ||
    overrunTerminated === null ||
    workloadCompleted === null ||
    timedOut === null
  ) {
    return { reason: "memory-input-invalid", status: "RELEASE_BLOCKER" };
  }
  if (!supported) return { reason: "memory-policy-unavailable", status: "UNAVAILABLE" };
  if (timedOut) {
    return {
      reason: "memory-overrun-observation-timeout",
      status: "RELEASE_BLOCKER",
    };
  }
  if (workloadCompleted) {
    return { reason: "memory-overrun-not-terminated", status: "RELEASE_BLOCKER" };
  }
  if (overrunTerminated) {
    return { reason: "memory-overrun-terminated", status: "APPLIED" };
  }
  return { reason: "memory-limit-not-proven", status: "RELEASE_BLOCKER" };
}

/** Any missing or unverified required check disables task receipt. */
export function evaluateRunnerEnablement(
  checks: unknown,
): ResourceLimitDecision {
  if (!Array.isArray(checks) || checks.length === 0) {
    return {
      blockedChecks: [],
      reason: "required-probes-missing",
      status: "DISABLED",
    };
  }
  const blockedChecks = checks
    .filter(
      (check) =>
        !isPlainRecord(check) ||
        typeof check.name !== "string" ||
        check.name.length === 0 ||
        typeof check.status !== "string" ||
        !ACCEPTED_GATE_STATUSES.has(check.status),
    )
    .map((check) =>
      isPlainRecord(check) && typeof check.name === "string"
        ? check.name
        : "invalid-check",
    );
  return blockedChecks.length === 0
    ? { blockedChecks: [], reason: "required-probes-verified", status: "ENABLED" }
    : {
        blockedChecks,
        reason: "required-probe-unverified",
        status: "DISABLED",
      };
}

function resourceResult(
  name: ResourceLimitName,
  status: ResourceLimitStatus,
  reason: string,
): ResourceLimitResult {
  return Object.freeze({ name, reason, status });
}

function unsupportedResource(name: ResourceLimitName): ResourceLimitResult {
  return resourceResult(name, "UNAVAILABLE", "macos-required");
}

function unavailableResource(
  name: ResourceLimitName,
  reason: string,
): ResourceLimitResult {
  return resourceResult(name, "UNAVAILABLE", reason);
}

function blockerResource(
  name: ResourceLimitName,
  reason: string,
): ResourceLimitResult {
  return resourceResult(name, "RELEASE_BLOCKER", reason);
}

function appliedResource(
  name: ResourceLimitName,
  reason: string,
): ResourceLimitResult {
  return resourceResult(name, "APPLIED", reason);
}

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
