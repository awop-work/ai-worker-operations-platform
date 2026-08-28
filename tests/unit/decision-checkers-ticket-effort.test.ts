import assert from "node:assert/strict";
import { join } from "node:path";
import test from "node:test";

import {
  buildDependencyGraph,
  calculateP0Effort,
  collectTicketRecords,
  deriveParentExclusions,
  detectDependencyCycles,
  extractDependencyReferences,
  parseP0EffortMetadata,
  parseTraceabilityEffortRows,
  validateParentExclusions,
} from "../../implementation-tasks/13-decisions/check-traceability.js";
import type { TicketRecord } from "../../implementation-tasks/13-decisions/check-traceability.js";

test("P0 effort excludes only replaced parents and retains evidence support", () => {
  const record = (
    id: string,
    estimate: number,
    priority = "P0",
    formalReplacementChildIds: readonly string[] = [],
  ): TicketRecord => ({
    id,
    area: id.slice(5, 7),
    priority,
    estimate,
    dependencyText: "",
    path: `${id}.md`,
    ...(formalReplacementChildIds.length ? { formalReplacementChildIds } : {}),
  });
  const summary = calculateP0Effort([
    record("AWOP-01-06", 5, "P0", ["AWOP-01-06-D0", "AWOP-01-06-D1", "AWOP-01-06-PROP"]),
    record("AWOP-01-06-D0", 1),
    record("AWOP-01-06-D1", 1),
    record("AWOP-01-06-PROP", 3),
    record("AWOP-05-01", 16, "P0", [
      "AWOP-05-01-P1",
      "AWOP-05-01-P2",
      "AWOP-05-01-P3",
      "AWOP-05-01-P4",
      "AWOP-05-01-P5",
    ]),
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
  const currentFormalChildren = new Map<string, readonly string[]>([
    ["AWOP-02-04", ["AWOP-02-04-D0", "AWOP-02-04-D1", "AWOP-02-04-D2", "AWOP-02-04-D3"]],
    ["AWOP-02-05", ["AWOP-02-05-D0", "AWOP-02-05-D1", "AWOP-02-05-D2", "AWOP-02-05-D3"]],
    ["AWOP-02-06", ["AWOP-02-06-D0", "AWOP-02-06-D1", "AWOP-02-06-D2"]],
    ["AWOP-02-07", ["AWOP-02-07-D0", "AWOP-02-07-D1", "AWOP-02-07-D2", "AWOP-02-07-D3"]],
    ["AWOP-05-03", ["AWOP-05-03-D0", "AWOP-05-03-D1", "AWOP-05-03-D2", "AWOP-05-03-D3"]],
  ]);
  const currentChildEstimates = new Map<string, number>([
    ["AWOP-02-04-D0", 2],
    ["AWOP-02-04-D1", 2],
    ["AWOP-02-04-D2", 2],
    ["AWOP-02-04-D3", 2],
    ["AWOP-02-05-D0", 2],
    ["AWOP-02-05-D1", 2],
    ["AWOP-02-05-D2", 3],
    ["AWOP-02-05-D3", 3],
    ["AWOP-02-06-D0", 2],
    ["AWOP-02-06-D1", 2],
    ["AWOP-02-06-D2", 2],
    ["AWOP-02-07-D0", 1],
    ["AWOP-02-07-D1", 2],
    ["AWOP-02-07-D2", 2],
    ["AWOP-02-07-D3", 2],
    ["AWOP-05-03-D0", 2],
    ["AWOP-05-03-D1", 2],
    ["AWOP-05-03-D2", 3],
    ["AWOP-05-03-D3", 3],
  ]);
  const currentRecords = [
    ...records.map((record) => {
      const children = currentFormalChildren.get(record.id);
      return children ? { ...record, formalReplacementChildIds: children } : record;
    }),
    ...[...currentChildEstimates]
      .filter(([id]) => !records.some((record) => record.id === id))
      .map(([id, estimate]): TicketRecord => ({
        id,
        area: id.slice(5, 7),
        priority: "P0",
        estimate,
        dependencyText: "",
        path: `${id}.md`,
      })),
  ];
  const summary = calculateP0Effort(currentRecords);
  const followUps = records
    .filter((record) => ["AWOP-02-02-D4", "AWOP-02-02-D5", "AWOP-08-01-C3"].includes(record.id))
    .map((record) => ({ id: record.id, treatment: record.p0EffortTreatment }));

  assert.deepEqual(followUps, [
    { id: "AWOP-02-02-D4", treatment: "EXCLUDED_WAVE_FOLLOW_UP" },
    { id: "AWOP-02-02-D5", treatment: "EXCLUDED_WAVE_FOLLOW_UP" },
    { id: "AWOP-08-01-C3", treatment: "EXCLUDED_WAVE_FOLLOW_UP" },
  ]);
  assert.equal(summary.p0Raw, 1092);
  assert.equal(summary.excluded, 109);
  assert.equal(summary.normalized, 983);
  assert.deepEqual(summary.byArea.get("02"), {
    raw: 116,
    excluded: 56,
    normalized: 60,
  });
  assert.deepEqual(summary.byArea.get("05"), {
    raw: 171,
    excluded: 38,
    normalized: 133,
  });
  assert.equal(summary.p1TicketCount, 8);
  assert.equal(summary.p1Raw, 20);
  assert.deepEqual(validateParentExclusions(currentRecords), []);
});

test("formal parent metadata drives replacement children without follow-up inference", () => {
  const repositoryRoot = process.cwd();
  const records = collectTicketRecords(join(repositoryRoot, "implementation-tasks"), repositoryRoot);
  const exclusions = deriveParentExclusions(records);

  assert.deepEqual(
    exclusions.find((candidate) => candidate.parent === "AWOP-01-06"),
    {
      parent: "AWOP-01-06",
      days: 5,
      children: ["AWOP-01-06-D0", "AWOP-01-06-D1", "AWOP-01-06-PROP"],
    },
  );
  assert.deepEqual(
    exclusions.find((candidate) => candidate.parent === "AWOP-02-02"),
    {
      parent: "AWOP-02-02",
      days: 8,
      children: ["AWOP-02-02-D0", "AWOP-02-02-D1", "AWOP-02-02-D2", "AWOP-02-02-D3"],
    },
  );
  assert.equal(
    exclusions.find((candidate) => candidate.parent === "AWOP-02-02")?.children.includes("AWOP-02-02-D4"),
    false,
  );
  assert.equal(
    exclusions.find((candidate) => candidate.parent === "AWOP-05-01")?.children.includes("AWOP-05-01-P2-E1"),
    false,
  );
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
  const record = (
    id: string,
    estimate: number,
    priority = "P0",
    formalReplacementChildIds: readonly string[] = [],
  ): TicketRecord => ({
    id,
    area: id.slice(5, 7),
    priority,
    estimate,
    dependencyText: "",
    path: `${id}.md`,
    ...(formalReplacementChildIds.length ? { formalReplacementChildIds } : {}),
  });
  const exclusion = deriveParentExclusions([
    record("AWOP-02-01", 10, "P0", [
      "AWOP-02-01-D0",
      "AWOP-02-01-D1",
      "AWOP-02-01-D2",
      "AWOP-02-01-D3",
    ]),
  ])[0];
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
    record("AWOP-02-01", 10, "P0", [
      "AWOP-02-01-D0",
      "AWOP-02-01-D1",
      "AWOP-02-01-D2",
      "AWOP-02-01-D3",
    ]),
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
  const exclusion = {
    parent: "AWOP-02-01",
    days: 10,
    children: [
      "AWOP-02-01-D0",
      "AWOP-02-01-D1",
      "AWOP-02-01-D2",
      "AWOP-02-01-D3",
    ],
  };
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

test("P0 effort excludes a replaced parent only when current parent and child estimates match", () => {
  const record = (id: string, estimate: number, formalReplacementChildIds: readonly string[] = []): TicketRecord => ({
    id,
    area: id.slice(5, 7),
    priority: "P0",
    estimate,
    dependencyText: "",
    path: `${id}.md`,
    ...(formalReplacementChildIds.length ? { formalReplacementChildIds } : {}),
  });
  const mismatched = calculateP0Effort([
    record("AWOP-02-03", 7, ["AWOP-02-03-D0", "AWOP-02-03-D1", "AWOP-02-03-D2", "AWOP-02-03-D3"]),
    record("AWOP-02-03-D0", 2),
    record("AWOP-02-03-D1", 2),
    record("AWOP-02-03-D2", 2),
    record("AWOP-02-03-D3", 2),
  ]);
  assert.equal(mismatched.p0Raw, 15);
  assert.equal(mismatched.excluded, 0);
  assert.equal(mismatched.normalized, 15);

  const matched = calculateP0Effort([
    record("AWOP-02-03", 7, ["AWOP-02-03-D0", "AWOP-02-03-D1", "AWOP-02-03-D2", "AWOP-02-03-D3"]),
    record("AWOP-02-03-D0", 2),
    record("AWOP-02-03-D1", 2),
    record("AWOP-02-03-D2", 2),
    record("AWOP-02-03-D3", 1),
  ]);
  assert.equal(matched.p0Raw, 14);
  assert.equal(matched.excluded, 7);
  assert.equal(matched.normalized, 7);
});

test("TRACEABILITY P0 effort rows preserve numeric area values", () => {
  const rows = parseTraceabilityEffortRows(
    [
      "## P0工数の正規化",
      "| IP | 標準工数 | P0生集計 | 親子重複除外 | P0正規化 | 差分 |",
      "| --- | ---: | ---: | ---: | ---: | ---: |",
      "| IP-02 | 60 | 116 | 56 | 60 | 0 |",
      "| IP-05 | 130 | 171 | 38 | 133 | +3 |",
      "## 次の節",
    ].join("\n"),
  );
  assert.deepEqual(rows, [
    { ip: "IP-02", standard: 60, raw: 116, excluded: 56, normalized: 60, delta: 0 },
    { ip: "IP-05", standard: 130, raw: 171, excluded: 38, normalized: 133, delta: 3 },
  ]);
});
