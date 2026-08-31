import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

import {
  LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE,
  LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE,
  LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE,
  LOCAL_REPOSITORY_IDENTITY_PATH_OUTSIDE_REPOSITORY_CODE,
  LocalRepositoryIdentityError,
  normalizeRepositoryRelativePath,
  normalizeRepositoryRemote,
  readLocalGitRepositoryIdentity,
  toRepositoryRelativePath,
  verifyLocalRepositoryIdentity,
  type GitCommandRunner,
} from "@/src/local-runner/repository-identity.js";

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
    normalizedIdentifier: "acme/repository",
    baseBranch: "main",
    status: "ACTIVE",
    ...overrides,
  };
}

function errorCode(code: string): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof LocalRepositoryIdentityError);
    assert.equal(error.code, code);
    return true;
  };
}

function fakeGit(
  localRoot: string,
  options: { remote?: string; branchExists?: boolean } = {},
): GitCommandRunner {
  const root = resolve(localRoot);
  const repositoryTopLevel = realpathSync(localRoot);
  const remote = options.remote ?? "git@github.com:acme/repository.git";
  const branchExists = options.branchExists ?? true;

  return (args, cwd): string => {
    assert.ok(cwd === root || cwd === repositoryTopLevel);
    if (args[0] === "rev-parse") return repositoryTopLevel;
    if (args[0] === "remote") return remote;
    if (args[0] === "show-ref") {
      if (!branchExists) throw new Error("branch is missing");
      return "";
    }
    throw new Error("unexpected Git command");
  };
}

test("normalizes supported Git remote forms without accepting local paths", () => {
  assert.equal(
    normalizeRepositoryRemote("https://GitHub.com/Acme/Repository.git"),
    "acme/repository",
  );
  assert.equal(
    normalizeRepositoryRemote("ssh://git@github.com/Acme/Repository.git"),
    "acme/repository",
  );
  assert.equal(
    normalizeRepositoryRemote("git@github.com:Acme/Repository.git"),
    "acme/repository",
  );
  assert.equal(
    normalizeRepositoryRemote("https://gitlab.example/group/repository.git"),
    "gitlab.example/group/repository",
  );
  assert.equal(normalizeRepositoryRemote("acme/repository"), "acme/repository");

  for (const remote of [
    "/private/local-repository",
    "file:///private/local-repository",
    "https://user:pass@example.invalid/acme/repository.git",
    "ssh://user@example.invalid/acme/repository.git",
  ]) {
    assert.throws(
      () => normalizeRepositoryRemote(remote),
      errorCode("LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID"),
    );
  }
});

test("converts local paths to repository-relative paths and rejects escapes", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-05-07-s1-unit-"));
  try {
    mkdirSync(join(root, "src"));
    assert.equal(
      toRepositoryRelativePath(root, join(root, "src", "index.ts")),
      "src/index.ts",
    );
    assert.equal(toRepositoryRelativePath(root, root), ".");
    assert.throws(
      () => toRepositoryRelativePath(root, join(root, "..", "outside.ts")),
      errorCode(LOCAL_REPOSITORY_IDENTITY_PATH_OUTSIDE_REPOSITORY_CODE),
    );
    assert.throws(
      () => toRepositoryRelativePath(root, "src/index.ts"),
      errorCode(LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE),
    );
    assert.equal(normalizeRepositoryRelativePath("src\\index.ts"), "src/index.ts");
    assert.throws(
      () => normalizeRepositoryRelativePath("../outside.ts"),
      errorCode(LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE),
    );
    assert.throws(
      () => normalizeRepositoryRelativePath("/private/outside.ts"),
      errorCode(LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("verifies only an allowed same-Project binding and returns no local root", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-05-07-s1-unit-"));
  try {
    const result = verifyLocalRepositoryIdentity(
      {
        binding: binding(),
        repository: repository(),
        localRoot: root,
      },
      { runGit: fakeGit(root) },
    );

    assert.deepEqual(result, {
      repositoryRunnerBindingId: "binding-1",
      projectId: "project-1",
      repositoryId: "repository-1",
      runnerId: "runner-1",
      ownerUserId: "owner-1",
      normalizedRemote: "acme/repository",
      baseBranch: "main",
    });
    assert.equal(JSON.stringify(result).includes(root), false);

    const identity = readLocalGitRepositoryIdentity(root, {
      runGit: fakeGit(root),
    });
    assert.deepEqual(identity, { normalizedRemote: "acme/repository" });
    assert.equal(JSON.stringify(identity).includes(root), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("fails closed for remote replacement, missing base branch, and binding replacement", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-05-07-s1-unit-"));
  try {
    assert.throws(
      () =>
        verifyLocalRepositoryIdentity(
          {
            binding: binding(),
            repository: repository(),
            localRoot: root,
          },
          { runGit: fakeGit(root, { remote: "acme/repository" }) },
        ),
      errorCode("LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID"),
    );
    assert.throws(
      () =>
        verifyLocalRepositoryIdentity(
          {
            binding: binding(),
            repository: repository(),
            localRoot: root,
          },
          {
            runGit: fakeGit(root, {
              remote: "git@github.com:other/repository.git",
            }),
          },
        ),
      errorCode(LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE),
    );
    assert.throws(
      () =>
        verifyLocalRepositoryIdentity(
          {
            binding: binding(),
            repository: repository({ baseBranch: "release" }),
            localRoot: root,
          },
          { runGit: fakeGit(root, { branchExists: false }) },
        ),
      errorCode(LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE),
    );
    assert.throws(
      () =>
        verifyLocalRepositoryIdentity(
          {
            binding: binding({ projectId: "other-project" }),
            repository: repository(),
            localRoot: root,
          },
          { runGit: fakeGit(root) },
        ),
      errorCode(LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("does not expose a local root when Git inspection fails", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-05-07-s1-unit-"));
  try {
    assert.throws(
      () =>
        verifyLocalRepositoryIdentity(
          {
            binding: binding(),
            repository: repository(),
            localRoot: root,
          },
          {
            runGit: () => {
              throw new Error(`unexpected local path: ${root}`);
            },
          },
        ),
      (error: unknown) => {
        assert.ok(error instanceof LocalRepositoryIdentityError);
        assert.equal(
          error.code,
          "LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED",
        );
        assert.equal(error.message.includes(root), false);
        return true;
      },
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
