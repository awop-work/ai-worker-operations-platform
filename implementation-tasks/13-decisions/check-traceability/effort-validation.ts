import { parentExclusions } from "./contracts.js";
import type {
  AreaEffort,
  P0EffortSummary,
  ParentExclusion,
  TicketRecord,
} from "./contracts.js";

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
