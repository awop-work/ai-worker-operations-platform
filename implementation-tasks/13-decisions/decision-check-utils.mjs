import { createHash } from "node:crypto";

const ticketIdPattern = /AWOP-\d{2}-\d{2}(?:-[A-Z0-9]+)*/;
const ticketHeadingPattern = new RegExp(
  `^#\\s+(${ticketIdPattern.source})(?=\\s|:|$)`,
  "m",
);

export function extractTicketIdFromFilename(fileName) {
  const match = String(fileName ?? "").match(
    new RegExp(`^(${ticketIdPattern.source})(?:-|\\.md$)`),
  );
  return match?.[1] ?? null;
}

export function extractTicketIdFromContent(content) {
  return String(content ?? "").match(ticketHeadingPattern)?.[1] ?? null;
}

export function resolveTicketId(fileName, content) {
  return extractTicketIdFromContent(content) ?? extractTicketIdFromFilename(fileName);
}

export function extractTicketIds(text) {
  return [...String(text ?? "").matchAll(new RegExp(ticketIdPattern.source, "g"))].map(
    ([match]) => match,
  );
}

export function extractReferencedTicketIds(text) {
  return [
    ...String(text ?? "").matchAll(new RegExp("`(" + ticketIdPattern.source + ")`", "g")),
  ].map((match) => match[1]);
}

export function normalizeField(value) {
  return String(value ?? "")
    .replaceAll("`", "")
    .replace(/\s+/g, " ")
    .trim();
}
export function normalizeRoleSet(value) {
  return [
    ...new Set(
      normalizeField(value)
        .split(/[,、，;；]+/)
        .map((role) => role.trim())
        .filter(Boolean),
    ),
  ].sort();
}

export function sameRoleSet(left, right) {
  return JSON.stringify(normalizeRoleSet(left)) === JSON.stringify(normalizeRoleSet(right));
}

export function isRevision(value) {
  return /^\d+$/.test(String(value ?? "")) && Number(value) >= 1;
}

export function isDecisionHash(value) {
  return /^sha256:[0-9a-f]{64}$/i.test(normalizeField(value));
}

export function isOpenDecisionHash(value) {
  return normalizeField(value) === "-";
}

export function expandAcceptanceTargets(text) {
  const expanded = new Set();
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

export function buildDecisionHash(fields) {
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
}) {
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
