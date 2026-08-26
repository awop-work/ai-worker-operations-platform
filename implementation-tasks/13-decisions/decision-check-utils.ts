import { createHash } from "node:crypto";

const ticketIdPattern = /AWOP-\d{2}-\d{2}(?:-[A-Z0-9]+)*/;
const requirementIdPattern = /REQ-\d{2}-\d{2}(?:-\d{2})?/;
const ticketHeadingPattern = new RegExp(
  `^#\\s+(${ticketIdPattern.source})(?=\\s|:|$)`,
  "m",
);

export interface DecisionDefinitionFields {
  owner: string;
  reviews: string;
  deadline: string;
  decisionItems: string;
  affectedTickets: string;
  initialValue: string;
  finalDecision: string;
  reflectedTargets: string;
}

export interface ApprovalHistoryRow {
  id?: string;
  revision: number;
  approvedAt?: string;
  decision?: string;
  owner?: string;
  reviews?: string;
  evidence?: string;
  reflectedTargets?: string;
  decisionHash?: string;
}

export interface ValidateApprovedDecisionInput {
  currentRevision: unknown;
  currentOwner: unknown;
  currentReviews: unknown;
  currentFinalDecision: unknown;
  currentHash: unknown;
  definitionFields: DecisionDefinitionFields;
  historyRows: readonly ApprovalHistoryRow[];
}

export function normalizeField(value: unknown): string {
  return String(value ?? "")
    .replaceAll("`", "")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractTicketIdFromFilename(fileName: unknown): string | null {
  const match = String(fileName ?? "").match(
    new RegExp(`^(${ticketIdPattern.source})(?:-|\\.md$)`),
  );
  return match?.[1] ?? null;
}

export function extractTicketIdFromContent(content: unknown): string | null {
  return String(content ?? "").match(ticketHeadingPattern)?.[1] ?? null;
}

export function resolveTicketId(fileName: unknown, content: unknown): string | null {
  return extractTicketIdFromContent(content) ?? extractTicketIdFromFilename(fileName);
}

export function extractTicketIds(text: unknown): string[] {
  return [...String(text ?? "").matchAll(new RegExp(ticketIdPattern.source, "g"))].map(
    (match) => match[0],
  );
}

export function extractRequirementIds(text: unknown): string[] {
  return [
    ...String(text ?? "").matchAll(new RegExp(requirementIdPattern.source, "g")),
  ].map((match) => match[0]);
}

export function extractReferencedTicketIds(text: unknown): string[] {
  return [
    ...String(text ?? "").matchAll(new RegExp("`(" + ticketIdPattern.source + ")`", "g")),
  ].map((match) => match[1] ?? "");
}
export function normalizeRoleSet(value: unknown): string[] {
  return [
    ...new Set(
      normalizeField(value)
        .split(/[,、，;；]+/)
        .map((role) => role.trim())
        .filter(Boolean),
    ),
  ].sort();
}

export function sameRoleSet(left: unknown, right: unknown): boolean {
  return JSON.stringify(normalizeRoleSet(left)) === JSON.stringify(normalizeRoleSet(right));
}

export function isRevision(value: unknown): boolean {
  return /^\d+$/.test(String(value ?? "")) && Number(value) >= 1;
}

export function isDecisionHash(value: unknown): boolean {
  return /^sha256:[0-9a-f]{64}$/i.test(normalizeField(value));
}

export function isOpenDecisionHash(value: unknown): boolean {
  return normalizeField(value) === "-";
}

export function expandAcceptanceTargets(text: unknown): string[] {
  const expanded = new Set<string>();
  const source = String(text ?? "");
  const rangePattern = /AC-(\d{2})(?:\s*(?:〜|～|~|–|—|-)\s*AC-(\d{2}))?/g;

  for (const match of source.matchAll(rangePattern)) {
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (end < start) continue;
    for (let number = start; number <= end; number += 1) {
      expanded.add(`AC-${String(number).padStart(2, "0")}`);
    }
  }

  return [...expanded];
}

export function buildDecisionHash(fields: DecisionDefinitionFields): string {
  const canonical = [
    ["decisionOwner", normalizeField(fields.owner)],
    ["requiredReviews", normalizeRoleSet(fields.reviews).join(",")],
    ["deadline", normalizeField(fields.deadline)],
    ["decisionItems", normalizeField(fields.decisionItems)],
    ["affectedTickets", normalizeField(fields.affectedTickets)],
    ["initialValue", normalizeField(fields.initialValue)],
    ["finalDecision", normalizeField(fields.finalDecision)],
    ["reflectedTargets", normalizeField(fields.reflectedTargets)],
  ]
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  return `sha256:${createHash("sha256").update(canonical, "utf8").digest("hex")}`;
}

export function validateApprovedDecision({
  currentRevision,
  currentOwner,
  currentReviews,
  currentFinalDecision,
  currentHash,
  definitionFields,
  historyRows,
}: ValidateApprovedDecisionInput): string[] {
  const errors = [];
  const latest = historyRows.at(-1);

  if (!latest) {
    errors.push("APPROVEDには承認履歴が必要です");
    return errors;
  }

  if (Number(latest.revision) !== Number(currentRevision)) {
    errors.push(
      `現在のRevision ${currentRevision}と最新承認履歴のRevision ${latest.revision}が一致しません`,
    );
  }

  if (normalizeField(latest.owner) !== normalizeField(currentOwner)) {
    errors.push("決定責任者が現在のsectionと最新承認履歴で一致しません");
  }

  if (!sameRoleSet(latest.reviews, currentReviews)) {
    errors.push("必須Reviewが現在のsectionと最新承認履歴で一致しません");
  }

  if (normalizeField(latest.decision) !== normalizeField(currentFinalDecision)) {
    errors.push("最終決定値が現在のsectionと最新承認履歴で一致しません");
  }

  const expectedHash = buildDecisionHash(definitionFields);
  const actualHash = normalizeField(currentHash).toLowerCase();
  if (!isDecisionHash(actualHash) || actualHash !== expectedHash) {
    errors.push("現在のDecision Hashがsectionの決定内容と一致しません");
  }
  if (normalizeField(latest.decisionHash).toLowerCase() !== expectedHash) {
    errors.push("最新承認履歴のDecision Hashが現在の決定内容と一致しません");
  }

  return errors;
}

/**
 * Ticket filenames historically used a descriptive suffix while their H1
 * declared the canonical ticket ID. Prefer that declaration so child tickets
 * do not collapse into their parent during duplicate checks.
 */
export function extractTicketId(fileName: string, contents: string): string | null {
  return resolveTicketId(fileName, contents);
}
