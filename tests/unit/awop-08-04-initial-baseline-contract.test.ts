import assert from "node:assert/strict";
import { test } from "node:test";

import {
  BASELINE_MAP_DRAFT_INVALID_CODE,
  BaselineMapDraftError,
  parseBaselineMapDraft,
} from "@/src/control-server/analysis/baseline-map-draft.js";
import {
  createMapChangeSetDraft,
  type MapChangeSetDraft,
} from "@/src/control-server/analysis/change-set-draft.js";
import type { GenericAnalyzerResult } from "@/src/control-server/analysis/generic-analyzer.js";

type DraftInput = Record<string, unknown> & {
  nodes: readonly Record<string, unknown>[];
  edges: readonly Record<string, unknown>[];
  analysisScope: Record<string, unknown>;
};

function baselineDraft(): DraftInput {
  return {
    schemaVersion: 1,
    projectId: "project-a",
    repositoryId: "repository-a",
    taskId: "task-a",
    mapKind: "REPOSITORY_CODE_GRAPH",
    applyStatus: "PROPOSED",
    analyzerId: "generic",
    analyzerInterfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INITIAL",
    baseCommitSha: "base-commit",
    targetCommitSha: "target-commit",
    gitTreeSha: "tree-sha",
    analysisScope: { mode: "INITIAL", kind: "REPOSITORY", paths: ["."] },
    nodes: [
      {
        mapKind: "REPOSITORY_CODE_GRAPH",
        nodeKind: "DIRECTORY",
        status: "PROPOSED",
        identityKey: "directory:src",
        path: "src",
        operation: "ADD",
        entryKind: "DIRECTORY",
        mode: "040000",
        objectId: "directory-object",
      },
      {
        mapKind: "REPOSITORY_CODE_GRAPH",
        nodeKind: "FILE",
        status: "PROPOSED",
        identityKey: "file:src/index.ts",
        path: "src/index.ts",
        operation: "ADD",
        entryKind: "FILE",
        mode: "100644",
        objectId: "file-object",
      },
    ],
    edges: [
      {
        sourceIdentityKey: "directory:src",
        targetIdentityKey: "file:src/index.ts",
        relationKind: "CONTAINS",
        operation: "ADD",
        status: "PROPOSED",
      },
    ],
    evidence: [
      {
        evidenceKind: "ANALYZER_RESULT",
        sourceKind: "GENERIC_ANALYZER",
        summary: {
          analyzerId: "generic",
          analyzerInterfaceVersion: 1,
          analyzerVersion: "1.0.0",
          analysisMode: "INITIAL",
          baseCommitSha: "base-commit",
          targetCommitSha: "target-commit",
          gitTreeSha: "tree-sha",
          analyzedPathCount: 1,
          changeCount: 2,
          unsupportedFormatCount: 0,
          unconfirmedItemCount: 0,
        },
      },
    ],
    unsupportedFormats: [],
    unconfirmedItems: [],
  };
}

function withScope(scope: Record<string, unknown>): DraftInput {
  return { ...baselineDraft(), analysisScope: scope };
}

function withNodePatch(
  index: number,
  patch: Record<string, unknown>,
): DraftInput {
  const draft = baselineDraft();
  return {
    ...draft,
    nodes: draft.nodes.map((node, nodeIndex) =>
      nodeIndex === index ? { ...node, ...patch } : node,
    ),
  };
}

function withEdgeOperation(operation: string): DraftInput {
  const draft = baselineDraft();
  return {
    ...draft,
    edges: draft.edges.map((edge) => ({ ...edge, operation })),
  };
}

function assertBaselineRejected(value: unknown): void {
  assert.throws(
    () => parseBaselineMapDraft(value, "project-a"),
    (error: unknown) => {
      assert.ok(error instanceof BaselineMapDraftError);
      assert.equal(error.code, BASELINE_MAP_DRAFT_INVALID_CODE);
      return true;
    },
  );
}

test("accepts an INITIAL repository-wide ADD-only baseline", () => {
  const parsed = parseBaselineMapDraft(baselineDraft(), "project-a");

  assert.equal(parsed.analysisMode, "INITIAL");
  assert.equal(parsed.taskId, "task-a");
  assert.deepEqual(parsed.analysisScope, {
    mode: "INITIAL",
    kind: "REPOSITORY",
    paths: ["."],
  });
  assert.deepEqual(
    parsed.nodes.map(({ identityKey, operation }) => ({ identityKey, operation })),
    [
      { identityKey: "directory:src", operation: "ADD" },
      { identityKey: "file:src/index.ts", operation: "ADD" },
    ],
  );
  assert.deepEqual(parsed.edges.map(({ operation }) => operation), ["ADD"]);
  assert.equal("previousPath" in parsed.nodes[0]!, false);
});

test("rejects CHANGED_PATHS for an INITIAL baseline", () => {
  assertBaselineRejected({
    ...withScope({ mode: "INITIAL", kind: "CHANGED_PATHS", paths: ["src"] }),
  });
});

test("rejects an INITIAL baseline without its analysis Task", () => {
  const draft = baselineDraft();
  delete draft.taskId;
  assertBaselineRejected(draft);
});

test("rejects an INITIAL baseline without analyzer Evidence metadata", () => {
  assertBaselineRejected({ ...baselineDraft(), evidence: [] });
});

test("rejects every non-ADD node operation", () => {
  for (const operation of ["MODIFY", "DELETE", "RENAME"]) {
    assertBaselineRejected(withNodePatch(1, { operation }));
  }
});

test("rejects every non-ADD edge operation", () => {
  for (const operation of ["MODIFY", "DELETE", "RENAME"]) {
    assertBaselineRejected(withEdgeOperation(operation));
  }
});

test("rejects a previousPath key regardless of its value", () => {
  for (const previousPath of [undefined, null, "src/old-index.ts"]) {
    assertBaselineRejected(withNodePatch(1, { previousPath }));
  }
});

test("keeps the incremental MapChangeSetDraft contract unchanged", () => {
  const analyzerResult: GenericAnalyzerResult = {
    analyzerId: "generic",
    interfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INCREMENTAL",
    analysisScope: {
      mode: "INCREMENTAL",
      kind: "CHANGED_PATHS",
      paths: ["src/new-index.ts"],
    },
    baseCommitSha: "a".repeat(40),
    targetCommitSha: "b".repeat(40),
    gitTreeSha: "c".repeat(40),
    gitTree: {
      commitSha: "b".repeat(40),
      treeSha: "c".repeat(40),
      entries: [],
    },
    directories: [],
    files: [],
    unsupportedFormats: [],
    unconfirmedItems: [],
    changeProposals: [
      {
        path: "src/new-index.ts",
        changeKind: "FILE",
        operation: "RENAME",
        entryKind: "FILE",
        mode: "100644",
        objectId: "d".repeat(40),
        previousPath: "src/index.ts",
      },
    ],
  };

  const draft: MapChangeSetDraft = createMapChangeSetDraft(analyzerResult, {
    projectId: "project-a",
    repositoryId: "repository-a",
  });

  assert.equal(draft.analysisMode, "INCREMENTAL");
  assert.equal(draft.analysisScope.kind, "CHANGED_PATHS");
  assert.equal(draft.nodes[0]?.operation, "RENAME");
  assert.equal(draft.nodes[0]?.previousPath, "src/index.ts");
});
