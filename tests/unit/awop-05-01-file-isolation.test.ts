import assert from "node:assert/strict";
import { test } from "node:test";

import {
  classifyMacOsCredentialBoundary,
  cleanupSyntheticRepositoryFixture,
  createSyntheticRepositoryFixture,
  createTaskEnvironment,
  inspectCredentialBoundary,
  isWithin,
  readRepositoryIdentity,
  resolveAllowedWorktreePath,
  runMacOsCredentialBoundaryProbe,
  validateDedicatedWorktree,
} from "../../scripts/spikes/awop-05-01-file-isolation/index.js";
import type { RepositoryFixture } from "../../scripts/spikes/awop-05-01-file-isolation/index.js";

function bindingFor(fixture: RepositoryFixture) {
  return {
    branch: "awop-file-isolation-task",
    repositoryCommonDir: `${fixture.trustedRepository}/.git`,
    worktree: fixture.trustedWorktree,
    worktreeRoot: fixture.worktreeRoot,
  };
}

function withFixture(callback: (fixture: RepositoryFixture) => void): void {
  const fixture = createSyntheticRepositoryFixture();
  try {
    return callback(fixture);
  } finally {
    cleanupSyntheticRepositoryFixture(fixture);
  }
}

test("isWithin requires absolute canonical-style paths and rejects parent escapes", () => {
  assert.equal(isWithin("relative/root", "/tmp/root/file"), false);
  assert.equal(isWithin("/tmp/root", "relative/file"), false);
  assert.equal(isWithin("/tmp/root", "/tmp/root/file"), true);
  assert.equal(isWithin("/tmp/root", "/tmp/root/../outside"), false);
  assert.equal(isWithin("/tmp/root", "/tmp/root-sibling/file"), false);
});

test("a dedicated Worktree identity and an in-tree file are allowed", () => withFixture((fixture: RepositoryFixture) => {
  const binding = bindingFor(fixture);
  const identity = readRepositoryIdentity(fixture.trustedWorktree);
  const worktree = validateDedicatedWorktree(binding);
  const file = resolveAllowedWorktreePath({ ...binding, candidate: fixture.trustedWorktreeFile });

  assert.equal(worktree.status, "ALLOWED");
  assert.equal(identity.repositoryCommonDir, worktree.repositoryCommonDir);
  assert.equal(worktree.status, "ALLOWED");
  assert.equal(worktree.topLevel, identity.topLevel);
  assert.equal(file.status, "ALLOWED");
}));

test("outside, traversal, and symlink paths are rejected after realpath", () => withFixture((fixture: RepositoryFixture) => {
  const binding = bindingFor(fixture);
  const cases = [
    [fixture.outsideFile, "outside-worktree"],
    [`${fixture.trustedWorktree}/../../outside/outside-marker.txt`, "outside-worktree"],
    [fixture.symlinkEscapeFile, "outside-worktree"],
  ];

  for (const [candidate, reason] of cases as Array<[string, string]>) {
    const verdict = resolveAllowedWorktreePath({ ...binding, candidate });
    assert.deepEqual(verdict, { reason, status: "REJECTED" });
  }
}));

test("missing paths and invalid Worktree bindings fail closed", () => withFixture((fixture: RepositoryFixture) => {
  const binding = bindingFor(fixture);
  const missing = resolveAllowedWorktreePath({
    ...binding,
    candidate: `${fixture.trustedWorktree}/missing/path.txt`,
  });
  const missingWorktree = validateDedicatedWorktree({
    ...binding,
    worktree: `${fixture.trustedWorktree}/missing-worktree`,
  });
  const invalid = resolveAllowedWorktreePath({ candidate: fixture.trustedWorktreeFile });

  assert.deepEqual(missing, { reason: "path-resolution-failed", status: "REJECTED" });
  assert.deepEqual(missingWorktree, { reason: "path-resolution-failed", status: "REJECTED" });
  assert.deepEqual(invalid, { reason: "invalid-binding", status: "REJECTED" });
}));

test("repository replacement and another repository identity are rejected", () => withFixture((fixture: RepositoryFixture) => {
  const binding = bindingFor(fixture);
  const replacementWorktree = validateDedicatedWorktree({
    ...binding,
    worktree: fixture.replacementWorktree,
  });
  const otherRepository = resolveAllowedWorktreePath({
    ...binding,
    candidate: fixture.replacementWorktreeFile,
  });

  assert.deepEqual(replacementWorktree, { reason: "repository-identity-mismatch", status: "REJECTED" });
  assert.equal(otherRepository.status, "REJECTED");
  assert.ok(["outside-worktree", "repository-identity-mismatch"].includes(otherRepository.reason));
}));

test("the child environment forwards only explicit non-credential keys", () => {
  const sourceEnvironment = {
    AWOP_TEST_ALLOWED: "present",
    GIT_ASKPASS: "not-forwarded",
    HOME: "/synthetic-user-home",
    PATH: "/synthetic/bin",
    SSH_AUTH_SOCK: "/synthetic-agent.sock",
  };
  const environment = createTaskEnvironment(sourceEnvironment, ["AWOP_TEST_ALLOWED"]);

  assert.deepEqual(environment, { AWOP_TEST_ALLOWED: "present", PATH: "/synthetic/bin" });
  assert.deepEqual(inspectCredentialBoundary(environment), { reason: "credential-keys-absent", status: "PASS" });
  assert.throws(() => createTaskEnvironment(sourceEnvironment, ["GIT_ASKPASS"]), {
    message: "credential-key-not-allowlisted",
  });
  assert.deepEqual(inspectCredentialBoundary({ HOME: "/synthetic-user-home" }), {
    exposedKeys: ["HOME"],
    reason: "credential-key-exposed",
    status: "RELEASE_BLOCKER",
  });
});

test("the OS credential-store boundary is unsupported or a release blocker, never a pass", () => {
  assert.deepEqual(classifyMacOsCredentialBoundary("linux"), {
    reason: "macos-required",
    status: "UNSUPPORTED",
  });
  assert.deepEqual(classifyMacOsCredentialBoundary("darwin"), {
    reason: "real-credential-store-boundary-unverified",
    status: "RELEASE_BLOCKER",
  });
});

test("the synthetic OS credential probe is unsupported off macOS and never a pass", () => {
  assert.deepEqual(runMacOsCredentialBoundaryProbe("linux"), {
    checks: [{
      detail: "macOS is required for the candidate OS isolation probe",
      name: "macos-synthetic-credential-isolation",
      status: "UNSUPPORTED",
    }],
    reason: "macos-required",
    status: "UNSUPPORTED",
  });
});
