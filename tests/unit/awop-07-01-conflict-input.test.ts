import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CONFLICT_INPUT_INVALID_FIELD_CODE,
  CONFLICT_INPUT_PROJECT_SCOPE_CODE,
  CONFLICT_INPUT_REFERENCE_INTEGRITY_CODE,
  ConflictInputValidationError,
  createConflictDecisionIdentity,
  createConflictDecisionId,
  computeConflictInputHash,
  validateConflictInput,
  validateConflictInputScope,
} from "@/src/control-server/conflict/conflict-input.js";

const PROJECT_ID = "project-a";

function scoped(fields: Record<string, unknown> = {}): Record<string, unknown> {
  return { projectId: PROJECT_ID, ...fields };
}

function validInput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    projectId: PROJECT_ID,
    repositories: [scoped({ repositoryId: "repository-a", baseCommitSha: "commit-a", revision: 2 })],
    taskContractVersion: scoped({ taskId: "task-a", contractVersionId: "contract-version-a", versionNumber: 3 }),
    taskImpacts: [scoped({
      taskImpactId: "impact-a", taskId: "task-a", repositoryId: "repository-a", mapNodeId: "node-a",
      mapKind: "REPOSITORY_CODE_GRAPH", nodeKind: "FILE", identityKey: "file:src/conflict-input.ts",
      accessMode: "WRITE", operation: "MODIFY", beforeState: { z: 1, a: ["b", "a"] }, afterState: { enabled: true },
    })],
    mapVersions: [scoped({ mapVersionId: "map-version-a", repositoryId: "repository-a", versionNumber: 7, sourceDigest: "tree-a" })],
    analysisScopes: [scoped({ repositoryId: "repository-a", mode: "INCREMENTAL", kind: "CHANGED_PATHS", paths: ["src/z.ts", "src/a.ts"] })],
    evidenceRefs: [scoped({ evidenceId: "evidence-a", revision: 4 })],
    relatedTasks: [scoped({ taskId: "task-b", contractVersionId: "contract-version-b", versionNumber: 1, revision: 5 })],
    dependencies: [scoped({ taskId: "task-a", dependencyTaskId: "task-b", revision: 6 })],
    queue: scoped({ revision: 8 }),
    claims: [scoped({ claimId: "claim-a", taskId: "task-a", revision: 9 })],
    reservations: [scoped({ reservationId: "reservation-a", taskId: "task-a", revision: 10 })],
    ...overrides,
  };
}

function expectError(operation: () => unknown, code: string, field?: string): void {
  assert.throws(operation, (error: unknown) => {
    assert.ok(error instanceof ConflictInputValidationError);
    assert.equal(error.code, code);
    assert.equal(error.field, field);
    return true;
  });
}

test("validates every versioned Conflict input and freezes its nested records", () => {
  const input = validateConflictInput(validInput());
  assert.equal(input.projectId, PROJECT_ID);
  assert.equal(input.taskContractVersion.versionNumber, 3);
  assert.equal(Object.isFrozen(input), true);
  assert.equal(Object.isFrozen(input.repositories), true);
  assert.equal(Object.isFrozen(input.repositories[0]), true);
  assert.equal(Object.isFrozen(input.taskImpacts[0].beforeState), true);
  assert.equal(Object.isFrozen(input.analysisScopes[0].paths), true);
  assert.deepEqual(
    {
      mapKind: input.taskImpacts[0].mapKind,
      nodeKind: input.taskImpacts[0].nodeKind,
      identityKey: input.taskImpacts[0].identityKey,
    },
    {
      mapKind: "REPOSITORY_CODE_GRAPH",
      nodeKind: "FILE",
      identityKey: "file:src/conflict-input.ts",
    },
  );
});

test("rejects missing version sources and malformed fields", () => {
  for (const field of ["repositories", "taskContractVersion", "taskImpacts", "mapVersions", "analysisScopes", "queue"]) {
    const input = validInput();
    const inputWithoutField = Object.fromEntries(
      Object.entries(input).filter(([key]) => key !== field),
    );
    expectError(() => validateConflictInput(inputWithoutField), "MISSING_FIELD", field);
  }
  expectError(() => validateConflictInput(validInput({ schemaVersion: 2 })), CONFLICT_INPUT_INVALID_FIELD_CODE, "schemaVersion");
  expectError(() => validateConflictInput(validInput({ repositories: [] })), CONFLICT_INPUT_INVALID_FIELD_CODE, "repositories");
  const impactWithoutTask = { ...(validInput().taskImpacts as Record<string, unknown>[])[0] };
  delete impactWithoutTask.taskId;
  expectError(
    () => validateConflictInput(validInput({ taskImpacts: [impactWithoutTask] })),
    "MISSING_FIELD",
    "taskId",
  );
  const impactWithoutIdentityKey = { ...(validInput().taskImpacts as Record<string, unknown>[])[0] };
  delete impactWithoutIdentityKey.identityKey;
  expectError(
    () => validateConflictInput(validInput({ taskImpacts: [impactWithoutIdentityKey] })),
    "MISSING_FIELD",
    "identityKey",
  );
  const impactWithInvalidMapKind = { ...(validInput().taskImpacts as Record<string, unknown>[])[0] };
  impactWithInvalidMapKind.mapKind = "UNKNOWN";
  expectError(
    () => validateConflictInput(validInput({ taskImpacts: [impactWithInvalidMapKind] })),
    CONFLICT_INPUT_INVALID_FIELD_CODE,
    "mapKind",
  );
});

test("rejects cross-project references before producing a Conflict input", () => {
  const input = validInput({
    mapVersions: [{ ...scoped({ mapVersionId: "map-version-a", repositoryId: "repository-a", versionNumber: 7 }), projectId: "project-b" }],
  });
  expectError(() => validateConflictInput(input), CONFLICT_INPUT_PROJECT_SCOPE_CODE, "projectId");
});

test("rejects references outside the input Project relationship", () => {
  const impact = (validInput().taskImpacts as Record<string, unknown>[])[0];
  const input = validInput({
    taskImpacts: [{ ...impact, repositoryId: "repository-not-in-input" }],
  });
  expectError(
    () => validateConflictInputScope(input),
    CONFLICT_INPUT_REFERENCE_INTEGRITY_CODE,
    "repositoryId",
  );
});

test("does not hash an input that fails the scope integrity gate", async () => {
  const impact = (validInput().taskImpacts as Record<string, unknown>[])[0];
  await assert.rejects(
    computeConflictInputHash(validInput({
      taskImpacts: [{ ...impact, taskId: "task-not-in-context" }],
    })),
    (error: unknown) => {
      assert.ok(error instanceof ConflictInputValidationError);
      assert.equal(error.code, CONFLICT_INPUT_REFERENCE_INTEGRITY_CODE);
      assert.equal(error.field, "taskId");
      return true;
    },
  );
});

test("canonical hash is independent of collection, object, and path order", async () => {
  const first = validInput();
  const second = validInput({
    repositories: [...(first.repositories as Record<string, unknown>[])].reverse(),
    taskImpacts: [...(first.taskImpacts as Record<string, unknown>[])].reverse(),
    analysisScopes: [{ ...(first.analysisScopes as Record<string, unknown>[])[0], paths: ["src/a.ts", "src/z.ts"] }],
  });
  (second.taskImpacts as Record<string, unknown>[])[0] = {
    ...(second.taskImpacts as Record<string, unknown>[])[0],
    beforeState: { a: ["b", "a"], z: 1 },
  };
  const [firstHash, secondHash] = await Promise.all([
    computeConflictInputHash(first),
    computeConflictInputHash(second),
  ]);
  assert.equal(firstHash, secondHash);
});

test("canonical MapNode target fields participate in the Conflict input hash", async () => {
  const first = validInput();
  const impact = (first.taskImpacts as Record<string, unknown>[])[0];
  const second = validInput({
    taskImpacts: [{ ...impact, identityKey: "file:src/other.ts" }],
  });
  const [firstInput, secondInput] = [
    validateConflictInput(first),
    validateConflictInput(second),
  ];
  assert.equal(firstInput.taskImpacts[0].mapKind, "REPOSITORY_CODE_GRAPH");
  assert.equal(firstInput.taskImpacts[0].nodeKind, "FILE");
  assert.notEqual(
    await computeConflictInputHash(firstInput),
    await computeConflictInputHash(secondInput),
  );
});

test("Decision identity retains the input hash without exposing raw input", async () => {
  const identity = await createConflictDecisionIdentity(validInput());
  assert.match(identity.inputHash, /^sha256:[0-9a-f]{64}$/u);
  assert.equal(identity.conflictDecisionId, `conflict-decision:${identity.inputHash}`);
  assert.doesNotMatch(identity.conflictDecisionId, /repository-a|src\/a\.ts/u);
  assert.equal(await createConflictDecisionId(validInput()), identity.conflictDecisionId);
});
