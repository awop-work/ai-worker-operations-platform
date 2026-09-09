import type { ProjectId, TaskId } from "./contracts.js";

export const MAP_CHANGE_SET_DRAFT_SCHEMA_VERSION = 1 as const;
export const MAP_CHANGE_SET_DRAFT_MAP_KIND = "REPOSITORY_CODE_GRAPH" as const;
export const MAP_CHANGE_SET_DRAFT_APPLY_STATUS = "PROPOSED" as const;
export const MAP_CHANGE_SET_DRAFT_EVIDENCE_KIND = "ANALYZER_RESULT" as const;
export const MAP_CHANGE_SET_DRAFT_EVIDENCE_SOURCE = "GENERIC_ANALYZER" as const;

export type MapChangeSetDraftAnalysisMode = "INITIAL" | "INCREMENTAL";
export type MapChangeSetDraftOperation =
  | "ADD"
  | "MODIFY"
  | "DELETE"
  | "RENAME";
export type MapChangeSetDraftEntryKind =
  | "DIRECTORY"
  | "FILE"
  | "SYMLINK"
  | "SUBMODULE";
export type MapChangeSetDraftUnsupportedFormatKind =
  | "BINARY"
  | "SYMLINK"
  | "SUBMODULE";
export type MapChangeSetDraftUnconfirmedReason = "UNREADABLE_FILE";

export type MapChangeSetDraftContext = Readonly<{
  projectId: unknown;
  repositoryId: unknown;
  taskId?: unknown;
  baseMapVersionId?: unknown;
}>;

export type MapChangeSetDraftAnalysisScope = Readonly<{
  mode: MapChangeSetDraftAnalysisMode;
  kind: "REPOSITORY" | "CHANGED_PATHS";
  paths: readonly string[];
}>;

export type MapChangeSetDraftNode = Readonly<{
  mapKind: typeof MAP_CHANGE_SET_DRAFT_MAP_KIND;
  nodeKind: "DIRECTORY" | "FILE";
  status: typeof MAP_CHANGE_SET_DRAFT_APPLY_STATUS;
  identityKey: string;
  path: string;
  operation: MapChangeSetDraftOperation;
  entryKind: MapChangeSetDraftEntryKind;
  mode: string;
  objectId: string;
  previousPath?: string;
}>;

export type MapChangeSetDraftEdge = Readonly<{
  sourceIdentityKey: string;
  targetIdentityKey: string;
  relationKind: "CONTAINS";
  operation: MapChangeSetDraftOperation;
  status: typeof MAP_CHANGE_SET_DRAFT_APPLY_STATUS;
}>;

export type MapChangeSetDraftEvidence = Readonly<{
  evidenceKind: typeof MAP_CHANGE_SET_DRAFT_EVIDENCE_KIND;
  sourceKind: typeof MAP_CHANGE_SET_DRAFT_EVIDENCE_SOURCE;
  summary: Readonly<{
    analyzerId: string;
    analyzerInterfaceVersion: number;
    analyzerVersion: string;
    analysisMode: MapChangeSetDraftAnalysisMode;
    baseCommitSha: string;
    targetCommitSha: string;
    gitTreeSha: string;
    analyzedPathCount: number;
    changeCount: number;
    unsupportedFormatCount: number;
    unconfirmedItemCount: number;
  }>;
}>;

export type MapChangeSetDraftUnconfirmedItem = Readonly<{
  path: string;
  reason: MapChangeSetDraftUnconfirmedReason;
}>;

export type MapChangeSetDraftUnsupportedFormat = Readonly<{
  path: string;
  format: MapChangeSetDraftUnsupportedFormatKind;
}>;

/**
 * Wire contract for a non-persistent map change proposal. It intentionally
 * contains no Control Plane persistence operation and no Local Runner path.
 */
export type MapChangeSetDraft = Readonly<{
  schemaVersion: typeof MAP_CHANGE_SET_DRAFT_SCHEMA_VERSION;
  projectId: ProjectId;
  repositoryId: string;
  taskId?: TaskId;
  baseMapVersionId?: string;
  mapKind: typeof MAP_CHANGE_SET_DRAFT_MAP_KIND;
  applyStatus: typeof MAP_CHANGE_SET_DRAFT_APPLY_STATUS;
  analyzerId: string;
  analyzerInterfaceVersion: number;
  analyzerVersion: string;
  analysisMode: MapChangeSetDraftAnalysisMode;
  baseCommitSha: string;
  targetCommitSha: string;
  gitTreeSha: string;
  analysisScope: MapChangeSetDraftAnalysisScope;
  nodes: readonly MapChangeSetDraftNode[];
  edges: readonly MapChangeSetDraftEdge[];
  evidence: readonly MapChangeSetDraftEvidence[];
  unsupportedFormats: readonly MapChangeSetDraftUnsupportedFormat[];
  unconfirmedItems: readonly MapChangeSetDraftUnconfirmedItem[];
}>;
