import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  extractRequirementIds,
  extractTicketIds,
  resolveTicketId,
} from "./decision-check-utils.js";

const requirementCommentPattern = /awop-requirement-id:\s*(REQ-\d{2}-\d{2}(?:-\d{2})?)/g;
const decisionIdPattern = /[ABC]-\d{2}/g;
const testCaseIdPattern = /\bTC-12-01-(?:AC-\d{2}|20-1)-\d{2}\b/g;
const testCaseIdStructurePattern = /^TC-12-01-(AC-\d{2}|20-1)-\d{2}$/;
const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const areaAliasPattern = /^AWOP-(\d{2})$/;
const normalizedAreaPattern = /^AREA-(\d{2})$/;

export type EvidenceState = "PLANNED" | "PARTIAL" | "EXECUTED";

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
  releaseCandidate: string;
  executedAt: string;
  evidencePath: string;
  evidenceState: string;
  decision: string;
}

export interface TicketRecord {
  id: string;
  area: string;
  priority: string;
  estimate: number | null;
  dependencyText: string;
  path: string;
  p0EffortTreatment?: P0EffortTreatment;
  metadataErrors?: readonly string[];
}

export type P0EffortTreatment = "INCLUDED" | "EXCLUDED_WAVE_FOLLOW_UP";

export interface DependencyGraphResult {
  graph: Map<string, string[]>;
  errors: string[];
}

export interface ParentExclusion {
  parent: string;
  days: number;
  children: readonly string[];
}

export interface AreaEffort {
  raw: number;
  excluded: number;
  normalized: number;
}

export interface P0EffortSummary {
  p0TicketCount: number;
  p1TicketCount: number;
  p0Raw: number;
  p1Raw: number;
  excluded: number;
  normalized: number;
  byArea: Map<string, AreaEffort>;
}

export interface ReestimateRow {
  ip: string;
  standard: number;
  raw: number;
  excluded: number;
  normalized: number;
  delta: number;
}

export const parentExclusions: readonly ParentExclusion[] = [
  {
    parent: "AWOP-01-06",
    days: 5,
    children: ["AWOP-01-06-D0", "AWOP-01-06-D1", "AWOP-01-06-PROP"],
  },
  {
    parent: "AWOP-05-01",
    days: 16,
    children: [
      "AWOP-05-01-P1",
      "AWOP-05-01-P2",
      "AWOP-05-01-P3",
      "AWOP-05-01-P4",
      "AWOP-05-01-P5",
    ],
  },
  {
    parent: "AWOP-05-02",
    days: 12,
    children: ["AWOP-05-02-C0", "AWOP-05-02-C1", "AWOP-05-02-C2"],
  },
  {
    parent: "AWOP-02-01",
    days: 10,
    children: [
      "AWOP-02-01-D0",
      "AWOP-02-01-D1",
      "AWOP-02-01-D2",
      "AWOP-02-01-D3",
    ],
  },
  {
    parent: "AWOP-02-02",
    days: 8,
    children: [
      "AWOP-02-02-D0",
      "AWOP-02-02-D1",
      "AWOP-02-02-D2",
      "AWOP-02-02-D3",
    ],
  },
  {
    parent: "AWOP-02-03",
    days: 7,
    children: [
      "AWOP-02-03-D0",
      "AWOP-02-03-D1",
      "AWOP-02-03-D2",
      "AWOP-02-03-D3",
    ],
  },
  {
    parent: "AWOP-08-01",
    days: 10,
    children: ["AWOP-08-01-C0", "AWOP-08-01-C1", "AWOP-08-01-C2"],
  },
];

const p0EffortExemptionKinds: ReadonlyMap<string, string> = new Map([
  [
    "AWOP-02-02-D4",
    "Wave品質レビュー追補（D0〜D3の見積もり・実装Scopeには追加計上しない）",
  ],
  ["AWOP-08-01-C3", "Test-onlyのWave品質レビュー追補"],
  [
    "AWOP-02-02-D5",
    "Wave品質レビュー追補（D3 Project一覧のSession検証境界）",
  ],
]);

const p0EffortMetadataPrefix = "- P0工数：";
const ticketKindMetadataPrefix = "- 種別：";

function readTicketMetadataValues(contents: string, prefix: string): string[] {
  return contents
    .split(/\r?\n/)
    .filter((line) => line.startsWith(prefix))
    .map((line) => line.slice(prefix.length).trim());
}

export function parseP0EffortMetadata(
  ticketId: string,
  priority: string,
  contents: string,
): Pick<TicketRecord, "p0EffortTreatment" | "metadataErrors"> {
  const metadataErrors: string[] = [];
  const exemptionKind = p0EffortExemptionKinds.get(ticketId);
  const p0EffortValues = readTicketMetadataValues(contents, p0EffortMetadataPrefix);
  const ticketKindValues = readTicketMetadataValues(contents, ticketKindMetadataPrefix);
  const hasKnownFollowUpKind = ticketKindValues.some((value) =>
    [...p0EffortExemptionKinds.values()].includes(value),
  );

  if (priority !== "P0") {
    if (p0EffortValues.length > 0 || exemptionKind !== undefined || hasKnownFollowUpKind) {
      metadataErrors.push(`${ticketId}: P0 effort exclusion metadata requires a P0 Ticket`);
    }
  } else if (p0EffortValues.length === 0) {
    if (exemptionKind !== undefined || hasKnownFollowUpKind) {
      metadataErrors.push(`${ticketId}: P0 effort exclusion metadata is missing`);
    }
  } else if (
    p0EffortValues.length !== 1 ||
    p0EffortValues[0] !== "対象外" ||
    exemptionKind === undefined ||
    ticketKindValues.length !== 1 ||
    ticketKindValues[0] !== exemptionKind
  ) {
    metadataErrors.push(`${ticketId}: invalid P0 effort exclusion metadata`);
  } else {
    return { p0EffortTreatment: "EXCLUDED_WAVE_FOLLOW_UP" };
  }

  if (metadataErrors.length > 0) return { metadataErrors };
  return {};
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

function parseNumericCell(value: string): number | null {
  const normalized = value.trim().replaceAll("人日", "");
  if (!/^[+-]?\d+(?:\.\d+)?$/.test(normalized)) return null;
  return Number(normalized);
}

export function extractDependencyReferences(text: unknown): string[] {
  const source = String(text ?? "");
  const references: string[] = [];
  const referencePattern =
    /AWOP-\d{2}-\d{2}\s*(?:〜|～|~|–|—|-)\s*AWOP-\d{2}-\d{2}|AWOP-\d{2}\s*(?:〜|～|~|–|—|-)\s*AWOP-\d{2}|AWOP-\d{2}(?:-\d{2}(?:-[A-Z0-9]+)*)?/g;
  const fullRangePattern =
    /^AWOP-(\d{2})-(\d{2})\s*(?:〜|～|~|–|—|-)\s*AWOP-(\d{2})-(\d{2})$/;
  const areaRangePattern = /^AWOP-(\d{2})\s*(?:〜|～|~|–|—|-)\s*AWOP-(\d{2})$/;

  for (const match of source.matchAll(referencePattern)) {
    const reference = match[0];
    const fullRange = reference.match(fullRangePattern);
    if (fullRange) {
      const startArea = fullRange[1] ?? "";
      const endArea = fullRange[3] ?? "";
      const start = Number(fullRange[2]);
      const end = Number(fullRange[4]);
      if (startArea === endArea && end >= start) {
        for (let number = start; number <= end; number += 1) {
          references.push(`AWOP-${startArea}-${String(number).padStart(2, "0")}`);
        }
        continue;
      }
      references.push(reference);
      continue;
    }

    const areaRange = reference.match(areaRangePattern);
    if (areaRange) {
      const start = Number(areaRange[1]);
      const end = Number(areaRange[2]);
      if (end >= start) {
        for (let number = start; number <= end; number += 1) {
          references.push(`AWOP-${String(number).padStart(2, "0")}`);
        }
        continue;
      }
      references.push(reference);
      continue;
    }

    references.push(reference);
  }
  return references;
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
        releaseCandidate: cells[3] ?? "",
        executedAt: cells[4] ?? "",
        evidencePath: cells[5] ?? "",
        evidenceState: cells[6] ?? "",
        decision: cells[7] ?? "",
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

export function validateTraceabilityTestCase(
  repositoryRoot: string,
  testCase: TraceabilityTestCase,
): string[] {
  const errors = validateEvidenceDecisionCombination(testCase.evidenceState, testCase.decision);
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

export function parseDependencyAliases(markdown: string): Map<string, string> {
  const section = markdown.split("## AWOP依存の正規化")[1]?.split("## P0工数")[0] ?? "";
  const aliases = new Map<string, string>();
  for (const line of section.split(/\r?\n/)) {
    if (!/^\|\s*AWOP-\d{2}\s*\|/.test(line)) continue;
    const cells = splitTableCells(line);
    const source = cells[0] ?? "";
    const normalized = cells[1] ?? "";
    if (areaAliasPattern.test(source) && normalizedAreaPattern.test(normalized)) {
      aliases.set(source, normalized);
    }
  }
  return aliases;
}

export function normalizeDependencyReference(
  reference: string,
  knownTicketIds: ReadonlySet<string>,
  aliases: ReadonlyMap<string, string>,
): string | null {
  if (knownTicketIds.has(reference)) return reference;
  if (areaAliasPattern.test(reference)) return aliases.get(reference) ?? null;
  return null;
}

export function detectDependencyCycles(
  graph: ReadonlyMap<string, readonly string[]>,
): string[][] {
  const states = new Map<string, "unvisited" | "visiting" | "visited">();
  const stack: string[] = [];
  const cycles = new Map<string, string[]>();

  const visit = (node: string): void => {
    const state = states.get(node) ?? "unvisited";
    if (state === "visiting") {
      const start = stack.indexOf(node);
      const cycle = [...stack.slice(start), node];
      const key = cycle.join("->");
      cycles.set(key, cycle);
      return;
    }
    if (state === "visited") return;

    states.set(node, "visiting");
    stack.push(node);
    for (const dependency of graph.get(node) ?? []) visit(dependency);
    stack.pop();
    states.set(node, "visited");
  };

  for (const node of graph.keys()) visit(node);
  return [...cycles.values()];
}

export function buildDependencyGraph(
  records: readonly TicketRecord[],
  aliases: ReadonlyMap<string, string>,
): DependencyGraphResult {
  const knownTicketIds = new Set(records.map((record) => record.id));
  const graph = new Map<string, string[]>();
  const errors: string[] = [];

  for (const record of records) graph.set(record.id, []);
  for (const normalized of aliases.values()) {
    graph.set(normalized, []);
    const area = normalized.match(normalizedAreaPattern)?.[1];
    if (!area) continue;
    graph.set(
      normalized,
      records.filter((record) => record.area === area).map((record) => record.id),
    );
  }

  for (const record of records) {
    const seenReferences = new Set<string>();
    for (const reference of extractDependencyReferences(record.dependencyText)) {
      if (seenReferences.has(reference)) {
        errors.push(`${record.id}: duplicate dependency reference ${reference}`);
        continue;
      }
      seenReferences.add(reference);

      const normalized = normalizeDependencyReference(reference, knownTicketIds, aliases);
      if (!normalized) {
        errors.push(`${record.id}: missing or ambiguous dependency ${reference}`);
        continue;
      }
      graph.get(record.id)?.push(normalized);
    }
  }

  return { graph, errors };
}

export function collectTicketRecords(
  taskRoot: string,
  repositoryRoot: string,
): TicketRecord[] {
  const records: TicketRecord[] = [];
  for (const areaEntry of readdirSync(taskRoot, { withFileTypes: true })) {
    if (!areaEntry.isDirectory()) continue;
    const ticketsDirectory = join(taskRoot, areaEntry.name, "tickets");
    let ticketEntries;
    try {
      ticketEntries = readdirSync(ticketsDirectory, { withFileTypes: true });
    } catch (error: unknown) {
      if (isMissingFileError(error)) continue;
      throw error;
    }

    for (const ticketEntry of ticketEntries) {
      if (!ticketEntry.isFile() || !ticketEntry.name.endsWith(".md")) continue;
      const ticketPath = join(ticketsDirectory, ticketEntry.name);
      const contents = readFileSync(ticketPath, "utf8");
      const id = resolveTicketId(ticketEntry.name, contents);
      if (!id) continue;
      const estimateLine = contents
        .split(/\r?\n/)
        .find((line) => line.startsWith("- 見積もり："));
      const estimateText = estimateLine?.match(/[0-9]+(?:\.[0-9]+)?/)?.[0];
      const priority =
        contents
          .split(/\r?\n/)
          .find((line) => line.startsWith("- 優先度："))
          ?.slice("- 優先度：".length)
          .trim() ?? "";
      const dependencyText =
        contents
          .split(/\r?\n/)
          .find((line) => line.startsWith("- 依存："))
          ?.slice("- 依存：".length)
          .trim() ?? "";
      const p0EffortMetadata = parseP0EffortMetadata(id, priority, contents);
      records.push({
        id,
        area: id.slice(5, 7),
        priority,
        estimate: estimateText === undefined ? null : Number(estimateText),
        dependencyText,
        path: relative(repositoryRoot, ticketPath),
        ...p0EffortMetadata,
      });
    }
  }
  return records;
}

export function calculateP0Effort(records: readonly TicketRecord[]): P0EffortSummary {
  const p0Records = records.filter(
    (record) =>
      record.priority === "P0" &&
      record.p0EffortTreatment !== "EXCLUDED_WAVE_FOLLOW_UP",
  );
  const p1Records = records.filter((record) => record.priority === "P1");
  const byArea = new Map<string, AreaEffort>();
  for (const record of p0Records) {
    const current = byArea.get(record.area) ?? { raw: 0, excluded: 0, normalized: 0 };
    current.raw += record.estimate ?? 0;
    byArea.set(record.area, current);
  }

  let excluded = 0;
  for (const exclusion of parentExclusions) {
    const parent = p0Records.find((record) => record.id === exclusion.parent);
    if (!parent) continue;
    excluded += parent.estimate ?? 0;
    const current = byArea.get(parent.area) ?? { raw: 0, excluded: 0, normalized: 0 };
    current.excluded += parent.estimate ?? 0;
    byArea.set(parent.area, current);
  }
  for (const effort of byArea.values()) effort.normalized = effort.raw - effort.excluded;

  const p0Raw = p0Records.reduce((sum, record) => sum + (record.estimate ?? 0), 0);
  const p1Raw = p1Records.reduce((sum, record) => sum + (record.estimate ?? 0), 0);
  return {
    p0TicketCount: p0Records.length,
    p1TicketCount: p1Records.length,
    p0Raw,
    p1Raw,
    excluded,
    normalized: p0Raw - excluded,
    byArea,
  };
}

export function validateParentExclusions(
  records: readonly TicketRecord[],
  exclusions: readonly ParentExclusion[] = parentExclusions,
): string[] {
  const errors: string[] = [];
  const recordById = new Map(records.map((record) => [record.id, record]));
  for (const exclusion of exclusions) {
    const parent = recordById.get(exclusion.parent);
    if (!parent || parent.priority !== "P0") {
      errors.push(`${exclusion.parent}: excluded parent must be an existing P0 Ticket`);
      continue;
    }
    if (parent.estimate !== exclusion.days) {
      errors.push(
        `${exclusion.parent}: expected excluded estimate ${exclusion.days}, found ${parent.estimate ?? "(empty)"}`,
      );
    }
    const childEstimates = exclusion.children.map((childId) => recordById.get(childId));
    if (childEstimates.some((child) => !child || child.priority !== "P0")) {
      errors.push(`${exclusion.parent}: replacement children must be existing P0 Tickets`);
    }
    const childTotal = childEstimates.reduce((sum, child) => sum + (child?.estimate ?? 0), 0);
    if (childTotal !== exclusion.days) {
      errors.push(
        `${exclusion.parent}: child estimate total ${childTotal} does not equal excluded ${exclusion.days}`,
      );
    }
  }
  return errors;
}

export function parseReestimateRows(markdown: string): ReestimateRow[] {
  const section = markdown.split("### 4.2 AWOP-13-08のTraceabilityと正規化再見積もり")[1] ?? "";
  return section
    .split(/\r?\n/)
    .filter((line) => /^\|\s*IP-\d{2}\s*\|/.test(line))
    .map((line) => {
      const cells = splitTableCells(line);
      return {
        ip: cells[0] ?? "",
        standard: parseNumericCell(cells[1] ?? "") ?? Number.NaN,
        raw: parseNumericCell(cells[2] ?? "") ?? Number.NaN,
        excluded: parseNumericCell(cells[3] ?? "") ?? Number.NaN,
        normalized: parseNumericCell(cells[4] ?? "") ?? Number.NaN,
        delta: parseNumericCell(cells[5] ?? "") ?? Number.NaN,
      };
    });
}

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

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
  const dependencyResult = buildDependencyGraph(records, aliases);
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
