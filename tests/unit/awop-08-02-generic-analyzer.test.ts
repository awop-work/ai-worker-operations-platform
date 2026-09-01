import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  ANALYZER_INTERFACE_VERSION,
  GENERIC_ANALYZER_GIT_TREE_INVALID_CODE,
  GENERIC_ANALYZER_ID,
  GENERIC_ANALYZER_PATH_INVALID_CODE,
  GENERIC_ANALYZER_VERSION,
  GenericAnalyzerError,
  type GenericAnalyzerGitRunner,
  type GenericAnalyzerResult,
  createGenericAnalyzer,
  normalizeRepositoryRelativePath,
  toRepositoryRelativePath,
} from "@/src/control-server/analysis/generic-analyzer.js";

const COMMIT_SHA = "a".repeat(40);
const TREE_SHA = "b".repeat(40);
const TARGET_COMMIT_SHA = "c".repeat(40);
const TARGET_TREE_SHA = "d".repeat(40);

function treeEntry(
  mode: string,
  type: string,
  objectId: string,
  path: string,
): string {
  return `${mode} ${type} ${objectId}\t${path}\u0000`;
}

function fakeGitRunner(
  repositoryRoot: string,
  calls: string[][],
): GenericAnalyzerGitRunner {
  const canonicalRepositoryRoot = realpathSync(repositoryRoot);
  return (args, cwd): string => {
    assert.equal(cwd, canonicalRepositoryRoot);
    calls.push([...args]);

    if (args.join(" ") === "rev-parse --show-toplevel") {
      return `${canonicalRepositoryRoot}\n`;
    }
    if (args.join(" ") === "rev-parse --verify --end-of-options HEAD^{commit}") {
      return `${COMMIT_SHA}\n`;
    }
    if (
      args.join(" ") ===
      `rev-parse --verify --end-of-options ${COMMIT_SHA}^{tree}`
    ) {
      return `${TREE_SHA}\n`;
    }
    if (
      args.join(" ") ===
      `ls-tree -z -r -t --full-tree ${COMMIT_SHA}`
    ) {
      return [
        treeEntry("100644", "blob", "c".repeat(40), "zeta.txt"),
        treeEntry("100755", "blob", "d".repeat(40), "src/run.sh"),
        treeEntry("040000", "tree", "e".repeat(40), "src"),
        treeEntry("160000", "commit", "f".repeat(40), "vendor/module"),
        treeEntry("100644", "blob", "a".repeat(40), "README.md"),
        treeEntry("120000", "blob", "1".repeat(40), "link"),
        treeEntry("040000", "tree", "2".repeat(40), "lib"),
        treeEntry("100644", "blob", "3".repeat(40), "lib/a.ts"),
      ].join("");
    }
    if (args[0] === "cat-file" && args[1] === "-s") {
      return "14\n";
    }
    if (args[0] === "cat-file" && args[1] === "blob") {
      return "fixture text\n";
    }
    throw new Error("unexpected fake Git command");
  };
}

function withTemporaryRoot<T>(callback: (root: string) => T): T {
  const root = mkdtempSync(join(tmpdir(), "awop-08-02-unit-"));
  try {
    return callback(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("normalizes repository-relative paths and rejects root escapes", () => {
  assert.equal(
    normalizeRepositoryRelativePath("./src\\module/../index.ts"),
    "src/index.ts",
  );
  assert.equal(normalizeRepositoryRelativePath("./"), ".");
  assert.throws(
    () => normalizeRepositoryRelativePath("../../outside.txt"),
    (error: unknown) => {
      assert.ok(error instanceof GenericAnalyzerError);
      assert.equal(error.code, GENERIC_ANALYZER_PATH_INVALID_CODE);
      return true;
    },
  );
  assert.throws(
    () => normalizeRepositoryRelativePath("/outside.txt"),
    (error: unknown) => {
      assert.ok(error instanceof GenericAnalyzerError);
      assert.equal(error.code, GENERIC_ANALYZER_PATH_INVALID_CODE);
      return true;
    },
  );
});

test("converts absolute paths to repository-relative paths", () =>
  withTemporaryRoot((root) => {
    assert.equal(
      toRepositoryRelativePath(root, join(root, "src", "index.ts")),
      "src/index.ts",
    );
    assert.equal(toRepositoryRelativePath(root, root), ".");
    assert.throws(
      () => toRepositoryRelativePath(root, join(root, "..", "outside.txt")),
      (error: unknown) => {
        assert.ok(error instanceof GenericAnalyzerError);
        assert.equal(error.code, GENERIC_ANALYZER_PATH_INVALID_CODE);
        return true;
      },
    );
  }));

test("enumerates Git tree entries and emits deterministic file changes", () =>
  withTemporaryRoot((root) => {
    const calls: string[][] = [];
    const analyzer = createGenericAnalyzer({
      runGit: fakeGitRunner(root, calls),
    });
    const result: GenericAnalyzerResult = analyzer.analyze({
      repositoryRoot: root,
    });

    assert.equal(result.analyzerId, GENERIC_ANALYZER_ID);
    assert.equal(result.interfaceVersion, ANALYZER_INTERFACE_VERSION);
    assert.equal(result.analyzerVersion, GENERIC_ANALYZER_VERSION);
    assert.equal(result.baseCommitSha, COMMIT_SHA);
    assert.equal(result.gitTreeSha, TREE_SHA);
    assert.equal(result.gitTree.commitSha, COMMIT_SHA);
    assert.equal(result.gitTree.treeSha, TREE_SHA);
    assert.deepEqual(result.analysisScope, {
      mode: "INITIAL",
      kind: "REPOSITORY",
      paths: [
        "README.md",
        "lib",
        "lib/a.ts",
        "link",
        "src",
        "src/run.sh",
        "vendor/module",
        "zeta.txt",
      ],
    });
    assert.deepEqual(result.directories.map((entry) => entry.path), [
      "lib",
      "src",
    ]);
    assert.deepEqual(result.files.map((entry) => entry.path), [
      "README.md",
      "lib/a.ts",
      "link",
      "src/run.sh",
      "vendor/module",
      "zeta.txt",
    ]);
    assert.deepEqual(
      result.changeProposals.map(({ path, changeKind, operation }) => ({
        path,
        changeKind,
        operation,
      })),
      [
        { path: "README.md", changeKind: "FILE", operation: "ADD" },
        { path: "lib", changeKind: "DIRECTORY", operation: "ADD" },
        { path: "lib/a.ts", changeKind: "FILE", operation: "ADD" },
        { path: "link", changeKind: "FILE", operation: "ADD" },
        { path: "src", changeKind: "DIRECTORY", operation: "ADD" },
        { path: "src/run.sh", changeKind: "FILE", operation: "ADD" },
        { path: "vendor/module", changeKind: "FILE", operation: "ADD" },
        { path: "zeta.txt", changeKind: "FILE", operation: "ADD" },
      ],
    );
    assert.deepEqual(result.unsupportedFormats, [
      { path: "link", format: "SYMLINK" },
      { path: "vendor/module", format: "SUBMODULE" },
    ]);
    assert.deepEqual(result.unconfirmedItems, []);
    assert.equal(JSON.stringify(result).includes(root), false);
    assert.equal(Object.isFrozen(result), true);
    assert.equal(Object.isFrozen(result.analysisScope), true);
    assert.equal(Object.isFrozen(result.analysisScope.paths), true);
    assert.equal(Object.isFrozen(result.unsupportedFormats), true);
    assert.equal(Object.isFrozen(result.unconfirmedItems), true);
    assert.equal(Object.isFrozen(result.changeProposals), true);
    assert.deepEqual(calls.map((args) => args.join(" ")), [
      "rev-parse --show-toplevel",
      "rev-parse --verify --end-of-options HEAD^{commit}",
      `rev-parse --verify --end-of-options ${COMMIT_SHA}^{tree}`,
      `ls-tree -z -r -t --full-tree ${COMMIT_SHA}`,
      `cat-file -s ${"a".repeat(40)}`,
      `cat-file blob ${"a".repeat(40)}`,
      `cat-file -s ${"3".repeat(40)}`,
      `cat-file blob ${"3".repeat(40)}`,
      `cat-file -s ${"d".repeat(40)}`,
      `cat-file blob ${"d".repeat(40)}`,
      `cat-file -s ${"c".repeat(40)}`,
      `cat-file blob ${"c".repeat(40)}`,
    ]);
  }));

test("rejects malformed Git tree entries without exposing raw output", () =>
  withTemporaryRoot((root) => {
    const canonicalRoot = realpathSync(root);
    const runner: GenericAnalyzerGitRunner = (args, cwd) => {
      assert.equal(cwd, canonicalRoot);
      if (args.join(" ") === "rev-parse --show-toplevel") return `${canonicalRoot}\n`;
      if (args.includes("HEAD^{commit}")) return `${COMMIT_SHA}\n`;
      if (args.includes(`${COMMIT_SHA}^{tree}`)) return `${TREE_SHA}\n`;
      if (args[0] === "ls-tree") return "not-a-tree-entry\u0000";
      throw new Error("unexpected fake Git command");
    };

    assert.throws(
      () => createGenericAnalyzer({ runGit: runner }).analyze({ repositoryRoot: root }),
      (error: unknown) => {
        assert.ok(error instanceof GenericAnalyzerError);
        assert.equal(error.code, GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
        assert.doesNotMatch(error.message, /not-a-tree-entry/iu);
        assert.doesNotMatch(error.message, /awop-08-02-unit/iu);
        return true;
      },
    );
  }));

test("records binary files as unsupported and unreadable blobs as unconfirmed", () =>
  withTemporaryRoot((root) => {
    const binaryObjectId = "e".repeat(40);
    const unreadableObjectId = "f".repeat(40);
    const canonicalRoot = realpathSync(root);
    const runner: GenericAnalyzerGitRunner = (args, cwd) => {
      assert.equal(cwd, canonicalRoot);
      const command = args.join(" ");
      if (command === "rev-parse --show-toplevel") return `${canonicalRoot}\n`;
      if (args.includes("HEAD^{commit}")) return `${COMMIT_SHA}\n`;
      if (args.includes(`${COMMIT_SHA}^{tree}`)) return `${TREE_SHA}\n`;
      if (args[0] === "ls-tree") {
        return [
          treeEntry("100644", "blob", unreadableObjectId, "unreadable.bin"),
          treeEntry("100644", "blob", binaryObjectId, "binary.bin"),
        ].join("");
      }
      if (args[0] === "cat-file" && args[1] === "-s") {
        return "14\n";
      }
      if (args[0] === "cat-file" && args[2] === binaryObjectId) {
        return "header\u0000payload";
      }
      if (args[0] === "cat-file" && args[2] === unreadableObjectId) {
        throw new Error("blob cannot be read");
      }
      throw new Error(`unexpected fake Git command: ${command}`);
    };

    const result = createGenericAnalyzer({ runGit: runner }).analyze({
      repositoryRoot: root,
    });

    assert.deepEqual(result.unsupportedFormats, [
      { path: "binary.bin", format: "BINARY" },
    ]);
    assert.deepEqual(result.unconfirmedItems, [
      { path: "unreadable.bin", reason: "UNREADABLE_FILE" },
    ]);
    assert.deepEqual(result.analysisScope, {
      mode: "INITIAL",
      kind: "REPOSITORY",
      paths: ["binary.bin", "unreadable.bin"],
    });
    assert.equal(JSON.stringify(result).includes(root), false);
  }));

test("classifies Git additions, modifications, deletions, and renames in stable order", () =>
  withTemporaryRoot((root) => {
    const calls: string[][] = [];
    const canonicalRoot = realpathSync(root);
    const runner: GenericAnalyzerGitRunner = (args, cwd) => {
      assert.equal(cwd, canonicalRoot);
      calls.push([...args]);
      const command = args.join(" ");
      if (command === "rev-parse --show-toplevel") return `${canonicalRoot}\n`;
      if (command === "rev-parse --verify --end-of-options base^{commit}") {
        return `${COMMIT_SHA}\n`;
      }
      if (command === "rev-parse --verify --end-of-options target^{commit}") {
        return `${TARGET_COMMIT_SHA}\n`;
      }
      if (
        command ===
        `rev-parse --verify --end-of-options ${TARGET_COMMIT_SHA}^{tree}`
      ) {
        return `${TARGET_TREE_SHA}\n`;
      }
      if (
        command ===
        `ls-tree -z -r -t --full-tree ${COMMIT_SHA}`
      ) {
        return [
          treeEntry("100644", "blob", "1".repeat(40), "gone.ts"),
          treeEntry("100644", "blob", "2".repeat(40), "modified.ts"),
          treeEntry("100644", "blob", "3".repeat(40), "old-name.ts"),
        ].join("");
      }
      if (
        command ===
        `ls-tree -z -r -t --full-tree ${TARGET_COMMIT_SHA}`
      ) {
        return [
          treeEntry("100644", "blob", "4".repeat(40), "added.ts"),
          treeEntry("100644", "blob", "5".repeat(40), "modified.ts"),
          treeEntry("100644", "blob", "6".repeat(40), "renamed.ts"),
        ].join("");
      }
      if (
        command ===
        `diff --name-status -z --find-renames --no-ext-diff --no-textconv ${COMMIT_SHA} ${TARGET_COMMIT_SHA} --`
      ) {
        return [
          "M",
          "modified.ts",
          "R100",
          "old-name.ts",
          "renamed.ts",
          "D",
          "gone.ts",
          "A",
          "added.ts",
          "",
        ].join("\u0000");
      }
      if (args[0] === "cat-file" && args[1] === "-s") {
        return "14\n";
      }
      if (args[0] === "cat-file" && args[1] === "blob") {
        return "fixture text\n";
      }
      throw new Error(`unexpected fake Git command: ${command}`);
    };

    const result = createGenericAnalyzer({ runGit: runner }).analyze({
      repositoryRoot: root,
      baseCommitSha: "base",
      targetCommitSha: "target",
      analysisMode: "INCREMENTAL",
    });

    assert.equal(result.analysisMode, "INCREMENTAL");
    assert.equal(result.baseCommitSha, COMMIT_SHA);
    assert.equal(result.targetCommitSha, TARGET_COMMIT_SHA);
    assert.deepEqual(result.analysisScope, {
      mode: "INCREMENTAL",
      kind: "CHANGED_PATHS",
      paths: ["added.ts", "gone.ts", "modified.ts", "renamed.ts"],
    });
    assert.deepEqual(result.unsupportedFormats, []);
    assert.deepEqual(result.unconfirmedItems, []);
    assert.deepEqual(result.files.map((entry) => entry.path), [
      "added.ts",
      "gone.ts",
      "modified.ts",
      "renamed.ts",
    ]);
    assert.deepEqual(
      result.changeProposals.map(
        ({ path, operation, previousPath, objectId }) => ({
          path,
          operation,
          ...(previousPath === undefined ? {} : { previousPath }),
          objectId,
        }),
      ),
      [
        { path: "added.ts", operation: "ADD", objectId: "4".repeat(40) },
        { path: "gone.ts", operation: "DELETE", objectId: "1".repeat(40) },
        {
          path: "modified.ts",
          operation: "MODIFY",
          objectId: "5".repeat(40),
        },
        {
          path: "renamed.ts",
          operation: "RENAME",
          previousPath: "old-name.ts",
          objectId: "6".repeat(40),
        },
      ],
    );
    assert.deepEqual(calls.find((args) => args[0] === "diff"), [
      "diff",
      "--name-status",
      "-z",
      "--find-renames",
      "--no-ext-diff",
      "--no-textconv",
      COMMIT_SHA,
      TARGET_COMMIT_SHA,
      "--",
    ]);
  }));

test("keeps Git type changes as target-formatted proposals", () =>
  withTemporaryRoot((root) => {
    const canonicalRoot = realpathSync(root);
    const runner: GenericAnalyzerGitRunner = (args, cwd) => {
      assert.equal(cwd, canonicalRoot);
      const command = args.join(" ");
      if (command === "rev-parse --show-toplevel") return `${canonicalRoot}\n`;
      if (command === "rev-parse --verify --end-of-options base^{commit}") {
        return `${COMMIT_SHA}\n`;
      }
      if (command === "rev-parse --verify --end-of-options target^{commit}") {
        return `${TARGET_COMMIT_SHA}\n`;
      }
      if (
        command ===
        `rev-parse --verify --end-of-options ${TARGET_COMMIT_SHA}^{tree}`
      ) {
        return `${TARGET_TREE_SHA}\n`;
      }
      if (
        command ===
        `ls-tree -z -r -t --full-tree ${COMMIT_SHA}`
      ) {
        return [
          treeEntry("100644", "blob", "1".repeat(40), "alpha.ts"),
          treeEntry("100644", "blob", "2".repeat(40), "mode-change.ts"),
          treeEntry("100644", "blob", "3".repeat(40), "submodule.ts"),
        ].join("");
      }
      if (
        command ===
        `ls-tree -z -r -t --full-tree ${TARGET_COMMIT_SHA}`
      ) {
        return [
          treeEntry("100644", "blob", "4".repeat(40), "alpha.ts"),
          treeEntry("120000", "blob", "5".repeat(40), "mode-change.ts"),
          treeEntry("160000", "commit", "6".repeat(40), "submodule.ts"),
        ].join("");
      }
      if (
        command ===
        `diff --name-status -z --find-renames --no-ext-diff --no-textconv ${COMMIT_SHA} ${TARGET_COMMIT_SHA} --`
      ) {
        return [
          "T",
          "submodule.ts",
          "T",
          "mode-change.ts",
          "M",
          "alpha.ts",
          "",
        ].join("\u0000");
      }
      if (args[0] === "cat-file" && args[1] === "-s") return "14\n";
      if (args[0] === "cat-file" && args[1] === "blob") {
        return "fixture text\n";
      }
      throw new Error(`unexpected fake Git command: ${command}`);
    };

    const result = createGenericAnalyzer({ runGit: runner }).analyze({
      repositoryRoot: root,
      baseCommitSha: "base",
      targetCommitSha: "target",
      analysisMode: "INCREMENTAL",
    });

    assert.deepEqual(result.analysisScope.paths, [
      "alpha.ts",
      "mode-change.ts",
      "submodule.ts",
    ]);
    assert.deepEqual(result.unsupportedFormats, [
      { path: "mode-change.ts", format: "SYMLINK" },
      { path: "submodule.ts", format: "SUBMODULE" },
    ]);
    assert.deepEqual(result.unconfirmedItems, []);
    assert.deepEqual(
      result.changeProposals.map(
        ({ path, operation, entryKind, mode, objectId }) => ({
          path,
          operation,
          entryKind,
          mode,
          objectId,
        }),
      ),
      [
        {
          path: "alpha.ts",
          operation: "MODIFY",
          entryKind: "FILE",
          mode: "100644",
          objectId: "4".repeat(40),
        },
        {
          path: "mode-change.ts",
          operation: "MODIFY",
          entryKind: "SYMLINK",
          mode: "120000",
          objectId: "5".repeat(40),
        },
        {
          path: "submodule.ts",
          operation: "MODIFY",
          entryKind: "SUBMODULE",
          mode: "160000",
          objectId: "6".repeat(40),
        },
      ],
    );
  }));
