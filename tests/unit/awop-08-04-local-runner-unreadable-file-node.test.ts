import assert from "node:assert/strict";
import { test } from "node:test";

import { createAnalyzerDraftTransportPayload } from "@/src/local-runner/analysis-draft-parser.js";

const COMMIT_SHA = "a".repeat(40);
const TREE_SHA = "b".repeat(40);

function treeEntry(
  path: string,
  mode: string,
  objectId: string,
  entryKind: "DIRECTORY" | "FILE",
) {
  return { path, mode, objectId, entryKind } as const;
}

function changeProposal(
  path: string,
  changeKind: "DIRECTORY" | "FILE",
  mode: string,
  objectId: string,
  entryKind: "DIRECTORY" | "FILE",
) {
  return {
    path,
    changeKind,
    operation: "ADD" as const,
    entryKind,
    mode,
    objectId,
  };
}

function analyzerResult() {
  const directory = treeEntry("src", "040000", "c".repeat(40), "DIRECTORY");
  const readableFile = treeEntry(
    "src/readable.ts",
    "100644",
    "d".repeat(40),
    "FILE",
  );
  const unreadableFile = treeEntry(
    "src/unreadable.ts",
    "100644",
    "e".repeat(40),
    "FILE",
  );

  return {
    analyzerId: "generic",
    interfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INITIAL" as const,
    analysisScope: {
      mode: "INITIAL" as const,
      kind: "REPOSITORY" as const,
      paths: [directory.path, readableFile.path, unreadableFile.path],
    },
    baseCommitSha: COMMIT_SHA,
    targetCommitSha: COMMIT_SHA,
    gitTreeSha: TREE_SHA,
    gitTree: {
      commitSha: COMMIT_SHA,
      treeSha: TREE_SHA,
      entries: [directory, readableFile, unreadableFile],
    },
    directories: [directory],
    files: [readableFile, unreadableFile],
    unsupportedFormats: [],
    unconfirmedItems: [
      { path: unreadableFile.path, reason: "UNREADABLE_FILE" as const },
    ],
    changeProposals: [
      changeProposal(
        directory.path,
        "DIRECTORY",
        directory.mode,
        directory.objectId,
        directory.entryKind,
      ),
      changeProposal(
        readableFile.path,
        "FILE",
        readableFile.mode,
        readableFile.objectId,
        readableFile.entryKind,
      ),
      changeProposal(
        unreadableFile.path,
        "FILE",
        unreadableFile.mode,
        unreadableFile.objectId,
        unreadableFile.entryKind,
      ),
    ],
  };
}

test("retains an unreadable File Node and its parent Edge in transport", () => {
  const draft = createAnalyzerDraftTransportPayload(analyzerResult(), {
    projectId: "project-a",
    repositoryId: "repository-a",
    taskId: "task-a",
    repositoryRoot: "/tmp/example-repository",
  });

  assert.deepEqual(
    draft.nodes.map(({ identityKey, path, mode, objectId, entryKind }) => ({
      identityKey,
      path,
      mode,
      objectId,
      entryKind,
    })),
    [
      {
        identityKey: "directory:src",
        path: "src",
        mode: "040000",
        objectId: "c".repeat(40),
        entryKind: "DIRECTORY",
      },
      {
        identityKey: "file:src/readable.ts",
        path: "src/readable.ts",
        mode: "100644",
        objectId: "d".repeat(40),
        entryKind: "FILE",
      },
      {
        identityKey: "file:src/unreadable.ts",
        path: "src/unreadable.ts",
        mode: "100644",
        objectId: "e".repeat(40),
        entryKind: "FILE",
      },
    ],
  );
  assert.deepEqual(draft.edges, [
    {
      sourceIdentityKey: "directory:src",
      targetIdentityKey: "file:src/readable.ts",
      relationKind: "CONTAINS",
      operation: "ADD",
      status: "PROPOSED",
    },
    {
      sourceIdentityKey: "directory:src",
      targetIdentityKey: "file:src/unreadable.ts",
      relationKind: "CONTAINS",
      operation: "ADD",
      status: "PROPOSED",
    },
  ]);
  assert.deepEqual(draft.unconfirmedItems, [
    { path: "src/unreadable.ts", reason: "UNREADABLE_FILE" },
  ]);
  assert.deepEqual(draft.evidence[0]?.summary, {
    analyzerId: "generic",
    analyzerInterfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INITIAL",
    baseCommitSha: COMMIT_SHA,
    targetCommitSha: COMMIT_SHA,
    gitTreeSha: TREE_SHA,
    analyzedPathCount: 3,
    changeCount: 3,
    unsupportedFormatCount: 0,
    unconfirmedItemCount: 1,
  });
  assert.deepEqual(draft.analysisScope.paths, [
    "src",
    "src/readable.ts",
    "src/unreadable.ts",
  ]);
  assert.equal("repositoryRoot" in draft, false);
  assert.equal("source" in draft, false);
  assert.equal("rawLog" in draft, false);
  assert.equal(JSON.stringify(draft).includes("/tmp/example-repository"), false);
});
