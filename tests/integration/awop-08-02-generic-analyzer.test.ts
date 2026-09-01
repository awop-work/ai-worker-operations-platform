import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE,
  GenericAnalyzerError,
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
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
  assert.equal(result.status, 0);
  return result.stdout.trim();
}

const LARGE_TREE_ENTRY_COUNT = 12_000;
const LARGE_PATH_SUFFIX = "x".repeat(88);
const MANY_NORMAL_FILE_COUNT = 2_048;

function largeSymlinkName(prefix: "base" | "target", index: number): string {
  return `${prefix}-${index.toString().padStart(5, "0")}-${LARGE_PATH_SUFFIX}`;
}

function addLargeSymlinkSet(
  root: string,
  prefix: "base" | "target",
): void {
  const linksRoot = join(root, "links");
  mkdirSync(linksRoot, { recursive: true });
  for (let index = 0; index < LARGE_TREE_ENTRY_COUNT; index += 1) {
    symlinkSync(
      "README.md",
      join(linksRoot, largeSymlinkName(prefix, index)),
    );
  }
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

function createEmbeddedRepository(root: string): void {
  runFixtureGit(["init", "-q"], root);
  runFixtureGit(["checkout", "-qb", "main"], root);
  writeFileSync(join(root, "module.txt"), "submodule fixture\n", "utf8");
  runFixtureGit(["add", "--all"], root);
  runFixtureGit(
    [
      "-c",
      "user.name=AWOP Test",
      "-c",
      "user.email=awop-test@example.invalid",
      "commit",
      "-qm",
      "embedded submodule fixture",
    ],
    root,
  );
}

function createAbnormalFixtureRepository(root: string): string {
  runFixtureGit(["init", "-q"], root);
  runFixtureGit(["checkout", "-qb", "main"], root);
  mkdirSync(join(root, "vendor", "module"), { recursive: true });
  createEmbeddedRepository(join(root, "vendor", "module"));
  writeFileSync(join(root, "README.md"), "abnormal fixture\n", "utf8");
  writeFileSync(
    join(root, "binary.dat"),
    Buffer.from([0x41, 0x00, 0x42, 0xff, 0x43]),
  );
  writeFileSync(join(root, "unreadable.txt"), "permission fixture\n", "utf8");
  symlinkSync("README.md", join(root, "link"));
  runFixtureGit(["add", "--all"], root);
  runFixtureGit(
    [
      "-c",
      "user.name=AWOP Test",
      "-c",
      "user.email=awop-test@example.invalid",
      "commit",
      "-qm",
      "generic analyzer abnormal fixture",
    ],
    root,
  );

  const unreadablePath = join(root, "unreadable.txt");
  chmodSync(unreadablePath, 0o000);
  return unreadablePath;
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

test("handles Git tree and diff output above the default child-process buffer", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-large-tree-diff-"));
  try {
    runFixtureGit(["init", "-q"], root);
    runFixtureGit(["checkout", "-qb", "main"], root);
    writeFileSync(join(root, "README.md"), "large fixture\n", "utf8");
    addLargeSymlinkSet(root, "base");
    runFixtureGit(["add", "--all"], root);
    runFixtureGit(
      [
        "-c",
        "user.name=AWOP Test",
        "-c",
        "user.email=awop-test@example.invalid",
        "commit",
        "-qm",
        "large tree base fixture",
      ],
      root,
    );
    const baseCommitSha = runFixtureGit(["rev-parse", "HEAD"], root);

    addLargeSymlinkSet(root, "target");
    runFixtureGit(["add", "--all"], root);
    runFixtureGit(
      [
        "-c",
        "user.name=AWOP Test",
        "-c",
        "user.email=awop-test@example.invalid",
        "commit",
        "-qm",
        "large tree target fixture",
      ],
      root,
    );
    const targetCommitSha = runFixtureGit(["rev-parse", "HEAD"], root);

    const treeOutput = runFixtureGit(
      ["ls-tree", "-z", "-r", "-t", "--full-tree", baseCommitSha],
      root,
    );
    const diffOutput = runFixtureGit(
      [
        "diff",
        "--name-status",
        "-z",
        "--find-renames",
        "--no-ext-diff",
        "--no-textconv",
        baseCommitSha,
        targetCommitSha,
        "--",
      ],
      root,
    );
    assert.ok(treeOutput.length > 1024 * 1024);
    assert.ok(diffOutput.length > 1024 * 1024);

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

    assert.equal(initial.targetCommitSha, baseCommitSha);
    assert.equal(initial.directories.length, 1);
    assert.equal(initial.files.length, LARGE_TREE_ENTRY_COUNT + 1);
    assert.equal(initial.changeProposals.length, LARGE_TREE_ENTRY_COUNT + 2);
    assert.equal(initial.files[0]?.path, "README.md");
    assert.equal(
      initial.files.at(-1)?.path,
      `links/${largeSymlinkName("base", LARGE_TREE_ENTRY_COUNT - 1)}`,
    );

    assert.equal(incremental.targetCommitSha, targetCommitSha);
    assert.equal(incremental.files.length, LARGE_TREE_ENTRY_COUNT);
    assert.equal(incremental.changeProposals.length, LARGE_TREE_ENTRY_COUNT);
    assert.equal(incremental.unsupportedFormats.length, LARGE_TREE_ENTRY_COUNT);
    assert.deepEqual(
      incremental.changeProposals.slice(0, 2).map(({ path, operation }) => ({
        path,
        operation,
      })),
      [
        { path: `links/${largeSymlinkName("target", 0)}`, operation: "ADD" },
        { path: `links/${largeSymlinkName("target", 1)}`, operation: "ADD" },
      ],
    );
    assert.equal(
      incremental.changeProposals.at(-1)?.path,
      `links/${largeSymlinkName("target", LARGE_TREE_ENTRY_COUNT - 1)}`,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("classifies many normal files through a bounded Git object batch", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-many-files-"));
  try {
    runFixtureGit(["init", "-q"], root);
    runFixtureGit(["checkout", "-qb", "main"], root);
    const filesRoot = join(root, "files");
    mkdirSync(filesRoot, { recursive: true });
    for (let index = 0; index < MANY_NORMAL_FILE_COUNT; index += 1) {
      writeFileSync(
        join(filesRoot, `normal-${index.toString().padStart(4, "0")}.txt`),
        "normal fixture\n",
        "utf8",
      );
    }
    runFixtureGit(["add", "--all"], root);
    runFixtureGit(
      [
        "-c",
        "user.name=AWOP Test",
        "-c",
        "user.email=awop-test@example.invalid",
        "commit",
        "-qm",
        "many normal files fixture",
      ],
      root,
    );

    const result = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha: runFixtureGit(["rev-parse", "HEAD"], root),
    });

    assert.equal(result.directories.length, 1);
    assert.equal(result.files.length, MANY_NORMAL_FILE_COUNT);
    assert.equal(result.changeProposals.length, MANY_NORMAL_FILE_COUNT + 1);
    assert.deepEqual(result.unsupportedFormats, []);
    assert.deepEqual(result.unconfirmedItems, []);
    assert.equal(result.files[0]?.path, "files/normal-0000.txt");
    assert.equal(
      result.files.at(-1)?.path,
      `files/normal-${(MANY_NORMAL_FILE_COUNT - 1)
        .toString()
        .padStart(4, "0")}.txt`,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("classifies a Git blob larger than the child-process default buffer", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-large-blob-"));
  try {
    runFixtureGit(["init", "-q"], root);
    runFixtureGit(["checkout", "-qb", "main"], root);
    writeFileSync(
      join(root, "large-binary.dat"),
      Buffer.concat([Buffer.from([0x00]), Buffer.alloc(1024 * 1024, 0x61)]),
    );
    runFixtureGit(["add", "--all"], root);
    runFixtureGit(
      [
        "-c",
        "user.name=AWOP Test",
        "-c",
        "user.email=awop-test@example.invalid",
        "commit",
        "-qm",
        "large blob fixture",
      ],
      root,
    );

    const result = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha: runFixtureGit(["rev-parse", "HEAD"], root),
    });

    assert.deepEqual(result.files.map(({ path }) => path), [
      "large-binary.dat",
    ]);
    assert.deepEqual(result.unsupportedFormats, [
      { path: "large-binary.dat", format: "BINARY" },
    ]);
    assert.deepEqual(result.unconfirmedItems, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("classifies a large normal Git blob without marking it unreadable", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-large-text-"));
  try {
    runFixtureGit(["init", "-q"], root);
    runFixtureGit(["checkout", "-qb", "main"], root);
    writeFileSync(
      join(root, "large-text.txt"),
      Buffer.alloc(1024 * 1024 + 1, 0x61),
    );
    runFixtureGit(["add", "--all"], root);
    runFixtureGit(
      [
        "-c",
        "user.name=AWOP Test",
        "-c",
        "user.email=awop-test@example.invalid",
        "commit",
        "-qm",
        "large text blob fixture",
      ],
      root,
    );

    const result = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha: runFixtureGit(["rev-parse", "HEAD"], root),
    });

    assert.deepEqual(result.files.map(({ path }) => path), ["large-text.txt"]);
    assert.deepEqual(result.unsupportedFormats, []);
    assert.deepEqual(result.unconfirmedItems, []);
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

test("preserves file/symlink type changes and ignores a dirty Worktree for an explicit target", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-type-change-"));
  try {
    runFixtureGit(["init", "-q"], root);
    runFixtureGit(["checkout", "-qb", "main"], root);
    writeFileSync(join(root, "other.txt"), "other base\n", "utf8");
    writeFileSync(join(root, "target-symlink.txt"), "symlink base\n", "utf8");
    symlinkSync("other.txt", join(root, "type-change.txt"));
    runFixtureGit(["add", "--all"], root);
    runFixtureGit(
      [
        "-c",
        "user.name=AWOP Test",
        "-c",
        "user.email=awop-test@example.invalid",
        "commit",
        "-qm",
        "type change base fixture",
      ],
      root,
    );
    const baseCommitSha = runFixtureGit(["rev-parse", "HEAD"], root);

    rmSync(join(root, "type-change.txt"));
    writeFileSync(join(root, "type-change.txt"), "regular target\n", "utf8");
    rmSync(join(root, "target-symlink.txt"));
    symlinkSync("other.txt", join(root, "target-symlink.txt"));
    writeFileSync(join(root, "other.txt"), "other target\n", "utf8");
    runFixtureGit(["add", "--all"], root);
    runFixtureGit(
      [
        "-c",
        "user.name=AWOP Test",
        "-c",
        "user.email=awop-test@example.invalid",
        "commit",
        "-qm",
        "type change target fixture",
      ],
      root,
    );
    const targetCommitSha = runFixtureGit(["rev-parse", "HEAD"], root);

    // Make the selected target's regular File differ in the current Worktree.
    rmSync(join(root, "type-change.txt"));
    symlinkSync("other.txt", join(root, "type-change.txt"));

    const result = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha,
      targetCommitSha,
      analysisMode: "INCREMENTAL",
    });

    assert.deepEqual(result.analysisScope.paths, [
      "other.txt",
      "target-symlink.txt",
      "type-change.txt",
    ]);
    assert.deepEqual(result.unsupportedFormats, [
      { path: "target-symlink.txt", format: "SYMLINK" },
    ]);
    assert.deepEqual(result.unconfirmedItems, []);
    assert.deepEqual(
      result.changeProposals.map(({ path, operation, entryKind }) => ({
        path,
        operation,
        entryKind,
      })),
      [
        { path: "other.txt", operation: "MODIFY", entryKind: "FILE" },
        {
          path: "target-symlink.txt",
          operation: "MODIFY",
          entryKind: "SYMLINK",
        },
        { path: "type-change.txt", operation: "MODIFY", entryKind: "FILE" },
      ],
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("does not use the current Worktree when analyzing a historical commit", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-historical-"));
  try {
    runFixtureGit(["init", "-q"], root);
    runFixtureGit(["checkout", "-qb", "main"], root);
    writeFileSync(join(root, "historical.txt"), "historical fixture\n", "utf8");
    runFixtureGit(["add", "--all"], root);
    runFixtureGit(
      [
        "-c",
        "user.name=AWOP Test",
        "-c",
        "user.email=awop-test@example.invalid",
        "commit",
        "-qm",
        "historical fixture",
      ],
      root,
    );
    const historicalCommitSha = runFixtureGit(["rev-parse", "HEAD"], root);

    writeFileSync(join(root, "current.txt"), "current fixture\n", "utf8");
    runFixtureGit(["add", "--all"], root);
    runFixtureGit(
      [
        "-c",
        "user.name=AWOP Test",
        "-c",
        "user.email=awop-test@example.invalid",
        "commit",
        "-qm",
        "current fixture",
      ],
      root,
    );
    rmSync(join(root, "historical.txt"));
    symlinkSync("current.txt", join(root, "historical.txt"));

    const result = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha: historicalCommitSha,
    });

    assert.deepEqual(result.files.map(({ path }) => path), ["historical.txt"]);
    assert.deepEqual(result.unsupportedFormats, []);
    assert.deepEqual(result.unconfirmedItems, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("records binary, symlink, submodule, and unreadable entries deterministically", () => {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-abnormal-"));
  let unreadablePath: string | undefined;
  try {
    unreadablePath = createAbnormalFixtureRepository(root);
    const baseCommitSha = runFixtureGit(["rev-parse", "HEAD"], root);

    const first: GenericAnalyzerResult = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha,
    });
    const second = analyzeGenericRepository({
      repositoryRoot: root,
      baseCommitSha,
    });

    assert.deepEqual(first, second);
    assert.deepEqual(first.analysisScope, {
      mode: "INITIAL",
      kind: "REPOSITORY",
      paths: [
        "README.md",
        "binary.dat",
        "link",
        "unreadable.txt",
        "vendor",
        "vendor/module",
      ],
    });
    assert.deepEqual(first.unsupportedFormats, [
      { path: "binary.dat", format: "BINARY" },
      { path: "link", format: "SYMLINK" },
      { path: "vendor/module", format: "SUBMODULE" },
    ]);
    assert.deepEqual(first.unconfirmedItems, [
      { path: "unreadable.txt", reason: "UNREADABLE_FILE" },
    ]);
    assert.deepEqual(
      first.files.map(({ path, entryKind }) => ({ path, entryKind })),
      [
        { path: "README.md", entryKind: "FILE" },
        { path: "binary.dat", entryKind: "FILE" },
        { path: "link", entryKind: "SYMLINK" },
        { path: "unreadable.txt", entryKind: "FILE" },
        { path: "vendor/module", entryKind: "SUBMODULE" },
      ],
    );
    assert.equal(JSON.stringify(first).includes(root), false);
  } finally {
    if (unreadablePath !== undefined) chmodSync(unreadablePath, 0o644);
    rmSync(root, { recursive: true, force: true });
  }
});

test("fails safely for an unusable repository and a missing commit", () => {
  const brokenRoot = mkdtempSync(join(tmpdir(), "awop-08-02-broken-"));
  const validRoot = mkdtempSync(join(tmpdir(), "awop-08-02-missing-commit-"));
  try {
    writeFileSync(join(brokenRoot, ".git"), "gitdir: missing\n", "utf8");
    assert.throws(
      () => analyzeGenericRepository({ repositoryRoot: brokenRoot }),
      (error: unknown) => {
        assert.ok(error instanceof GenericAnalyzerError);
        assert.equal(error.code, GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE);
        assert.doesNotMatch(error.message, /missing|awop-08-02-broken/iu);
        return true;
      },
    );

    createFixtureRepository(validRoot);
    assert.throws(
      () =>
        analyzeGenericRepository({
          repositoryRoot: validRoot,
          baseCommitSha: "does-not-exist",
        }),
      (error: unknown) => {
        assert.ok(error instanceof GenericAnalyzerError);
        assert.equal(error.code, GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE);
        assert.doesNotMatch(error.message, /does-not-exist|awop-08-02-missing/iu);
        return true;
      },
    );
  } finally {
    rmSync(brokenRoot, { recursive: true, force: true });
    rmSync(validRoot, { recursive: true, force: true });
  }
});
