import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  extractTicketId,
  isDecisionHash,
  isOpenDecisionHash,
  isRevision,
  normalizeField,
  validateApprovedDecision,
} from "./decision-check-utils.js";
import type { ApprovalHistoryRow } from "./decision-check-utils.js";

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

function errorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }
  const code = error.code;
  return typeof code === "string" ? code : undefined;
}

const repositoryRoot = findRepositoryRoot(scriptDirectory);
const decisionsDirectory = join(repositoryRoot, "implementation-tasks", "13-decisions");
const registerPath = join(decisionsDirectory, "open-decisions.md");
const requirementsPath = join(repositoryRoot, "requirements/13-decisions.md");
const executionOrderPath = join(repositoryRoot, "implementation-tasks/EXECUTION_ORDER.md");
const areaReadmePath = join(decisionsDirectory, "README.md");
const register = readFileSync(registerPath, "utf8");
const requirements = readFileSync(requirementsPath, "utf8");
const executionOrder = readFileSync(executionOrderPath, "utf8");
const areaReadme = readFileSync(areaReadmePath, "utf8");

const expectedIds = Array.from({ length: 8 }, (_, index) =>
  `B-${String(index + 1).padStart(2, "0")}`,
);
const sectionMatches: RegExpMatchArray[] = [...register.matchAll(/^## (B-\d{2})$/gm)];
const sectionIds: string[] = sectionMatches.map((match) => match[1] ?? "");
const errors: string[] = [];

const requirementIds = [
  ...new Set([...requirements.matchAll(/B-\d{2}/g)].map((match) => match[0])),
].filter((id) => expectedIds.includes(id));
if (
  requirementIds.length !== expectedIds.length ||
  expectedIds.some((id) => !requirementIds.includes(id))
) {
  errors.push("requirements/13-decisions.mdにはB-01〜B-08が必要です");
}

if (!areaReadme.includes("(./open-decisions.md)")) {
  errors.push("13-decisions READMEからopen-decisions.mdへのLinkが必要です");
}

const gateTicketsById = new Map<string, string[]>();
for (const line of executionOrder.split("\n")) {
  const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
  const id = cells[0]?.match(/^B-\d{2}/)?.[0];
  if (!id || !expectedIds.includes(id)) continue;
  gateTicketsById.set(
    id,
    [...(cells[1] ?? "").matchAll(/AWOP-\d{2}-\d{2}/g)].map((match) => match[0]),
  );
}
for (const id of expectedIds) {
  if ((gateTicketsById.get(id) ?? []).length === 0) {
    errors.push(`EXECUTION_ORDER.mdに${id}の決定Gate Ticketがありません`);
  }
}

if (sectionIds.length !== expectedIds.length) {
  errors.push(`B IDは8件必要です。検出件数: ${sectionIds.length}`);
}

for (const id of expectedIds) {
  const count = sectionIds.filter((sectionId) => sectionId === id).length;
  if (count !== 1) {
    errors.push(`${id}は1件必要です。検出件数: ${count}`);
  }
}

for (const id of sectionIds) {
  if (!expectedIds.includes(id)) {
    errors.push(`対象外のB IDがあります: ${id}`);
  }
}

const ticketRoot = join(repositoryRoot, "implementation-tasks");
const ticketPathsById = new Map<string, string[]>();

for (const areaEntry of readdirSync(ticketRoot, { withFileTypes: true })) {
  if (!areaEntry.isDirectory()) continue;

  const ticketsDirectory = join(ticketRoot, areaEntry.name, "tickets");
  let ticketEntries;
  try {
    ticketEntries = readdirSync(ticketsDirectory, { withFileTypes: true });
  } catch (error: unknown) {
    if (errorCode(error) === "ENOENT") continue;
    throw error;
  }

  for (const ticketEntry of ticketEntries) {
    if (!ticketEntry.isFile() || !ticketEntry.name.endsWith(".md")) continue;
    const ticketPath = join(ticketsDirectory, ticketEntry.name);
    const ticketId = extractTicketId(ticketEntry.name, readFileSync(ticketPath, "utf8"));
    if (!ticketId) continue;
    const paths = ticketPathsById.get(ticketId) ?? [];
    paths.push(ticketPath);
    ticketPathsById.set(ticketId, paths);
  }
}

const requiredFields: string[] = [
  "状態",
  "Revision",
  "決定責任者",
  "必須Review",
  "期限 / Gate",
  "選択肢または決める項目",
  "影響チケット",
  "現行初期値",
  "最終決定値",
  "承認記録",
  "Decision Hash",
  "反映先",
];

const approvalRowsById = new Map<string, ApprovalHistoryRow[]>();
for (const line of register.split("\n")) {
  if (!/^\| B-\d{2} \|/.test(line)) continue;
  const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
  const [id, revision, approvedAt, decision, owner, reviews, evidence, reflectedTargets, decisionHash] = cells;
  const rowErrors = [];

  if (!expectedIds.includes(id)) rowErrors.push("対象外のB ID");
  if (!isRevision(revision)) rowErrors.push("承認履歴のRevisionが不正");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(approvedAt ?? "")) {
    rowErrors.push("UTC承認日時が不正");
  }
  for (const [label, value] of [
    ["決定内容", decision],
    ["決定責任者", owner],
    ["必須Review", reviews],
    ["Evidence", evidence],
    ["反映先", reflectedTargets],
    ["Decision Hash", decisionHash],
  ]) {
    if (!value || /^(未定|TBD|なし|-)$/.test(value)) rowErrors.push(`${label}が空または未確定`);
  }
  if (!isDecisionHash(decisionHash)) rowErrors.push("承認履歴のDecision Hashが不正");
  if (/https?:\/\/|(^|`)\/|\.\./.test(evidence ?? "")) {
    rowErrors.push("EvidenceはRepository相対Pathで記録する必要があります");
  }

  if (rowErrors.length > 0) {
    errors.push(`${id || "承認履歴"}: ${rowErrors.join("、")}`);
  }
  const rows = approvalRowsById.get(id) ?? [];
  rows.push({
    id,
    revision: Number(revision),
    approvedAt,
    decision,
    owner,
    reviews,
    evidence,
    reflectedTargets,
    decisionHash,
  });
  approvalRowsById.set(id, rows);
}

for (const [id, rows] of approvalRowsById) {
  for (let index = 1; index < rows.length; index += 1) {
    const currentRevision = rows[index]?.revision;
    const previousRevision = rows[index - 1]?.revision;
    if (
      currentRevision !== undefined &&
      previousRevision !== undefined &&
      currentRevision <= previousRevision
    ) {
      errors.push(`${id}の承認履歴Revisionは単調増加である必要があります`);
    }
  }
}

for (let index = 0; index < sectionMatches.length; index += 1) {
  const id = sectionMatches[index][1] ?? "";
  const start = (sectionMatches[index].index ?? 0) + sectionMatches[index][0].length;
  const end = sectionMatches[index + 1]?.index ?? register.indexOf("\n## 承認と反映の手順", start);
  const section = register.slice(start, end === -1 ? register.length : end);
  const getField = (field: string): string => {
    const fieldLine = section
      .split("\n")
      .find((line: string) => line.startsWith(`- ${field}:`));
    return fieldLine ? fieldLine.slice(fieldLine.indexOf(":") + 1).trim() : "";
  };

  for (const field of requiredFields) {
    if (!getField(field)) {
      errors.push(`${id}の必須欄が空または欠落しています: ${field}`);
    }
  }

  const status = normalizeField(getField("状態"));
  const revision = normalizeField(getField("Revision"));
  const currentOwner = getField("決定責任者");
  const currentReviews = getField("必須Review");
  const deadline = getField("期限 / Gate");
  const decisionItems = getField("選択肢または決める項目");
  const affectedTickets = getField("影響チケット");
  const initialValue = getField("現行初期値");
  const currentFinalDecision = getField("最終決定値");
  const approvalRecord = getField("承認記録");
  const currentHash = getField("Decision Hash");
  const reflectionTargets = getField("反映先");
  const historyRows = approvalRowsById.get(id) ?? [];

  if (status !== "OPEN" && status !== "APPROVED") {
    errors.push(`${id}の状態はOPENまたはAPPROVEDである必要があります`);
  }
  if (!isRevision(revision)) {
    errors.push(`${id}のRevisionは1以上の整数である必要があります`);
  }

  const ticketIds = [...affectedTickets.matchAll(/`(AWOP-\d{2}-\d{2})`/g)].map(
    (match) => match[1],
  );
  if (ticketIds.length === 0) {
    errors.push(`${id}に影響チケットがありません`);
  }

  for (const ticketId of new Set(ticketIds)) {
    const paths = ticketPathsById.get(ticketId) ?? [];
    if (paths.length !== 1) {
      errors.push(`${id}の参照先${ticketId}は1件必要です。検出件数: ${paths.length}`);
    }
  }

  for (const gateTicketId of gateTicketsById.get(id) ?? []) {
    if (!deadline.includes(gateTicketId)) {
      errors.push(`${id}の期限 / Gateに${gateTicketId}がありません`);
    }
    if (!ticketIds.includes(gateTicketId)) {
      errors.push(`${id}の影響チケットにGate対象${gateTicketId}がありません`);
    }
  }

  const reflectionTicketIds = [
    ...reflectionTargets.matchAll(/`(AWOP-\d{2}-\d{2})`/g),
  ].map((match) => match[1]);
  for (const ticketId of new Set(reflectionTicketIds)) {
    const paths = ticketPathsById.get(ticketId) ?? [];
    if (paths.length !== 1) {
      errors.push(`${id}の反映先${ticketId}は1件必要です。検出件数: ${paths.length}`);
    }
  }

  if (status === "OPEN" && !approvalRecord.includes("未承認")) {
    errors.push(`${id}はOPENですが承認記録が未承認を示していません`);
  }

  if (status === "OPEN" && historyRows.length > 0 && isRevision(revision)) {
    const latestRevision = historyRows.at(-1)?.revision;
    if (latestRevision !== undefined && Number(revision) <= Number(latestRevision)) {
      errors.push(`${id}を改訂してOPENへ戻す場合は、承認履歴より大きいRevisionが必要です`);
    }
  }

  if (status === "OPEN") {
    if (!isOpenDecisionHash(currentHash)) {
      errors.push(`${id}のOPEN状態のDecision Hashは-である必要があります`);
    }
    if (normalizeField(currentFinalDecision) !== "未承認") {
      errors.push(`${id}のOPEN状態の最終決定値は未承認である必要があります`);
    }
  }

  if (status === "APPROVED") {
    if (approvalRecord.includes("未承認")) {
      errors.push(`${id}はAPPROVEDですが承認記録が未承認のままです`);
    }
    if (
      !currentFinalDecision ||
      /^(未承認|未定|TBD|なし|-)$/.test(normalizeField(currentFinalDecision))
    ) {
      errors.push(`${id}はAPPROVEDですが最終決定値が未確定です`);
    }
    const approvalErrors = validateApprovedDecision({
      currentRevision: revision,
      currentOwner,
      currentReviews,
      currentFinalDecision,
      currentHash,
      definitionFields: {
        owner: currentOwner,
        reviews: currentReviews,
        deadline,
        decisionItems,
        affectedTickets,
        initialValue,
        finalDecision: currentFinalDecision,
        reflectedTargets: reflectionTargets,
      },
      historyRows,
    });
    for (const error of approvalErrors) {
      errors.push(`${id}: ${error}`);
    }
  }
}

for (const [ticketId, paths] of ticketPathsById) {
  if (paths.length > 1) {
    errors.push(`Repository内でTicket IDが重複しています: ${ticketId}`);
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(`ERROR: ${error}`);
  process.exitCode = 1;
} else {
  console.log(`OK: ${expectedIds.length}件のB ID、必須欄、影響チケット参照を確認しました`);
}
