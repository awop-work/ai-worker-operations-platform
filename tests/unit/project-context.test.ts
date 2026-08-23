import assert from "node:assert/strict";
import test from "node:test";

import {
  PROJECT_SCOPE_ERROR_CODE,
  ProjectScopeError,
  assertProjectContext,
  assertProjectReference,
  assertProjectRelation,
  createProjectContext,
  isProjectContext,
  projectScopeWhere,
  requireProjectContext,
  withProjectScope,
} from "../../src/control-server/persistence/project-context.js";

function isProjectScopeError(error: unknown): boolean {
  assert.ok(error instanceof ProjectScopeError);
  assert.equal(error.code, PROJECT_SCOPE_ERROR_CODE);
  assert.equal(error.message, "Project scope is unavailable.");
  return true;
}

test("a trusted context supplies a frozen project predicate", async () => {
  const context = createProjectContext("project-a");

  assert.equal(isProjectContext(context), true);
  assert.equal(Object.isFrozen(context), true);
  assert.deepEqual(assertProjectContext(context, "project-a"), {
    projectId: "project-a",
  });
  assert.deepEqual(projectScopeWhere(context), { projectId: "project-a" });

  const observed = await withProjectScope(context, (scope) => scope);
  assert.deepEqual(observed, { projectId: "project-a" });
});

test("missing, decoded, and client-supplied contexts use the same safe refusal", () => {
  const issued = createProjectContext("project-a");
  const invalidContexts: unknown[] = [
    undefined,
    null,
    "project-a",
    { projectId: "project-a" },
    { ...issued },
  ];

  for (const value of invalidContexts) {
    assert.throws(() => requireProjectContext(value), isProjectScopeError);
    assert.equal(isProjectContext(value), false);
  }

  let called = false;
  assert.throws(
    () =>
      withProjectScope("project-a", () => {
        called = true;
      }),
    isProjectScopeError,
  );
  assert.equal(called, false);
});

test("missing and mismatching project references do not disclose IDs", () => {
  const context = createProjectContext("project-a");
  const secretLikeProjectId = "project-secret-value";
  const checks = [
    () => assertProjectContext(context, secretLikeProjectId),
    () => assertProjectReference(context, undefined),
    () => assertProjectReference(context, { projectId: "project-b" }),
    () =>
      assertProjectRelation(
        context,
        { projectId: "project-a", taskId: "task-a" },
        { projectId: "project-b", repositoryId: secretLikeProjectId },
      ),
    () => assertProjectRelation(context, {}, { projectId: "project-a" }),
  ];

  for (const check of checks) {
    assert.throws(check, (error: unknown) => {
      assert.equal(isProjectScopeError(error), true);
      assert.equal(
        (error as Error).message.includes(secretLikeProjectId),
        false,
      );
      assert.equal((error as Error).message.includes("project-a"), false);
      return true;
    });
  }
});

test("parent and child references must share the trusted project", () => {
  const context = createProjectContext("project-a");
  const parent = { projectId: "project-a", taskId: "task-a" };
  const child = { projectId: "project-a", repositoryId: "repository-a" };

  assert.deepEqual(assertProjectReference(context, parent), {
    projectId: "project-a",
  });
  assert.deepEqual(assertProjectRelation(context, parent, child), {
    projectId: "project-a",
  });

  assert.throws(
    () =>
      assertProjectRelation(
        context,
        parent,
        { projectId: "project-b", repositoryId: "repository-a" },
      ),
    isProjectScopeError,
  );
  assert.throws(
    () =>
      assertProjectRelation(
        context,
        { projectId: "project-b", taskId: "task-b" },
        child,
      ),
    isProjectScopeError,
  );
});

test("project ID validation rejects empty and oversized boundary values", () => {
  const maximumProjectId = "p".repeat(512);
  assert.equal(isProjectContext(createProjectContext(maximumProjectId)), true);

  for (const invalidProjectId of ["", " ", "p".repeat(513)]) {
    assert.throws(
      () => createProjectContext(invalidProjectId),
      isProjectScopeError,
    );
  }
});
