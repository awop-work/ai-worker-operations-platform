import assert from "node:assert/strict";
import { test } from "node:test";

import {
  RESOURCE_LIMITS_GATE_INVALID_CODE,
  RESOURCE_LIMITS_INPUT_INVALID_CODE,
  RESOURCE_LIMITS_POLICY_INVALID_CODE,
  ResourceLimitsError,
  assertResourceLimitGate,
  assertResourcePolicy,
  classifyLimitProbe,
  classifyMemoryEnforcementProbe,
  createResourcePolicy,
  evaluateRunnerEnablement,
} from "@/src/local-runner/resource-limits.js";

function expectResourceCode(code: string): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof ResourceLimitsError);
    assert.equal(error.code, code);
    return true;
  };
}

test("creates a bounded immutable resource policy without exposing values", () => {
  const policy = createResourcePolicy();

  assert.equal(Object.isFrozen(policy), true);
  assert.equal(policy.cpuSeconds, 1);
  assert.equal(policy.memoryKilobytes, 64 * 1024);
  assert.equal(policy.executionTimeoutMs, 150);
  assert.deepEqual(JSON.parse(JSON.stringify(policy)), {
    cpuObservationMs: 2_200,
    cpuSeconds: 1,
    executionForceMs: 500,
    executionTimeoutMs: 150,
    memoryKilobytes: 64 * 1024,
    memoryProbeTimeoutMs: 3_000,
  });

  assert.throws(
    () => createResourcePolicy({ cpuSeconds: 0 }),
    expectResourceCode(RESOURCE_LIMITS_POLICY_INVALID_CODE),
  );
  assert.throws(
    () => createResourcePolicy({ memoryKilobytes: 1_000_000 }),
    expectResourceCode(RESOURCE_LIMITS_POLICY_INVALID_CODE),
  );
  assert.throws(
    () => createResourcePolicy({ unknownLimit: 1 }),
    expectResourceCode(RESOURCE_LIMITS_INPUT_INVALID_CODE),
  );
  assert.throws(
    () => createResourcePolicy(null),
    expectResourceCode(RESOURCE_LIMITS_INPUT_INVALID_CODE),
  );
});

test("classifies applied, measured, unavailable, and unproven limits", () => {
  assert.deepEqual(classifyLimitProbe({ applied: true }), {
    reason: "limit-applied",
    status: "APPLIED",
  });
  assert.deepEqual(classifyLimitProbe({ measured: true }), {
    reason: "limit-measured-only",
    status: "MEASURED",
  });
  assert.deepEqual(classifyLimitProbe({ supported: false }), {
    reason: "limit-unsupported",
    status: "UNAVAILABLE",
  });
  assert.deepEqual(classifyLimitProbe(), {
    reason: "limit-not-proven",
    status: "RELEASE_BLOCKER",
  });
  assert.deepEqual(classifyLimitProbe(null), {
    reason: "limit-input-invalid",
    status: "RELEASE_BLOCKER",
  });
});

test("memory enforcement remains fail-closed until overrun termination is observed", () => {
  assert.deepEqual(classifyMemoryEnforcementProbe({ supported: false }), {
    reason: "memory-policy-unavailable",
    status: "UNAVAILABLE",
  });
  assert.deepEqual(classifyMemoryEnforcementProbe({ workloadCompleted: true }), {
    reason: "memory-overrun-not-terminated",
    status: "RELEASE_BLOCKER",
  });
  assert.deepEqual(classifyMemoryEnforcementProbe({ timedOut: true }), {
    reason: "memory-overrun-observation-timeout",
    status: "RELEASE_BLOCKER",
  });
  assert.deepEqual(classifyMemoryEnforcementProbe({ overrunTerminated: true }), {
    reason: "memory-overrun-terminated",
    status: "APPLIED",
  });
  assert.deepEqual(
    classifyMemoryEnforcementProbe({
      overrunTerminated: true,
      workloadCompleted: true,
    }),
    {
      reason: "memory-overrun-not-terminated",
      status: "RELEASE_BLOCKER",
    },
  );
});

test("runner receipt is enabled only when every required check is verified", () => {
  assert.deepEqual(
    evaluateRunnerEnablement([
      { name: "cpu-limit", status: "APPLIED" },
      { name: "memory-limit", status: "MEASURED" },
      { name: "execution-time-limit", status: "PASS" },
    ]),
    {
      blockedChecks: [],
      reason: "required-probes-verified",
      status: "ENABLED",
    },
  );
  assert.deepEqual(
    evaluateRunnerEnablement([
      { name: "cpu-limit", status: "APPLIED" },
      { name: "memory-limit", status: "UNAVAILABLE" },
    ]),
    {
      blockedChecks: ["memory-limit"],
      reason: "required-probe-unverified",
      status: "DISABLED",
    },
  );
  assert.deepEqual(evaluateRunnerEnablement([]), {
    blockedChecks: [],
    reason: "required-probes-missing",
    status: "DISABLED",
  });
  assert.deepEqual(evaluateRunnerEnablement([null]), {
    blockedChecks: ["invalid-check"],
    reason: "required-probe-unverified",
    status: "DISABLED",
  });
  assert.deepEqual(evaluateRunnerEnablement([{ status: "APPLIED" }]), {
    blockedChecks: ["invalid-check"],
    reason: "required-probe-unverified",
    status: "DISABLED",
  });
});

test("policy and gate membership cannot be forged from copied frozen objects", () => {
  const policy = createResourcePolicy();
  const copiedPolicy = Object.freeze({ ...policy });
  assert.throws(
    () => assertResourcePolicy(copiedPolicy),
    expectResourceCode(RESOURCE_LIMITS_POLICY_INVALID_CODE),
  );

  const copiedGate = Object.freeze({
    checks: Object.freeze([{ name: "cpu-limit", status: "APPLIED", reason: "copied" }]),
    decision: Object.freeze({ blockedChecks: [], reason: "required-probes-verified", status: "ENABLED" }),
    policy,
    status: "ENABLED",
    assertValid: () => undefined,
    start: () => undefined,
    stop: async () => ({ status: "SAFE_STOP", signal: null, reason: "group-not-running" }),
  });
  assert.throws(
    () => assertResourceLimitGate(copiedGate),
    expectResourceCode(RESOURCE_LIMITS_GATE_INVALID_CODE),
  );
});
