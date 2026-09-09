import type { ProjectId, TaskId } from "@/src/awop-protocol/contracts";

/**
 * Map domain validation deliberately exposes no input values.  In particular,
 * an invalid map record must not disclose a project, path, payload, or
 * credential through its error.
 */
export const MAP_CONSTRAINT_ERROR_CODE = "MAP_CONSTRAINT_VIOLATION" as const;
export const MAP_VERSION_CONFLICT_CODE = "MAP_VERSION_CONFLICT" as const;
export const MAP_EVIDENCE_NOT_AUTHORIZATION_CODE =
  "MAP_EVIDENCE_NOT_AUTHORIZATION" as const;

export type MapConstraintErrorCode =
  | typeof MAP_CONSTRAINT_ERROR_CODE
  | typeof MAP_VERSION_CONFLICT_CODE
  | typeof MAP_EVIDENCE_NOT_AUTHORIZATION_CODE;

export type MapConstraintField =
  | "projectId"
  | "repositoryId"
  | "mapVersionId"
  | "mapVersionNodeId"
  | "mapNodeId"
  | "mapEdgeId"
  | "sourceNodeId"
  | "targetNodeId"
  | "mapChangeSetId"
  | "taskImpactId"
  | "baseMapVersionId"
  | "taskId"
  | "versionNumber"
  | "version"
  | "baseCommitSha"
  | "mapKind"
  | "nodeKind"
  | "identityKey"
  | "status"
  | "displayName"
  | "responsibility"
  | "parentNodeId"
  | "mergeTargetNodeId"
  | "relationKind"
  | "accessMode"
  | "operation"
  | "beforeState"
  | "afterState"
  | "phase"
  | "evidenceId"
  | "evidence"
  | "repository"
  | "parent"
  | "mergeTarget"
  | "sourceNode"
  | "targetNode"
  | "mapVersion"
  | "mapNode"
  | "versionNode"
  | "task"
  | "nodes"
  | "current"
  | "next"
  | "baseMapVersion"
  | "currentMapVersion"
  | "proposal"
  | "applyStatus"
  | "from"
  | "to"
  | "kind"
  | "changeSetId";

const ERROR_MESSAGES: Readonly<Record<MapConstraintErrorCode, string>> = {
  [MAP_CONSTRAINT_ERROR_CODE]: "Map constraint rejected.",
  [MAP_VERSION_CONFLICT_CODE]: "Map version conflict.",
  [MAP_EVIDENCE_NOT_AUTHORIZATION_CODE]:
    "Evidence cannot authorize a map update.",
};

export class MapConstraintError extends Error {
  constructor(
    readonly code: MapConstraintErrorCode = MAP_CONSTRAINT_ERROR_CODE,
    readonly field?: MapConstraintField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "MapConstraintError";
  }
}

export { MapConstraintError as MapDomainConstraintError };

export const MAP_KINDS = ["REPOSITORY_CODE_GRAPH", "IMPACT"] as const;
export type MapKind = (typeof MAP_KINDS)[number];

export const MAP_VERSION_STATUSES = [
  "DRAFT",
  "CURRENT",
  "SUPERSEDED",
  "STALE",
  "INVALIDATED",
] as const;
export type MapVersionStatus = (typeof MAP_VERSION_STATUSES)[number];

export const MAP_NODE_STATUSES = [
  "PROPOSED",
  "ACTIVE",
  "RETIRED",
  "MERGED",
] as const;
export type MapNodeStatus = (typeof MAP_NODE_STATUSES)[number];

export const TASK_IMPACT_ACCESS_MODES = ["READ", "WRITE"] as const;
export type TaskImpactAccessMode = (typeof TASK_IMPACT_ACCESS_MODES)[number];

export const TASK_IMPACT_PHASES = [
  "PLANNED",
  "VERIFIED",
  "BASELINE",
] as const;
export type TaskImpactPhase = (typeof TASK_IMPACT_PHASES)[number];

export type InputRecord = Record<string, unknown>;

export type RepositoryReference = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
}>;

export type MapVersionReference = Readonly<{
  projectId: ProjectId;
  mapVersionId: string;
  repositoryId?: string;
  mapKind?: MapKind;
  versionNumber?: number;
  status?: MapVersionStatus;
}>;

export type MapNodeReference = Readonly<{
  projectId: ProjectId;
  mapNodeId: string;
}>;

export type MapVersionNodeReference = Readonly<{
  projectId: ProjectId;
  mapVersionId: string;
  mapNodeId: string;
}>;

export type TaskReference = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
}>;

export type EvidenceReference = Readonly<{
  projectId: ProjectId;
  evidenceId: string;
}>;

export type MapVersionInput = Readonly<{
  mapVersionId: string;
  projectId: ProjectId;
  repositoryId: string;
  versionNumber: number;
  mapKind: MapKind;
  status: MapVersionStatus;
  baseCommitSha?: string;
  repository: RepositoryReference;
  version?: number;
}>;

export type MapVersionTransition = Readonly<{
  current: MapVersionInput;
  next: MapVersionInput;
}>;

export type MapVersionBaseCheck = Readonly<{
  base: MapVersionInput;
  current: MapVersionInput;
}>;

export type MapVersionNodeInput = Readonly<{
  mapVersionNodeId: string;
  projectId: ProjectId;
  mapVersionId: string;
  mapNodeId: string;
  displayName?: string;
  responsibility?: string;
  parentNodeId?: string;
  parent?: MapVersionNodeReference;
  status: MapNodeStatus;
  mergeTargetNodeId?: string;
  mergeTarget?: MapVersionNodeReference;
}>;

export type MapNodeInput = Readonly<{
  mapNodeId: string;
  projectId: ProjectId;
  mapKind: MapKind;
  nodeKind: string;
  identityKey: string;
}>;

export type MapEdgeInput = Readonly<{
  mapEdgeId: string;
  projectId: ProjectId;
  mapVersionId: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationKind: string;
  status: string;
  mapVersion: MapVersionReference;
  sourceNode: MapVersionNodeReference;
  targetNode: MapVersionNodeReference;
  evidence?: EvidenceReference;
}>;

export type JsonPrimitive = null | boolean | number | string;
export type JsonValue =
  | JsonPrimitive
  | JsonValue[]
  | { readonly [key: string]: JsonValue };
export type JsonDocument =
  | JsonValue[]
  | { readonly [key: string]: JsonValue };

export type TaskImpactInput = Readonly<{
  taskImpactId: string;
  projectId: ProjectId;
  taskId: TaskId;
  mapVersionId: string;
  mapNodeId: string;
  accessMode: TaskImpactAccessMode;
  operation: string;
  beforeState: JsonDocument;
  afterState: JsonDocument;
  phase: TaskImpactPhase;
  task: TaskReference;
  mapVersion: MapVersionReference;
  mapNode: MapNodeReference;
  versionNode: MapVersionNodeReference;
  evidence?: EvidenceReference;
}>;

export type MapChangeSetInput = Readonly<{
  mapChangeSetId: string;
  projectId: ProjectId;
  baseMapVersionId: string;
  taskId: TaskId;
  proposal: JsonDocument;
  applyStatus: string;
  baseMapVersion: MapVersionInput;
  currentMapVersion: MapVersionInput;
  task: TaskReference;
}>;

export type TaskImpactPhaseTransition = Readonly<{
  from: TaskImpactPhase;
  to: TaskImpactPhase;
}>;

export type MapUpdateCause = Readonly<{
  kind: "CHANGE_SET";
  changeSetId: string;
}>;
