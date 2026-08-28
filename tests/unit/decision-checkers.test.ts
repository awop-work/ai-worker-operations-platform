import assert from "node:assert/strict";
import { join } from "node:path";
import test from "node:test";

import {
  buildDependencyGraph,
  calculateP0Effort,
  collectTicketRecords,
  detectDependencyCycles,
  extractDependencyReferences,
  extractTestCaseIds,
  isRepositoryRelativePath,
  parentExclusions,
  parseP0EffortMetadata,
  parseTraceabilityRows,
  parseTraceabilityTestCases,
  validateDecisionReferences,
  validateEvidenceDecisionCombination,
  validateExecutedEvidence,
  validateParentExclusions,
  validateRequirementSource,
  validateTestCaseRegistry,
  validateTraceabilityTestCase,
} from "../../implementation-tasks/13-decisions/check-traceability.js";
import {
  buildDecisionHash,
  expandAcceptanceTargets,
  extractReferencedTicketIds,
  extractTicketIdFromFilename,
  extractTicketIds,
  isOpenDecisionHash,
  resolveTicketId,
  validateApprovedDecision,
} from "../../implementation-tasks/13-decisions/decision-check-utils.js";
import type {
  ApprovalHistoryRow,
  DecisionDefinitionFields,
} from "../../implementation-tasks/13-decisions/decision-check-utils.js";
import type {
  TicketRecord,
  TraceabilityTestCase,
} from "../../implementation-tasks/13-decisions/check-traceability.js";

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

test("canonical child IDs resolve from filename and H1 when the slug is generic", () => {
  const tickets = [
    ["AWOP-05-01.md", "# AWOP-05-01: macOS安全境界Spike"],
    [
      "AWOP-05-01-P2-E1-credential-boundary-environment-research.md",
      "# AWOP-05-01-P2-E1: OS Credential境界の検証環境調査",
    ],
    ["AWOP-05-01-adr-and-verdict.md", "# AWOP-05-01-P5: ADRとRunner安全境界の判定"],
    [
      "AWOP-05-01-P2-E3-temporary-sandbox-host-feasibility.md",
      "# AWOP-05-01-P2-E3: temporary sandbox host feasibility",
    ],
    ["AWOP-01-06-PROP-correlation-propagation-integration.md", "# AWOP-01-06-PROP: propagation"],
  ];

  assert.deepEqual(
    tickets.map(([fileName, contents]) => resolveTicketId(fileName, contents)),
    ["AWOP-05-01", "AWOP-05-01-P2-E1", "AWOP-05-01-P5", "AWOP-05-01-P2-E3", "AWOP-01-06-PROP"],
  );
  assert.equal(extractTicketIdFromFilename("AWOP-05-01-adr-and-verdict.md"), "AWOP-05-01");
});

test("hierarchical ticket IDs stay distinct and duplicate only by full ID", () => {
  const ids = [
    "AWOP-01-06.md",
    "AWOP-01-06-D0-correlation-transport-contract.md",
    "AWOP-01-06-D1-correlation-context-validator.md",
    "AWOP-01-06-D0-revised-slug.md",
  ].map(extractTicketIdFromFilename);

  assert.deepEqual(ids, [
    "AWOP-01-06",
    "AWOP-01-06-D0",
    "AWOP-01-06-D1",
    "AWOP-01-06-D0",
  ]);
  assert.equal(new Set(ids).size, 3);
});

test("AWOP-01-06 and its PROP child remain separate canonical IDs", () => {
  const ids = [
    extractTicketIdFromFilename("AWOP-01-06.md"),
    extractTicketIdFromFilename(
      "AWOP-01-06-PROP-correlation-propagation-integration.md",
    ),
  ];

  assert.deepEqual(ids, ["AWOP-01-06", "AWOP-01-06-PROP"]);
});

test("duplicate detection keys on the complete canonical ID", () => {
  const ids = [
    "AWOP-05-01-P2-E1-credential-boundary-environment-research.md",
    "AWOP-05-01-P2-E1-renamed.md",
    "AWOP-05-01-P2-E2-supported-runtime-sandbox-recheck.md",
  ].map(extractTicketIdFromFilename);

  assert.deepEqual(ids, ["AWOP-05-01-P2-E1", "AWOP-05-01-P2-E1", "AWOP-05-01-P2-E2"]);
  assert.equal(new Set(ids).size, 2);
});

test("ticket references retain complete hierarchical IDs", () => {
  assert.deepEqual(
    extractTicketIds("AWOP-05-01, AWOP-05-01-P2-E1, AWOP-05-01-P2-E3, AWOP-01-06, AWOP-01-06-D0, AWOP-01-06-PROP"),
    [
      "AWOP-05-01",
      "AWOP-05-01-P2-E1",
      "AWOP-05-01-P2-E3",
      "AWOP-01-06",
      "AWOP-01-06-D0",
      "AWOP-01-06-PROP",
    ],
  );
  assert.deepEqual(
    extractReferencedTicketIds(
      "`AWOP-05-01` and `AWOP-05-01-P2-E1` and `AWOP-05-01-P2-E3` and `AWOP-01-06` and `AWOP-01-06-D1` and `AWOP-01-06-PROP`",
    ),
    [
      "AWOP-05-01",
      "AWOP-05-01-P2-E1",
      "AWOP-05-01-P2-E3",
      "AWOP-01-06",
      "AWOP-01-06-D1",
      "AWOP-01-06-PROP",
    ],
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

test("Traceability accepts OPEN and APPROVED decision references", () => {
  const decisionSources = [
    "## B-01\n- 状態: `OPEN`",
    "## B-02\n- 状態: `APPROVED`",
  ].join("\n");

  assert.deepEqual(
    validateDecisionReferences(
      "| B-01, B-02 |",
      decisionSources,
    ),
    [],
  );
});

test("Traceability rejects unknown decision references", () => {
  assert.deepEqual(
    validateDecisionReferences("B-01, B-09", "## B-01\n- 状態: `OPEN`"),
    ["B-09: missing decision source"],
  );
});

test("dependency references expand ticket and area ranges", () => {
  assert.deepEqual(
    extractDependencyReferences("AWOP-13-01〜AWOP-13-03、AWOP-05〜AWOP-07"),
    [
      "AWOP-13-01",
      "AWOP-13-02",
      "AWOP-13-03",
      "AWOP-05",
      "AWOP-06",
      "AWOP-07",
    ],
  );
});

test("duplicate dependency references preserve order and are rejected", () => {
  assert.deepEqual(
    extractDependencyReferences("AWOP-02, AWOP-01-01, AWOP-02"),
    ["AWOP-02", "AWOP-01-01", "AWOP-02"],
  );

  const result = buildDependencyGraph(
    [
      {
        id: "AWOP-01-01",
        area: "01",
        priority: "P0",
        estimate: 1,
        dependencyText: "AWOP-02、AWOP-02",
        path: "AWOP-01-01.md",
      },
      {
        id: "AWOP-02-01",
        area: "02",
        priority: "P0",
        estimate: 1,
        dependencyText: "",
        path: "AWOP-02-01.md",
      },
    ],
    new Map([["AWOP-02", "AREA-02"]]),
  );

  assert.ok(result.errors.some((error) => error.includes("duplicate dependency reference AWOP-02")));
});

test("dependency graph reports a normalized cycle", () => {
  const records: TicketRecord[] = [
    {
      id: "AWOP-01-01",
      area: "01",
      priority: "P0",
      estimate: 1,
      dependencyText: "AWOP-02",
      path: "implementation-tasks/01-system-boundary/tickets/AWOP-01-01.md",
    },
    {
      id: "AWOP-02-01",
      area: "02",
      priority: "P0",
      estimate: 1,
      dependencyText: "AWOP-01-01",
      path: "implementation-tasks/02-project-access/tickets/AWOP-02-01.md",
    },
  ];
  const result = buildDependencyGraph(
    records,
    new Map([
      ["AWOP-01", "AREA-01"],
      ["AWOP-02", "AREA-02"],
    ]),
  );

  assert.deepEqual(result.errors, []);
  assert.equal(detectDependencyCycles(result.graph).length, 1);
});

test("P0 effort excludes only replaced parents and retains evidence support", () => {
  const record = (id: string, estimate: number, priority = "P0"): TicketRecord => ({
    id,
    area: id.slice(5, 7),
    priority,
    estimate,
    dependencyText: "",
    path: `${id}.md`,
  });
  const summary = calculateP0Effort([
    record("AWOP-01-06", 5),
    record("AWOP-01-06-D0", 1),
    record("AWOP-01-06-D1", 1),
    record("AWOP-01-06-PROP", 3),
    record("AWOP-05-01", 16),
    record("AWOP-05-01-P1", 3),
    record("AWOP-05-01-P2", 4),
    record("AWOP-05-01-P3", 4),
    record("AWOP-05-01-P4", 3),
    record("AWOP-05-01-P5", 2),
    record("AWOP-05-01-P2-E1", 0.5),
    record("AWOP-05-01-P2-E2", 0.5),
    record("AWOP-05-01-P2-E3", 1),
    record("AWOP-05-01-R1", 1),
    record("AWOP-10-15", 8, "P1"),
  ]);

  assert.equal(summary.p0Raw, 45);
  assert.equal(summary.excluded, 21);
  assert.equal(summary.normalized, 24);
  assert.equal(summary.byArea.get("01")?.normalized, 5);
  assert.equal(summary.byArea.get("05")?.normalized, 19);
  assert.equal(summary.p1TicketCount, 1);
});

test("Wave quality follow-up exemptions preserve approved effort totals", () => {
  const repositoryRoot = process.cwd();
  const records = collectTicketRecords(join(repositoryRoot, "implementation-tasks"), repositoryRoot);
  const summary = calculateP0Effort(records);
  const followUps = records
    .filter((record) => ["AWOP-02-02-D4", "AWOP-02-02-D5", "AWOP-08-01-C3"].includes(record.id))
    .map((record) => ({ id: record.id, treatment: record.p0EffortTreatment }));

  assert.deepEqual(followUps, [
    { id: "AWOP-02-02-D4", treatment: "EXCLUDED_WAVE_FOLLOW_UP" },
    { id: "AWOP-02-02-D5", treatment: "EXCLUDED_WAVE_FOLLOW_UP" },
    { id: "AWOP-08-01-C3", treatment: "EXCLUDED_WAVE_FOLLOW_UP" },
  ]);
  assert.equal(summary.p0Raw, 1051);
  assert.equal(summary.excluded, 68);
  assert.equal(summary.normalized, 983);
  assert.equal(summary.p1TicketCount, 8);
  assert.equal(summary.p1Raw, 20);
  assert.deepEqual(validateParentExclusions(records), []);
});

test("unknown or incomplete P0 effort exemptions fail closed", () => {
  const unknown = parseP0EffortMetadata(
    "AWOP-99-99",
    "P0",
    "- P0工数：対象外\n- 種別：Test-onlyのWave品質レビュー追補",
  );
  assert.equal(unknown.p0EffortTreatment, undefined);
  assert.equal(unknown.metadataErrors?.length, 1);

  const missing = parseP0EffortMetadata(
    "AWOP-02-02-D4",
    "P0",
    "- 種別：Wave品質レビュー追補（D0〜D3の見積もり・実装Scopeには追加計上しない）",
  );
  assert.equal(missing.p0EffortTreatment, undefined);
  assert.equal(missing.metadataErrors?.length, 1);

  const duplicate = parseP0EffortMetadata(
    "AWOP-08-01-C3",
    "P0",
    "- P0工数：対象外\n- P0工数：対象外\n- 種別：Test-onlyのWave品質レビュー追補",
  );
  assert.equal(duplicate.p0EffortTreatment, undefined);
  assert.equal(duplicate.metadataErrors?.length, 1);

  const d5Missing = parseP0EffortMetadata(
    "AWOP-02-02-D5",
    "P0",
    "- 種別：Wave品質レビュー追補（D3 Project一覧のSession検証境界）",
  );
  assert.equal(d5Missing.p0EffortTreatment, undefined);
  assert.equal(d5Missing.metadataErrors?.length, 1);
});

test("AWOP-02-01 parent exclusion covers all four children", () => {
  const record = (id: string, estimate: number, priority = "P0"): TicketRecord => ({
    id,
    area: id.slice(5, 7),
    priority,
    estimate,
    dependencyText: "",
    path: `${id}.md`,
  });
  const exclusion = parentExclusions.find((candidate) => candidate.parent === "AWOP-02-01");
  assert.deepEqual(exclusion, {
    parent: "AWOP-02-01",
    days: 10,
    children: [
      "AWOP-02-01-D0",
      "AWOP-02-01-D1",
      "AWOP-02-01-D2",
      "AWOP-02-01-D3",
    ],
  });

  const summary = calculateP0Effort([
    record("AWOP-02-01", 10),
    record("AWOP-02-01-D0", 1),
    record("AWOP-02-01-D1", 3),
    record("AWOP-02-01-D2", 3),
    record("AWOP-02-01-D3", 3),
  ]);
  assert.equal(summary.p0Raw, 20);
  assert.equal(summary.excluded, 10);
  assert.equal(summary.normalized, 10);
});

test("AWOP-02-01 parent exclusion rejects missing children and estimate mismatches", () => {
  const record = (id: string, estimate: number, priority = "P0"): TicketRecord => ({
    id,
    area: id.slice(5, 7),
    priority,
    estimate,
    dependencyText: "",
    path: `${id}.md`,
  });
  const exclusion = parentExclusions.find((candidate) => candidate.parent === "AWOP-02-01");
  assert.ok(exclusion);
  assert.equal(exclusion.days, 10);

  const missingChildErrors = validateParentExclusions([
    record("AWOP-02-01", 10),
    record("AWOP-02-01-D0", 1),
    record("AWOP-02-01-D1", 3),
    record("AWOP-02-01-D2", 3),
  ], [exclusion]);
  assert.ok(
    missingChildErrors.some((error) => error.includes("replacement children must be existing P0 Tickets")),
  );

  const mismatchedParentEstimateErrors = validateParentExclusions([
    record("AWOP-02-01", 9),
    record("AWOP-02-01-D0", 1),
    record("AWOP-02-01-D1", 3),
    record("AWOP-02-01-D2", 3),
    record("AWOP-02-01-D3", 3),
  ], [exclusion]);
  assert.ok(
    mismatchedParentEstimateErrors.some((error) => error.includes("expected excluded estimate 10, found 9")),
  );

  const mismatchedChildTotalErrors = validateParentExclusions([
    record("AWOP-02-01", 10),
    record("AWOP-02-01-D0", 1),
    record("AWOP-02-01-D1", 3),
    record("AWOP-02-01-D2", 3),
    record("AWOP-02-01-D3", 2),
  ], [exclusion]);
  assert.ok(
    mismatchedChildTotalErrors.some((error) => error.includes("child estimate total 9 does not equal excluded 10")),
  );
});

test("Traceability rows retain planned Evidence and non-accepted decision", () => {
  const [row] = parseTraceabilityRows(
    "| AC-01 / REQ-12-20-01 | A-01, B-01, C-01 | `AWOP-01-01` | `AWOP-12-03` | planned | PLANNED | - | NOT_ACCEPTED |",
  );
  assert.equal(row?.target, "AC-01");
  assert.equal(row?.evidenceState, "PLANNED");
  assert.equal(row?.decision, "NOT_ACCEPTED");
});

test("Test Case Registry supports multiple cases for one AC", () => {
  const registry = [
    "| `TC-12-01-AC-01-01` | AC-01 / REQ-12-20-01 | `AWOP-12-03` | - | - | - | PLANNED | NOT_ACCEPTED |",
    "| `TC-12-01-AC-01-02` | AC-01 / REQ-12-20-01 | `AWOP-12-08` | - | - | - | PLANNED | NOT_ACCEPTED |",
  ].join("\n");
  const testCases = parseTraceabilityTestCases(registry);

  assert.deepEqual(extractTestCaseIds(registry), [
    "TC-12-01-AC-01-01",
    "TC-12-01-AC-01-02",
  ]);
  assert.equal(testCases.length, 2);
  assert.deepEqual(testCases.map((testCase) => testCase.target), ["AC-01", "AC-01"]);
  assert.deepEqual(testCases.map((testCase) => testCase.testTicketIds), [
    ["AWOP-12-03"],
    ["AWOP-12-08"],
  ]);
});

test("Test Case Registry rejects duplicate IDs and missing AC coverage", () => {
  const registry = [
    "| `TC-12-01-AC-01-01` | AC-01 / REQ-12-20-01 | `AWOP-12-03` | - | - | - | PLANNED | NOT_ACCEPTED |",
    "| `TC-12-01-AC-01-01` | AC-01 / REQ-12-20-01 | `AWOP-12-08` | - | - | - | PLANNED | NOT_ACCEPTED |",
  ].join("\n");
  const errors = validateTestCaseRegistry(
    process.cwd(),
    registry,
    new Set(["AWOP-12-03", "AWOP-12-08"]),
  );

  assert.ok(errors.some((error) => error.includes("Test Case ID TC-12-01-AC-01-01 appears 2 times")));
  assert.ok(errors.some((error) => error.includes("AC-02: missing Test Case Registry coverage")));

  const mismatchedTargetErrors = validateTestCaseRegistry(
    process.cwd(),
    "| `TC-12-01-AC-02-01` | AC-01 / REQ-12-20-01 | `AWOP-12-03` | - | - | - | PLANNED | NOT_ACCEPTED |",
    new Set(["AWOP-12-03"]),
  );
  assert.ok(mismatchedTargetErrors.some((error) => error.includes("does not match AC-01")));
});

test("Test Case Registry rejects a Test Ticket outside matching Master coverage", () => {
  const traceability = [
    "| AC-01 / REQ-12-20-01 | A-01 | `AWOP-01-01` | `AWOP-12-03` | planned | PLANNED | - | NOT_ACCEPTED |",
    "| `TC-12-01-AC-01-01` | AC-01 / REQ-12-20-01 | `AWOP-12-08` | - | - | - | PLANNED | NOT_ACCEPTED |",
  ].join("\n");
  const errors = validateTestCaseRegistry(
    process.cwd(),
    traceability,
    new Set(["AWOP-12-03", "AWOP-12-08"]),
  );

  assert.ok(
    errors.some((error) =>
      error.includes("AWOP-12-08") &&
      error.includes("not included in Master Traceability coverage for AC-01"),
    ),
  );
});

test("Test Case execution metadata keeps partial and accepted states fail closed", () => {
  const partial: TraceabilityTestCase = {
    testCaseIds: ["TC-12-01-AC-01-01"],
    target: "AC-01",
    requirementId: "REQ-12-20-01",
    testTicketIds: ["AWOP-12-03"],
    releaseCandidate: "rc-2026-08-27.1",
    executedAt: "2026-08-27T00:00:00Z",
    evidencePath: "-",
    evidenceState: "PARTIAL",
    decision: "NOT_ACCEPTED",
  };
  assert.deepEqual(validateTraceabilityTestCase(process.cwd(), partial), []);

  const planned: TraceabilityTestCase = {
    ...partial,
    releaseCandidate: "-",
    executedAt: "-",
    evidencePath: "-",
    evidenceState: "PLANNED",
  };
  assert.deepEqual(validateTraceabilityTestCase(process.cwd(), planned), []);

  const plannedWithExecutedMetadata: TraceabilityTestCase = {
    ...planned,
    releaseCandidate: partial.releaseCandidate,
    executedAt: partial.executedAt,
    evidencePath: "tests/unit/decision-checkers.test.ts",
  };
  const plannedMetadataErrors = validateTraceabilityTestCase(
    process.cwd(),
    plannedWithExecutedMetadata,
  );
  assert.ok(
    plannedMetadataErrors.some((error) => error.includes("PLANNED requires Release Candidate")),
  );
  assert.ok(
    plannedMetadataErrors.some((error) => error.includes("PLANNED requires Executed At (UTC)")),
  );
  assert.ok(
    plannedMetadataErrors.some((error) => error.includes("PLANNED requires Evidence Path")),
  );

  assert.deepEqual(
    validateTraceabilityTestCase(process.cwd(), {
      ...partial,
      evidencePath: "tests/unit/decision-checkers.test.ts",
    }),
    [],
  );
  const partialPlaceholderErrors = validateTraceabilityTestCase(process.cwd(), {
    ...partial,
    evidencePath: "TBD",
  });
  assert.ok(
    partialPlaceholderErrors.some((error) =>
      error.includes("PARTIAL Evidence Path must be '-' or a Repository-relative Evidence path"),
    ),
  );

  assert.deepEqual(
    validateTraceabilityTestCase(process.cwd(), {
      ...partial,
      evidenceState: "EXECUTED",
      decision: "ACCEPTED",
      evidencePath: "tests/unit/decision-checkers.test.ts",
    }),
    [],
  );

  const acceptedWithoutEvidence: TraceabilityTestCase = {
    ...partial,
    evidenceState: "PLANNED",
    decision: "ACCEPTED",
  };
  assert.ok(
    validateTraceabilityTestCase(process.cwd(), acceptedWithoutEvidence)
      .some((error) => error.includes("ACCEPTED requires EXECUTED Evidence")),
  );
});

test("EXECUTED Evidence rejects missing, nonexistent, and absolute paths", () => {
  const repositoryRoot = process.cwd();
  assert.deepEqual(
    validateExecutedEvidence(repositoryRoot, "`tests/unit/decision-checkers.test.ts`"),
    [],
  );
  assert.deepEqual(
    validateExecutedEvidence(repositoryRoot, "tests/unit/decision-checkers.test.ts"),
    [],
  );
  assert.ok(validateExecutedEvidence(repositoryRoot, "-").length > 0);
  assert.ok(
    validateExecutedEvidence(repositoryRoot, "`tests/unit/does-not-exist.test.ts`")
      .some((error) => error.includes("does not exist")),
  );
  assert.ok(
    validateExecutedEvidence(repositoryRoot, "`/tmp/evidence.txt`")
      .some((error) => error.includes("not Repository-relative")),
  );
});

test("Evidence State and Decision combinations reject invalid values", () => {
  assert.deepEqual(validateEvidenceDecisionCombination("EXECUTED", "ACCEPTED"), []);
  assert.deepEqual(validateEvidenceDecisionCombination("EXECUTED", "NOT_ACCEPTED"), []);
  assert.ok(validateEvidenceDecisionCombination("PLANNED", "ACCEPTED").length > 0);
  assert.ok(validateEvidenceDecisionCombination("EXECUTED", "UNKNOWN").length > 0);
});

test("Requirement Source must contain its declared ID comment", () => {
  const repositoryRoot = process.cwd();
  assert.deepEqual(
    validateRequirementSource(repositoryRoot, "REQ-01-01", "requirements/01-overview.md"),
    [],
  );
  assert.ok(
    validateRequirementSource(repositoryRoot, "REQ-01-01", "requirements/02-project-access.md")
      .some((error) => error.includes("missing its requirement ID comment")),
  );
  assert.ok(
    validateRequirementSource(repositoryRoot, "REQ-01-01", "requirements/missing.md")
      .some((error) => error.includes("missing requirement source")),
  );
  assert.equal(isRepositoryRelativePath("/tmp/evidence.txt"), false);
  assert.equal(isRepositoryRelativePath("requirements/01-overview.md"), true);
});
