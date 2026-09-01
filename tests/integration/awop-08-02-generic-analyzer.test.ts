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
