import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  analyzeGenericRepository,
  type GenericAnalyzerResult,
} from "@/src/control-server/analysis/generic-analyzer.js";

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
  mkdirSync(join(root, "src", "nested"), { recursive: true });
  mkdirSync(join(root, "docs"), { recursive: true });
  writeFileSync(join(root, "README.md"), "fixture\n", "utf8");
  writeFileSync(join(root, "src", "nested", "module.ts"), "export {};\n", "utf8");
  writeFileSync(join(root, "docs", "guide.md"), "# Fixture\n", "utf8");
  runFixtureGit(["add", "--all"], root);
  runFixtureGit(
    [
      "-c",
      "user.name=AWOP Test",
      "-c",
      "user.email=awop-test@example.invalid",
      "commit",
      "-qm",
      "generic analyzer fixture",
    ],
    root,
  );
}

function updateFixtureRepository(root: string): void {
  writeFileSync(join(root, "README.md"), "fixture updated\n", "utf8");
  rmSync(join(root, "docs", "guide.md"));
  runFixtureGit(["mv", "src/nested/module.ts", "src/renamed.ts"], root);
  writeFileSync(join(root, "added.ts"), "export const added = true;\n", "utf8");
  runFixtureGit(["add", "--all"], root);
  runFixtureGit(
    [
      "-c",
      "user.name=AWOP Test",
      "-c",
      "user.email=awop-test@example.invalid",
      "commit",
      "-qm",
      "generic analyzer incremental fixture",
    ],
    root,
  );
}

test("analyzes a local Git fixture at a stable repository-relative boundary", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-integration-"));
  try {
    createFixtureRepository(root);
    const commitSha = runFixtureGit(["rev-parse", "HEAD"], root);
    const treeSha = runFixtureGit(["rev-parse", "HEAD^{tree}"], root);

    const first: GenericAnalyzerResult = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha: commitSha,
    });
    const second = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha: commitSha,
    });

    assert.equal(first.baseCommitSha, commitSha);
    assert.equal(first.gitTreeSha, treeSha);
    assert.deepEqual(first.directories.map((entry) => entry.path), [
      "docs",
      "src",
      "src/nested",
    ]);
    assert.deepEqual(first.files.map((entry) => entry.path), [
      "README.md",
      "docs/guide.md",
      "src/nested/module.ts",
    ]);
    assert.equal(first.changeProposals.length, 6);
    assert.deepEqual(first, second);
    assert.equal(JSON.stringify(first).includes(root), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("switches from full initial analysis to the specified Git diff", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-incremental-"));
  try {
    createFixtureRepository(root);
    const baseCommitSha = runFixtureGit(["rev-parse", "HEAD"], root);
    updateFixtureRepository(root);
    const targetCommitSha = runFixtureGit(["rev-parse", "HEAD"], root);

    const initial = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha,
    });
    const incremental = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha,
      targetCommitSha,
      analysisMode: "INCREMENTAL",
    });

    assert.equal(initial.analysisMode, "INITIAL");
    assert.equal(initial.targetCommitSha, baseCommitSha);
    assert.equal(initial.files.length, 3);
    assert.equal(incremental.analysisMode, "INCREMENTAL");
    assert.equal(incremental.baseCommitSha, baseCommitSha);
    assert.equal(incremental.targetCommitSha, targetCommitSha);
    assert.deepEqual(incremental.files.map((entry) => entry.path), [
      "README.md",
      "added.ts",
      "docs/guide.md",
      "src/renamed.ts",
    ]);
    assert.deepEqual(
      incremental.changeProposals.map((change) => ({
        path: change.path,
        operation: change.operation,
        ...(change.previousPath === undefined
          ? {}
          : { previousPath: change.previousPath }),
      })),
      [
        { path: "README.md", operation: "MODIFY" },
        { path: "added.ts", operation: "ADD" },
        { path: "docs/guide.md", operation: "DELETE" },
        {
          path: "src/renamed.ts",
          operation: "RENAME",
          previousPath: "src/nested/module.ts",
        },
      ],
    );
    assert.equal(incremental.gitTree.commitSha, targetCommitSha);
    assert.equal(incremental.gitTree.entries.some(({ path }) => path === "README.md"), true);
    assert.equal(incremental.gitTree.entries.some(({ path }) => path === "docs/guide.md"), false);
    assert.deepEqual(
      incremental,
      analyzeGenericRepository({
        repositoryRoot: root,
        baseCommitSha,
        targetCommitSha,
        analysisMode: "INCREMENTAL",
      }),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
