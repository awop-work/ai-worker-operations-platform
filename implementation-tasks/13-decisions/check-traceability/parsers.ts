import {
  extractRequirementIds,
  extractTicketIds,
} from "../decision-check-utils.js";
import {
  areaAliasPattern,
  decisionIdPattern,
  normalizedAreaPattern,
  testCaseIdPattern,
} from "./contracts.js";
import type {
  ReestimateRow,
  TraceabilityRow,
  TraceabilityTestCase,
} from "./contracts.js";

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
