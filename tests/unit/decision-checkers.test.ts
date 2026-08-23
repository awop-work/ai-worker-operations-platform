import assert from "node:assert/strict";
import test from "node:test";

import {
  buildDecisionHash,
  expandAcceptanceTargets,
  isOpenDecisionHash,
  validateApprovedDecision,
} from "../../implementation-tasks/13-decisions/decision-check-utils.js";
import type {
  ApprovalHistoryRow,
  DecisionDefinitionFields,
} from "../../implementation-tasks/13-decisions/decision-check-utils.js";

const definitionFields: DecisionDefinitionFields = {
  owner: "Product責任者",
  reviews: "運用担当, Security担当",
  deadline: "AWOP-10-01の前",
  decisionItems: "保持期間と削除方法",
  affectedTickets: "AWOP-09-08, AWOP-10-03",
  initialValue: "未確定",
  finalDecision: "保持期間=30日; 削除起点=解約日",
  reflectedTargets: "requirements/13-decisions.md, AWOP-09-08",
};

interface ApprovalFixture {
  currentRevision: number;
  currentOwner: string;
  currentReviews: string;
  currentFinalDecision: string;
  currentHash: string;
  definitionFields: DecisionDefinitionFields;
  historyRows: ApprovalHistoryRow[];
}

function validApproval(overrides: Partial<ApprovalFixture> = {}): ApprovalFixture {
  const currentHash = buildDecisionHash(definitionFields);
  return {
    currentRevision: 2,
    currentOwner: definitionFields.owner,
    currentReviews: definitionFields.reviews,
    currentFinalDecision: definitionFields.finalDecision,
    currentHash,
    definitionFields,
    historyRows: [
      {
        id: "B-04",
        revision: 2,
        decision: definitionFields.finalDecision,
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

test("approved final decision must match the latest history", () => {
  const finalDecision = "保持期間=90日; 削除起点=解約日";
  const errors = validateApprovedDecision(
    validApproval({
      currentFinalDecision: finalDecision,
      currentHash: buildDecisionHash({ ...definitionFields, finalDecision }),
      definitionFields: { ...definitionFields, finalDecision },
    }),
  );

  assert.ok(errors.some((error) => error.includes("最終決定値")));
});

test("changing the final decision without updating its hash is rejected", () => {
  const finalDecision = "保持期間=90日; 削除起点=解約日";
  const errors = validateApprovedDecision(
    validApproval({
      currentFinalDecision: finalDecision,
      definitionFields: { ...definitionFields, finalDecision },
    }),
  );

  assert.ok(errors.some((error) => error.includes("Decision Hash")));
});

test("changing only the approval history decision is rejected", () => {
  const errors = validateApprovedDecision(
    validApproval({
      historyRows: [
        {
          id: "B-04",
          revision: 2,
          decision: "保持期間=90日; 削除起点=解約日",
          owner: definitionFields.owner,
          reviews: definitionFields.reviews,
          decisionHash: buildDecisionHash(definitionFields),
        },
      ],
    }),
  );

  assert.ok(errors.some((error) => error.includes("最終決定値")));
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

test("OPEN accepts only the placeholder decision hash", () => {
  assert.equal(isOpenDecisionHash("-"), true);
  assert.equal(isOpenDecisionHash("sha256:" + "a".repeat(64)), false);
});
