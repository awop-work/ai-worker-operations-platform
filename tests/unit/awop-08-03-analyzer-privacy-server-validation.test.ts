import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import {
  ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE,
  AnalyzerDraftTransportError,
  createAnalyzerDraftTransportPayload,
} from "@/src/local-runner/analysis-draft-transport.js";
import {
  CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE,
  CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE,
  ChangeSetDraftIngressError,
  parseMapChangeSetDraftPayload,
} from "@/src/control-server/analysis/change-set-draft-ingress.js";
import {
  MAP_VERSION_CONFLICT_CODE,
  MapConstraintError,
  assertMapVersionBase,
} from "@/src/control-server/persistence/map-constraints.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const REPOSITORY_ROOT = process.cwd();
const BASE_COMMIT_SHA = "a".repeat(40);
const TARGET_COMMIT_SHA = "b".repeat(40);
const TREE_SHA = "c".repeat(40);

function analyzerResult(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    analyzerId: "generic",
    interfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INCREMENTAL",
    analysisScope: {
      mode: "INCREMENTAL",
      kind: "CHANGED_PATHS",
      paths: ["src", join(REPOSITORY_ROOT, "src/index.ts")],
    },
    baseCommitSha: BASE_COMMIT_SHA,
    targetCommitSha: TARGET_COMMIT_SHA,
    gitTreeSha: TREE_SHA,
    gitTree: {
      commitSha: TARGET_COMMIT_SHA,
      treeSha: TREE_SHA,
      entries: [
        {
          path: join(REPOSITORY_ROOT, "src/index.ts"),
          mode: "100644",
          objectId: "d".repeat(40),
          entryKind: "FILE",
        },
      ],
    },
    directories: [],
    files: [],
    unsupportedFormats: [
      { path: join(REPOSITORY_ROOT, "assets/data.bin"), format: "BINARY" },
    ],
    unconfirmedItems: [
      { path: join(REPOSITORY_ROOT, "src/unreadable.ts"), reason: "UNREADABLE_FILE" },
    ],
    changeProposals: [
      {
        path: join(REPOSITORY_ROOT, "src"),
        changeKind: "DIRECTORY",
        operation: "ADD",
        entryKind: "DIRECTORY",
        mode: "040000",
        objectId: "e".repeat(40),
      },
      {
        path: join(REPOSITORY_ROOT, "src/index.ts"),
        changeKind: "FILE",
        operation: "MODIFY",
        entryKind: "FILE",
        mode: "100644",
        objectId: "f".repeat(40),
      },
      {
        path: join(REPOSITORY_ROOT, "src/unreadable.ts"),
        changeKind: "FILE",
        operation: "MODIFY",
        entryKind: "FILE",
        mode: "100644",
        objectId: "1".repeat(40),
      },
    ],
    ...overrides,
  };
}

function draft(): Record<string, unknown> {
  return createAnalyzerDraftTransportPayload(analyzerResult(), {
    projectId: "project-a",
    repositoryId: "repository-a",
    taskId: "task-a",
    baseMapVersionId: "map-version-a",
    repositoryRoot: REPOSITORY_ROOT,
  }) as unknown as Record<string, unknown>;
}

test("converts local absolute paths and sends only Draft metadata", () => {
  const result = draft();
  const serialized = JSON.stringify(result);

  assert.equal(result.projectId, "project-a");
  assert.equal(result.repositoryId, "repository-a");
  assert.equal(
    (result.analysisScope as { paths: readonly string[] }).paths.includes("src/index.ts"),
    true,
  );
  assert.equal(
    (result.nodes as Array<{ path: string }>).some((node) => node.path === "src/index.ts"),
    true,
  );
  assert.equal(serialized.includes(REPOSITORY_ROOT), false);
  assert.equal("repositoryRoot" in result, false);
  assert.equal("source" in result, false);
  assert.equal("fullDiff" in result, false);
  assert.equal("rawLog" in result, false);
  assert.equal(Object.isFrozen(result), true);
});

test("rejects Analyzer source and raw fields before transport", () => {
  assert.throws(
    () =>
      createAnalyzerDraftTransportPayload(
        analyzerResult({
          source: "source body",
          fullDiff: "full diff",
          rawLog: "raw analyzer log",
        }),
        {
          projectId: "project-a",
          repositoryId: "repository-a",
          repositoryRoot: REPOSITORY_ROOT,
        },
      ),
    (error: unknown) => {
      assert.ok(error instanceof AnalyzerDraftTransportError);
      assert.equal(
        error.code,
        ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
      );
      assert.equal(error.message.includes("source body"), false);
      return true;
    },
  );
});

test("rejects absolute paths when no local Repository root is supplied", () => {
  assert.throws(
    () =>
      createAnalyzerDraftTransportPayload(analyzerResult(), {
        projectId: "project-a",
        repositoryId: "repository-a",
      }),
    (error: unknown) => {
      assert.ok(error instanceof AnalyzerDraftTransportError);
      assert.equal(error.code, ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE);
      return true;
    },
  );
});

test("server Draft parser rejects source fields and absolute paths", () => {
  const safe = draft();
  assert.throws(
    () => parseMapChangeSetDraftPayload({ ...safe, source: "source body" }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(
        error.code,
        CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE,
      );
      assert.equal(error.message.includes("source body"), false);
      return true;
    },
  );

  const scope = safe.analysisScope as Record<string, unknown>;
  assert.throws(
    () =>
      parseMapChangeSetDraftPayload({
        ...safe,
        analysisScope: { ...scope, paths: [join(REPOSITORY_ROOT, "src/index.ts")] },
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(error.code, CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE);
      return true;
    },
  );
});

test("server Draft parser rejects malformed received messages without echoing data", () => {
  assert.throws(
    () => parseMapChangeSetDraftPayload({ ...draft(), fullDiff: "secret diff" }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.notEqual(error.code, CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE);
      assert.equal(error.message.includes("secret diff"), false);
      return true;
    },
  );
});

test("server MapVersion validation requires the exact base commit", () => {
  const context = createProjectContext("project-a");
  const current = {
    mapVersionId: "map-version-a",
    projectId: "project-a",
    repositoryId: "repository-a",
    versionNumber: 3,
    mapKind: "REPOSITORY_CODE_GRAPH",
    baseCommitSha: BASE_COMMIT_SHA,
    status: "CURRENT",
    repository: { projectId: "project-a", repositoryId: "repository-a" },
    version: 0,
  };

  const accepted = assertMapVersionBase(context, current, current);
  assert.equal(accepted.current.baseCommitSha, BASE_COMMIT_SHA);

  assert.throws(
    () =>
      assertMapVersionBase(
        context,
        current,
        { ...current, baseCommitSha: "f".repeat(40) },
      ),
    (error: unknown) => {
      assert.ok(error instanceof MapConstraintError);
      assert.equal(error.code, MAP_VERSION_CONFLICT_CODE);
      return true;
    },
  );
});
