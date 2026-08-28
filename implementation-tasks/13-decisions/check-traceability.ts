import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  requirementCommentPattern,
  testCaseIdStructurePattern,
} from "./check-traceability/contracts.js";
import type {
  DependencyGraphResult,
  TicketRecord,
} from "./check-traceability/contracts.js";
import { parentExclusions } from "./check-traceability/contracts.js";
import {
  extractDependencyReferences,
  extractEvidencePaths,
  extractTestCaseIds,
  parseDependencyAliases,
  parseReestimateRows,
  parseRequirementRegistry,
  parseTraceabilityRows,
  parseTraceabilityTestCases,
} from "./check-traceability/parsers.js";
import {
  isRepositoryRelativePath,
  validateEvidenceDecisionCombination,
  validateExecutedEvidence,
  validateRequirementSource,
  validateTraceabilityTestCase,
} from "./check-traceability/evidence-validation.js";
import {
  buildDependencyGraph,
  collectTicketRecords,
  detectDependencyCycles,
  normalizeDependencyReference,
  validateDecisionReferences,
} from "./check-traceability/dependency-validation.js";
import {
  calculateP0Effort,
  parseP0EffortMetadata,
  validateParentExclusions,
} from "./check-traceability/effort-validation.js";

export type {
  AreaEffort,
  DependencyGraphResult,
  EvidenceState,
  P0EffortSummary,
  P0EffortTreatment,
  ParentExclusion,
  ReestimateRow,
  TicketRecord,
  TraceabilityRow,
  TraceabilityTestCase,
} from "./check-traceability/contracts.js";
export {
  buildDependencyGraph,
  calculateP0Effort,
  collectTicketRecords,
  detectDependencyCycles,
  extractDependencyReferences,
  extractEvidencePaths,
  extractTestCaseIds,
  isRepositoryRelativePath,
  normalizeDependencyReference,
  parentExclusions,
  parseDependencyAliases,
  parseP0EffortMetadata,
  parseReestimateRows,
  parseRequirementRegistry,
  parseTraceabilityRows,
  parseTraceabilityTestCases,
  validateDecisionReferences,
  validateEvidenceDecisionCombination,
  validateExecutedEvidence,
  validateParentExclusions,
  validateRequirementSource,
  validateTraceabilityTestCase,
};

function findRepositoryRoot(startDirectory: string): string {
  let candidate = resolve(startDirectory);
  while (true) {
    if (existsSync(join(candidate, "package.json")) && existsSync(join(candidate, "requirements"))) {
      return candidate;
    }
    const parent = dirname(candidate);
    if (parent === candidate) break;
    candidate = parent;
  }
  throw new Error("unable to determine the repository root");
}

function addDuplicateErrors(values: readonly string[], label: string, errors: string[]): void {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  for (const [value, count] of counts) {
    if (count > 1) errors.push(`${label} ${value} appears ${count} times`);
  }
}

function validateRequirementIds(
  repositoryRoot: string,
  traceability: string,
  errors: string[],
): void {
  const sourceIds: string[] = [];
  const requirementsDirectory = join(repositoryRoot, "requirements");
  for (const entry of readdirSync(requirementsDirectory, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const contents = readFileSync(join(requirementsDirectory, entry.name), "utf8");
    for (const match of contents.matchAll(requirementCommentPattern)) {
      sourceIds.push(match[1] ?? "");
    }
  }
  addDuplicateErrors(sourceIds, "Requirement ID", errors);

  const registry = parseRequirementRegistry(traceability);
  const registryIds = registry.map((row) => row.id);
  addDuplicateErrors(registryIds, "Registry Requirement ID", errors);
  for (const id of sourceIds) {
    if (!registryIds.includes(id)) errors.push(`${id}: missing from Traceability Requirement Registry`);
  }
  for (const id of registryIds) {
    if (!sourceIds.includes(id)) errors.push(`${id}: Registry entry has no requirement heading comment`);
  }
  for (const row of registry) {
    errors.push(...validateRequirementSource(repositoryRoot, row.id, row.source));
  }
}

function validateTraceabilityRows(
  repositoryRoot: string,
  traceability: string,
  ticketIds: ReadonlySet<string>,
  errors: string[],
): void {
  const rows = parseTraceabilityRows(traceability);
  const expectedTargets = [
    ...Array.from({ length: 22 }, (_, index) => `AC-${String(index + 1).padStart(2, "0")}`),
    "20.1",
  ];
  const acRows = rows.filter((row) => expectedTargets.includes(row.target));
  const targets = acRows.map((row) => row.target);
  if (acRows.length !== expectedTargets.length) {
    errors.push(`Traceability AC rows must contain ${expectedTargets.length} entries; found ${acRows.length}`);
  }
  addDuplicateErrors(targets, "Traceability target", errors);
  for (const target of expectedTargets) {
    if (!targets.includes(target)) errors.push(`${target}: missing from Traceability table`);
  }
  for (const target of targets) {
    if (!expectedTargets.includes(target)) errors.push(`${target}: unexpected Traceability target`);
  }

  const expectedA = new Set(Array.from({ length: 24 }, (_, index) => `A-${String(index + 1).padStart(2, "0")}`));
  const expectedB = new Set(Array.from({ length: 8 }, (_, index) => `B-${String(index + 1).padStart(2, "0")}`));
  const expectedC = new Set(Array.from({ length: 8 }, (_, index) => `C-${String(index + 1).padStart(2, "0")}`));
  const seenA = new Set<string>();
  const seenB = new Set<string>();
  const seenC = new Set<string>();
  for (const row of acRows) {
    const expectedRequirementId =
      row.target === "20.1"
        ? "REQ-12-20-23"
        : `REQ-12-20-${row.target.slice(3)}`;
    if (row.requirementId !== expectedRequirementId) {
      errors.push(`${row.target}: expected ${expectedRequirementId}, found ${row.requirementId || "(empty)"}`);
    }
    if (row.implementationTicketIds.length === 0) {
      errors.push(`${row.target}: implementation coverage is empty`);
    }
    if (row.testTicketIds.length === 0) errors.push(`${row.target}: Test coverage is empty`);
    for (const ticketId of [...row.implementationTicketIds, ...row.testTicketIds]) {
      if (!ticketIds.has(ticketId)) errors.push(`${row.target}: missing Ticket ${ticketId}`);
    }
    for (const decisionId of row.decisionIds) {
      if (decisionId.startsWith("A-")) seenA.add(decisionId);
      if (decisionId.startsWith("B-")) seenB.add(decisionId);
      if (decisionId.startsWith("C-")) seenC.add(decisionId);
    }
    for (const error of validateEvidenceDecisionCombination(row.evidenceState, row.decision)) {
      errors.push(`${row.target}: ${error}`);
    }
    if (row.evidenceState === "EXECUTED") {
      for (const error of validateExecutedEvidence(repositoryRoot, row.executedEvidence)) {
        errors.push(`${row.target}: ${error}`);
      }
    }
  }
  for (const [label, expected, seen] of [
    ["A", expectedA, seenA],
    ["B", expectedB, seenB],
    ["C", expectedC, seenC],
  ] as const) {
    for (const id of expected) {
      if (!seen.has(id)) errors.push(`${label} decision ${id} is not covered by Traceability`);
    }
  }

  const registryIds = parseRequirementRegistry(traceability).map((row) => row.id);
  const expectedSectionIds = registryIds.filter((id) => !/^REQ-12-20-\d{2}$/.test(id));
  const sectionRows = rows.filter((row) => row.target.startsWith("SECTION "));
  const sectionIds = sectionRows.map((row) => row.requirementId);
  if (sectionRows.length !== expectedSectionIds.length) {
    errors.push(`P0 section coverage must contain ${expectedSectionIds.length} entries; found ${sectionRows.length}`);
  }
  addDuplicateErrors(sectionIds, "P0 section coverage", errors);
  for (const requirementId of expectedSectionIds) {
    const row = sectionRows.find((candidate) => candidate.requirementId === requirementId);
    if (!row) {
      errors.push(`${requirementId}: missing P0 section implementation/test coverage`);
      continue;
    }
    if (row.implementationTicketIds.length === 0) {
      errors.push(`${requirementId}: implementation coverage is empty`);
    }
    if (row.testTicketIds.length === 0) errors.push(`${requirementId}: Test coverage is empty`);
    for (const ticketId of [...row.implementationTicketIds, ...row.testTicketIds]) {
      if (!ticketIds.has(ticketId)) errors.push(`${requirementId}: missing Ticket ${ticketId}`);
    }
    for (const error of validateEvidenceDecisionCombination(row.evidenceState, row.decision)) {
      errors.push(`${requirementId}: ${error}`);
    }
    if (row.evidenceState === "EXECUTED") {
      for (const error of validateExecutedEvidence(repositoryRoot, row.executedEvidence)) {
        errors.push(`${requirementId}: ${error}`);
      }
    }
  }
  for (const requirementId of sectionIds) {
    if (!expectedSectionIds.includes(requirementId)) {
      errors.push(`${requirementId}: unexpected P0 section coverage`);
    }
  }

  const acceptance = readFileSync(join(repositoryRoot, "requirements", "12-acceptance-scenarios.md"), "utf8");
  for (const target of expectedTargets) {
    const heading = target === "20.1" ? "### 20.1" : `### ${target}`;
    if (!acceptance.includes(heading)) errors.push(`${target}: missing acceptance source heading`);
  }

  errors.push(...validateTestCaseRegistry(repositoryRoot, traceability, ticketIds));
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
  addDuplicateErrors(testCaseIds, "Test Case ID", errors);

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

function validateDecisionSources(repositoryRoot: string, traceability: string, errors: string[]): void {
  const decisionSources = [
    readFileSync(join(repositoryRoot, "implementation-tasks", "13-decisions", "A-DECISION-MAPPING.md"), "utf8"),
    readFileSync(join(repositoryRoot, "implementation-tasks", "13-decisions", "open-decisions.md"), "utf8"),
    readFileSync(join(repositoryRoot, "requirements", "13-decisions.md"), "utf8"),
  ].join("\n");
  errors.push(...validateDecisionReferences(traceability, decisionSources));
}

function validateEffort(
  repositoryRoot: string,
  traceability: string,
  records: readonly TicketRecord[],
  errors: string[],
): void {
  for (const record of records) {
    for (const metadataError of record.metadataErrors ?? []) errors.push(metadataError);
  }
  for (const record of records.filter(
    (candidate) =>
      candidate.priority === "P0" &&
      candidate.p0EffortTreatment !== "EXCLUDED_WAVE_FOLLOW_UP",
  )) {
    if (record.estimate === null) errors.push(`${record.id}: P0 estimate is missing or non-numeric`);
  }
  const summary = calculateP0Effort(records);
  errors.push(...validateParentExclusions(records));

  const plan = readFileSync(join(repositoryRoot, "implementation-plan.md"), "utf8");
  const planRows = parseReestimateRows(plan);
  if (planRows.length !== 13) errors.push(`implementation-plan.md re-estimate table must contain 13 IP rows; found ${planRows.length}`);
  for (const row of planRows) {
    const area = row.ip.slice(3, 5);
    const actual = summary.byArea.get(area) ?? { raw: 0, excluded: 0, normalized: 0 };
    if (row.raw !== actual.raw || row.excluded !== actual.excluded || row.normalized !== actual.normalized) {
      errors.push(`${row.ip}: plan P0 values ${row.raw}/${row.excluded}/${row.normalized} do not match ${actual.raw}/${actual.excluded}/${actual.normalized}`);
    }
    if (row.delta !== row.normalized - row.standard) {
      errors.push(`${row.ip}: plan delta does not equal normalized minus standard`);
    }
  }
  const totals = planRows.reduce(
    (current, row) => ({
      standard: current.standard + row.standard,
      raw: current.raw + row.raw,
      excluded: current.excluded + row.excluded,
      normalized: current.normalized + row.normalized,
      delta: current.delta + row.delta,
    }),
    { standard: 0, raw: 0, excluded: 0, normalized: 0, delta: 0 },
  );
  if (totals.raw !== summary.p0Raw || totals.excluded !== summary.excluded || totals.normalized !== summary.normalized) {
    errors.push("implementation-plan.md total does not match calculated P0 effort");
  }
  if (totals.standard !== 950 || totals.delta !== 33) {
    errors.push(`implementation-plan.md standard/delta must remain 950/+33; found ${totals.standard}/${totals.delta}`);
  }
  for (const text of [
    `P0の生集計は${summary.p0Raw}人日`,
    `正規化値は${summary.normalized}人日`,
    `差分は+${summary.normalized - totals.standard}人日`,
  ]) {
    if (!traceability.includes(text)) errors.push(`TRACEABILITY.md is missing effort statement: ${text}`);
  }
  if (summary.p1TicketCount !== 8 || summary.p1Raw !== 20) {
    errors.push(`P1 exclusion must remain 8 tickets/20 days; found ${summary.p1TicketCount}/${summary.p1Raw}`);
  }
}

function main(): void {
  const scriptDirectory = dirname(fileURLToPath(import.meta.url));
  const repositoryRoot = findRepositoryRoot(scriptDirectory);
  const decisionsDirectory = join(repositoryRoot, "implementation-tasks", "13-decisions");
  const traceabilityPath = join(decisionsDirectory, "TRACEABILITY.md");
  const traceability = readFileSync(traceabilityPath, "utf8");
  const errors: string[] = [];

  validateRequirementIds(repositoryRoot, traceability, errors);
  const records = collectTicketRecords(join(repositoryRoot, "implementation-tasks"), repositoryRoot);
  const ticketPaths = new Map<string, string[]>();
  for (const record of records) {
    const paths = ticketPaths.get(record.id) ?? [];
    paths.push(record.path);
    ticketPaths.set(record.id, paths);
  }
  for (const [id, paths] of ticketPaths) {
    if (paths.length > 1) errors.push(`Ticket ID ${id} has duplicate files: ${paths.join(", ")}`);
  }
  const ticketIds = new Set(records.map((record) => record.id));
  validateTraceabilityRows(repositoryRoot, traceability, ticketIds, errors);
  validateDecisionSources(repositoryRoot, traceability, errors);

  const aliases = parseDependencyAliases(traceability);
  for (let number = 1; number <= 13; number += 1) {
    const source = `AWOP-${String(number).padStart(2, "0")}`;
    if (!aliases.has(source)) errors.push(`${source}: missing dependency alias`);
  }
  const dependencyResult: DependencyGraphResult = buildDependencyGraph(records, aliases);
  errors.push(...dependencyResult.errors);
  for (const cycle of detectDependencyCycles(dependencyResult.graph)) {
    errors.push(`dependency cycle: ${cycle.join(" -> ")}`);
  }
  validateEffort(repositoryRoot, traceability, records, errors);

  if (errors.length > 0) {
    console.error("Traceability validation failed:");
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
    return;
  }

  const summary = calculateP0Effort(records);
  const acRowCount = parseTraceabilityRows(traceability).filter((row) =>
    /^(?:AC-\d{2}|20\.1)$/.test(row.target),
  ).length;
  console.log(
    `Traceability validation passed: ${acRowCount} AC rows, ${ticketIds.size} ticket IDs, ${summary.normalized} normalized P0 person-days.`,
  );
}

const invokedScript = process.argv[1];
if (invokedScript !== undefined && resolve(invokedScript) === fileURLToPath(import.meta.url)) {
  main();
}
