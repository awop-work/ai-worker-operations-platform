import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expandAcceptanceTargets, extractTicketId } from "./decision-check-utils.js";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));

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

const repositoryRoot = findRepositoryRoot(scriptDirectory);
const decisionsDirectory = join(repositoryRoot, "implementation-tasks", "13-decisions");
const mappingPath = join(decisionsDirectory, "A-DECISION-MAPPING.md");
const requirementsPath = join(repositoryRoot, "requirements/13-decisions.md");
const acceptancePath = join(repositoryRoot, "requirements/12-acceptance-scenarios.md");
const taskRoot = join(repositoryRoot, "implementation-tasks");
const areaReadmePath = join(decisionsDirectory, "README.md");

const mapping = readFileSync(mappingPath, "utf8");
const requirements = readFileSync(requirementsPath, "utf8");
const acceptance = readFileSync(acceptancePath, "utf8");
const areaReadme = readFileSync(areaReadmePath, "utf8");
const errors = [];

function uniqueMatches(text: string, pattern: RegExp): string[] {
  return [...new Set([...text.matchAll(pattern)].map((match) => match[0]))];
}

function allMatches(text: string, pattern: RegExp): string[] {
  return [...text.matchAll(pattern)].map((match) => match[0]);
}

function errorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }
  const code = error.code;
  return typeof code === "string" ? code : undefined;
}

function collectTicketIds(): {
  ids: Map<string, string[]>;
  contents: Map<string, string>;
} {
  const ids = new Map<string, string[]>();
  const contents = new Map<string, string>();

  for (const area of readdirSync(taskRoot, { withFileTypes: true })) {
    if (!area.isDirectory()) continue;

    const ticketDirectory = join(taskRoot, area.name, "tickets");
    let entries;
    try {
      entries = readdirSync(ticketDirectory, { withFileTypes: true });
    } catch (error: unknown) {
      if (errorCode(error) === "ENOENT") continue;
      throw error;
    }

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
      const ticketPath = join(ticketDirectory, entry.name);
      const ticketContents = readFileSync(ticketPath, "utf8");
      const ticketId = extractTicketId(entry.name, ticketContents);
      if (!ticketId) continue;
      const paths = ids.get(ticketId) ?? [];
      paths.push(ticketPath);
      ids.set(ticketId, paths);
      contents.set(ticketId, ticketContents);
    }
  }

  return { ids, contents };
}

const { ids: tickets, contents: ticketContents } = collectTicketIds();
for (const [id, paths] of tickets) {
  if (paths.length > 1) errors.push(`Ticket ID ${id} has ${paths.length} files`);
}

const requirementIds = uniqueMatches(requirements, /A-\d{2}/g).filter((id) => {
  const number = Number(id.slice(2));
  return number >= 1 && number <= 24;
});
const expectedIds = Array.from({ length: 24 }, (_, index) => `A-${String(index + 1).padStart(2, "0")}`);

if (requirementIds.length !== expectedIds.length || expectedIds.some((id) => !requirementIds.includes(id))) {
  errors.push(`requirements/13-decisions.md must contain A-01 through A-24 exactly as the mapping source`);
}

const acceptanceIds = new Set(expandAcceptanceTargets(acceptance));
const rows = mapping
  .split("\n")
  .filter((line) => /^\|\s*A-\d{2}\s*\|/.test(line))
  .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()));
const mappedTicketsByDecision = new Map();

if (!areaReadme.includes("(./A-DECISION-MAPPING.md)")) {
  errors.push("13-decisions README must link to A-DECISION-MAPPING.md");
}

const mappedIds = rows.map((row) => row[0]);
for (const id of expectedIds) {
  const count = mappedIds.filter((mappedId) => mappedId === id).length;
  if (count !== 1) errors.push(`${id} appears ${count} times in the mapping table`);
}
for (const id of mappedIds) {
  if (!expectedIds.includes(id)) errors.push(`Unexpected decision ID ${id}`);
}

for (const row of rows) {
  const [decisionId, summary, primary, related, verification, evidence] = row;
  if (row.length !== 6) {
    errors.push(`${decisionId}: expected 6 table columns, found ${row.length}`);
    continue;
  }

  if (!summary || !evidence || /^(なし|未定|TBD)$/i.test(evidence)) {
    errors.push(`${decisionId}: summary and planned evidence are required`);
  }

  const primaryIds = allMatches(primary, /AWOP-\d{2}-\d{2}/g);
  const relatedIds = allMatches(related, /AWOP-\d{2}-\d{2}/g);
  const verificationTicketIds = allMatches(verification, /AWOP-\d{2}-\d{2}/g);

  if (primaryIds.length !== 1) {
    errors.push(`${decisionId}: expected one primary ticket, found ${primaryIds.length}`);
  }
  if (new Set(relatedIds).size !== relatedIds.length) {
    errors.push(`${decisionId}: duplicate related ticket reference`);
  }
  if (primaryIds.some((id) => relatedIds.includes(id))) {
    errors.push(`${decisionId}: primary ticket is also listed as related`);
  }
  for (const relatedId of relatedIds) {
    if (!related.includes(`\`${relatedId}\`（`)) {
      errors.push(`${decisionId}: related ticket ${relatedId} needs a non-duplicate responsibility`);
    }
  }
  if (!verificationTicketIds.some((id) => /^AWOP-12-\d{2}$/.test(id))) {
    errors.push(`${decisionId}: a concrete AWOP-12 verification ticket is required`);
  }

  mappedTicketsByDecision.set(decisionId, new Set([...primaryIds, ...relatedIds]));

  const acIds = expandAcceptanceTargets(verification);
  if (acIds.length === 0 && !verification.includes("20.1")) {
    errors.push(`${decisionId}: an AC or 20.1 verification target is required`);
  }
  for (const acId of acIds) {
    if (!acceptanceIds.has(acId)) errors.push(`${decisionId}: unknown acceptance target ${acId}`);
  }
  if (decisionId === "A-08") {
    const expectedA08Targets = expandAcceptanceTargets("AC-01〜AC-22");
    for (const acId of expectedA08Targets) {
      if (!acIds.includes(acId)) {
        errors.push(`${decisionId}: missing acceptance target ${acId}`);
      }
    }
  }

  for (const ticketId of [...primaryIds, ...relatedIds, ...verificationTicketIds]) {
    if (!tickets.has(ticketId)) errors.push(`${decisionId}: missing ticket ${ticketId}`);
  }
}

for (const [ticketId, ticket] of ticketContents) {
  if (ticketId === "AWOP-13-01") continue;

  const requirementLine = ticket.match(/^- 対応要件：(.+)$/m)?.[1] ?? "";
  const declaredDecisionIds = uniqueMatches(requirementLine, /A-\d{2}/g).filter((id) =>
    expectedIds.includes(id),
  );

  for (const decisionId of declaredDecisionIds) {
    if (!mappedTicketsByDecision.get(decisionId)?.has(ticketId)) {
      errors.push(`${ticketId} declares ${decisionId} but is absent from that mapping row`);
    }
  }
}

if (errors.length > 0) {
  console.error("Decision mapping validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Decision mapping validation passed: ${rows.length} decisions, ${tickets.size} ticket IDs checked.`);
}
