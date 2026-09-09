import assert from "node:assert/strict";
import test from "node:test";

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

const BASE_COMMIT_SHA = "a".repeat(40);
const TARGET_COMMIT_SHA = "b".repeat(40);
const TREE_SHA = "c".repeat(40);

function draft(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    projectId: "project-a",
    repositoryId: "repository-a",
    taskId: "task-a",
    baseMapVersionId: "map-version-a",
    mapKind: "REPOSITORY_CODE_GRAPH",
    applyStatus: "PROPOSED",
    analyzerId: "generic",
    analyzerInterfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INCREMENTAL",
    baseCommitSha: BASE_COMMIT_SHA,
    targetCommitSha: TARGET_COMMIT_SHA,
    gitTreeSha: TREE_SHA,
    analysisScope: {
      mode: "INCREMENTAL",
      kind: "CHANGED_PATHS",
      paths: ["src/index.ts"],
    },
    nodes: [],
    edges: [],
    evidence: [],
    unsupportedFormats: [],
    unconfirmedItems: [],
  };
}

test("server Draft parser accepts only the transport allowlist", () => {
  const safe = parseMapChangeSetDraftPayload(draft());
  assert.equal(safe.projectId, "project-a");
  assert.equal(safe.repositoryId, "repository-a");
  assert.deepEqual(safe.analysisScope.paths, ["src/index.ts"]);

  assert.throws(
    () => parseMapChangeSetDraftPayload({ ...draft(), source: "source body" }),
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
});

test("server Draft parser rejects absolute repository paths", () => {
  const safe = draft();
  assert.throws(
    () =>
      parseMapChangeSetDraftPayload({
        ...safe,
        analysisScope: {
          ...(safe.analysisScope as Record<string, unknown>),
          paths: ["/private/repository/src/index.ts"],
        },
      }),
    (error: unknown) => {
      assert.ok(error instanceof ChangeSetDraftIngressError);
      assert.equal(
        error.code,
        CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE,
      );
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
