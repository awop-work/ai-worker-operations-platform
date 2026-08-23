import assert from "node:assert/strict";
import test from "node:test";

import {
  buildDecisionHash,
  expandAcceptanceTargets,
  extractReferencedTicketIds,
  extractTicketId,
  extractTicketIds,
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

test("canonical child IDs resolve from filename and H1", () => {
  const tickets = [
    ["AWOP-05-01.md", "# AWOP-05-01: Local Runner safety"],
    [
      "AWOP-05-01-P2-E3-temporary-sandbox-host-feasibility.md",
      "# AWOP-05-01-P2-E3: temporary sandbox host feasibility",
    ],
    ["AWOP-01-06-PROP-correlation-propagation-integration.md", "# AWOP-01-06-PROP: propagation"],
  ];

  assert.deepEqual(
    tickets.map(([fileName, contents]) => extractTicketId(fileName, contents)),
    ["AWOP-05-01", "AWOP-05-01-P2-E3", "AWOP-01-06-PROP"],
  );
});

test("ticket references retain complete hierarchical IDs", () => {
  assert.deepEqual(extractTicketIds("AWOP-05-01, AWOP-05-01-P2-E3, AWOP-01-06-PROP"), [
    "AWOP-05-01",
    "AWOP-05-01-P2-E3",
    "AWOP-01-06-PROP",
  ]);
  assert.deepEqual(
    extractReferencedTicketIds("`AWOP-05-01-P2-E3` and `AWOP-01-06-PROP`"),
    ["AWOP-05-01-P2-E3", "AWOP-01-06-PROP"],
  );
});

test("removed or replaced child references do not fall back to the parent", () => {
  const childReference = extractReferencedTicketIds("`AWOP-05-01-P2-E3`")[0];
  assert.equal(childReference, "AWOP-05-01-P2-E3");

  const parentOnly = new Set(["AWOP-05-01"]);
  const replacement = new Set(["AWOP-05-01", "AWOP-05-01-P2-E4"]);
  assert.equal(parentOnly.has(childReference), false);
  assert.equal(replacement.has(childReference), false);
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
