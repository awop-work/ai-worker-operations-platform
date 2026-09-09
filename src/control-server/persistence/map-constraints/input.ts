import {
  parseProjectId,
  parseTaskId,
  type ProjectId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import {
  assertProjectContext,
  assertProjectRelation,
} from "@/src/control-server/persistence/project-context.js";
import {
  MAP_CONSTRAINT_ERROR_CODE,
  MAP_KINDS,
  MAP_VERSION_STATUSES,
  MapConstraintError,
  type EvidenceReference,
  type InputRecord,
  type JsonDocument,
  type JsonValue,
  type MapConstraintErrorCode,
  type MapConstraintField,
  type MapNodeReference,
  type MapVersionNodeReference,
  type MapVersionReference,
  type MapVersionInput,
  type RepositoryReference,
  type TaskReference,
} from "./contracts.js";

const MAP_VERSION_REFERENCE_FIELDS = [
  "projectId",
  "mapVersionId",
  "repositoryId",
  "mapKind",
  "versionNumber",
  "status",
] as const;

export function fail(
  code: MapConstraintErrorCode = MAP_CONSTRAINT_ERROR_CODE,
  field?: MapConstraintField,
): never {
  throw new MapConstraintError(code, field);
}

export function isPlainRecord(value: unknown): value is InputRecord {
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

export function requireRecord(
  value: unknown,
  field?: MapConstraintField,
): InputRecord {
  if (!isPlainRecord(value)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }

  return value;
}

export function hasOwn(record: InputRecord, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

export function assertKnownFields(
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

export function readField(record: InputRecord, field: string): unknown {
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

export function requireField(
  record: InputRecord,
  field: MapConstraintField,
): unknown {
  if (!hasOwn(record, field)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }

  return readField(record, field);
}

export function optionalField(record: InputRecord, field: string): unknown {
  return hasOwn(record, field) ? readField(record, field) : undefined;
}

export function isOneOf<T extends string>(
  values: readonly T[],
  value: unknown,
): value is T {
  return typeof value === "string" && values.some((candidate) => candidate === value);
}

export function parseOpaqueId(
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

function parseOptionalCommitSha(value: unknown): string {
  const parsed = parseOpaqueId(value, "baseCommitSha");
  if (!/^[0-9a-f]{40,64}$/iu.test(parsed)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, "baseCommitSha");
  }
  return parsed.toLowerCase();
}

export function parseText(value: unknown, field: MapConstraintField): string {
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

export function parseOptionalText(
  value: unknown,
  field: MapConstraintField,
): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return parseText(value, field);
}

export function parseNonNegativeInteger(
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

export function parseScopedProjectId(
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

export function assertScopedRelation(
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

export function parseRepositoryReference(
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

export function parseMapVersionReference(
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

export function parseMapNodeReference(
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

export function parseMapVersionNodeReference(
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

export function parseTaskReference(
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

export function parseEvidenceReference(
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

export function optionalReference<T>(
  value: unknown,
  parser: (value: unknown) => T,
): T | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return parser(value);
}

export function assertEqualId(
  left: string,
  right: string,
  field: MapConstraintField,
): void {
  if (left !== right) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }
}

export function assertSameProjectId(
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

export function parseJsonValue(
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

export function parseJsonDocument(
  value: unknown,
  field: "beforeState" | "afterState" | "proposal",
): JsonDocument {
  if (!Array.isArray(value) && !isPlainRecord(value)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }

  const parsed = parseJsonValue(value, new WeakSet<object>(), field);
  if (!Array.isArray(parsed) && !isPlainRecord(parsed)) {
    return fail(MAP_CONSTRAINT_ERROR_CODE, field);
  }
  return parsed;
}

export function parseMapVersion(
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
    "baseCommitSha",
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

  const baseCommitShaValue = optionalField(record, "baseCommitSha");
  const baseCommitSha =
    baseCommitShaValue === undefined || baseCommitShaValue === null
      ? undefined
      : parseOptionalCommitSha(baseCommitShaValue);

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
    ...(baseCommitSha === undefined ? {} : { baseCommitSha }),
    repository,
    ...(version === undefined ? {} : { version }),
  });
}
