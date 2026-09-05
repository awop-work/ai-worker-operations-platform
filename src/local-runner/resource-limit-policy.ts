import type {
  ResourceLimitDecision,
  ResourceLimitName,
  ResourceLimitPolicy,
  ResourceLimitResult,
  ResourceLimitStatus,
} from "./resource-limits.js";
import {
  RESOURCE_LIMITS_INPUT_INVALID_CODE,
  RESOURCE_LIMITS_POLICY_INVALID_CODE,
  ResourceLimitsError,
  type ResourceLimitsErrorCode,
} from "./resource-limits.js";

const RESOURCE_POLICY_FIELDS = new Set([
  "cpuObservationMs",
  "cpuSeconds",
  "executionForceMs",
  "executionTimeoutMs",
  "memoryKilobytes",
  "memoryProbeTimeoutMs",
]);
const RESOURCE_LIMIT_POLICIES = new WeakSet<object>();
const ACCEPTED_GATE_STATUSES: ReadonlySet<string> = new Set([
  "APPLIED",
  "MEASURED",
  "PASS",
]);

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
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

export function readRecord(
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

export function readOptional(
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

export function assertSafeInteger(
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

export function assertPolicyValues(policy: {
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

export function attachPolicySafeJson(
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

export function isIssuedPolicy(value: unknown): value is ResourceLimitPolicy {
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

export function normalizePolicy(value: unknown): ResourceLimitPolicy {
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

export function resourceResult(
  name: ResourceLimitName,
  status: ResourceLimitStatus,
  reason: string,
): ResourceLimitResult {
  return Object.freeze({ name, reason, status });
}

export function unsupportedResource(name: ResourceLimitName): ResourceLimitResult {
  return resourceResult(name, "UNAVAILABLE", "macos-required");
}

export function unavailableResource(
  name: ResourceLimitName,
  reason: string,
): ResourceLimitResult {
  return resourceResult(name, "UNAVAILABLE", reason);
}

export function blockerResource(
  name: ResourceLimitName,
  reason: string,
): ResourceLimitResult {
  return resourceResult(name, "RELEASE_BLOCKER", reason);
}

export function appliedResource(
  name: ResourceLimitName,
  reason: string,
): ResourceLimitResult {
  return resourceResult(name, "APPLIED", reason);
}
