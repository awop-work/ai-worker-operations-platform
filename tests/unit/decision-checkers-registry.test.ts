import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  collectTicketRecords,
  extractTestCaseIds,
  isTargetAcceptanceCandidate,
  isRepositoryRelativePath,
  parseTraceabilityRows,
  parseTraceabilityTestCases,
  validateEvidenceDecisionCombination,
  validateExecutionContract,
  validateExecutionResult,
  validateExecutedEvidence,
  validateSanitizedEvidenceContract,
  validateTestCaseRegistry,
  validateTraceabilityRows,
  validateTraceabilityTestCase,
  validateRequirementSource,
} from "../../implementation-tasks/13-decisions/check-traceability.js";
import type { TraceabilityTestCase } from "../../implementation-tasks/13-decisions/check-traceability.js";

const validExecutionContract = {
  executionClass: "AUTOMATED",
  executionEntry: "compiled checker test",
  passCriteria: "all assertions pass",
  testData: "synthetic fixture",
  preconditions: "compiled test ready",
  cleanup: "CLEANUP_REQUIRED: fixture removed",
  retestScope: "same test case",
  failureImpact: "TARGET_BLOCKED",
  result: "NOT_RUN",
};

function registryRow(
  id: string,
  target: string,
  requirementId: string,
  ticket: string,
  overrides: Partial<TraceabilityTestCase> = {},
): string {
  const execution = { ...validExecutionContract, ...overrides };
  const mark = String.fromCharCode(96);
  return [
    "| " + mark + id + mark,
    target + " / " + requirementId,
    mark + ticket + mark,
    execution.executionClass,
    execution.executionEntry,
    execution.passCriteria,
    execution.testData,
    execution.preconditions,
    execution.cleanup,
    execution.retestScope,
    execution.failureImpact,
    execution.result,
    execution.releaseCandidate ?? "-",
    execution.executedAt ?? "-",
    execution.evidencePath ?? "-",
    execution.evidenceState ?? "PLANNED",
    execution.decision ?? "NOT_ACCEPTED",
  ].join(" | ") + " |";
}

function repositoryTraceability(): string {
  return readFileSync(
    join(process.cwd(), "implementation-tasks", "13-decisions", "TRACEABILITY.md"),
    "utf8",
  );
}

function setAc01MasterAccepted(traceability: string): string {
  let replaced = false;
  const result = traceability
    .split(/\r?\n/)
    .map((line) => {
      if (!line.startsWith("| AC-01 / REQ-12-20-01 |")) return line;
      replaced = true;
      return line.replace(
        "| PLANNED | - | NOT_ACCEPTED |",
        "| EXECUTED | `tests/unit/decision-checkers.test.ts` | ACCEPTED |",
      );
    })
    .join("\n");
  assert.equal(replaced, true);
  return result;
}

function setAc01RegistryPassed(traceability: string): string {
  return traceability
    .split(/\r?\n/)
    .map((line) => {
      if (line.startsWith("| `TC-12-01-AC-01-01`")) {
        return registryRow(
          "TC-12-01-AC-01-01",
          "AC-01",
          "REQ-12-20-01",
          "AWOP-12-03",
          {
            cleanup: "CLEANUP_PASS: fixture removed",
            result: "PASS",
            releaseCandidate: "rc-2026-08-28.1",
            executedAt: "2026-08-28T00:00:00Z",
            evidencePath: "tests/unit/decision-checkers.test.ts",
            evidenceState: "EXECUTED",
            decision: "NOT_ACCEPTED",
          },
        );
      }
      if (line.startsWith("| `TC-12-01-AC-01-02`")) {
        return registryRow(
          "TC-12-01-AC-01-02",
          "AC-01",
          "REQ-12-20-01",
          "AWOP-12-08",
          {
            executionEntry: "second compiled checker test",
            cleanup: "CLEANUP_PASS: fixture removed",
            result: "PASS",
            releaseCandidate: "rc-2026-08-28.1",
            executedAt: "2026-08-28T00:00:00Z",
            evidencePath: "tests/unit/decision-checkers.test.ts",
            evidenceState: "EXECUTED",
            decision: "NOT_ACCEPTED",
          },
        );
      }
      return line;
    })
    .join("\n");
}

function validateRepositoryTraceability(traceability: string): string[] {
  const repositoryRoot = process.cwd();
  const ticketIds = new Set(
    collectTicketRecords(join(repositoryRoot, "implementation-tasks"), repositoryRoot)
      .map((record) => record.id),
  );
  const errors: string[] = [];
  validateTraceabilityRows(repositoryRoot, traceability, ticketIds, errors);
  return errors;
}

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
    registryRow("TC-12-01-AC-01-01", "AC-01", "REQ-12-20-01", "AWOP-12-03"),
    registryRow("TC-12-01-AC-01-02", "AC-01", "REQ-12-20-01", "AWOP-12-08", { executionEntry: "second compiled checker test" }),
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
  assert.deepEqual(testCases.map((testCase) => testCase.executionClass), [
    "AUTOMATED",
    "AUTOMATED",
  ]);
  assert.deepEqual(testCases.map((testCase) => testCase.result), [
    "NOT_RUN",
    "NOT_RUN",
  ]);
});

test("Test Case Registry rejects duplicate IDs and missing AC coverage", () => {
  const registry = [
    registryRow("TC-12-01-AC-01-01", "AC-01", "REQ-12-20-01", "AWOP-12-03"),
    registryRow("TC-12-01-AC-01-01", "AC-01", "REQ-12-20-01", "AWOP-12-08", { executionEntry: "duplicate compiled checker test" }),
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
    registryRow("TC-12-01-AC-02-01", "AC-01", "REQ-12-20-01", "AWOP-12-03"),
    new Set(["AWOP-12-03"]),
  );
  assert.ok(mismatchedTargetErrors.some((error) => error.includes("does not match AC-01")));
});

test("Test Case Registry rejects a Test Ticket outside matching Master coverage", () => {
  const traceability = [
    "| AC-01 / REQ-12-20-01 | A-01 | `AWOP-01-01` | `AWOP-12-03` | planned | PLANNED | - | NOT_ACCEPTED |",
    registryRow("TC-12-01-AC-01-01", "AC-01", "REQ-12-20-01", "AWOP-12-08"),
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

test("Master ACCEPTED rejects a planned Test Case Registry", () => {
  const traceability = setAc01MasterAccepted(repositoryTraceability());
  const errors = validateRepositoryTraceability(traceability);

  assert.ok(
    errors.some((error) =>
      error.includes(
        "AC-01: ACCEPTED requires all canonical Test Case Registry entries to be PASS and EXECUTED for one Release Candidate",
      ),
    ),
  );
});

test("Master ACCEPTED allows all canonical Test Cases from one passing Release Candidate", () => {
  const traceability = setAc01RegistryPassed(
    setAc01MasterAccepted(repositoryTraceability()),
  );

  assert.deepEqual(validateRepositoryTraceability(traceability), []);
});

test("Test Case execution metadata keeps partial and accepted states fail closed", () => {
  const partial: TraceabilityTestCase = {
    testCaseIds: ["TC-12-01-AC-01-01"],
    target: "AC-01",
    requirementId: "REQ-12-20-01",
    testTicketIds: ["AWOP-12-03"],
    ...validExecutionContract,
    result: "ERROR",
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
    result: "NOT_RUN",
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
      cleanup: "CLEANUP_PASS: fixture removed",
      result: "PASS",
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

test("execution contract and sanitized Evidence reject unsafe metadata", () => {
  const valid: TraceabilityTestCase = {
    testCaseIds: ["TC-12-01-AC-01-01"],
    target: "AC-01",
    requirementId: "REQ-12-20-01",
    testTicketIds: ["AWOP-12-03"],
    ...validExecutionContract,
    result: "PASS",
    cleanup: "CLEANUP_PASS: fixture removed",
    releaseCandidate: "rc-2026-08-27.1",
    executedAt: "2026-08-27T00:00:00Z",
    evidencePath: "tests/unit/decision-checkers.test.ts",
    evidenceState: "EXECUTED",
    decision: "NOT_ACCEPTED",
  };
  const unsafe = {
    ...valid,
    executionEntry: "/private/tmp/raw-evidence",
    passCriteria: "full diff must be attached",
  };
  assert.ok(
    validateSanitizedEvidenceContract(unsafe)
      .some((error) => error.includes("absolute path")),
  );
  assert.ok(
    validateSanitizedEvidenceContract(unsafe)
      .some((error) => error.includes("unsanitized Evidence")),
  );
  assert.ok(
    validateExecutionContract({ ...valid, executionClass: "SKIPPED", result: "PASS" })
      .some((error) => error.includes("invalid Execution Class")),
  );
  assert.ok(
    validateExecutionContract({ ...valid, result: "SKIPPED" })
      .some((error) => error.includes("invalid Result")),
  );
  assert.ok(
    validateExecutionContract({
      ...valid,
      executionClass: "REAL_MACOS",
      executionEntry: "macOS runner test",
      preconditions: "macOS runner ready",
    }).some((error) => error.includes("approved")),
  );
  assert.ok(
    validateTraceabilityTestCase(process.cwd(), unsafe)
      .some((error) => error.includes("unsanitized Evidence")),
  );
  assert.ok(
    validateSanitizedEvidenceContract({ ...valid, passCriteria: "Secret: value" })
      .some((error) => error.includes("unsanitized Evidence")),
  );
});

test("execution Result requires matching Evidence State and Cleanup", () => {
  const valid: TraceabilityTestCase = {
    testCaseIds: ["TC-12-01-AC-01-01"],
    target: "AC-01",
    requirementId: "REQ-12-20-01",
    testTicketIds: ["AWOP-12-03"],
    ...validExecutionContract,
    result: "PASS",
    cleanup: "CLEANUP_PASS: fixture removed",
    releaseCandidate: "rc-2026-08-27.1",
    executedAt: "2026-08-27T00:00:00Z",
    evidencePath: "tests/unit/decision-checkers.test.ts",
    evidenceState: "EXECUTED",
    decision: "NOT_ACCEPTED",
  };
  assert.deepEqual(validateExecutionResult(valid), []);
  assert.ok(
    validateExecutionResult({
      ...valid,
      result: "NOT_RUN",
      evidenceState: "PARTIAL",
    }).some((error) => error.includes("NOT_RUN requires PLANNED")),
  );
  assert.ok(
    validateExecutionResult({
      ...valid,
      result: "PASS",
      cleanup: "CLEANUP_REQUIRED: fixture remains",
    }).some((error) => error.includes("successful Cleanup")),
  );
  assert.ok(
    validateExecutionResult({
      ...valid,
      result: "PASS",
      evidenceState: "PARTIAL",
    }).some((error) => error.includes("PASS requires EXECUTED")),
  );
  assert.ok(
    validateExecutionResult({
      ...valid,
      result: "ERROR",
      decision: "ACCEPTED",
    }).some((error) => error.includes("ERROR requires NOT_ACCEPTED")),
  );
});

test("AC-01 acceptance candidate requires both canonical Entries and one RC", () => {
  const first: TraceabilityTestCase = {
    testCaseIds: ["TC-12-01-AC-01-01"],
    target: "AC-01",
    requirementId: "REQ-12-20-01",
    testTicketIds: ["AWOP-12-03"],
    ...validExecutionContract,
    executionEntry: "first compiled checker test",
    result: "PASS",
    cleanup: "CLEANUP_PASS: fixture removed",
    releaseCandidate: "rc-2026-08-27.1",
    executedAt: "2026-08-27T00:00:00Z",
    evidencePath: "tests/unit/decision-checkers.test.ts",
    evidenceState: "EXECUTED",
    decision: "NOT_ACCEPTED",
  };
  const second: TraceabilityTestCase = {
    ...first,
    testCaseIds: ["TC-12-01-AC-01-02"],
    testTicketIds: ["AWOP-12-08"],
    executionEntry: "second compiled checker test",
  };
  assert.equal(
    isTargetAcceptanceCandidate(process.cwd(), [first, second], "AC-01"),
    true,
  );
  assert.equal(
    isTargetAcceptanceCandidate(process.cwd(), [first], "AC-01"),
    false,
  );
  assert.equal(
    isTargetAcceptanceCandidate(
      process.cwd(),
      [first, { ...second, releaseCandidate: "rc-2026-08-27.2" }],
      "AC-01",
    ),
    false,
  );
  assert.equal(
    isTargetAcceptanceCandidate(
      process.cwd(),
      [
        first,
        {
          ...second,
          result: "NOT_RUN",
          releaseCandidate: "-",
          executedAt: "-",
          evidencePath: "-",
          evidenceState: "PLANNED",
          cleanup: "CLEANUP_REQUIRED: fixture remains",
        },
      ],
      "AC-01",
    ),
    false,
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
