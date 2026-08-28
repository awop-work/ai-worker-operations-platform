import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { resolveTicketId } from "../decision-check-utils.js";
import {
  areaAliasPattern,
  decisionIdPattern,
  normalizedAreaPattern,
} from "./contracts.js";
import type { DependencyGraphResult, TicketRecord } from "./contracts.js";
import { parseP0EffortMetadata } from "./effort-validation.js";
import { extractDependencyReferences } from "./parsers.js";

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

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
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
