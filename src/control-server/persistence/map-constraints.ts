import {
  parseProjectId,
  parseTaskId,
  type ProjectId,
  type TaskId,
} from "../../shared/contracts.js";
import {
  assertProjectContext,
  assertProjectRelation,
} from "./project-context.js";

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

const ERROR_MESSAGES: Readonly<
  Record<MapConstraintErrorCode, string>
> = {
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

type InputRecord = Record<string, unknown>;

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

export type JsonPrimitive = null | boolean | number | string;
export type JsonValue = JsonPrimitive | JsonValue[] | { readonly [key: string]: JsonValue };
export type JsonDocument = JsonValue[] | { readonly [key: string]: JsonValue };

const MAP_VERSION_REFERENCE_FIELDS = [
  "projectId",
  "mapVersionId",
  "repositoryId",
  "mapKind",
  "versionNumber",
  "status",
] as const;

function fail(
  code: MapConstraintErrorCode = MAP_CONSTRAINT_ERROR_CODE,
  field?: MapConstraintField,
): never {
  throw new MapConstraintError(code, field);
}

function isPlainRecord(value: unknown): value is InputRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function requireRecord(
  value: unknown,
  field?: MapConstraintField,
): InputRecord {
  if (!isPlainRecord(value)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }

  return value;
}

function hasOwn(record: InputRecord, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

function assertKnownFields(
  record: InputRecord,
  allowedFields: readonly string[],
): void {
  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(record);
  } catch {
    return fail();
  }

  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.includes(field)) {
      return fail();
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(record, field);
    } catch {
      return fail();
    }

    if (descriptor === undefined || !("value" in descriptor)) {
      return fail();
    }
  }
}

function readField(record: InputRecord, field: string): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, field);
  } catch {
    return fail();
  }

  if (descriptor === undefined || !("value" in descriptor)) {
    return fail();
  }

  return descriptor.value;
}

function requireField(
  record: InputRecord,
  field: MapConstraintField,
): unknown {
  if (!hasOwn(record, field)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }

  return readField(record, field);
}

function optionalField(record: InputRecord, field: string): unknown {
  return hasOwn(record, field) ? readField(record, field) : undefined;
}

function isOneOf<T extends string>(
  values: readonly T[],
  value: unknown,
): value is T {
  return typeof value === "string" && values.some((candidate) => candidate === value);
}

function parseOpaqueId(
  value: unknown,
  field: MapConstraintField,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }

  return value;
}

function parseText(value: unknown, field: MapConstraintField): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }

  return value;
}

function parseOptionalText(
  value: unknown,
  field: MapConstraintField,
): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return parseText(value, field);
}

function parseNonNegativeInteger(
  value: unknown,
  field: MapConstraintField,
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }

  return value;
}

function parseScopedProjectId(
  context: unknown,
  value: unknown,
): ProjectId {
  try {
    const projectId = parseProjectId(value);
    assertProjectContext(context, projectId);
    return projectId;
  } catch {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "projectId");
  }
}

function assertScopedRelation(
  context: unknown,
  parentProjectId: ProjectId,
  childProjectId: ProjectId,
  field: MapConstraintField,
): void {
  try {
    assertProjectRelation(
      context,
      { projectId: parentProjectId },
      { projectId: childProjectId },
    );
  } catch {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }
}

function parseRepositoryReference(
  context: unknown,
  value: unknown,
  field: MapConstraintField,
): RepositoryReference {
  const record = requireRecord(value, field);
  assertKnownFields(record, ["projectId", "repositoryId"]);
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const repositoryId = parseOpaqueId(
    requireField(record, "repositoryId"),
    "repositoryId",
  );

  return Object.freeze({ projectId, repositoryId });
}

function parseMapVersionReference(
  context: unknown,
  value: unknown,
  field: MapConstraintField,
): MapVersionReference {
  const record = requireRecord(value, field);
  assertKnownFields(record, MAP_VERSION_REFERENCE_FIELDS);
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const mapVersionId = parseOpaqueId(
    requireField(record, "mapVersionId"),
    "mapVersionId",
  );

  const repositoryIdValue = optionalField(record, "repositoryId");
  const mapKindValue = optionalField(record, "mapKind");
  const versionNumberValue = optionalField(record, "versionNumber");
  const statusValue = optionalField(record, "status");

  const repositoryId =
    repositoryIdValue === undefined || repositoryIdValue === null
      ? undefined
      : parseOpaqueId(repositoryIdValue, "repositoryId");
  const mapKind =
    mapKindValue === undefined || mapKindValue === null
      ? undefined
      : isOneOf(MAP_KINDS, mapKindValue)
        ? mapKindValue
        : fail(MAP_CONSTRAINT_ERROR_CODE, "mapKind");
  const versionNumber =
    versionNumberValue === undefined || versionNumberValue === null
      ? undefined
      : parseNonNegativeInteger(versionNumberValue, "versionNumber");
  const status =
    statusValue === undefined || statusValue === null
      ? undefined
      : isOneOf(MAP_VERSION_STATUSES, statusValue)
        ? statusValue
        : fail(MAP_CONSTRAINT_ERROR_CODE, "status");

  return Object.freeze({
    projectId,
    mapVersionId,
    ...(repositoryId === undefined ? {} : { repositoryId }),
    ...(mapKind === undefined ? {} : { mapKind }),
    ...(versionNumber === undefined ? {} : { versionNumber }),
    ...(status === undefined ? {} : { status }),
  });
}

function parseMapNodeReference(
  context: unknown,
  value: unknown,
  field: MapConstraintField,
): MapNodeReference {
  const record = requireRecord(value, field);
  assertKnownFields(record, ["projectId", "mapNodeId"]);
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const mapNodeId = parseOpaqueId(
    requireField(record, "mapNodeId"),
    "mapNodeId",
  );

  return Object.freeze({ projectId, mapNodeId });
}

function parseMapVersionNodeReference(
  context: unknown,
  value: unknown,
  field: MapConstraintField,
): MapVersionNodeReference {
  const record = requireRecord(value, field);
  assertKnownFields(record, ["projectId", "mapVersionId", "mapNodeId"]);
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const mapVersionId = parseOpaqueId(
    requireField(record, "mapVersionId"),
    "mapVersionId",
  );
  const mapNodeId = parseOpaqueId(
    requireField(record, "mapNodeId"),
    "mapNodeId",
  );

  return Object.freeze({ projectId, mapVersionId, mapNodeId });
}

function parseTaskReference(
  context: unknown,
  value: unknown,
  field: MapConstraintField,
): TaskReference {
  const record = requireRecord(value, field);
  assertKnownFields(record, ["projectId", "taskId"]);
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  let taskId: TaskId;
  try {
    taskId = parseTaskId(requireField(record, "taskId"));
  } catch {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "taskId");
  }

  return Object.freeze({ projectId, taskId });
}

function parseEvidenceReference(
  context: unknown,
  value: unknown,
  field: MapConstraintField,
): EvidenceReference {
  const record = requireRecord(value, field);
  assertKnownFields(record, ["projectId", "evidenceId"]);
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const evidenceId = parseOpaqueId(
    requireField(record, "evidenceId"),
    "evidenceId",
  );

  return Object.freeze({ projectId, evidenceId });
}

function optionalReference<T>(
  value: unknown,
  parser: (value: unknown) => T,
): T | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return parser(value);
}

function assertEqualId(
  left: string,
  right: string,
  field: MapConstraintField,
): void {
  if (left !== right) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }
}

function assertSameProjectId(
  context: unknown,
  left: ProjectId,
  right: ProjectId,
  field: MapConstraintField,
): void {
  assertScopedRelation(context, left, right, field);
  if (left !== right) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }
}

const JSON_REFERENCE_ARRAY_KEYS = new Set([
  "nodeids",
  "mapnodeids",
  "edgeids",
  "mapedgeids",
  "evidenceids",
  "taskids",
  "mapversionids",
]);

function isForbiddenJsonReferenceArray(field: string): boolean {
  return JSON_REFERENCE_ARRAY_KEYS.has(field.replace(/[-_]/gu, "").toLowerCase());
}

function parseJsonValue(
  value: unknown,
  ancestors: WeakSet<object>,
  documentField: "beforeState" | "afterState" | "proposal",
): JsonValue {
  if (value === null) {
    return null;
  }

  if (typeof value === "string" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return fail(MAP_CONSTRAINT_ERROR_CODE);
    }
    return value;
  }

  if (typeof value !== "object" || value === null) {
    return fail(MAP_CONSTRAINT_ERROR_CODE);
  }

  if (ancestors.has(value)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE);
  }
  ancestors.add(value);

  try {
    if (Array.isArray(value)) {
      const parsed: JsonValue[] = [];
      try {
        for (const item of value) {
          parsed.push(parseJsonValue(item, ancestors, documentField));
        }
      } catch (error: unknown) {
        if (error instanceof MapConstraintError) {
          throw error;
        }
        return fail(MAP_CONSTRAINT_ERROR_CODE, documentField);
      }
      return parsed;
    }

    if (!isPlainRecord(value)) {
      return fail(MAP_CONSTRAINT_ERROR_CODE);
    }

    let fields: readonly PropertyKey[];
    try {
      fields = Reflect.ownKeys(value);
    } catch {
      return fail();
    }

    const parsed: { [key: string]: JsonValue } = {};
    for (const field of fields) {
      if (typeof field !== "string") {
        return fail();
      }

      let descriptor: PropertyDescriptor | undefined;
      try {
        descriptor = Object.getOwnPropertyDescriptor(value, field);
      } catch {
        return fail(MAP_CONSTRAINT_ERROR_CODE, documentField);
      }
      if (descriptor === undefined || !("value" in descriptor)) {
        return fail(MAP_CONSTRAINT_ERROR_CODE, documentField);
      }

      if (isForbiddenJsonReferenceArray(field) && Array.isArray(descriptor.value)) {
        return fail(MAP_CONSTRAINT_ERROR_CODE, documentField);
      }

      parsed[field] = parseJsonValue(descriptor.value, ancestors, documentField);
    }
    return parsed;
  } finally {
    ancestors.delete(value);
  }
}

function parseJsonDocument(
  value: unknown,
  field: "beforeState" | "afterState" | "proposal",
): JsonDocument {
  if (
    !Array.isArray(value) &&
    !isPlainRecord(value)
  ) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }

  const parsed = parseJsonValue(value, new WeakSet<object>(), field);
  if (!Array.isArray(parsed) && !isPlainRecord(parsed)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }
  return parsed;
}

function parseMapVersion(
  context: unknown,
  value: unknown,
): MapVersionInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "mapVersionId",
    "projectId",
    "repositoryId",
    "versionNumber",
    "mapKind",
    "status",
    "repository",
    "version",
  ]);

  const mapVersionId = parseOpaqueId(
    requireField(record, "mapVersionId"),
    "mapVersionId",
  );
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const repositoryId = parseOpaqueId(
    requireField(record, "repositoryId"),
    "repositoryId",
  );
  const versionNumber = parseNonNegativeInteger(
    requireField(record, "versionNumber"),
    "versionNumber",
  );
  const mapKindValue = requireField(record, "mapKind");
  if (!isOneOf(MAP_KINDS, mapKindValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "mapKind");
  }
  const statusValue = requireField(record, "status");
  if (!isOneOf(MAP_VERSION_STATUSES, statusValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "status");
  }

  const repository = parseRepositoryReference(
    context,
    requireField(record, "repository"),
    "repository",
  );
  assertSameProjectId(context, projectId, repository.projectId, "repository");
  assertEqualId(repositoryId, repository.repositoryId, "repositoryId");

  const versionValue = optionalField(record, "version");
  const version =
    versionValue === undefined || versionValue === null
      ? undefined
      : parseNonNegativeInteger(versionValue, "version");

  return Object.freeze({
    mapVersionId,
    projectId,
    repositoryId,
    versionNumber,
    mapKind: mapKindValue,
    status: statusValue,
    repository,
    ...(version === undefined ? {} : { version }),
  });
}

/** Validate a complete Repository-bound MapVersion record. */
export function validateMapVersion(
  context: unknown,
  value: unknown,
): MapVersionInput {
  return parseMapVersion(context, value);
}

const MAP_VERSION_TRANSITIONS: Readonly<
  Record<MapVersionStatus, readonly MapVersionStatus[]>
> = {
  DRAFT: ["DRAFT", "CURRENT", "STALE", "INVALIDATED"],
  CURRENT: ["CURRENT", "SUPERSEDED", "STALE", "INVALIDATED"],
  SUPERSEDED: ["SUPERSEDED"],
  STALE: ["STALE"],
  INVALIDATED: ["INVALIDATED"],
};

function assertAllowedMapVersionStatusTransition(
  current: MapVersionStatus,
  next: MapVersionStatus,
): void {
  if (!MAP_VERSION_TRANSITIONS[current].includes(next)) {
    return fail(MAP_VERSION_CONFLICT_CODE, "status");
  }
}

/**
 * Validate an append or status transition without conflating map history's
 * versionNumber with a record's optimistic-lock version.
 */
export function validateMapVersionTransition(
  context: unknown,
  value: unknown,
): MapVersionTransition {
  const record = requireRecord(value);
  assertKnownFields(record, ["current", "next"]);
  const current = parseMapVersion(context, requireField(record, "current"));
  const next = parseMapVersion(context, requireField(record, "next"));

  assertSameProjectId(context, current.projectId, next.projectId, "projectId");
  if (
    current.repositoryId !== next.repositoryId ||
    current.mapKind !== next.mapKind
  ) {
    return fail(MAP_VERSION_CONFLICT_CODE);
  }
  assertAllowedMapVersionStatusTransition(current.status, next.status);

  if (current.mapVersionId === next.mapVersionId) {
    if (current.versionNumber !== next.versionNumber) {
      return fail(MAP_VERSION_CONFLICT_CODE, "versionNumber");
    }
  } else if (next.versionNumber !== current.versionNumber + 1) {
    return fail(MAP_VERSION_CONFLICT_CODE, "versionNumber");
  }

  if (
    current.version !== undefined &&
    next.version !== undefined &&
    next.version !== current.version + 1
  ) {
    return fail(MAP_VERSION_CONFLICT_CODE, "version");
  }

  return Object.freeze({ current, next });
}

export const assertMapVersionTransition = validateMapVersionTransition;

/**
 * A Change Set may only use the current, exact MapVersion as its base.  A
 * mismatch uses the same safe result for stale, future, missing, and foreign
 * versions.
 */
export function assertMapVersionBase(
  context: unknown,
  baseValue: unknown,
  currentValue: unknown,
): MapVersionBaseCheck {
  const base = parseMapVersion(context, baseValue);
  const current = parseMapVersion(context, currentValue);

  if (
    base.status !== "CURRENT" ||
    current.status !== "CURRENT" ||
    base.mapVersionId !== current.mapVersionId ||
    base.versionNumber !== current.versionNumber ||
    base.repositoryId !== current.repositoryId ||
    base.mapKind !== current.mapKind
  ) {
    return fail(MAP_VERSION_CONFLICT_CODE);
  }

  return Object.freeze({
    base,
    current,
  });
}

export const assertCurrentMapVersion = assertMapVersionBase;

/** Validate the Project-owned, identity-stable Canonical MapNode record. */
export function validateMapNode(
  context: unknown,
  value: unknown,
): MapNodeInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "mapNodeId",
    "projectId",
    "mapKind",
    "nodeKind",
    "identityKey",
  ]);

  const mapNodeId = parseOpaqueId(
    requireField(record, "mapNodeId"),
    "mapNodeId",
  );
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const mapKindValue = requireField(record, "mapKind");
  if (!isOneOf(MAP_KINDS, mapKindValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "mapKind");
  }
  const nodeKind = parseText(requireField(record, "nodeKind"), "nodeKind");
  const identityKey = parseText(requireField(record, "identityKey"), "identityKey");

  return Object.freeze({
    mapNodeId,
    projectId,
    mapKind: mapKindValue,
    nodeKind,
    identityKey,
  });
}

/** Validate Node membership, lifecycle state, and merge/parent references. */
export function validateMapVersionNode(
  context: unknown,
  value: unknown,
): MapVersionNodeInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "mapVersionNodeId",
    "projectId",
    "mapVersionId",
    "mapNodeId",
    "displayName",
    "responsibility",
    "parentNodeId",
    "parent",
    "status",
    "mergeTargetNodeId",
    "mergeTarget",
  ]);

  const mapVersionNodeId = parseOpaqueId(
    requireField(record, "mapVersionNodeId"),
    "mapVersionNodeId",
  );
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const mapVersionId = parseOpaqueId(
    requireField(record, "mapVersionId"),
    "mapVersionId",
  );
  const mapNodeId = parseOpaqueId(
    requireField(record, "mapNodeId"),
    "mapNodeId",
  );
  const statusValue = requireField(record, "status");
  if (!isOneOf(MAP_NODE_STATUSES, statusValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "status");
  }

  const displayName = parseOptionalText(
    optionalField(record, "displayName"),
    "displayName",
  );
  const responsibility = parseOptionalText(
    optionalField(record, "responsibility"),
    "responsibility",
  );

  const parentNodeIdValue = optionalField(record, "parentNodeId");
  const parentNodeId =
    parentNodeIdValue === undefined || parentNodeIdValue === null
      ? undefined
      : parseOpaqueId(parentNodeIdValue, "parentNodeId");
  const parent = optionalReference(
    optionalField(record, "parent"),
    (parentValue) => parseMapVersionNodeReference(context, parentValue, "parent"),
  );

  if ((parentNodeId === undefined) !== (parent === undefined)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "parent");
  }
  if (parent !== undefined) {
    assertSameProjectId(context, projectId, parent.projectId, "parent");
    assertEqualId(mapVersionId, parent.mapVersionId, "parent");
    assertEqualId(parentNodeId ?? "", parent.mapNodeId, "parentNodeId");
    if (mapNodeId === parent.mapNodeId) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "parentNodeId");
    }
  }

  const mergeTargetNodeIdValue = optionalField(record, "mergeTargetNodeId");
  const mergeTargetNodeId =
    mergeTargetNodeIdValue === undefined || mergeTargetNodeIdValue === null
      ? undefined
      : parseOpaqueId(mergeTargetNodeIdValue, "mergeTargetNodeId");
  const mergeTarget = optionalReference(
    optionalField(record, "mergeTarget"),
    (targetValue) =>
      parseMapVersionNodeReference(context, targetValue, "mergeTarget"),
  );

  if (statusValue === "MERGED") {
    if (mergeTargetNodeId === undefined || mergeTarget === undefined) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "mergeTarget");
    }
  } else if (mergeTargetNodeId !== undefined || mergeTarget !== undefined) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "mergeTarget");
  }

  if (mergeTarget !== undefined) {
    assertSameProjectId(context, projectId, mergeTarget.projectId, "mergeTarget");
    assertEqualId(mapVersionId, mergeTarget.mapVersionId, "mergeTarget");
    assertEqualId(mergeTargetNodeId ?? "", mergeTarget.mapNodeId, "mergeTargetNodeId");
    if (mapNodeId === mergeTarget.mapNodeId) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "mergeTargetNodeId");
    }
  }

  return Object.freeze({
    mapVersionNodeId,
    projectId,
    mapVersionId,
    mapNodeId,
    ...(displayName === undefined ? {} : { displayName }),
    ...(responsibility === undefined ? {} : { responsibility }),
    ...(parentNodeId === undefined ? {} : { parentNodeId }),
    ...(parent === undefined ? {} : { parent }),
    status: statusValue,
    ...(mergeTargetNodeId === undefined ? {} : { mergeTargetNodeId }),
    ...(mergeTarget === undefined ? {} : { mergeTarget }),
  });
}

function assertAcyclic(
  nodesById: ReadonlyMap<string, MapVersionNodeInput>,
  nextNodeId: (node: MapVersionNodeInput) => string | undefined,
): void {
  const globallyVisited = new Set<string>();

  for (const startNodeId of nodesById.keys()) {
    if (globallyVisited.has(startNodeId)) {
      continue;
    }

    const path = new Set<string>();
    let currentNodeId: string | undefined = startNodeId;
    while (currentNodeId !== undefined) {
      if (path.has(currentNodeId)) {
        return fail(MAP_CONSTRAINT_ERROR_CODE);
      }
      if (globallyVisited.has(currentNodeId)) {
        break;
      }

      path.add(currentNodeId);
      const currentNode = nodesById.get(currentNodeId);
      if (currentNode === undefined) {
        return fail(MAP_CONSTRAINT_ERROR_CODE);
      }
      currentNodeId = nextNodeId(currentNode);
    }

    for (const nodeId of path) {
      globallyVisited.add(nodeId);
    }
  }
}

/** Validate a complete Version membership graph and reject parent/merge cycles. */
export function validateMapVersionNodeGraph(
  context: unknown,
  value: unknown,
): readonly MapVersionNodeInput[] {
  const record = requireRecord(value);
  assertKnownFields(record, ["nodes"]);
  const nodesValue = requireField(record, "nodes");
  if (!Array.isArray(nodesValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "nodes");
  }

  const nodes: MapVersionNodeInput[] = [];
  const nodesById = new Map<string, MapVersionNodeInput>();
  let graphProjectId: ProjectId | undefined;
  let graphMapVersionId: string | undefined;

  for (const valueItem of nodesValue) {
    const node = validateMapVersionNode(context, valueItem);
    if (graphProjectId === undefined) {
      graphProjectId = node.projectId;
      graphMapVersionId = node.mapVersionId;
    } else {
      assertSameProjectId(context, graphProjectId, node.projectId, "projectId");
      assertEqualId(graphMapVersionId ?? "", node.mapVersionId, "mapVersionId");
    }

    if (nodesById.has(node.mapNodeId)) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "mapNodeId");
    }
    nodes.push(node);
    nodesById.set(node.mapNodeId, node);
  }

  for (const node of nodes) {
    if (
      node.parentNodeId !== undefined &&
      !nodesById.has(node.parentNodeId)
    ) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "parentNodeId");
    }
    if (
      node.mergeTargetNodeId !== undefined &&
      !nodesById.has(node.mergeTargetNodeId)
    ) {
      return fail(MAP_CONSTRAINT_ERROR_CODE, "mergeTargetNodeId");
    }
  }

  assertAcyclic(nodesById, (node) => node.parentNodeId);
  assertAcyclic(nodesById, (node) => node.mergeTargetNodeId);
  return Object.freeze(nodes);
}

export const validateMapNodeGraph = validateMapVersionNodeGraph;
export const validateMapNodeState = validateMapVersionNode;

/** Validate same-Project, same-Version Edge membership and Evidence reference. */
export function validateMapEdge(
  context: unknown,
  value: unknown,
): MapEdgeInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "mapEdgeId",
    "projectId",
    "mapVersionId",
    "sourceNodeId",
    "targetNodeId",
    "relationKind",
    "status",
    "mapVersion",
    "sourceNode",
    "targetNode",
    "evidence",
  ]);

  const mapEdgeId = parseOpaqueId(requireField(record, "mapEdgeId"), "mapEdgeId");
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const mapVersionId = parseOpaqueId(
    requireField(record, "mapVersionId"),
    "mapVersionId",
  );
  const sourceNodeId = parseOpaqueId(
    requireField(record, "sourceNodeId"),
    "sourceNodeId",
  );
  const targetNodeId = parseOpaqueId(
    requireField(record, "targetNodeId"),
    "targetNodeId",
  );
  if (sourceNodeId === targetNodeId) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "targetNode");
  }

  const relationKind = parseText(requireField(record, "relationKind"), "relationKind");
  const status = parseText(requireField(record, "status"), "status");
  const mapVersion = parseMapVersionReference(
    context,
    requireField(record, "mapVersion"),
    "mapVersion",
  );
  const sourceNode = parseMapVersionNodeReference(
    context,
    requireField(record, "sourceNode"),
    "sourceNode",
  );
  const targetNode = parseMapVersionNodeReference(
    context,
    requireField(record, "targetNode"),
    "targetNode",
  );

  assertSameProjectId(context, projectId, mapVersion.projectId, "mapVersion");
  assertSameProjectId(context, projectId, sourceNode.projectId, "sourceNode");
  assertSameProjectId(context, projectId, targetNode.projectId, "targetNode");
  assertEqualId(mapVersionId, mapVersion.mapVersionId, "mapVersionId");
  assertEqualId(mapVersionId, sourceNode.mapVersionId, "sourceNode");
  assertEqualId(mapVersionId, targetNode.mapVersionId, "targetNode");
  assertEqualId(sourceNodeId, sourceNode.mapNodeId, "sourceNodeId");
  assertEqualId(targetNodeId, targetNode.mapNodeId, "targetNodeId");

  const evidence = optionalReference(
    optionalField(record, "evidence"),
    (evidenceValue) => parseEvidenceReference(context, evidenceValue, "evidence"),
  );

  return Object.freeze({
    mapEdgeId,
    projectId,
    mapVersionId,
    sourceNodeId,
    targetNodeId,
    relationKind,
    status,
    mapVersion,
    sourceNode,
    targetNode,
    ...(evidence === undefined ? {} : { evidence }),
  });
}

export const validateMapVersionEdge = validateMapEdge;

/** Validate Task Impact's relational identities, access mode, state, and phase. */
export function validateTaskImpact(
  context: unknown,
  value: unknown,
): TaskImpactInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "taskImpactId",
    "projectId",
    "taskId",
    "mapVersionId",
    "mapNodeId",
    "accessMode",
    "operation",
    "beforeState",
    "afterState",
    "phase",
    "task",
    "mapVersion",
    "mapNode",
    "versionNode",
    "evidence",
  ]);

  const taskImpactId = parseOpaqueId(
    requireField(record, "taskImpactId"),
    "taskImpactId",
  );
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  let taskId: TaskId;
  try {
    taskId = parseTaskId(requireField(record, "taskId"));
  } catch {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "taskId");
  }
  const mapVersionId = parseOpaqueId(
    requireField(record, "mapVersionId"),
    "mapVersionId",
  );
  const mapNodeId = parseOpaqueId(
    requireField(record, "mapNodeId"),
    "mapNodeId",
  );
  const accessModeValue = requireField(record, "accessMode");
  if (!isOneOf(TASK_IMPACT_ACCESS_MODES, accessModeValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "accessMode");
  }
  const operation = parseText(requireField(record, "operation"), "operation");
  const beforeState = parseJsonDocument(
    requireField(record, "beforeState"),
    "beforeState",
  );
  const afterState = parseJsonDocument(
    requireField(record, "afterState"),
    "afterState",
  );
  const phaseValue = requireField(record, "phase");
  if (!isOneOf(TASK_IMPACT_PHASES, phaseValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "phase");
  }

  const task = parseTaskReference(context, requireField(record, "task"), "task");
  const mapVersion = parseMapVersionReference(
    context,
    requireField(record, "mapVersion"),
    "mapVersion",
  );
  const mapNode = parseMapNodeReference(context, requireField(record, "mapNode"), "mapNode");
  const versionNode = parseMapVersionNodeReference(
    context,
    requireField(record, "versionNode"),
    "versionNode",
  );

  assertSameProjectId(context, projectId, task.projectId, "task");
  assertSameProjectId(context, projectId, mapVersion.projectId, "mapVersion");
  assertSameProjectId(context, projectId, mapNode.projectId, "mapNode");
  assertSameProjectId(context, projectId, versionNode.projectId, "versionNode");
  assertEqualId(taskId, task.taskId, "taskId");
  assertEqualId(mapVersionId, mapVersion.mapVersionId, "mapVersionId");
  assertEqualId(mapNodeId, mapNode.mapNodeId, "mapNodeId");
  assertEqualId(mapVersionId, versionNode.mapVersionId, "versionNode");
  assertEqualId(mapNodeId, versionNode.mapNodeId, "versionNode");

  const evidence = optionalReference(
    optionalField(record, "evidence"),
    (evidenceValue) => parseEvidenceReference(context, evidenceValue, "evidence"),
  );

  return Object.freeze({
    taskImpactId,
    projectId,
    taskId,
    mapVersionId,
    mapNodeId,
    accessMode: accessModeValue,
    operation,
    beforeState,
    afterState,
    phase: phaseValue,
    task,
    mapVersion,
    mapNode,
    versionNode,
    ...(evidence === undefined ? {} : { evidence }),
  });
}

export const validateMapTaskImpact = validateTaskImpact;

/** Validate a Change Set and force callers to provide an exact current base. */
export function validateMapChangeSet(
  context: unknown,
  value: unknown,
): MapChangeSetInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "mapChangeSetId",
    "projectId",
    "baseMapVersionId",
    "taskId",
    "proposal",
    "applyStatus",
    "baseMapVersion",
    "currentMapVersion",
    "task",
  ]);

  const mapChangeSetId = parseOpaqueId(
    requireField(record, "mapChangeSetId"),
    "mapChangeSetId",
  );
  const projectId = parseScopedProjectId(context, requireField(record, "projectId"));
  const baseMapVersionId = parseOpaqueId(
    requireField(record, "baseMapVersionId"),
    "baseMapVersionId",
  );
  let taskId: TaskId;
  try {
    taskId = parseTaskId(requireField(record, "taskId"));
  } catch {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "taskId");
  }
  const proposal = parseJsonDocument(
    requireField(record, "proposal"),
    "proposal",
  );
  const applyStatus = parseText(requireField(record, "applyStatus"), "applyStatus");
  const baseMapVersion = parseMapVersion(
    context,
    requireField(record, "baseMapVersion"),
  );
  const currentMapVersion = parseMapVersion(
    context,
    requireField(record, "currentMapVersion"),
  );
  const task = parseTaskReference(context, requireField(record, "task"), "task");

  assertSameProjectId(context, projectId, baseMapVersion.projectId, "baseMapVersion");
  assertSameProjectId(context, projectId, currentMapVersion.projectId, "currentMapVersion");
  assertSameProjectId(context, projectId, task.projectId, "task");
  assertEqualId(baseMapVersionId, baseMapVersion.mapVersionId, "baseMapVersion");
  assertEqualId(taskId, task.taskId, "taskId");
  assertMapVersionBase(context, baseMapVersion, currentMapVersion);

  return Object.freeze({
    mapChangeSetId,
    projectId,
    baseMapVersionId,
    taskId,
    proposal,
    applyStatus,
    baseMapVersion,
    currentMapVersion,
    task,
  });
}

/** Only an explicit relational Change Set can be a Map update cause. */
export function validateMapUpdateCause(value: unknown): MapUpdateCause {
  const record = requireRecord(value);
  assertKnownFields(record, ["kind", "changeSetId"]);
  if (readField(record, "kind") !== "CHANGE_SET") {
    return fail(MAP_EVIDENCE_NOT_AUTHORIZATION_CODE, "kind");
  }

  const changeSetId = parseOpaqueId(
    requireField(record, "changeSetId"),
    "changeSetId",
  );
  return Object.freeze({ kind: "CHANGE_SET", changeSetId });
}

export const assertMapUpdateCause = validateMapUpdateCause;

/**
 * Task state and Evidence state are intentionally absent from this contract.
 * Only adjacent, explicit Map Impact phases can advance.
 */
export function validateTaskImpactPhaseTransition(
  value: unknown,
): TaskImpactPhaseTransition {
  const record = requireRecord(value);
  assertKnownFields(record, ["from", "to"]);
  const fromValue = requireField(record, "from");
  const toValue = requireField(record, "to");
  if (!isOneOf(TASK_IMPACT_PHASES, fromValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "from");
  }
  if (!isOneOf(TASK_IMPACT_PHASES, toValue)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "to");
  }

  const fromIndex = TASK_IMPACT_PHASES.indexOf(fromValue);
  const toIndex = TASK_IMPACT_PHASES.indexOf(toValue);
  if (toIndex < fromIndex || toIndex > fromIndex + 1) {
    return fail(MAP_VERSION_CONFLICT_CODE, "to");
  }

  return Object.freeze({ from: fromValue, to: toValue });
}

export const assertTaskImpactPhaseTransition =
  validateTaskImpactPhaseTransition;
