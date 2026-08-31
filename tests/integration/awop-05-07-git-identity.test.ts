import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE,
  LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE,
  LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE,
  LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  LocalRepositoryIdentityError,
  verifyLocalRepositoryIdentity,
} from "@/src/local-runner/repository-identity.js";

function runFixtureGit(args: readonly string[], cwd: string): string {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "/usr/bin:/bin:/usr/sbin:/sbin",
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_TERMINAL_PROMPT: "0",
      LC_ALL: "C",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  assert.equal(result.status, 0);
  return result.stdout.trim();
}

function createFixtureRepository(root: string): void {
  runFixtureGit(["init", "-q"], root);
  runFixtureGit(["checkout", "-qb", "main"], root);
  writeFileSync(join(root, "fixture.txt"), "synthetic fixture\n", "utf8");
  runFixtureGit(["add", "fixture.txt"], root);
  runFixtureGit(
    [
      "-c",
      "user.name=AWOP Test",
      "-c",
      "user.email=awop-test@example.invalid",
      "commit",
      "-qm",
      "synthetic fixture",
    ],
    root,
  );
  runFixtureGit(
    ["remote", "add", "origin", "git@github.com:acme/repository.git"],
    root,
  );
}

function binding(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    repositoryRunnerBindingId: "binding-1",
    projectId: "project-1",
    repositoryId: "repository-1",
    runnerId: "runner-1",
    ownerUserId: "owner-1",
    authorizedByUserId: "owner-1",
    status: "ALLOWED",
    repositoryStatus: "ACTIVE",
    runnerStatus: "PAUSED",
    runnerBindingStatus: "ACTIVE",
    ...overrides,
  };
}

function repository(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    projectId: "project-1",
    repositoryId: "repository-1",
    normalizedIdentifier: "https://github.com/acme/repository.git",
    baseBranch: "main",
    status: "ACTIVE",
    ...overrides,
  };
}

function expectCode(code: string, root: string): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof LocalRepositoryIdentityError);
    assert.equal(error.code, code);
    assert.equal(error.message.includes(root), false);
    return true;
  };
}

test("verifies a real Git Repository origin and local base branch", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-05-07-s1-git-"));
  try {
    createFixtureRepository(root);
    const result = verifyLocalRepositoryIdentity({
      binding: binding(),
      repository: repository(),
      localRoot: root,
    });

    assert.equal(result.projectId, "project-1");
    assert.equal(result.repositoryId, "repository-1");
    assert.equal(result.runnerId, "runner-1");
    assert.equal(result.normalizedRemote, "acme/repository");
    assert.equal(result.baseBranch, "main");
    assert.equal(JSON.stringify(result).includes(root), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects remote replacement, ambiguous origin, missing branch, and binding substitution", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-05-07-s1-git-"));
  try {
    createFixtureRepository(root);
    runFixtureGit(
      ["remote", "set-url", "origin", "git@github.com:other/repository.git"],
      root,
    );
    assert.throws(
      () =>
        verifyLocalRepositoryIdentity({
          binding: binding(),
          repository: repository(),
          localRoot: root,
        }),
      expectCode(LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE, root),
    );

    runFixtureGit(
      ["remote", "set-url", "origin", "git@github.com:acme/repository.git"],
      root,
    );
    runFixtureGit(
      ["remote", "set-url", "--add", "origin", "git@github.com:acme/other.git"],
      root,
    );
    assert.throws(
      () =>
        verifyLocalRepositoryIdentity({
          binding: binding(),
          repository: repository(),
          localRoot: root,
        }),
      expectCode(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE, root),
    );

    runFixtureGit(
      ["remote", "set-url", "--delete", "origin", "git@github.com:acme/other.git"],
      root,
    );
    assert.throws(
      () =>
        verifyLocalRepositoryIdentity({
          binding: binding(),
          repository: repository({ baseBranch: "release" }),
          localRoot: root,
        }),
      expectCode(LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE, root),
    );

    assert.throws(
      () =>
        verifyLocalRepositoryIdentity({
          binding: binding({ projectId: "other-project" }),
          repository: repository(),
          localRoot: root,
        }),
      expectCode(LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE, root),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
