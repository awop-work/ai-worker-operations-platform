import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { extractTicketIds, resolveTicketId } from "./decision-check-utils.js";

const areaAliasPattern = /^AWOP-(\d{2})$/;
const normalizedAreaPattern = /^AREA-(\d{2})$/;

export interface TicketRecord {
  id: string;
  area: string;
  priority: string;
  estimate: number | null;
  dependencyText: string;
  path: string;
  formalReplacementChildIds?: readonly string[];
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

interface TicketSource {
  id: string;
  area: string;
  priority: string;
  estimate: number | null;
  dependencyText: string;
  path: string;
  contents: string;
  p0EffortMetadata: Pick<TicketRecord, "p0EffortTreatment" | "metadataErrors">;
}

interface FormalReplacementPair {
  parent: string;
  child: string;
  transfer: boolean;
}

const formalReplacementSectionPattern =
  /(?:分割済み子チケット|分割結果|後続Waveへ移管した実経路Ticket)/;
const transferredReplacementSectionPattern = /後続Waveへ移管した実経路Ticket/;
const p0ExemptFormalRowPattern = /P0工数\s*(?::|：)?\s*対象外/;
const markdownHeadingPattern = /^#{1,6}\s+/;
const formalParentMetadataPattern = /^- 種別：.*親チケット/m;

function isChildTicketId(parent: string, child: string): boolean {
  return child.startsWith(`${parent}-`);
}

function inferParentTicketId(child: string): string | null {
  return child.match(/^(AWOP-\d{2}-\d{2})(?:-[A-Z0-9]+)+$/)?.[1] ?? null;
}

function parseFormalReplacementPairs(
  markdown: string,
  sourceParentId?: string,
): FormalReplacementPair[] {
  const lines = markdown.split(/\r?\n/);
  const pairs: FormalReplacementPair[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const heading = lines[index]?.match(/^#{1,6}\s+(.+)$/);
    if (!heading || !formalReplacementSectionPattern.test(heading[1] ?? "")) continue;
    const transfer = transferredReplacementSectionPattern.test(heading[1] ?? "");

    const headingParentId =
      extractTicketIds(heading[1] ?? "").find((id) => /^AWOP-\d{2}-\d{2}$/.test(id)) ??
      sourceParentId;
    for (
      let rowIndex = index + 1;
      rowIndex < lines.length && !markdownHeadingPattern.test(lines[rowIndex] ?? "");
      rowIndex += 1
    ) {
      const line = lines[rowIndex] ?? "";
      if (!line.startsWith("|") || p0ExemptFormalRowPattern.test(line)) continue;
      const cells = splitTableCells(line);
      if (cells.length === 0) continue;

      const firstCellIds = extractTicketIds(cells[0] ?? "");
      const secondCellIds = extractTicketIds(cells[1] ?? "");
      let parentId = headingParentId;
      let childIds: string[] = [];

      const parentCellId = firstCellIds.find(
        (candidate) =>
          /^AWOP-\d{2}-\d{2}$/.test(candidate) &&
          secondCellIds.some((child) => child !== candidate),
      );
      if (parentCellId) {
        parentId = parentCellId;
        childIds = secondCellIds.filter((child) => child !== parentCellId);
      } else {
        childIds = firstCellIds.filter((candidate) => candidate !== parentId);
        if (parentId === undefined && childIds.length > 0) {
          parentId = inferParentTicketId(childIds[0] ?? "") ?? undefined;
        }
      }

      if (parentId === undefined) continue;
      for (const childId of childIds) {
        if (
          childId !== parentId &&
          (parentCellId !== undefined ||
            headingParentId !== undefined ||
            sourceParentId !== undefined ||
            isChildTicketId(parentId, childId))
        ) {
          pairs.push({ parent: parentId, child: childId, transfer });
        }
      }
    }
  }

  return pairs;
}

export function collectTicketRecords(
  taskRoot: string,
  repositoryRoot: string,
): TicketRecord[] {
  const sources: TicketSource[] = [];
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
      sources.push({
        id,
        area: id.slice(5, 7),
        priority,
        estimate: estimateText === undefined ? null : Number(estimateText),
        dependencyText,
        path: relative(repositoryRoot, ticketPath),
        contents,
        p0EffortMetadata,
      });
    }
  }

  const formalChildrenByParent = new Map<string, Set<string>>();
  const formalParents = new Set(
    sources
      .filter((source) => formalParentMetadataPattern.test(source.contents))
      .map((source) => source.id),
  );
  const formalReplacementPairs: FormalReplacementPair[] = [];
  for (const source of sources) {
    formalReplacementPairs.push(...parseFormalReplacementPairs(source.contents, source.id));
  }
  for (const areaEntry of readdirSync(taskRoot, { withFileTypes: true })) {
    if (!areaEntry.isDirectory()) continue;
    const readmePath = join(taskRoot, areaEntry.name, "README.md");
    try {
      formalReplacementPairs.push(
        ...parseFormalReplacementPairs(readFileSync(readmePath, "utf8")),
      );
    } catch (error: unknown) {
      if (!isMissingFileError(error)) throw error;
    }
  }

  for (const pair of formalReplacementPairs) {
    if (pair.transfer) formalParents.add(pair.parent);
  }
  const hierarchicalChildrenByParent = new Map<string, Set<string>>();
  for (const pair of formalReplacementPairs) {
    const children = hierarchicalChildrenByParent.get(pair.parent) ?? new Set<string>();
    children.add(pair.child);
    hierarchicalChildrenByParent.set(pair.parent, children);
  }
  for (const [parent, children] of hierarchicalChildrenByParent) {
    if ([...children].every((child) => isChildTicketId(parent, child))) {
      formalParents.add(parent);
    }
  }
  for (const pair of formalReplacementPairs) {
    if (!formalParents.has(pair.parent)) continue;
    const children = formalChildrenByParent.get(pair.parent) ?? new Set<string>();
    children.add(pair.child);
    formalChildrenByParent.set(pair.parent, children);
  }

  return sources.map((source) => {
    const childIds = formalChildrenByParent.get(source.id);
    return {
      id: source.id,
      area: source.area,
      priority: source.priority,
      estimate: source.estimate,
      dependencyText: source.dependencyText,
      path: source.path,
      ...(childIds
        ? { formalReplacementChildIds: [...childIds].sort() }
        : {}),
      ...source.p0EffortMetadata,
    };
  });
}

export function deriveParentExclusions(
  records: readonly TicketRecord[],
): ParentExclusion[] {
  return records
    .filter((record) => (record.formalReplacementChildIds?.length ?? 0) > 0)
    .map((record) => ({
      parent: record.id,
      days: record.estimate ?? Number.NaN,
      children: [...(record.formalReplacementChildIds ?? [])].sort(),
    }))
    .sort((left, right) => left.parent.localeCompare(right.parent));
}

function hasNumericEstimate(
  record: TicketRecord,
): record is TicketRecord & { estimate: number } {
  return record.estimate !== null && Number.isFinite(record.estimate);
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
    current.raw += hasNumericEstimate(record) ? record.estimate : 0;
    byArea.set(record.area, current);
  }

  let excluded = 0;
  for (const exclusion of deriveParentExclusions(records)) {
    const parent = p0Records.find((record) => record.id === exclusion.parent);
    if (!parent || !isValidParentReplacement(parent, exclusion, p0Records)) continue;
    const excludedDays = parent.estimate ?? 0;
    excluded += excludedDays;
    const current = byArea.get(parent.area) ?? { raw: 0, excluded: 0, normalized: 0 };
    current.excluded += excludedDays;
    byArea.set(parent.area, current);
  }
  for (const effort of byArea.values()) effort.normalized = effort.raw - effort.excluded;

  const p0Raw = p0Records.reduce(
    (sum, record) => sum + (hasNumericEstimate(record) ? record.estimate : 0),
    0,
  );
  const p1Raw = p1Records.reduce(
    (sum, record) => sum + (hasNumericEstimate(record) ? record.estimate : 0),
    0,
  );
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

function isValidParentReplacement(
  parent: TicketRecord,
  exclusion: ParentExclusion,
  records: readonly TicketRecord[],
): boolean {
  if (parent.priority !== "P0" || !hasNumericEstimate(parent)) return false;
  const children = exclusion.children.map((childId) =>
    records.find((record) => record.id === childId),
  );
  if (
    children.some(
      (child) =>
        child === undefined ||
        child.priority !== "P0" ||
        child.p0EffortTreatment === "EXCLUDED_WAVE_FOLLOW_UP" ||
        !hasNumericEstimate(child),
    )
  ) {
    return false;
  }
  const childTotal = children.reduce(
    (sum, child) => sum + (child && hasNumericEstimate(child) ? child.estimate : 0),
    0,
  );
  return childTotal === parent.estimate;
}

export function validateParentExclusions(
  records: readonly TicketRecord[],
  exclusions: readonly ParentExclusion[] = deriveParentExclusions(records),
): string[] {
  const errors: string[] = [];
  const recordById = new Map(records.map((record) => [record.id, record]));
  for (const exclusion of exclusions) {
    const parent = recordById.get(exclusion.parent);
    if (!parent || parent.priority !== "P0") {
      errors.push(`${exclusion.parent}: excluded parent must be an existing P0 Ticket`);
      continue;
    }
    if (!hasNumericEstimate(parent)) {
      errors.push(`${exclusion.parent}: excluded parent must have a numeric estimate`);
    } else if (parent.estimate !== exclusion.days) {
      errors.push(
        `${exclusion.parent}: expected excluded estimate ${exclusion.days}, found ${parent.estimate ?? "(empty)"}`,
      );
    }
    const childEstimates = exclusion.children.map((childId) => recordById.get(childId));
    if (
      childEstimates.some(
        (child) =>
          !child ||
          child.priority !== "P0" ||
          child.p0EffortTreatment === "EXCLUDED_WAVE_FOLLOW_UP" ||
          !hasNumericEstimate(child),
      )
    ) {
      errors.push(
        `${exclusion.parent}: replacement children must be existing P0 Tickets with numeric estimates`,
      );
    }
    const childTotal = childEstimates.reduce(
      (sum, child) => sum + (child && hasNumericEstimate(child) ? child.estimate : 0),
      0,
    );
    if (Number.isFinite(exclusion.days) && childTotal !== exclusion.days) {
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

export function parseTraceabilityEffortRows(markdown: string): ReestimateRow[] {
  const section = markdown.split("## P0工数の正規化")[1]?.split(/\n##\s+/)[0] ?? "";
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
