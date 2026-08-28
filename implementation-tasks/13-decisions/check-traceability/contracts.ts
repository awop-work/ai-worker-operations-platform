export const requirementCommentPattern = /awop-requirement-id:\s*(REQ-\d{2}-\d{2}(?:-\d{2})?)/g;
export const decisionIdPattern = /[ABC]-\d{2}/g;
export const testCaseIdPattern = /\bTC-12-01-(?:AC-\d{2}|20-1)-\d{2}\b/g;
export const testCaseIdStructurePattern = /^TC-12-01-(AC-\d{2}|20-1)-\d{2}$/;
export const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
export const areaAliasPattern = /^AWOP-(\d{2})$/;
export const normalizedAreaPattern = /^AREA-(\d{2})$/;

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
