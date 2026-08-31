import assert from "node:assert/strict";
import test from "node:test";

import {
  TASK_CONTRACT_FIELDS,
  TaskContractValidationError,
  createTaskContract,
  isTaskContract,
  parseTaskContractSchema,
  validateTaskContract,
  type TaskContractField,
} from "@/src/control-server/task-contract/task-contract-schema.js";

function validContract(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    goal: "Implement the request contract boundary",
    acceptanceCriteria: ["A valid contract is immutable"],
    projectId: "project-a",
    repositoryIds: ["repository-a"],
    scope: [
      { repositoryId: "repository-a", path: "src/control-server/task-contract" },
    ],
    forbiddenScope: [
      { repositoryId: "repository-a", path: "prisma" },
      { repositoryId: "repository-a", path: "production" },
    ],
    constraints: ["Use the existing TypeScript runtime"],
    nonGoals: ["Database persistence"],
    validationRequirements: [
      { kind: "TEST", target: "task-contract-schema" },
    ],
    knownRisks: ["A later persistence boundary may reject a reference"],
    humanGateConditions: ["Requester approval is required before Task creation"],
    evidenceRefs: ["evidence-contract-design"],
    ...overrides,
  };
}

function expectContractError(
  operation: () => unknown,
  code: TaskContractValidationError["code"],
  field?: TaskContractField,
): void {
  assert.throws(operation, (error: unknown) => {
    assert.ok(error instanceof TaskContractValidationError);
    assert.equal(error.code, code);
    assert.equal(error.field, field);
    return true;
  });
}

test("validates all required Task Contract fields and returns an immutable schema", () => {
  const contract = validateTaskContract(validContract());

  assert.deepEqual(contract, validContract());
  assert.equal(Object.isFrozen(contract), true);
  assert.equal(Object.isFrozen(contract.acceptanceCriteria), true);
  assert.equal(Object.isFrozen(contract.scope), true);
  assert.equal(Object.isFrozen(contract.scope[0]), true);
  assert.equal(Object.isFrozen(contract.validationRequirements), true);
  assert.equal(Object.isFrozen(contract.validationRequirements[0]), true);
  assert.equal(createTaskContract(validContract()).projectId, "project-a");
  assert.equal(parseTaskContractSchema(validContract()).repositoryIds[0], "repository-a");
  assert.equal(isTaskContract(contract), true);
});

test("reports each missing required field by its contract item", () => {
  for (const field of TASK_CONTRACT_FIELDS) {
    const input = validContract();
    delete input[field];
    expectContractError(
      () => validateTaskContract(input),
      "MISSING_FIELD",
      field,
    );
  }
});

test("rejects empty required values while allowing explicitly empty risk and gate lists", () => {
  const invalidValues: readonly [TaskContractField, unknown][] = [
    ["goal", ""],
    ["acceptanceCriteria", []],
    ["projectId", ""],
    ["repositoryIds", []],
    ["scope", []],
    ["validationRequirements", []],
    ["acceptanceCriteria", [""]],
    ["scope", [{ repositoryId: "repository-a", path: " " }]],
  ];

  for (const [field, value] of invalidValues) {
    expectContractError(
      () => validateTaskContract(validContract({ [field]: value })),
      "INVALID_FIELD",
      field,
    );
  }

  const noRiskOrGate = validateTaskContract(
    validContract({ knownRisks: [], humanGateConditions: [], evidenceRefs: [] }),
  );
  assert.deepEqual(noRiskOrGate.knownRisks, []);
  assert.deepEqual(noRiskOrGate.humanGateConditions, []);
  assert.deepEqual(noRiskOrGate.evidenceRefs, []);
});

test("rejects allowed and forbidden scope equality and parent-child overlap", () => {
  const conflicts: readonly [readonly object[], readonly object[]][] = [
    [
      [{ repositoryId: "repository-a", path: "src/app" }],
      [{ repositoryId: "repository-a", path: "src/app" }],
    ],
    [
      [{ repositoryId: "repository-a", path: "src" }],
      [{ repositoryId: "repository-a", path: "src/app/page.tsx" }],
    ],
    [
      [{ repositoryId: "repository-a", path: "src/app/page.tsx" }],
      [{ repositoryId: "repository-a", path: "src" }],
    ],
    [
      [{ repositoryId: "repository-a", path: "src/" }],
      [{ repositoryId: "repository-a", path: "src/app/page.tsx" }],
    ],
  ];

  for (const [scope, forbiddenScope] of conflicts) {
    expectContractError(
      () => validateTaskContract(validContract({ scope, forbiddenScope })),
      "SCOPE_CONFLICT",
      "scope",
    );
  }

  const nonConflicting = validateTaskContract(
    validContract({
      scope: [{ repositoryId: "repository-a", path: "src/app" }],
      forbiddenScope: [{ repositoryId: "repository-a", path: "tests" }],
    }),
  );
  assert.deepEqual(nonConflicting.scope, [
    { repositoryId: "repository-a", path: "src/app" },
  ]);
});

test("binds every scope entry to a declared Repository and scopes conflicts per Repository", () => {
  expectContractError(
    () => validateTaskContract(validContract({ repositoryIds: [] })),
    "INVALID_FIELD",
    "repositoryIds",
  );
  expectContractError(
    () =>
      validateTaskContract(
        validContract({ scope: [{ path: "src/app" }] }),
      ),
    "INVALID_FIELD",
    "scope",
  );
  expectContractError(
    () =>
      validateTaskContract(
        validContract({
          scope: [{ repositoryId: "repository-b", path: "src/app" }],
        }),
      ),
    "INVALID_FIELD",
    "scope",
  );
  expectContractError(
    () =>
      validateTaskContract(
        validContract({
          forbiddenScope: [
            { repositoryId: "repository-b", path: "src/app" },
          ],
        }),
      ),
    "INVALID_FIELD",
    "forbiddenScope",
  );

  const multipleRepositories = validateTaskContract(
    validContract({
      repositoryIds: ["repository-a", "repository-b"],
      scope: [
        { repositoryId: "repository-a", path: "src" },
        { repositoryId: "repository-b", path: "src" },
      ],
      forbiddenScope: [
        { repositoryId: "repository-a", path: "tests" },
        { repositoryId: "repository-b", path: "tests" },
      ],
    }),
  );
  assert.equal(multipleRepositories.scope.length, 2);

  const samePathInDifferentRepositories = validateTaskContract(
    validContract({
      repositoryIds: ["repository-a", "repository-b"],
      scope: [{ repositoryId: "repository-a", path: "src" }],
      forbiddenScope: [{ repositoryId: "repository-b", path: "src" }],
    }),
  );
  assert.deepEqual(samePathInDifferentRepositories.forbiddenScope, [
    { repositoryId: "repository-b", path: "src" },
  ]);
});

test("does not infer an allowed range from unrelated or broad fields", () => {
  expectContractError(
    () =>
      validateTaskContract(
        validContract({
          unrelatedChanges: ["prisma/schema.prisma"],
          scope: [{ repositoryId: "repository-a", path: "*" }],
        }),
      ),
    "INVALID_FIELD",
  );

  expectContractError(
    () =>
      validateTaskContract(
        validContract({
          scope: [{ repositoryId: "repository-a", path: "/" }],
          forbiddenScope: [],
        }),
      ),
    "INVALID_FIELD",
    "scope",
  );
});

test("requires explicit scalar arrays and rejects unknown nested or extra values", () => {
  const invalidCases: readonly [TaskContractField, unknown][] = [
    ["acceptanceCriteria", "not-an-array"],
    ["repositoryIds", ["repository-a", 1]],
    ["scope", [{ repositoryId: "repository-a", path: "src/app", extra: true }]],
    ["constraints", [{ category: "SPECIFICATION", value: "x" }]],
    ["validationRequirements", [null]],
    ["validationRequirements", ["Run the contract unit test"]],
    ["validationRequirements", [{ kind: "TEST" }]],
    ["validationRequirements", [{ kind: "UNKNOWN", target: "unit" }]],
    [
      "validationRequirements",
      [{ kind: "TEST", target: "unit", command: "npm test" }],
    ],
    ["validationRequirements", [{ kind: "TEST", target: "" }]],
    [
      "validationRequirements",
      [
        { kind: "TEST", target: "unit" },
        { kind: "TEST", target: "unit" },
      ],
    ],
    ["knownRisks", [undefined]],
    ["humanGateConditions", ["gate", "gate"]],
    ["evidenceRefs", ["evidence-a", "evidence-a"]],
  ];

  for (const [field, value] of invalidCases) {
    expectContractError(
      () => validateTaskContract(validContract({ [field]: value })),
      "INVALID_FIELD",
      field,
    );
  }

  const withUnknownTopLevelField = validContract({
    contractVersionId: "version-a",
  });
  expectContractError(
    () => validateTaskContract(withUnknownTopLevelField),
    "INVALID_FIELD",
  );
});

test("normalizes hostile inspection failures to a stable safe error", () => {
  const throwingInput = new Proxy(
    {},
    {
      ownKeys() {
        throw new Error("synthetic-secret-value");
      },
    },
  );

  assert.throws(
    () => validateTaskContract(throwingInput),
    (error: unknown) => {
      assert.ok(error instanceof TaskContractValidationError);
      assert.equal(error.code, "INVALID_CONTRACT");
      assert.equal(error.field, undefined);
      assert.doesNotMatch(error.message, /synthetic-secret-value/u);
      return true;
    },
  );
  assert.equal(isTaskContract(throwingInput), false);
});
