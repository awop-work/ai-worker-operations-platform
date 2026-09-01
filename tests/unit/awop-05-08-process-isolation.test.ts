import assert from "node:assert/strict";
import { test } from "node:test";

import {
  PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE,
  PROCESS_ISOLATION_ENVIRONMENT_KEY_DENIED_CODE,
  PROCESS_ISOLATION_POLICY_INVALID_CODE,
  ProcessIsolationError,
  buildTaskProcessEnvironment,
  inspectTaskProcessEnvironment,
  isCredentialEnvironmentKey,
  assertTaskProcessIsolationPolicy,
} from "@/src/local-runner/process-isolation.js";

function expectIsolationCode(code: string): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof ProcessIsolationError);
    assert.equal(error.code, code);
    return true;
  };
}

test("builds an explicit child environment without inheriting credential keys", () => {
  const sourceEnvironment = {
    AWOP_ALLOWED: "allowed-value",
    AWOP_SECRET: "secret-value",
    HOME: "runner-owner-home",
    GIT_ASKPASS: "credential-helper",
    SSH_AUTH_SOCK: "runner-owner-agent",
    NODE_OPTIONS: "--require unexpected-module",
  };

  const environment = buildTaskProcessEnvironment(
    sourceEnvironment,
    ["AWOP_ALLOWED"],
  );

  assert.deepEqual(environment, {
    AWOP_ALLOWED: "allowed-value",
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_TERMINAL_PROMPT: "0",
    LC_ALL: "C",
    NODE_ENV: "production",
    PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
  });
  assert.equal(inspectTaskProcessEnvironment(environment).status, "SAFE");
  assert.equal(JSON.stringify(environment).includes("secret-value"), false);
  assert.equal(JSON.stringify(environment).includes("runner-owner-home"), false);
});

test("rejects credential, Git, SSH, and runtime-injection keys in the allowlist", () => {
  for (const key of [
    "HOME",
    "home",
    "GIT_ASKPASS",
    "git_askpass",
    "GIT_DIR",
    "SSH_AUTH_SOCK",
    "ssh_auth_sock",
    "AWS_PROFILE",
    "DOCKER_CONFIG",
    "KUBECONFIG",
    "NODE_OPTIONS",
    "AWOP_DEVICE_CREDENTIAL",
    "AWOP_SYNTHETIC_SECRET",
    "OTHER_REPOSITORY_PATH",
    "PATH",
  ]) {
    assert.equal(isCredentialEnvironmentKey(key), true);
    assert.throws(
      () => buildTaskProcessEnvironment({}, [key]),
      expectIsolationCode(PROCESS_ISOLATION_ENVIRONMENT_KEY_DENIED_CODE),
    );
  }
  assert.equal(isCredentialEnvironmentKey("AWOP_ALLOWED"), false);
  assert.equal(isCredentialEnvironmentKey("awop_allowed"), false);
  assert.equal(isCredentialEnvironmentKey("Other_Repository_Path"), true);
});

test("rejects malformed environment input and duplicate allowlist entries", () => {
  assert.doesNotThrow(() => buildTaskProcessEnvironment(process.env, []));
  assert.throws(
    () => buildTaskProcessEnvironment(null, []),
    expectIsolationCode(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE),
  );
  assert.throws(
    () => buildTaskProcessEnvironment({ AWOP_ALLOWED: "value" }, ["AWOP_ALLOWED", "AWOP_ALLOWED"]),
    expectIsolationCode(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE),
  );
  assert.throws(
    () => buildTaskProcessEnvironment({ AWOP_ALLOWED: 42 }, ["AWOP_ALLOWED"]),
    expectIsolationCode(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE),
  );
  assert.throws(
    () => buildTaskProcessEnvironment({ AWOP_ALLOWED: "value" }, ["bad-key"]),
    expectIsolationCode(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE),
  );
  for (const key of ["__proto__", "constructor", "prototype"]) {
    assert.throws(
      () => buildTaskProcessEnvironment({ value: "value" }, [key]),
      expectIsolationCode(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE),
    );
  }
});

test("environment inspection fails closed for exposed credential keys", () => {
  assert.deepEqual(
    inspectTaskProcessEnvironment({ HOME: "runner-owner-home" }),
    {
      exposedKeys: ["HOME"],
      reason: "credential-key-exposed",
      status: "RELEASE_BLOCKER",
    },
  );
  assert.deepEqual(
    inspectTaskProcessEnvironment({ git_askpass: "credential-helper" }),
    {
      exposedKeys: ["git_askpass"],
      reason: "credential-key-exposed",
      status: "RELEASE_BLOCKER",
    },
  );
  assert.deepEqual(
    inspectTaskProcessEnvironment({
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_TERMINAL_PROMPT: "0",
      LC_ALL: "C",
      NODE_ENV: "production",
      PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
    }),
    { reason: "credential-keys-absent", status: "SAFE" },
  );
  assert.deepEqual(inspectTaskProcessEnvironment(null), {
    reason: "invalid-environment",
    status: "RELEASE_BLOCKER",
  });
  const hiddenHome = {};
  Object.defineProperty(hiddenHome, "HOME", {
    configurable: true,
    enumerable: false,
    value: "runner-owner-home",
    writable: true,
  });
  assert.deepEqual(inspectTaskProcessEnvironment(hiddenHome), {
    exposedKeys: ["HOME"],
    reason: "credential-key-exposed",
    status: "RELEASE_BLOCKER",
  });
  assert.deepEqual(inspectTaskProcessEnvironment({ AWOP_ALLOWED: 42 }), {
    reason: "invalid-environment",
    status: "RELEASE_BLOCKER",
  });
});

test("the process-group start boundary rejects a forged mutable policy", () => {
  const forgedPolicy = Object.freeze({
    taskId: "task-1",
    worktreeId: "worktree-1",
    cwd: "/tmp",
    environment: Object.freeze({}),
    pathBoundary: "TASK_WORKTREE_ONLY",
    credentialBoundary: "EXPLICIT_ENVIRONMENT_ONLY",
    descendantBoundary: "INHERIT_CWD_AND_ENVIRONMENT",
    resolvePath: () => "/tmp",
    assertValid: () => undefined,
  });

  assert.throws(
    () => assertTaskProcessIsolationPolicy(forgedPolicy),
    expectIsolationCode(PROCESS_ISOLATION_POLICY_INVALID_CODE),
  );
});
