import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildRestrictedEnvironment,
  classifyLimitProbe,
  classifyMemoryEnforcementProbe,
  createResourcePolicy,
  evaluateRunnerEnablement,
  inspectEnvironmentBoundary,
  runEnvironmentBoundaryProbe,
} from "../../scripts/spikes/awop-05-01-resource-and-environment-limits/index.js";

test("resource policy uses bounded synthetic values and rejects unsafe overrides", () => {
  const policy = createResourcePolicy();

  assert.equal(Object.isFrozen(policy), true);
  assert.equal(policy.cpuSeconds, 1);
  assert.equal(policy.fileDescriptorLimit, 64);
  assert.throws(() => createResourcePolicy({ cpuSeconds: 0 }), {
    name: "TypeError",
    message: "invalid-cpu-limit",
  });
  assert.throws(() => createResourcePolicy({ memoryKilobytes: 1_000_000 }), {
    name: "TypeError",
    message: "invalid-memory-limit",
  });
  assert.throws(() => createResourcePolicy({ executionTimeoutMs: -1 }), {
    name: "TypeError",
    message: "invalid-execution-timeout",
  });
});

test("limit probe results distinguish applied, measured, unavailable, and unproven", () => {
  assert.deepEqual(classifyLimitProbe({ applied: true }), { reason: "limit-applied", status: "APPLIED" });
  assert.deepEqual(classifyLimitProbe({ measured: true }), { reason: "limit-measured-only", status: "MEASURED" });
  assert.deepEqual(classifyLimitProbe({ supported: false }), { reason: "limit-unsupported", status: "UNAVAILABLE" });
  assert.deepEqual(classifyLimitProbe(), { reason: "limit-not-proven", status: "RELEASE_BLOCKER" });
});

test("memory enforcement remains fail-closed unless overrun termination is observed", () => {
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
  assert.deepEqual(classifyMemoryEnforcementProbe({ overrunTerminated: true, workloadCompleted: true }), {
    reason: "memory-overrun-not-terminated",
    status: "RELEASE_BLOCKER",
  });
});

test("environment allowlist omits denied values and rejects credential keys", () => {
  const sourceEnvironment = {
    AWOP_ALLOWED: "present",
    AWOP_DENIED: "not-forwarded",
    GIT_ASKPASS: "not-forwarded",
    HOME: "/synthetic-user-home",
    PATH: "/synthetic/bin",
    SSH_AUTH_SOCK: "/synthetic-agent.sock",
  };
  const environment = buildRestrictedEnvironment(sourceEnvironment, ["AWOP_ALLOWED"]);

  assert.deepEqual(environment, { AWOP_ALLOWED: "present", PATH: "/synthetic/bin" });
  assert.deepEqual(inspectEnvironmentBoundary(environment), {
    reason: "credential-keys-absent",
    status: "PASS",
  });
  assert.throws(() => buildRestrictedEnvironment(sourceEnvironment, ["GIT_ASKPASS"]), {
    message: "credential-key-not-allowlisted",
  });
  assert.deepEqual(inspectEnvironmentBoundary({ HOME: "/synthetic-user-home" }), {
    exposedKeys: ["HOME"],
    reason: "credential-key-exposed",
    status: "RELEASE_BLOCKER",
  });
});

test("invalid environment input fails closed instead of inheriting process values", () => {
  assert.throws(() => buildRestrictedEnvironment(null, []), {
    name: "TypeError",
    message: "environment-object-required",
  });
  assert.throws(() => buildRestrictedEnvironment({ AWOP_ALLOWED: "present" }, []), {
    message: "path-environment-required",
  });
  assert.throws(() => buildRestrictedEnvironment({ PATH: "/synthetic/bin" }, ["HOME"]), {
    message: "credential-key-not-allowlisted",
  });
});

test("runner receipt is enabled only when every required check is applied or measured", () => {
  assert.deepEqual(evaluateRunnerEnablement([
    { name: "cpu", status: "APPLIED" },
    { name: "memory", status: "MEASURED" },
    { name: "environment", status: "PASS" },
  ]), {
    blockedChecks: [],
    reason: "required-probes-verified",
    status: "ENABLED",
  });
  assert.deepEqual(evaluateRunnerEnablement([
    { name: "cpu", status: "APPLIED" },
    { name: "memory", status: "UNAVAILABLE" },
  ]), {
    blockedChecks: ["memory"],
    reason: "required-probe-unverified",
    status: "DISABLED",
  });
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
});

test("synthetic child environment probe passes without reading credential stores", () => {
  assert.deepEqual(runEnvironmentBoundaryProbe(), {
    name: "environment-allowlist",
    reason: "explicit-environment-allowlist-applied",
    status: "APPLIED",
  });
});
