import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { extractRequirementIds, extractTicketIds } from "./decision-check-utils.js";

const requirementCommentPattern = /awop-requirement-id:\s*(REQ-\d{2}-\d{2}(?:-\d{2})?)/g;
const decisionIdPattern = /[ABC]-\d{2}/g;
const testCaseIdPattern = /\bTC-12-01-(?:AC-\d{2}|20-1)-\d{2}\b/g;
const testCaseIdStructurePattern = /^TC-12-01-(AC-\d{2}|20-1)-\d{2}$/;
const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

export type EvidenceState = "PLANNED" | "PARTIAL" | "EXECUTED";
export const executionClasses = ["AUTOMATED", "REAL_MACOS", "MANUAL"] as const;
export type ExecutionClass = (typeof executionClasses)[number];
export const executionResults = ["PASS", "FAIL", "ERROR", "NOT_RUN"] as const;
export type ExecutionResult = (typeof executionResults)[number];
export const canonicalTestCaseIds: readonly string[] = [
  "TC-12-01-AC-01-01",
  "TC-12-01-AC-01-02",
  ...Array.from(
    { length: 21 },
    (_, index) =>
      "TC-12-01-AC-" + String(index + 2).padStart(2, "0") + "-01",
  ),
  "TC-12-01-20-1-01",
];

export interface TraceabilityRow {
  target: string;
  requirementId: string;
  decisionIds: string[];
  implementationTicketIds: string[];
  testTicketIds: string[];
  evidenceState: string;
  executedEvidence: string;
  decision: string;
}

export interface TraceabilityTestCase {
  testCaseIds: string[];
  target: string;
  requirementId: string;
  testTicketIds: string[];
  executionClass: string;
  executionEntry: string;
  passCriteria: string;
  testData: string;
  preconditions: string;
  cleanup: string;
  retestScope: string;
  failureImpact: string;
  result: string;
  releaseCandidate: string;
  executedAt: string;
  evidencePath: string;
  evidenceState: string;
  decision: string;
}

function splitTableCells(line: string): string[] {
  return line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
}

function extractDecisionIds(text: string): string[] {
  return [...text.matchAll(decisionIdPattern)].map((match) => match[0]);
}

export function extractTestCaseIds(text: unknown): string[] {
  return [...String(text ?? "").matchAll(testCaseIdPattern)].map((match) => match[0]);
}

export function parseTraceabilityRows(markdown: string): TraceabilityRow[] {
  return markdown
    .split(/\r?\n/)
    .filter((line) => /^\|\s*(?:AC-\d{2}|20\.1|SECTION\s+REQ-\d{2}-\d{2})\s*\//.test(line))
    .map((line) => {
      const cells = splitTableCells(line);
      const target = (cells[0] ?? "").split("/")[0]?.trim() ?? "";
      return {
        target,
        requirementId: extractRequirementIds(cells[0] ?? "")[0] ?? "",
        decisionIds: extractDecisionIds(cells[1] ?? ""),
        implementationTicketIds: extractTicketIds(cells[2] ?? ""),
        testTicketIds: extractTicketIds(cells[3] ?? ""),
        evidenceState: cells[5] ?? "",
        executedEvidence: cells[6] ?? "",
        decision: cells[7] ?? "",
      };
    });
}

export function parseTraceabilityTestCases(markdown: string): TraceabilityTestCase[] {
  return markdown
    .split(/\r?\n/)
    .filter((line) => /^\|\s*`?TC-/.test(line))
    .map((line) => {
      const cells = splitTableCells(line);
      const targetAndRequirement = cells[1] ?? "";
      return {
        testCaseIds: extractTestCaseIds(cells[0] ?? ""),
        target: targetAndRequirement.split("/")[0]?.trim() ?? "",
        requirementId: extractRequirementIds(targetAndRequirement)[0] ?? "",
        testTicketIds: extractTicketIds(cells[2] ?? ""),
        executionClass: cells[3] ?? "",
        executionEntry: cells[4] ?? "",
        passCriteria: cells[5] ?? "",
        testData: cells[6] ?? "",
        preconditions: cells[7] ?? "",
        cleanup: cells[8] ?? "",
        retestScope: cells[9] ?? "",
        failureImpact: cells[10] ?? "",
        result: cells[11] ?? "",
        releaseCandidate: cells[12] ?? "",
        executedAt: cells[13] ?? "",
        evidencePath: cells[14] ?? "",
        evidenceState: cells[15] ?? "",
        decision: cells[16] ?? "",
      };
    });
}

export function parseRequirementRegistry(markdown: string): {
  id: string;
  source: string;
}[] {
  return markdown
    .split(/\r?\n/)
    .filter((line) => /^\|\s*REQ-\d{2}-\d{2}/.test(line))
    .map((line) => {
      const cells = splitTableCells(line);
      const source = cells[1]?.match(/`([^`]+)`/)?.[1] ?? "";
      return {
        id: extractRequirementIds(cells[0] ?? "")[0] ?? "",
        source,
      };
    });
}

export function validateDecisionReferences(
  traceability: string,
  decisionSources: string,
): string[] {
  const knownDecisionIds = new Set(decisionSources.match(decisionIdPattern) ?? []);
  const errors: string[] = [];
  for (const decisionId of new Set(traceability.match(decisionIdPattern) ?? [])) {
    if (!knownDecisionIds.has(decisionId)) errors.push(`${decisionId}: missing decision source`);
  }
  return errors;
}

export function extractEvidencePaths(text: unknown): string[] {
  const source = String(text ?? "");
  const fencedPaths = [...source.matchAll(/`([^`]+)`/g)]
    .map((match) => match[1]?.trim() ?? "")
    .filter(Boolean);
  if (fencedPaths.length > 0) return fencedPaths;
  return source
    .split(/[\s,、，]+/)
    .map((path) => path.trim())
    .filter(Boolean);
}

export function isRepositoryRelativePath(value: unknown): boolean {
  const path = String(value ?? "").trim();
  if (!path || path.includes("\0") || path.startsWith("/") || /^[A-Za-z]:[\\/]/.test(path)) {
    return false;
  }
  return !path.split(/[\\/]/).includes("..");
}

export function validateEvidenceDecisionCombination(
  evidenceState: string,
  decision: string,
): string[] {
  const errors: string[] = [];
  if (!/^(PLANNED|PARTIAL|EXECUTED)$/.test(evidenceState)) {
    errors.push(`invalid Evidence State ${evidenceState || "(empty)"}`);
  }
  if (!/^(NOT_ACCEPTED|ACCEPTED)$/.test(decision)) {
    errors.push(`invalid Decision ${decision || "(empty)"}`);
  }
  if (decision === "ACCEPTED" && evidenceState !== "EXECUTED") {
    errors.push("ACCEPTED requires EXECUTED Evidence");
  }
  if (evidenceState !== "EXECUTED" && decision !== "NOT_ACCEPTED") {
    errors.push("pending Evidence must remain NOT_ACCEPTED");
  }
  return errors;
}

export function validateExecutedEvidence(repositoryRoot: string, text: unknown): string[] {
  const rawEvidence = String(text ?? "").trim();
  if (!rawEvidence || rawEvidence === "-") {
    return ["EXECUTED requires a Repository-relative Evidence path"];
  }
  const paths = extractEvidencePaths(rawEvidence);
  if (paths.length === 0) {
    return ["EXECUTED requires a backtick-enclosed Repository-relative Evidence path"];
  }

  const errors: string[] = [];
  for (const path of paths) {
    if (!isRepositoryRelativePath(path)) {
      errors.push(`Evidence path is not Repository-relative: ${path}`);
      continue;
    }
    if (!existsSync(join(repositoryRoot, path))) {
      errors.push(`Evidence path does not exist: ${path}`);
    }
  }
  return errors;
}

function isPlaceholder(value: string): boolean {
  return /^(?:-|TBD|RC-TBD)$/i.test(value.trim());
}

function isDashPlaceholder(value: string): boolean {
  return value.trim() === "-";
}

function isUtcTimestamp(value: string): boolean {
  return utcTimestampPattern.test(value.trim()) && Number.isFinite(Date.parse(value));
}

const executionContractFields: readonly [string, string][] = [
  ["Execution Entry", "executionEntry"],
  ["Pass Criteria", "passCriteria"],
  ["Test Data", "testData"],
  ["Preconditions", "preconditions"],
  ["Cleanup", "cleanup"],
  ["Retest Scope", "retestScope"],
  ["Failure Impact", "failureImpact"],
];
const absolutePathInTextPattern = /(?:^|[\s(])(?:\/|[A-Za-z]:[\\/])/;
const forbiddenEvidencePatterns = [
  /-----BEGIN [^-]+ PRIVATE KEY-----/i,
  /\b(?:secret|credential|token)\s*[:=]/i,
  /\b(?:raw|unprocessed)\s+(?:log|session|diff)\b/i,
  /\b(?:full|complete)\s+(?:diff|log|session)\b/i,
  /(?:完全|未加工)\s*(?:diff|差分|log|ログ|session)/i,
  /\b(?:ghp_|github_pat_|xox[baprs]-|sk-[A-Za-z0-9])/i,
];
const failureImpactPattern = /\b(?:TARGET_BLOCKED|DOWNSTREAM_BLOCKED|RELEASE_BLOCKED)\b/;

function hasCleanupSuccess(value: string): boolean {
  return /CLEANUP_PASS|cleanup\s+(?:complete|completed|success|successful)|cleanup.*(?:成功|完了)|残存なし/i.test(
    value,
  );
}

export function validateSanitizedEvidenceContract(
  testCase: TraceabilityTestCase,
): string[] {
  const errors: string[] = [];
  const fields = [
    ...executionContractFields.map(([label, key]) => [
      label,
      testCase[key as keyof TraceabilityTestCase],
    ] as const),
    ["Evidence Path", testCase.evidencePath] as const,
  ];
  for (const [label, rawValue] of fields) {
    const value = String(rawValue ?? "");
    if (absolutePathInTextPattern.test(value)) {
      errors.push(label + " must not contain an absolute path");
    }
    if (value.length > 4096) {
      errors.push(label + " must remain structured and concise");
    }
    if (forbiddenEvidencePatterns.some((pattern) => pattern.test(value))) {
      errors.push(label + " contains forbidden unsanitized Evidence content");
    }
  }
  return errors;
}

export function validateExecutionContract(testCase: TraceabilityTestCase): string[] {
  const errors: string[] = [];
  if (!executionClasses.includes(testCase.executionClass as ExecutionClass)) {
    errors.push("invalid Execution Class " + (testCase.executionClass || "(empty)"));
  }
  if (!executionResults.includes(testCase.result as ExecutionResult)) {
    errors.push("invalid Result " + (testCase.result || "(empty)"));
  }
  for (const [label, key] of executionContractFields) {
    const value = String(testCase[key as keyof TraceabilityTestCase] ?? "").trim();
    if (!value || isPlaceholder(value)) {
      errors.push(label + " must contain a concrete contract value");
    }
  }
  if (!failureImpactPattern.test(testCase.failureImpact)) {
    errors.push(
      "Failure Impact must declare TARGET_BLOCKED, DOWNSTREAM_BLOCKED, or RELEASE_BLOCKED",
    );
  }
  const entryAndPreconditions =
    testCase.executionEntry + " " + testCase.preconditions;
  if (
    testCase.executionClass === "AUTOMATED" &&
    !/(?:test|checker|compiled|自動)/i.test(entryAndPreconditions)
  ) {
    errors.push("AUTOMATED requires a compiled Test or Checker execution entry");
  }
  if (
    testCase.executionClass === "REAL_MACOS" &&
    (!/(?:macOS|darwin)/i.test(entryAndPreconditions) ||
      !/(?:approved|承認済み|承認)/i.test(entryAndPreconditions))
  ) {
    errors.push("REAL_MACOS requires an approved macOS or darwin environment");
  }
  if (
    testCase.executionClass === "MANUAL" &&
    !/(?:manual|procedure|手順|確認者|reviewer)/i.test(entryAndPreconditions)
  ) {
    errors.push("MANUAL requires a Procedure or reviewer confirmation entry");
  }
  return errors;
}

export function validateExecutionResult(testCase: TraceabilityTestCase): string[] {
  const errors: string[] = [];
  if (!executionResults.includes(testCase.result as ExecutionResult)) return errors;

  if (testCase.result === "NOT_RUN") {
    if (testCase.evidenceState !== "PLANNED") {
      errors.push("NOT_RUN requires PLANNED Evidence State");
    }
    if (
      !isDashPlaceholder(testCase.releaseCandidate) ||
      !isDashPlaceholder(testCase.executedAt) ||
      !isDashPlaceholder(testCase.evidencePath)
    ) {
      errors.push("NOT_RUN requires Release Candidate, Executed At, and Evidence Path to be '-'");
    }
    if (testCase.decision !== "NOT_ACCEPTED") {
      errors.push("NOT_RUN requires NOT_ACCEPTED Decision");
    }
    if (hasCleanupSuccess(testCase.cleanup)) {
      errors.push("NOT_RUN cannot claim successful Cleanup");
    }
  }

  if (testCase.result === "PASS") {
    if (testCase.evidenceState !== "EXECUTED") {
      errors.push("PASS requires EXECUTED Evidence State");
    }
    if (!hasCleanupSuccess(testCase.cleanup)) {
      errors.push("PASS requires explicit successful Cleanup");
    }
  }

  if (
    (testCase.result === "FAIL" || testCase.result === "ERROR") &&
    testCase.evidenceState === "PLANNED"
  ) {
    errors.push(
      testCase.result + " requires an attempted PARTIAL or EXECUTED Evidence State",
    );
  }
  if (
    (testCase.result === "FAIL" || testCase.result === "ERROR") &&
    testCase.decision === "ACCEPTED"
  ) {
    errors.push(testCase.result + " requires NOT_ACCEPTED Decision");
  }
  return errors;
}

export function validateTraceabilityTestCase(
  repositoryRoot: string,
  testCase: TraceabilityTestCase,
): string[] {
  const errors = [
    ...validateExecutionContract(testCase),
    ...validateSanitizedEvidenceContract(testCase),
    ...validateExecutionResult(testCase),
    ...validateEvidenceDecisionCombination(testCase.evidenceState, testCase.decision),
  ];
  if (!testCase.releaseCandidate.trim()) {
    errors.push("Release Candidate field is empty");
  }
  if (!testCase.executedAt.trim()) {
    errors.push("Executed At (UTC) field is empty");
  }
  if (!testCase.evidencePath.trim()) {
    errors.push("Evidence Path field is empty");
  }

  if (testCase.evidenceState === "PARTIAL" || testCase.evidenceState === "EXECUTED") {
    if (isPlaceholder(testCase.releaseCandidate)) {
      errors.push(`${testCase.evidenceState} requires a Release Candidate`);
    }
    if (isPlaceholder(testCase.executedAt) || !isUtcTimestamp(testCase.executedAt)) {
      errors.push(`${testCase.evidenceState} requires an RFC3339 UTC Executed At timestamp`);
    }
  }

  if (testCase.evidenceState === "PLANNED") {
    if (!isDashPlaceholder(testCase.releaseCandidate)) {
      errors.push("PLANNED requires Release Candidate to be '-'");
    }
    if (!isDashPlaceholder(testCase.executedAt)) {
      errors.push("PLANNED requires Executed At (UTC) to be '-'");
    }
    if (!isDashPlaceholder(testCase.evidencePath)) {
      errors.push("PLANNED requires Evidence Path to be '-'");
    }
  } else if (testCase.evidenceState === "PARTIAL") {
    const evidencePath = testCase.evidencePath.trim();
    if (evidencePath && evidencePath !== "-") {
      if (isPlaceholder(evidencePath)) {
        errors.push("PARTIAL Evidence Path must be '-' or a Repository-relative Evidence path");
      } else {
        errors.push(...validateExecutedEvidence(repositoryRoot, evidencePath));
      }
    }
  } else if (testCase.evidenceState === "EXECUTED") {
    errors.push(...validateExecutedEvidence(repositoryRoot, testCase.evidencePath));
  } else if (testCase.evidencePath.trim() && !isPlaceholder(testCase.evidencePath)) {
    errors.push(...validateExecutedEvidence(repositoryRoot, testCase.evidencePath));
  }
  return errors;
}

export function validateRequirementSource(
  repositoryRoot: string,
  requirementId: string,
  source: string,
): string[] {
  if (!isRepositoryRelativePath(source)) {
    return [`${requirementId}: Source must be Repository-relative: ${source || "(empty)"}`];
  }
  const sourcePath = join(repositoryRoot, source);
  if (!existsSync(sourcePath)) {
    return [`${requirementId}: missing requirement source ${source}`];
  }
  const contents = readFileSync(sourcePath, "utf8");
  const sourceIds = [...contents.matchAll(requirementCommentPattern)].map(
    (match) => match[1] ?? "",
  );
  if (!sourceIds.includes(requirementId)) {
    return [`${requirementId}: source ${source} is missing its requirement ID comment`];
  }
  return [];
}

function addDuplicateErrors(values: readonly string[], label: string, errors: string[]): void {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  for (const [value, count] of counts) {
    if (count > 1) errors.push(`${label} ${value} appears ${count} times`);
  }
}

export function validateTestCaseRegistry(
  repositoryRoot: string,
  traceability: string,
  ticketIds: ReadonlySet<string>,
): string[] {
  const errors: string[] = [];
  const testCases = parseTraceabilityTestCases(traceability);
  const expectedTargets = [
    ...Array.from({ length: 22 }, (_, index) => `AC-${String(index + 1).padStart(2, "0")}`),
    "20.1",
  ];
  const expectedTargetSet = new Set(expectedTargets);
  const expectedCanonicalIdSet = new Set(canonicalTestCaseIds);
  const testCaseIds = testCases.flatMap((testCase) => testCase.testCaseIds);
  const masterTestTicketsByTarget = new Map<string, Set<string>>();
  for (const masterRow of parseTraceabilityRows(traceability)) {
    if (!expectedTargetSet.has(masterRow.target)) continue;
    const testTickets = masterTestTicketsByTarget.get(masterRow.target) ?? new Set<string>();
    for (const ticketId of masterRow.testTicketIds) testTickets.add(ticketId);
    masterTestTicketsByTarget.set(masterRow.target, testTickets);
  }

  if (testCases.length === 0) {
    errors.push("AWOP-12-01 Test Case Registry must contain at least one row");
  }
  if (testCases.length !== canonicalTestCaseIds.length) {
    errors.push(
      "AWOP-12-01 Test Case Registry must contain " +
        canonicalTestCaseIds.length +
        " canonical rows; found " +
        testCases.length,
    );
  }
  addDuplicateErrors(testCaseIds, "Test Case ID", errors);
  for (const expectedId of canonicalTestCaseIds) {
    if (!testCaseIds.includes(expectedId)) {
      errors.push(expectedId + ": missing canonical Test Case ID");
    }
  }
  for (const testCaseId of testCaseIds) {
    if (!expectedCanonicalIdSet.has(testCaseId)) {
      errors.push(testCaseId + ": unexpected canonical Test Case ID");
    }
  }
  addDuplicateErrors(
    testCases.map((testCase) => testCase.executionEntry),
    "Execution Entry",
    errors,
  );

  for (const testCase of testCases) {
    const label = testCase.testCaseIds[0] ?? (testCase.target || "(unnamed Test Case)");
    if (testCase.testCaseIds.length !== 1) {
      errors.push(`${label}: exactly one canonical Test Case ID is required`);
    }
    for (const testCaseId of testCase.testCaseIds) {
      const embeddedTarget = testCaseId.match(testCaseIdStructurePattern)?.[1];
      const expectedTarget = embeddedTarget === "20-1" ? "20.1" : embeddedTarget;
      if (expectedTarget !== testCase.target) {
        errors.push(
          `${label}: Test Case ID target ${expectedTarget || "(invalid)"} does not match ${testCase.target || "(empty)"}`,
        );
      }
    }
    if (!expectedTargetSet.has(testCase.target)) {
      errors.push(`${label}: unexpected Test Case target ${testCase.target || "(empty)"}`);
    } else {
      const expectedRequirementId =
        testCase.target === "20.1"
          ? "REQ-12-20-23"
          : `REQ-12-20-${testCase.target.slice(3)}`;
      if (testCase.requirementId !== expectedRequirementId) {
        errors.push(
          `${label}: expected ${expectedRequirementId}, found ${testCase.requirementId || "(empty)"}`,
        );
      }
    }
    if (testCase.testTicketIds.length === 0) {
      errors.push(`${label}: Test / coverage entry is empty`);
    }
    const masterTestTickets = masterTestTicketsByTarget.get(testCase.target);
    if (expectedTargetSet.has(testCase.target) && !masterTestTickets) {
      errors.push(`${label}: missing Master Traceability coverage for ${testCase.target}`);
    }
    for (const ticketId of testCase.testTicketIds) {
      if (!ticketIds.has(ticketId)) errors.push(`${label}: missing Test Ticket ${ticketId}`);
      if (masterTestTickets && !masterTestTickets.has(ticketId)) {
        errors.push(
          `${label}: Test Ticket ${ticketId} is not included in Master Traceability coverage for ${testCase.target}`,
        );
      }
    }
    for (const error of validateTraceabilityTestCase(repositoryRoot, testCase)) {
      errors.push(`${label}: ${error}`);
    }
  }

  for (const target of expectedTargets) {
    if (!testCases.some((testCase) => testCase.target === target)) {
      errors.push(`${target}: missing Test Case Registry coverage`);
    }
  }
  return errors;
}

export function isTargetAcceptanceCandidate(
  repositoryRoot: string,
  testCases: readonly TraceabilityTestCase[],
  target: string,
): boolean {
  const entries = testCases.filter((testCase) => testCase.target === target);
  const expectedEntryCount = canonicalTestCaseIds.filter((testCaseId) => {
    const embeddedTarget = testCaseId.match(testCaseIdStructurePattern)?.[1];
    return (embeddedTarget === "20-1" ? "20.1" : embeddedTarget) === target;
  }).length;
  if (entries.length === 0 || entries.length !== expectedEntryCount) return false;
  const releaseCandidate = entries[0]?.releaseCandidate.trim() ?? "";
  if (isPlaceholder(releaseCandidate)) return false;

  return entries.every((testCase) => {
    if (testCase.result !== "PASS" || testCase.evidenceState !== "EXECUTED") {
      return false;
    }
    if (testCase.releaseCandidate.trim() !== releaseCandidate) return false;
    return validateTraceabilityTestCase(repositoryRoot, testCase).length === 0;
  });
}
