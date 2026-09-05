import assert from "node:assert/strict";
import { test } from "node:test";

import {
  ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE,
  AnalyzerDraftTransportError,
  createAnalyzerDraftTransportPayload,
} from "@/src/local-runner/analysis-draft-transport.js";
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
  evidence: readonly Record<string, unknown>[];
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
    targetCommitSha: "base-commit",
    gitTreeSha: "tree-sha",
    analysisScope: {
      mode: "INITIAL",
      kind: "REPOSITORY",
      paths: ["src", "src/index.ts"],
    },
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
          targetCommitSha: "base-commit",
          gitTreeSha: "tree-sha",
          analyzedPathCount: 2,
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

function withEvidenceSummaryPatch(
  patch: Record<string, unknown>,
): DraftInput {
  const draft = baselineDraft();
  return {
    ...draft,
    evidence: draft.evidence.map((item: Record<string, unknown>) => ({
      ...item,
      summary: {
        ...(item.summary as Record<string, unknown>),
        ...patch,
      },
    })),
  };
}

function assertTransportRejected(value: unknown): void {
  assert.throws(
    () =>
      createAnalyzerDraftTransportPayload(value, {
        projectId: "project-a",
        repositoryId: "repository-a",
        taskId: "task-a",
      }),
    (error: unknown) => {
      assert.ok(error instanceof AnalyzerDraftTransportError);
      assert.equal(error.code, ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE);
      return true;
    },
  );
}

function initialAnalyzerResult(): GenericAnalyzerResult {
  const directoryObjectId = "d".repeat(40);
  const fileObjectId = "f".repeat(40);
  return {
    analyzerId: "generic",
    interfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INITIAL",
    analysisScope: {
      mode: "INITIAL",
      kind: "REPOSITORY",
      paths: ["src", "src/index.ts"],
    },
    baseCommitSha: "a".repeat(40),
    targetCommitSha: "a".repeat(40),
    gitTreeSha: "c".repeat(40),
    gitTree: {
      commitSha: "a".repeat(40),
      treeSha: "c".repeat(40),
      entries: [
        {
          path: "src",
          mode: "040000",
          objectId: directoryObjectId,
          entryKind: "DIRECTORY",
        },
        {
          path: "src/index.ts",
          mode: "100644",
          objectId: fileObjectId,
          entryKind: "FILE",
        },
      ],
    },
    directories: [
      {
        path: "src",
        mode: "040000",
        objectId: directoryObjectId,
        entryKind: "DIRECTORY",
      },
    ],
    files: [
      {
        path: "src/index.ts",
        mode: "100644",
        objectId: fileObjectId,
        entryKind: "FILE",
      },
    ],
    unsupportedFormats: [],
    unconfirmedItems: [],
    changeProposals: [
      {
        path: "src",
        changeKind: "DIRECTORY",
        operation: "ADD",
        entryKind: "DIRECTORY",
        mode: "040000",
        objectId: directoryObjectId,
      },
      {
        path: "src/index.ts",
        changeKind: "FILE",
        operation: "ADD",
        entryKind: "FILE",
        mode: "100644",
        objectId: fileObjectId,
      },
    ],
  };
}

function emptyInitialAnalyzerResult(): GenericAnalyzerResult {
  const commitSha = "e".repeat(40);
  const treeSha = "f".repeat(40);
  const result = initialAnalyzerResult();
  return {
    ...result,
    analysisScope: {
      mode: "INITIAL",
      kind: "REPOSITORY",
      paths: [],
    },
    baseCommitSha: commitSha,
    targetCommitSha: commitSha,
    gitTreeSha: treeSha,
    gitTree: {
      commitSha,
      treeSha,
      entries: [],
    },
    directories: [],
    files: [],
    changeProposals: [],
  };
}

function emptyBaselineDraft(): DraftInput {
  const draft = baselineDraft();
  const commitSha = "empty-commit";
  return {
    ...draft,
    baseCommitSha: commitSha,
    targetCommitSha: commitSha,
    analysisScope: {
      mode: "INITIAL",
      kind: "REPOSITORY",
      paths: [],
    },
    nodes: [],
    edges: [],
    evidence: draft.evidence.map((item: Record<string, unknown>) => ({
      ...item,
      summary: {
        ...(item.summary as Record<string, unknown>),
        baseCommitSha: commitSha,
        targetCommitSha: commitSha,
        analyzedPathCount: 0,
        changeCount: 0,
      },
    })),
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
    paths: ["src", "src/index.ts"],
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

test("accepts an empty INITIAL repository through Runner and Draft parsing", () => {
  const payload = createAnalyzerDraftTransportPayload(
    emptyInitialAnalyzerResult(),
    {
      projectId: "project-a",
      repositoryId: "repository-a",
      taskId: "task-a",
    },
  );
  const parsed = parseBaselineMapDraft(payload, "project-a");

  assert.deepEqual(parsed.analysisScope.paths, []);
  assert.equal(parsed.nodes.length, 0);
  assert.equal(parsed.edges.length, 0);
  assert.equal(parsed.evidence[0]?.summary.analyzedPathCount, 0);
  assert.equal(parsed.evidence[0]?.summary.changeCount, 0);

  const emptyDraft = parseBaselineMapDraft(emptyBaselineDraft(), "project-a");
  assert.equal(emptyDraft.nodes.length, 0);
  assert.equal(emptyDraft.edges.length, 0);
});

test("rejects mixed INITIAL commit identities at both parser boundaries", () => {
  const result = initialAnalyzerResult();
  assertTransportRejected({
    ...result,
    baseCommitSha: "a".repeat(40),
    targetCommitSha: "b".repeat(40),
    gitTree: { ...result.gitTree, commitSha: "b".repeat(40) },
  });

  const draft = baselineDraft();
  assertBaselineRejected({
    ...draft,
    targetCommitSha: "target-commit",
    evidence: draft.evidence.map((item: Record<string, unknown>) => ({
      ...item,
      summary: {
        ...(item.summary as Record<string, unknown>),
        targetCommitSha: "target-commit",
      },
    })),
  });
});

test("rejects an INITIAL Git Tree whose commit differs from the target", () => {
  const result = emptyInitialAnalyzerResult();
  assertTransportRejected({
    ...result,
    gitTree: { ...result.gitTree, commitSha: "a".repeat(40) },
  });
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

test("cross-validates INITIAL Evidence metadata and coverage counts", () => {
  for (const [field, value] of [
    ["analyzerId", "other"],
    ["analyzerInterfaceVersion", 2],
    ["analyzerVersion", "2.0.0"],
    ["analysisMode", "INCREMENTAL"],
    ["baseCommitSha", "other-base"],
    ["targetCommitSha", "other-target"],
    ["gitTreeSha", "other-tree"],
    ["analyzedPathCount", 1],
    ["changeCount", 1],
    ["unsupportedFormatCount", 1],
    ["unconfirmedItemCount", 1],
  ] as const) {
    assertBaselineRejected(withEvidenceSummaryPatch({ [field]: value }));
  }
});

test("rejects a root-only or partial INITIAL scope claim", () => {
  assertBaselineRejected(
    withScope({ mode: "INITIAL", kind: "REPOSITORY", paths: ["."] }),
  );
  assertBaselineRejected(
    withScope({ mode: "INITIAL", kind: "REPOSITORY", paths: ["src"] }),
  );
});

test("accepts an unreadable file as coverage outside the persisted Node list", () => {
  const draft = baselineDraft();
  const parsed = parseBaselineMapDraft(
    {
      ...draft,
      nodes: [draft.nodes[0]],
      edges: [],
      evidence: [
        {
          ...draft.evidence[0],
          summary: {
            ...(draft.evidence[0]?.summary as Record<string, unknown>),
            changeCount: 2,
            unconfirmedItemCount: 1,
          },
        },
      ],
      unconfirmedItems: [{ path: "src/index.ts", reason: "UNREADABLE_FILE" }],
    },
    "project-a",
  );
  assert.equal(parsed.nodes.length, 1);
  assert.equal(parsed.unconfirmedItems.length, 1);
});

test("validates the complete Generic Analyzer INITIAL tree before transport", () => {
  const draft = createAnalyzerDraftTransportPayload(initialAnalyzerResult(), {
    projectId: "project-a",
    repositoryId: "repository-a",
    taskId: "task-a",
  });
  assert.equal(draft.analysisScope.paths.length, 2);
  assert.equal(draft.nodes.length, 2);
  assert.equal(draft.evidence[0]?.summary.analyzedPathCount, 2);

  const result = initialAnalyzerResult();
  assertTransportRejected({
    ...result,
    analysisScope: { ...result.analysisScope, paths: ["src"] },
  });
  assertTransportRejected({
    ...result,
    gitTree: { ...result.gitTree, entries: [result.gitTree.entries[0]!] },
  });
  assertTransportRejected({
    ...result,
    changeProposals: result.changeProposals.slice(0, 1),
  });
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
