import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import {
  type EnvironmentProfile,
  type TaskDefinition,
  type TaskExecutionTarget,
  normalizeScopeList,
  validateTaskDefinition,
} from "./coordination-lib.js";

export const TICKET_STATUSES = Object.freeze([
  "BACKLOG",
  "READY",
  "IN_PROGRESS",
  "BLOCKED",
  "DONE",
  "CANCELED",
] as const);

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface TicketDefinition {
  id: string;
  title: string;
  path: string;
  status: TicketStatus;
  dependencies: string[];
  goal: string;
  acceptance_criteria: string[];
  validation: string[];
  write_scope: string[];
  constraints: string[];
}

type TicketExecutionOptions = Readonly<{
  environment_profile?: EnvironmentProfile;
  execution_target?: TaskExecutionTarget;
  routing?: unknown;
}>;

function section(markdown: string, heading: string): string {
  const pattern = new RegExp(
    `^## ${heading}\\s*$([\\s\\S]*?)(?=^##\\s|\\Z)`,
    "mu",
  );
  return pattern.exec(markdown)?.[1]?.trim() ?? "";
}

function checklist(sectionText: string): string[] {
  return sectionText
    .split("\n")
    .map((line) => /^\s*-\s*\[[ xX]\]\s+(.+?)\s*$/u.exec(line)?.[1]?.trim())
    .filter((value): value is string => Boolean(value));
}

function bullets(sectionText: string): string[] {
  return sectionText
    .split("\n")
    .map((line) => /^\s*-\s+(.+?)\s*$/u.exec(line)?.[1]?.trim())
    .filter((value): value is string => Boolean(value));
}

function normalizeTicketStatus(value: string): TicketStatus {
  const status = value.trim();
  // Legacy TODO tickets are read as BACKLOG and normalized the next time their status is changed.
  if (status === "TODO") return "BACKLOG";
  if ((TICKET_STATUSES as readonly string[]).includes(status)) return status as TicketStatus;
  throw new Error(`unsupported ticket status: ${status}`);
}

function repositoryPath(absolutePath: string, repositoryRoot: string): string {
  const path = relative(resolve(repositoryRoot), resolve(absolutePath)).replaceAll("\\", "/");
  if (!path || path.startsWith("../") || path === "..") {
    throw new Error("ticket must be inside the repository");
  }
  return path;
}

export function parseTicketMarkdown(
  markdown: string,
  path: string,
): TicketDefinition {
  const titleMatch = /^#\s+(AWOP-[A-Za-z0-9-]+):\s*(.+?)\s*$/mu.exec(markdown);
  if (!titleMatch) throw new Error("ticket H1 must contain an AWOP ticket id");
  const statusMatch = /^-\s*状態：\s*([^\n]+)$/mu.exec(markdown);
  if (!statusMatch) throw new Error(`${titleMatch[1]} is missing 状態 metadata`);

  const goal = section(markdown, "目的")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
  if (!goal) throw new Error(`${titleMatch[1]} is missing 目的`);

  const acceptanceCriteria = checklist(section(markdown, "受け入れ条件"));
  if (acceptanceCriteria.length === 0) {
    throw new Error(`${titleMatch[1]} is missing 受け入れ条件`);
  }

  const validation = checklist(section(markdown, "検証"));
  const writeScope = bullets(section(markdown, "Write Scope")).map((value) => {
    const code = /^`([^`]+)`/u.exec(value)?.[1];
    return code ?? value;
  });
  if (writeScope.length === 0) {
    throw new Error(`${titleMatch[1]} requires a non-empty Write Scope before dispatch`);
  }

  const dependencyLine = /^-\s*依存：\s*([^\n]+)$/mu.exec(markdown)?.[1] ?? "";
  const dependencies = [
    ...new Set(dependencyLine.match(/AWOP-[0-9]{2}-[0-9]{2}(?:-[A-Za-z0-9]+)*/gu) ?? []),
  ];

  return {
    id: titleMatch[1],
    title: titleMatch[2].trim(),
    path,
    status: normalizeTicketStatus(statusMatch[1]),
    dependencies,
    goal,
    acceptance_criteria: acceptanceCriteria,
    validation,
    write_scope: normalizeScopeList(writeScope),
    constraints: bullets(section(markdown, "対象外")),
  };
}

export function loadTicket(
  ticketPath: string,
  repositoryRoot = process.cwd(),
): TicketDefinition {
  const absolute = resolve(repositoryRoot, ticketPath);
  return parseTicketMarkdown(
    readFileSync(absolute, "utf8"),
    repositoryPath(absolute, repositoryRoot),
  );
}

export function updateTicketStatus(
  ticketPath: string,
  status: TicketStatus,
  repositoryRoot = process.cwd(),
): TicketDefinition {
  const absolute = resolve(repositoryRoot, ticketPath);
  const source = readFileSync(absolute, "utf8");
  if (!/^-\s*状態：\s*[^\n]+$/mu.test(source)) {
    throw new Error("ticket is missing 状態 metadata");
  }
  const next = source.replace(/^-\s*状態：\s*[^\n]+$/mu, `- 状態：${status}`);
  if (next !== source) writeFileSync(absolute, next, "utf8");
  return parseTicketMarkdown(next, repositoryPath(absolute, repositoryRoot));
}

export function ticketToTaskDefinition(
  ticket: TicketDefinition,
  options: TicketExecutionOptions = {},
): TaskDefinition {
  const readScope = normalizeScopeList([
    ticket.path,
    "requirements",
    ...ticket.write_scope,
  ]);
  return validateTaskDefinition({
    id: ticket.id,
    mode: "implement",
    goal: ticket.goal,
    acceptance_criteria: ticket.acceptance_criteria,
    dependencies: ticket.dependencies,
    validation: ticket.validation,
    context: [ticket.path],
    constraints: [
      "The formal Ticket is the source of truth. Do not change Ticket status from a Worker.",
      ...ticket.constraints,
    ],
    read_scope: readScope,
    write_scope: ticket.write_scope,
    environment_profile: options.environment_profile ?? "none",
    risk: { level: "AUTO", factors: [] },
    reasoning: { effort: "AUTO" },
    ...(options.execution_target ? { execution_target: options.execution_target } : {}),
    ...(options.routing ? { routing: options.routing } : {}),
  });
}

export function findTicketPathById(
  ticketId: string,
  repositoryRoot = process.cwd(),
): string | null {
  const root = resolve(repositoryRoot, "implementation-tasks");
  const visit = (directory: string): string | null => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (["runtime", "summaries"].includes(entry.name)) continue;
      const absolute = join(directory, entry.name);
      if (entry.isDirectory()) {
        const found = visit(absolute);
        if (found) return found;
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
      if (!entry.name.startsWith(ticketId)) continue;
      const firstLine = readFileSync(absolute, "utf8").split("\n", 1)[0] ?? "";
      if (firstLine.startsWith(`# ${ticketId}:`)) {
        return repositoryPath(absolute, repositoryRoot);
      }
    }
    return null;
  };
  return visit(root);
}

export function ticketPathDirectory(ticket: TicketDefinition): string {
  return dirname(ticket.path).replaceAll("\\", "/");
}
