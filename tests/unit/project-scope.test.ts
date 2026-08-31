import assert from "node:assert/strict";
import test from "node:test";

import {
  PROJECT_SCOPE_ALLOWED_OUTCOME,
  PROJECT_SCOPE_AUDIT_REASONS,
  PROJECT_SCOPE_DENIED_OUTCOME,
  authorizeProjectScope,
  createProjectScopePrincipal,
  evaluateProjectScope,
  isProjectScopeAuditInput,
  parseProjectScopeAuditInput,
} from "@/src/control-server/authorization/project-scope.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const principal = createProjectScopePrincipal({
  actorKind: "USER",
  actorId: "user-a",
});

function request(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    principal,
    projectContext: createProjectContext("project-a"),
    operationKey: "TASK_VIEW",
    record: { projectId: "project-a", taskId: "task-a" },
    restoreGeneration: 3,
    currentRestoreGeneration: 3,
    ...overrides,
  };
}

test("allows a verified principal, trusted Project Context, finite operation, matching record, and current generation", () => {
  const evaluation = evaluateProjectScope(request());

  assert.equal(evaluation.decision.outcome, PROJECT_SCOPE_ALLOWED_OUTCOME);
  if (evaluation.decision.outcome !== PROJECT_SCOPE_ALLOWED_OUTCOME) return;
  assert.deepEqual(evaluation.decision.principal, principal);
  assert.equal(evaluation.decision.projectContext.projectId, "project-a");
  assert.equal(evaluation.decision.operationKey, "TASK_VIEW");
  assert.equal(evaluation.decision.recordProjectId, "project-a");
  assert.equal(evaluation.decision.restoreGeneration, 3);
});

test("preserves the verified frozen principal object in an allowed decision", () => {
  const decision = authorizeProjectScope(request());

  assert.equal(decision.outcome, PROJECT_SCOPE_ALLOWED_OUTCOME);
  if (decision.outcome !== PROJECT_SCOPE_ALLOWED_OUTCOME) return;
  assert.equal(decision.principal, principal);
  assert.equal(Object.isFrozen(decision.principal), true);
});

test("rejects client-created or missing principals and contexts without exposing details", () => {
  const denied = [
    authorizeProjectScope(request({ principal: { actorKind: "USER", actorId: "user-a" } })),
    authorizeProjectScope(request({ projectContext: { projectId: "project-a" } })),
    authorizeProjectScope(undefined),
  ];

  for (const decision of denied) {
    assert.deepEqual(decision, { outcome: PROJECT_SCOPE_DENIED_OUTCOME });
  }
});

test("rejects unknown operations, missing records, cross-project records, and stale generations identically", () => {
  const evaluations = [
    evaluateProjectScope(request({ operationKey: "DELETE_EVERYTHING" })),
    evaluateProjectScope(request({ record: undefined })),
    evaluateProjectScope(request({ record: { projectId: "project-b" } })),
    evaluateProjectScope(request({ restoreGeneration: 2 })),
  ];

  for (const evaluation of evaluations) {
    assert.deepEqual(evaluation.decision, { outcome: PROJECT_SCOPE_DENIED_OUTCOME });
    assert.equal(PROJECT_SCOPE_AUDIT_REASONS.includes(evaluation.audit.reason), true);
  }
  assert.equal(evaluations[2]?.audit.reason, "PROJECT_MISMATCH");
  assert.equal(evaluations[3]?.audit.reason, "STALE_RESTORE_GENERATION");
});

test("requires both operation and current generation values", () => {
  for (const overrides of [
    { operationKey: undefined },
    { restoreGeneration: undefined },
    { currentRestoreGeneration: undefined },
    { currentRestoreGeneration: 4 },
  ]) {
    assert.deepEqual(
      authorizeProjectScope(request(overrides)),
      { outcome: PROJECT_SCOPE_DENIED_OUTCOME },
    );
  }
});

test("does not invoke accessors or accept a client-only project selector", () => {
  let recordRead = false;
  const record = Object.defineProperty({}, "projectId", {
    get: () => {
      recordRead = true;
      return "project-a";
    },
  });

  assert.deepEqual(
    authorizeProjectScope(request({ record })),
    { outcome: PROJECT_SCOPE_DENIED_OUTCOME },
  );
  assert.equal(recordRead, false);
  assert.deepEqual(
    authorizeProjectScope(request({ projectId: "project-a" })),
    { outcome: PROJECT_SCOPE_DENIED_OUTCOME },
  );
});

test("audit input is finite and rejects secrets, payloads, paths, and extra fields", () => {
  const valid = parseProjectScopeAuditInput({
    target: "RECORD",
    reason: "PROJECT_MISMATCH",
  });
  assert.deepEqual(valid, {
    target: "RECORD",
    reason: "PROJECT_MISMATCH",
  });
  assert.equal(isProjectScopeAuditInput(valid), true);

  for (const value of [
    { target: "RECORD", reason: "TOKEN=secret" },
    { target: "RECORD", reason: "PROJECT_MISMATCH", payload: "raw" },
    { target: "/absolute/path", reason: "PROJECT_MISMATCH" },
    { target: "RECORD", reason: "PROJECT_MISMATCH", secret: "value" },
  ]) {
    assert.throws(() => parseProjectScopeAuditInput(value));
    assert.equal(isProjectScopeAuditInput(value), false);
  }
});

test("principal creation validates finite actor kind and opaque actor id", () => {
  assert.throws(() => createProjectScopePrincipal({ actorKind: "UNKNOWN", actorId: "user-a" }));
  assert.throws(() => createProjectScopePrincipal({ actorKind: "USER", actorId: "/absolute/path" }));
  assert.throws(() => createProjectScopePrincipal({ actorKind: "USER", actorId: "token value" }));
});
