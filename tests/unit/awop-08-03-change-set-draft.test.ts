import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
  MAP_CHANGE_SET_DRAFT_MAP_KIND,
  ChangeSetDraftError,
  createMapChangeSetDraft,
} from "@/src/control-server/analysis/change-set-draft.js";
import type { GenericAnalyzerResult } from "@/src/control-server/analysis/generic-analyzer.js";
import { createProjectId, createTaskId } from "@/src/awop-protocol/contracts";

const baseCommitSha = "a".repeat(40);
const targetCommitSha = "b".repeat(40);
const treeSha = "c".repeat(40);

function analyzerResult(
  overrides: Partial<GenericAnalyzerResult> = {},
): GenericAnalyzerResult {
  return {
    analyzerId: "generic",
    interfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INITIAL",
    analysisScope: {
      mode: "INITIAL",
      kind: "REPOSITORY",
      paths: ["src", "src/index.ts", "src/unreadable.ts"],
    },
    baseCommitSha,
    targetCommitSha,
    gitTreeSha: treeSha,
    gitTree: {
      commitSha: targetCommitSha,
      treeSha,
      entries: [],
    },
    directories: [],
    files: [],
    unsupportedFormats: [{ path: "binary.dat", format: "BINARY" }],
    unconfirmedItems: [{ path: "src/unreadable.ts", reason: "UNREADABLE_FILE" }],
    changeProposals: [
      {
        path: "src",
        changeKind: "DIRECTORY",
        operation: "ADD",
        entryKind: "DIRECTORY",
        mode: "040000",
        objectId: "d".repeat(40),
      },
      {
        path: "src/index.ts",
        changeKind: "FILE",
        operation: "ADD",
        entryKind: "FILE",
        mode: "100644",
        objectId: "e".repeat(40),
      },
      {
        path: "src/unreadable.ts",
        changeKind: "FILE",
        operation: "MODIFY",
        entryKind: "FILE",
        mode: "100644",
        objectId: "f".repeat(40),
      },
    ],
    ...overrides,
  };
}

test("converts analyzer metadata into a Map Change Set Draft", () => {
  const draft = createMapChangeSetDraft(analyzerResult(), {
    projectId: createProjectId("project-a"),
    repositoryId: "repository-a",
    taskId: createTaskId("task-a"),
    baseMapVersionId: "map-version-a",
  });

  assert.equal(draft.mapKind, MAP_CHANGE_SET_DRAFT_MAP_KIND);
  assert.equal(draft.projectId, "project-a");
  assert.equal(draft.repositoryId, "repository-a");
  assert.equal(draft.taskId, "task-a");
  assert.equal(draft.baseMapVersionId, "map-version-a");
  assert.equal(draft.baseCommitSha, baseCommitSha);
  assert.equal(draft.analyzerVersion, "1.0.0");
  assert.deepEqual(
    draft.nodes.map(({ identityKey, operation, path }) => ({ identityKey, operation, path })),
    [
      { identityKey: "directory:src", operation: "ADD", path: "src" },
      { identityKey: "file:src/index.ts", operation: "ADD", path: "src/index.ts" },
      {
        identityKey: "file:src/unreadable.ts",
        operation: "MODIFY",
        path: "src/unreadable.ts",
      },
    ],
  );
  assert.deepEqual(draft.edges, [
    {
      sourceIdentityKey: "directory:src",
      targetIdentityKey: "file:src/index.ts",
      relationKind: "CONTAINS",
      operation: "ADD",
      status: "PROPOSED",
    },
    {
      sourceIdentityKey: "directory:src",
      targetIdentityKey: "file:src/unreadable.ts",
      relationKind: "CONTAINS",
      operation: "MODIFY",
      status: "PROPOSED",
    },
  ]);
  assert.equal(draft.evidence.length, 1);
  assert.equal(draft.evidence[0]?.evidenceKind, "ANALYZER_RESULT");
  assert.deepEqual(draft.unconfirmedItems, [
    { path: "src/unreadable.ts", reason: "UNREADABLE_FILE" },
  ]);
  assert.deepEqual(draft.unsupportedFormats, [
    { path: "binary.dat", format: "BINARY" },
  ]);
  assert.equal("repositoryRoot" in draft, false);
  assert.equal("source" in draft, false);
  assert.equal("rawLog" in draft, false);
});

test("retains an unreadable File Node and its parent Edge beside uncertainty", () => {
  const draft = createMapChangeSetDraft(analyzerResult(), {
    projectId: "project-a",
    repositoryId: "repository-a",
  });

  assert.deepEqual(
    draft.nodes.find((node) => node.path === "src/unreadable.ts"),
    {
      mapKind: MAP_CHANGE_SET_DRAFT_MAP_KIND,
      nodeKind: "FILE",
      status: "PROPOSED",
      identityKey: "file:src/unreadable.ts",
      path: "src/unreadable.ts",
      operation: "MODIFY",
      entryKind: "FILE",
      mode: "100644",
      objectId: "f".repeat(40),
    },
  );
  assert.deepEqual(
    draft.edges.find(
      (edge) => edge.targetIdentityKey === "file:src/unreadable.ts",
    ),
    {
      sourceIdentityKey: "directory:src",
      targetIdentityKey: "file:src/unreadable.ts",
      relationKind: "CONTAINS",
      operation: "MODIFY",
      status: "PROPOSED",
    },
  );
  assert.deepEqual(draft.unconfirmedItems, [
    { path: "src/unreadable.ts", reason: "UNREADABLE_FILE" },
  ]);
});

test("accepts the single-object input form used by a transport boundary", () => {
  const draft = createMapChangeSetDraft({
    analyzerResult: analyzerResult(),
    projectId: "project-a",
    repositoryId: "repository-a",
  });

  assert.equal(draft.projectId, "project-a");
  assert.equal(draft.repositoryId, "repository-a");
  assert.equal(Object.isFrozen(draft), true);
  assert.equal(Object.isFrozen(draft.nodes), true);
  assert.equal(Object.isFrozen(draft.analysisScope), true);
});

test("rejects unsafe Analyzer result paths without exposing the value", () => {
  assert.throws(
    () =>
      createMapChangeSetDraft(
        analyzerResult({
          changeProposals: [
            {
              path: "../../outside.ts",
              changeKind: "FILE",
              operation: "ADD",
              entryKind: "FILE",
              mode: "100644",
              objectId: "d".repeat(40),
            },
          ],
        }),
        { projectId: "project-a", repositoryId: "repository-a" },
      ),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftError);
      assert.equal(error.code, CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
      assert.equal(error.message.includes("outside.ts"), false);
      return true;
    },
  );
});
