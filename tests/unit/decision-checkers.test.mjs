import assert from "node:assert/strict";
import test from "node:test";

import {
  buildDecisionHash,
  expandAcceptanceTargets,
  validateApprovedDecision,
} from "../../implementation-tasks/13-decisions/decision-check-utils.mjs";

const definitionFields = {
  owner: "Product責任者",
  reviews: "運用担当, Security担当",
  deadline: "AWOP-10-01の前",
  decisionItems: "保持期間と削除方法",
  affectedTickets: "AWOP-09-08, AWOP-10-03",
  initialValue: "未確定",
  reflectedTargets: "requirements/13-decisions.md, AWOP-09-08",
};

function validApproval(overrides = {}) {
  const currentHash = buildDecisionHash(definitionFields);
  return {
    currentRevision: 2,
    currentOwner: definitionFields.owner,
    currentReviews: definitionFields.reviews,
    currentHash,
    definitionFields,
    historyRows: [
      {
        id: "B-04",
        revision: 2,
        owner: definitionFields.owner,
        reviews: "Security担当、運用担当",
        decisionHash: currentHash,
      },
    ],
    ...overrides,
  };
}

test("acceptance range expands every intermediate AC", () => {
  assert.deepEqual(expandAcceptanceTargets("AC-01〜AC-03, AC-22"), [
    "AC-01",
    "AC-02",
    "AC-03",
    "AC-22",
  ]);
});
test("matching revision, decision hash, owner, and reviewers passes", () => {
  assert.deepEqual(validateApprovedDecision(validApproval()), []);
});

test("old approval history cannot approve a revised decision", () => {
  const errors = validateApprovedDecision(
    validApproval({
      historyRows: [
        {
          id: "B-04",
          revision: 1,
          owner: definitionFields.owner,
          reviews: definitionFields.reviews,
          decisionHash: buildDecisionHash(definitionFields),
        },
      ],
    }),
  );

  assert.ok(errors.some((error) => error.includes("Revision")));
});

test("a substituted required reviewer is rejected", () => {
  const errors = validateApprovedDecision(
    validApproval({
      currentReviews: "運用担当, Product責任者",
    }),
  );

  assert.ok(errors.some((error) => error.includes("必須Review")));
});

test("changing decision content without updating its hash is rejected", () => {
  const errors = validateApprovedDecision(
    validApproval({
      definitionFields: {
        ...definitionFields,
        decisionItems: "変更された決定項目",
      },
    }),
  );

  assert.ok(errors.some((error) => error.includes("Decision Hash")));
});
