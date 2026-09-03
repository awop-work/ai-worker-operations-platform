import { randomUUID } from "node:crypto";

import {
  MAP_CHANGE_SET_DRAFT_APPLY_STATUS,
  MAP_CHANGE_SET_DRAFT_MAP_KIND,
  MAP_CHANGE_SET_DRAFT_SCHEMA_VERSION,
  type MapChangeSetDraft,
  type MapChangeSetDraftEdge,
  type MapChangeSetDraftEvidence,
  type MapChangeSetDraftNode,
  type MapChangeSetDraftUnconfirmedItem,
  type MapChangeSetDraftUnsupportedFormat,
} from "./change-set-draft.js";
import {
  MAP_CONSTRAINT_ERROR_CODE,
  MAP_VERSION_CONFLICT_CODE,
  MapConstraintError,
  validateMapChangeSet,
  validateMapVersion,
  type MapChangeSetInput,
  type MapVersionInput,
} from "@/src/control-server/persistence/map-constraints.js";
import {
  projectScopeWhere,
  PROJECT_SCOPE_ERROR_CODE,
  requireProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";
import {
  computePayloadDigest,
} from "@/src/shared/operation-identity.js";
import {
  parseProjectId,
  parseRestoreGeneration,
  parseResultId,
  parseTaskId,
  validateEnvelope,
  type ProjectId,
  type TaskId,
  type VersionedEnvelope,
} from "@/src/shared/contracts.js";
import {
  MAP_CHANGE_SET_DRAFT_REPOSITORY_TASK_REPOSITORY_CONFLICT_CODE,
  MapChangeSetDraftRepositoryError,
  type MapChangeSetDraftRecord,
  type MapChangeSetDraftRepositoryPort,
} from "@/src/control-server/persistence/map-change-set-draft.js";
import { normalizeRepositoryRelativePath } from "./generic-analyzer.js";

export const CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY = "TASK_EXECUTE" as const;
export const CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_ALLOWED_OUTCOME =
  "ALLOWED" as const;
export const CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE =
  "CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID" as const;
export const CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE =
  "CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION" as const;
export const CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE =
  PROJECT_SCOPE_ERROR_CODE;
export const CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE =
  "CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED" as const;
export const CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE =
  "CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID" as const;
export const CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE =
  MAP_VERSION_CONFLICT_CODE;
export const CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE =
  "CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID" as const;
export const CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE_CODE =
  "CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE" as const;
export const CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE =
  "CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT" as const;

export type ChangeSetDraftIngressErrorCode =
  | typeof CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE_CODE
  | typeof CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE;

export type ChangeSetDraftIngressField =
  | "projectContext"
  | "principal"
  | "draft"
  | "payload"
  | "message"
  | "scope"
  | "mapChangeSetId"
  | "mapVersion"
  | "authorization"
  | "taskRepository";

const ERROR_MESSAGES: Readonly<Record<ChangeSetDraftIngressErrorCode, string>> = {
  [CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE]:
    "Change Set Draft ingress input is invalid.",
  [CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE]:
    "Change Set Draft ingress allowlist was violated.",
  [CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE]:
    "Change Set Draft Project scope is unavailable.",
  [CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE]:
    "Change Set Draft authorization was denied.",
  [CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE]:
    "Change Set Draft Map Version is invalid.",
  [CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE]:
    "Change Set Draft Map Version is stale or conflicts with the current version.",
  [CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE]:
    "Change Set Draft transport message is invalid.",
  [CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE_CODE]:
    "Change Set Draft persistence is unavailable.",
  [CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE]:
    "Change Set Draft Task/Repository reference is invalid.",
};

/** Ingress errors contain no source body, path value, or credential material. */
export class ChangeSetDraftIngressError extends Error {
  constructor(
    readonly code: ChangeSetDraftIngressErrorCode,
    readonly field?: ChangeSetDraftIngressField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ChangeSetDraftIngressError";
  }
}

export type ChangeSetDraftIngressInput = Readonly<{
  projectContext: unknown;
  principal: unknown;
  draft?: unknown;
  payload?: unknown;
  message?: unknown;
  mapChangeSetId?: unknown;
}>;

export type ChangeSetDraftAuthorizationPort = Readonly<{
  authorize(value: unknown): Promise<unknown>;
}>;

export type CurrentMapVersionReadInput = Readonly<{
  projectContext: ProjectContext;
  repositoryId: string;
  mapKind: typeof MAP_CHANGE_SET_DRAFT_MAP_KIND;
}>;

export interface CurrentMapVersionReadPort {
  readCurrent(input: CurrentMapVersionReadInput): Promise<unknown>;
}

export type ChangeSetDraftIngressDependencies = Readonly<{
  projectScopeAuthorization: ChangeSetDraftAuthorizationPort;
  currentMapVersion: CurrentMapVersionReadPort;
  draftRepository: MapChangeSetDraftRepositoryPort;
}>;

export type NormalizedChangeSetDraftIngressInput = Readonly<{
  projectContext: ProjectContext;
  principal: unknown;
  draft: MapChangeSetDraft;
  mapChangeSetId: string;
  message?: ParsedDraftMessage;
}>;

export type ParsedDraftMessage = Readonly<{
  envelope: VersionedEnvelope<unknown>;
  projectId: ProjectId;
  repositoryId: string;
  taskId?: string;
  baseMapVersionId?: string;
}>;

const INGRESS_INPUT_FIELDS = [
  "projectContext",
  "principal",
  "draft",
  "payload",
  "message",
  "mapChangeSetId",
] as const;

const MESSAGE_FIELDS = ["sessionId", "kind", "envelope", "scope"] as const;
const SCOPE_FIELDS = ["projectId", "repositoryId", "operationKey", "record"] as const;
const SCOPE_RECORD_FIELDS = [
  "projectId",
  "repositoryId",
  "taskId",
  "baseMapVersionId",
] as const;
const ENVELOPE_FIELDS = [
  "schemaVersion",
  "operationId",
  "payloadDigest",
  "restoreGeneration",
  "payload",
  "projectId",
  "taskId",
  "executionId",
  "runnerId",
  "commandId",
  "resultId",
  "eventId",
  "artifactId",
] as const;

const DRAFT_FIELDS = [
  "schemaVersion",
  "projectId",
  "repositoryId",
  "taskId",
  "baseMapVersionId",
  "mapKind",
  "applyStatus",
  "analyzerId",
  "analyzerInterfaceVersion",
  "analyzerVersion",
  "analysisMode",
  "baseCommitSha",
  "targetCommitSha",
  "gitTreeSha",
  "analysisScope",
  "nodes",
  "edges",
  "evidence",
  "unsupportedFormats",
  "unconfirmedItems",
] as const;

function fail(
  code: ChangeSetDraftIngressErrorCode,
  field?: ChangeSetDraftIngressField,
): never {
  throw new ChangeSetDraftIngressError(code, field);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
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

function hasOwnDataProperty(
  value: Record<string, unknown>,
  field: string,
): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

function readDataProperty(
  value: Record<string, unknown>,
  field: string,
): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function assertKnownFields(
  value: Record<string, unknown>,
  fields: readonly string[],
  code: ChangeSetDraftIngressErrorCode,
): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return fail(code);
  }
  for (const key of keys) {
    if (typeof key !== "string" || !fields.includes(key)) return fail(code);
    if (!hasOwnDataProperty(value, key)) return fail(code);
  }
}

function requiredField(
  value: Record<string, unknown>,
  field: string,
  code: ChangeSetDraftIngressErrorCode,
): unknown {
  if (!hasOwnDataProperty(value, field)) return fail(code);
  return readDataProperty(value, field);
}

function optionalField(
  value: Record<string, unknown>,
  field: string,
): unknown {
  return hasOwnDataProperty(value, field)
    ? readDataProperty(value, field)
    : undefined;
}

function parseOpaqueText(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f\s]/u.test(value)
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  }
  return value;
}

function parseProjectIdValue(value: unknown): ProjectId {
  try {
    return parseProjectId(value);
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "projectContext");
  }
}

function parseTaskIdValue(value: unknown): TaskId {
  try {
    return parseTaskId(value);
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
}

function parseSha(value: unknown): string {
  const parsed = parseOpaqueText(value);
  if (!/^[0-9a-f]{40,64}$/iu.test(parsed)) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  return parsed.toLowerCase();
}

function parseCount(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  return value;
}

function parsePath(value: unknown): string {
  try {
    const normalized = normalizeRepositoryRelativePath(value);
    if (normalized === ".") {
      return fail(CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE, "draft");
    }
    return normalized;
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE, "draft");
  }
}

function parseOperation(
  value: unknown,
): "ADD" | "MODIFY" | "DELETE" | "RENAME" {
  if (
    value === "ADD" ||
    value === "MODIFY" ||
    value === "DELETE" ||
    value === "RENAME"
  ) {
    return value;
  }
  return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
}

function parseEntryKind(
  value: unknown,
): "DIRECTORY" | "FILE" | "SYMLINK" | "SUBMODULE" {
  if (
    value === "DIRECTORY" ||
    value === "FILE" ||
    value === "SYMLINK" ||
    value === "SUBMODULE"
  ) {
    return value;
  }
  return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
}

function parseAnalysisScope(value: unknown): MapChangeSetDraft["analysisScope"] {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  assertKnownFields(
    value,
    ["mode", "kind", "paths"],
    CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE,
  );
  const mode = requiredField(value, "mode", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const kind = requiredField(value, "kind", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (mode !== "INITIAL" && mode !== "INCREMENTAL") {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  if (kind !== "REPOSITORY" && kind !== "CHANGED_PATHS") {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  const paths = requiredField(value, "paths", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (!Array.isArray(paths)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  return Object.freeze({
    mode,
    kind,
    paths: Object.freeze(paths.map((path) => parsePath(path))),
  });
}

function parseNode(value: unknown): MapChangeSetDraftNode {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  assertKnownFields(
    value,
    [
      "mapKind",
      "nodeKind",
      "status",
      "identityKey",
      "path",
      "operation",
      "entryKind",
      "mode",
      "objectId",
      "previousPath",
    ],
    CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE,
  );
  const mapKind = requiredField(value, "mapKind", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const nodeKind = requiredField(value, "nodeKind", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const status = requiredField(value, "status", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (mapKind !== MAP_CHANGE_SET_DRAFT_MAP_KIND || nodeKind !== "DIRECTORY" && nodeKind !== "FILE" || status !== "PROPOSED") {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  const path = parsePath(requiredField(value, "path", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE));
  const identityKey = parseOpaqueText(requiredField(value, "identityKey", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE));
  if (identityKey !== `${nodeKind.toLowerCase()}:${path}`) {
    return fail(CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE, "draft");
  }
  const entryKind = parseEntryKind(requiredField(value, "entryKind", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE));
  if ((nodeKind === "DIRECTORY" && entryKind !== "DIRECTORY") || (nodeKind === "FILE" && entryKind === "DIRECTORY")) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  const mode = parseOpaqueText(requiredField(value, "mode", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE));
  if (!/^[0-7]{6}$/u.test(mode)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  const previousPathValue = optionalField(value, "previousPath");
  return Object.freeze({
    mapKind,
    nodeKind,
    status,
    identityKey,
    path,
    operation: parseOperation(requiredField(value, "operation", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    entryKind,
    mode,
    objectId: parseSha(requiredField(value, "objectId", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    ...(previousPathValue === undefined ? {} : { previousPath: parsePath(previousPathValue) }),
  });
}

function parseIdentityKey(value: unknown): string {
  const identityKey = parseOpaqueText(value);
  const separator = identityKey.indexOf(":");
  if (separator <= 0) return fail(CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE, "draft");
  const kind = identityKey.slice(0, separator);
  if (kind !== "directory" && kind !== "file") {
    return fail(CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE, "draft");
  }
  const path = parsePath(identityKey.slice(separator + 1));
  if (identityKey !== `${kind}:${path}`) {
    return fail(CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE, "draft");
  }
  return identityKey;
}

function parseEdge(value: unknown): MapChangeSetDraftEdge {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  assertKnownFields(
    value,
    ["sourceIdentityKey", "targetIdentityKey", "relationKind", "operation", "status"],
    CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE,
  );
  const relationKind = requiredField(value, "relationKind", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const status = requiredField(value, "status", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (relationKind !== "CONTAINS" || status !== MAP_CHANGE_SET_DRAFT_APPLY_STATUS) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  return Object.freeze({
    sourceIdentityKey: parseIdentityKey(requiredField(value, "sourceIdentityKey", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    targetIdentityKey: parseIdentityKey(requiredField(value, "targetIdentityKey", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    relationKind,
    operation: parseOperation(requiredField(value, "operation", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    status,
  });
}

function parseEvidence(value: unknown): MapChangeSetDraftEvidence {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  assertKnownFields(
    value,
    ["evidenceKind", "sourceKind", "summary"],
    CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE,
  );
  const evidenceKind = requiredField(value, "evidenceKind", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const sourceKind = requiredField(value, "sourceKind", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (evidenceKind !== "ANALYZER_RESULT" || sourceKind !== "GENERIC_ANALYZER") {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  const summaryValue = requiredField(value, "summary", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (!isPlainRecord(summaryValue)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  assertKnownFields(
    summaryValue,
    [
      "analyzerId",
      "analyzerInterfaceVersion",
      "analyzerVersion",
      "analysisMode",
      "baseCommitSha",
      "targetCommitSha",
      "gitTreeSha",
      "analyzedPathCount",
      "changeCount",
      "unsupportedFormatCount",
      "unconfirmedItemCount",
    ],
    CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE,
  );
  const analysisMode = requiredField(summaryValue, "analysisMode", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (analysisMode !== "INITIAL" && analysisMode !== "INCREMENTAL") {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  return Object.freeze({
    evidenceKind,
    sourceKind,
    summary: Object.freeze({
      analyzerId: parseOpaqueText(requiredField(summaryValue, "analyzerId", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
      analyzerInterfaceVersion: parseCount(requiredField(summaryValue, "analyzerInterfaceVersion", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
      analyzerVersion: parseOpaqueText(requiredField(summaryValue, "analyzerVersion", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
      analysisMode,
      baseCommitSha: parseSha(requiredField(summaryValue, "baseCommitSha", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
      targetCommitSha: parseSha(requiredField(summaryValue, "targetCommitSha", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
      gitTreeSha: parseSha(requiredField(summaryValue, "gitTreeSha", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
      analyzedPathCount: parseCount(requiredField(summaryValue, "analyzedPathCount", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
      changeCount: parseCount(requiredField(summaryValue, "changeCount", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
      unsupportedFormatCount: parseCount(requiredField(summaryValue, "unsupportedFormatCount", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
      unconfirmedItemCount: parseCount(requiredField(summaryValue, "unconfirmedItemCount", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    }),
  });
}

function parseUnsupportedFormat(value: unknown): MapChangeSetDraftUnsupportedFormat {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  assertKnownFields(value, ["path", "format"], CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE);
  const format = requiredField(value, "format", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (format !== "BINARY" && format !== "SYMLINK" && format !== "SUBMODULE") {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  return Object.freeze({
    path: parsePath(requiredField(value, "path", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    format,
  });
}

function parseUnconfirmedItem(value: unknown): MapChangeSetDraftUnconfirmedItem {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  assertKnownFields(value, ["path", "reason"], CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE);
  const reason = requiredField(value, "reason", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (reason !== "UNREADABLE_FILE") return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  return Object.freeze({
    path: parsePath(requiredField(value, "path", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    reason,
  });
}

/** Parse only the Draft allowlist; source bodies and raw analyzer fields are rejected. */
export function parseMapChangeSetDraftPayload(value: unknown): MapChangeSetDraft {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  assertKnownFields(value, DRAFT_FIELDS, CHANGE_SET_DRAFT_INGRESS_ALLOWLIST_VIOLATION_CODE);
  const schemaVersion = requiredField(value, "schemaVersion", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (schemaVersion !== MAP_CHANGE_SET_DRAFT_SCHEMA_VERSION) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  const projectId = parseProjectIdValue(requiredField(value, "projectId", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE));
  const repositoryId = parseOpaqueText(requiredField(value, "repositoryId", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE));
  const taskIdValue = optionalField(value, "taskId");
  const baseMapVersionIdValue = optionalField(value, "baseMapVersionId");
  const taskId = taskIdValue === undefined ? undefined : parseTaskIdValue(taskIdValue);
  const baseMapVersionId = baseMapVersionIdValue === undefined ? undefined : parseOpaqueText(baseMapVersionIdValue);
  const mapKind = requiredField(value, "mapKind", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const applyStatus = requiredField(value, "applyStatus", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (mapKind !== MAP_CHANGE_SET_DRAFT_MAP_KIND || applyStatus !== MAP_CHANGE_SET_DRAFT_APPLY_STATUS) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  const analysisMode = requiredField(value, "analysisMode", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (analysisMode !== "INITIAL" && analysisMode !== "INCREMENTAL") return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  const analysisScope = parseAnalysisScope(requiredField(value, "analysisScope", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE));
  if (analysisScope.mode !== analysisMode) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  const nodesValue = requiredField(value, "nodes", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const edgesValue = requiredField(value, "edges", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const evidenceValue = requiredField(value, "evidence", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const unsupportedValue = requiredField(value, "unsupportedFormats", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const unconfirmedValue = requiredField(value, "unconfirmedItems", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  if (!Array.isArray(nodesValue) || !Array.isArray(edgesValue) || !Array.isArray(evidenceValue) || !Array.isArray(unsupportedValue) || !Array.isArray(unconfirmedValue)) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  return Object.freeze({
    schemaVersion,
    projectId,
    repositoryId,
    ...(taskId === undefined ? {} : { taskId }),
    ...(baseMapVersionId === undefined ? {} : { baseMapVersionId }),
    mapKind,
    applyStatus,
    analyzerId: parseOpaqueText(requiredField(value, "analyzerId", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    analyzerInterfaceVersion: parseCount(requiredField(value, "analyzerInterfaceVersion", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    analyzerVersion: parseOpaqueText(requiredField(value, "analyzerVersion", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    analysisMode,
    baseCommitSha: parseSha(requiredField(value, "baseCommitSha", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    targetCommitSha: parseSha(requiredField(value, "targetCommitSha", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    gitTreeSha: parseSha(requiredField(value, "gitTreeSha", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE)),
    analysisScope,
    nodes: Object.freeze(nodesValue.map((node) => parseNode(node))),
    edges: Object.freeze(edgesValue.map((edge) => parseEdge(edge))),
    evidence: Object.freeze(evidenceValue.map((evidence) => parseEvidence(evidence))),
    unsupportedFormats: Object.freeze(unsupportedValue.map((item) => parseUnsupportedFormat(item))),
    unconfirmedItems: Object.freeze(unconfirmedValue.map((item) => parseUnconfirmedItem(item))),
  });
}

export const validateMapChangeSetDraftPayload = parseMapChangeSetDraftPayload;
export const normalizeMapChangeSetDraftPayload = parseMapChangeSetDraftPayload;

function parseSafeSessionId(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 256 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f\s]/u.test(value)
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  return value;
}

function parseScopeRecord(value: unknown): {
  projectId: ProjectId;
  repositoryId?: string;
  taskId?: string;
  baseMapVersionId?: string;
} {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "scope");
  assertKnownFields(value, SCOPE_RECORD_FIELDS, CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE);
  const projectId = parseProjectIdValue(requiredField(value, "projectId", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE));
  const repositoryIdValue = optionalField(value, "repositoryId");
  const taskIdValue = optionalField(value, "taskId");
  const baseMapVersionIdValue = optionalField(value, "baseMapVersionId");
  return {
    projectId,
    ...(repositoryIdValue === undefined ? {} : { repositoryId: parseOpaqueText(repositoryIdValue) }),
    ...(taskIdValue === undefined ? {} : { taskId: parseTaskIdValue(taskIdValue) }),
    ...(baseMapVersionIdValue === undefined ? {} : { baseMapVersionId: parseOpaqueText(baseMapVersionIdValue) }),
  };
}

function parseResultMessage(value: unknown): ParsedDraftMessage {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  assertKnownFields(value, MESSAGE_FIELDS, CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE);
  parseSafeSessionId(requiredField(value, "sessionId", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE));
  if (requiredField(value, "kind", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE) !== "result") {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  const envelopeValue = requiredField(value, "envelope", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE);
  if (!isPlainRecord(envelopeValue)) return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  assertKnownFields(envelopeValue, ENVELOPE_FIELDS, CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE);
  let envelope: VersionedEnvelope<unknown>;
  try {
    envelope = validateEnvelope(envelopeValue);
    parseResultId(envelope.resultId);
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  const scopeValue = requiredField(value, "scope", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE);
  if (!isPlainRecord(scopeValue)) return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "scope");
  assertKnownFields(scopeValue, SCOPE_FIELDS, CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE);
  const projectId = parseProjectIdValue(requiredField(scopeValue, "projectId", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE));
  const repositoryId = parseOpaqueText(requiredField(scopeValue, "repositoryId", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE));
  if (requiredField(scopeValue, "operationKey", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE) !== CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "scope");
  }
  const record = parseScopeRecord(requiredField(scopeValue, "record", CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE));
  if (record.projectId !== projectId || (record.repositoryId !== undefined && record.repositoryId !== repositoryId)) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "scope");
  }
  if (envelope.projectId !== undefined && envelope.projectId !== projectId) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  if (envelope.taskId !== undefined && record.taskId !== undefined && envelope.taskId !== record.taskId) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  return Object.freeze({
    envelope,
    projectId,
    repositoryId,
    ...(record.taskId === undefined ? {} : { taskId: record.taskId }),
    ...(record.baseMapVersionId === undefined ? {} : { baseMapVersionId: record.baseMapVersionId }),
  });
}

function parseIngressInput(value: unknown): {
  projectContext: ProjectContext;
  principal: unknown;
  payload: unknown;
  message?: ParsedDraftMessage;
  mapChangeSetId: string;
} {
  if (!isPlainRecord(value)) return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  assertKnownFields(value, INGRESS_INPUT_FIELDS, CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  let projectContext: ProjectContext;
  try {
    projectContext = requireProjectContext(requiredField(value, "projectContext", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE));
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE, "projectContext");
  }
  const principal = requiredField(value, "principal", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE);
  const hasDraft = hasOwnDataProperty(value, "draft");
  const hasPayload = hasOwnDataProperty(value, "payload");
  const hasMessage = hasOwnDataProperty(value, "message");
  if ((hasDraft ? 1 : 0) + (hasPayload ? 1 : 0) + (hasMessage ? 1 : 0) !== 1) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  const message = hasMessage
    ? parseResultMessage(requiredField(value, "message", CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE))
    : undefined;
  const payload = hasMessage
    ? message?.envelope.payload
    : hasDraft
      ? readDataProperty(value, "draft")
      : readDataProperty(value, "payload");
  let mapChangeSetId: string;
  const providedId = optionalField(value, "mapChangeSetId");
  if (providedId === undefined) {
    try {
      mapChangeSetId = randomUUID();
    } catch {
      return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "mapChangeSetId");
    }
  } else {
    mapChangeSetId = parseOpaqueText(providedId);
  }
  return { projectContext, principal, payload, ...(message === undefined ? {} : { message }), mapChangeSetId };
}

/** Normalize and validate the received Draft before authorization or persistence. */
export function normalizeChangeSetDraftIngressInput(
  value: unknown,
): NormalizedChangeSetDraftIngressInput {
  const input = parseIngressInput(value);
  const draft = parseMapChangeSetDraftPayload(input.payload);
  const projectId = projectScopeWhere(input.projectContext).projectId;
  if (draft.projectId !== projectId) return fail(CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE, "draft");
  if (input.message !== undefined) {
    if (input.message.projectId !== draft.projectId || input.message.repositoryId !== draft.repositoryId) {
      return fail(CHANGE_SET_DRAFT_INGRESS_PROJECT_SCOPE_DENIED_CODE, "scope");
    }
    if (input.message.taskId !== undefined && input.message.taskId !== draft.taskId) {
      return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "message");
    }
    if (input.message.baseMapVersionId !== undefined && input.message.baseMapVersionId !== draft.baseMapVersionId) {
      return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "message");
    }
  }
  return Object.freeze({
    projectContext: input.projectContext,
    principal: input.principal,
    draft,
    mapChangeSetId: input.mapChangeSetId,
    ...(input.message === undefined ? {} : { message: input.message }),
  });
}

export const validateChangeSetDraftIngressInput = normalizeChangeSetDraftIngressInput;
export const parseChangeSetDraftIngressInput = normalizeChangeSetDraftIngressInput;

function isAllowedAuthorization(value: unknown, projectId: ProjectId): boolean {
  if (
    !isPlainRecord(value) ||
    readDataProperty(value, "outcome") !==
      CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_ALLOWED_OUTCOME
  ) return false;
  const recordProjectId = optionalField(value, "recordProjectId");
  if (recordProjectId !== undefined) {
    try {
      if (parseProjectId(recordProjectId) !== projectId) return false;
    } catch {
      return false;
    }
  }
  const operationKey = optionalField(value, "operationKey");
  if (operationKey !== undefined && operationKey !== CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY) return false;
  const projectContext = optionalField(value, "projectContext");
  if (projectContext !== undefined) {
    try {
      if (projectScopeWhere(projectContext).projectId !== projectId) return false;
    } catch {
      return false;
    }
  }
  const restoreGeneration = optionalField(value, "restoreGeneration");
  if (restoreGeneration !== undefined) {
    try {
      parseRestoreGeneration(restoreGeneration);
    } catch {
      return false;
    }
  }
  return true;
}

async function assertMessageDigest(message: ParsedDraftMessage): Promise<void> {
  let digest: unknown;
  try {
    digest = await computePayloadDigest(message.envelope.payload);
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
  if (digest !== message.envelope.payloadDigest) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MESSAGE_INVALID_CODE, "message");
  }
}

function validateCurrentMapVersion(
  context: ProjectContext,
  draft: MapChangeSetDraft,
  value: unknown,
): MapVersionInput {
  let current: MapVersionInput;
  try {
    current = validateMapVersion(context, value);
  } catch {
    return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE, "mapVersion");
  }
  if (
    current.status !== "CURRENT" ||
    current.mapVersionId !== draft.baseMapVersionId ||
    current.repositoryId !== draft.repositoryId ||
    current.mapKind !== draft.mapKind ||
    current.baseCommitSha !== draft.baseCommitSha
  ) {
    return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE, "mapVersion");
  }
  return current;
}

function buildMapChangeSet(
  context: ProjectContext,
  draft: MapChangeSetDraft,
  mapChangeSetId: string,
  currentMapVersion: MapVersionInput,
): MapChangeSetInput {
  if (draft.taskId === undefined || draft.baseMapVersionId === undefined) {
    return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
  }
  try {
    return validateMapChangeSet(context, {
      mapChangeSetId,
      projectId: draft.projectId,
      baseMapVersionId: draft.baseMapVersionId,
      taskId: draft.taskId,
      proposal: draft,
      applyStatus: draft.applyStatus,
      baseMapVersion: currentMapVersion,
      currentMapVersion,
      task: { projectId: draft.projectId, taskId: draft.taskId },
    });
  } catch (error: unknown) {
    if (error instanceof MapConstraintError && error.code === MAP_VERSION_CONFLICT_CODE) {
      return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE, "mapVersion");
    }
    if (error instanceof MapConstraintError && error.code === MAP_CONSTRAINT_ERROR_CODE) {
      return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE, "mapVersion");
    }
    throw error;
  }
}

function assertDependencies(
  value: ChangeSetDraftIngressDependencies,
): ChangeSetDraftIngressDependencies {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("Change Set Draft ingress dependencies are invalid.");
  }
  try {
    if (
      typeof Reflect.get(value, "projectScopeAuthorization") !== "object" ||
      Reflect.get(value, "projectScopeAuthorization") === null ||
      typeof Reflect.get(Reflect.get(value, "projectScopeAuthorization"), "authorize") !== "function" ||
      typeof Reflect.get(value, "currentMapVersion") !== "object" ||
      Reflect.get(value, "currentMapVersion") === null ||
      typeof Reflect.get(Reflect.get(value, "currentMapVersion"), "readCurrent") !== "function" ||
      typeof Reflect.get(value, "draftRepository") !== "object" ||
      Reflect.get(value, "draftRepository") === null ||
      typeof Reflect.get(Reflect.get(value, "draftRepository"), "create") !== "function"
    ) {
      throw new TypeError("Change Set Draft ingress dependencies are invalid.");
    }
  } catch {
    throw new TypeError("Change Set Draft ingress dependencies are invalid.");
  }
  return value;
}

/** Server-side Project/Repository/MapVersion validation and Draft save boundary. */
export class ChangeSetDraftIngress {
  private readonly dependencies: ChangeSetDraftIngressDependencies;

  constructor(dependencies: ChangeSetDraftIngressDependencies) {
    this.dependencies = assertDependencies(dependencies);
  }

  async ingest(value: unknown): Promise<MapChangeSetDraftRecord> {
    const normalized = normalizeChangeSetDraftIngressInput(value);
    if (normalized.message !== undefined) await assertMessageDigest(normalized.message);
    const projectId = projectScopeWhere(normalized.projectContext).projectId;
    if (normalized.draft.taskId === undefined || normalized.draft.baseMapVersionId === undefined) {
      return fail(CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE, "draft");
    }

    let authorization: unknown;
    try {
      authorization = await this.dependencies.projectScopeAuthorization.authorize({
        principal: normalized.principal,
        projectId,
        repositoryId: normalized.draft.repositoryId,
        operationKey: CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY,
        record: {
          projectId,
          repositoryId: normalized.draft.repositoryId,
          taskId: normalized.draft.taskId,
          baseMapVersionId: normalized.draft.baseMapVersionId,
        },
      });
    } catch {
      return fail(CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE, "authorization");
    }
    if (!isAllowedAuthorization(authorization, projectId)) {
      return fail(CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE, "authorization");
    }

    let currentValue: unknown;
    try {
      currentValue = await this.dependencies.currentMapVersion.readCurrent({
        projectContext: normalized.projectContext,
        repositoryId: normalized.draft.repositoryId,
        mapKind: normalized.draft.mapKind,
      });
    } catch {
      return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE, "mapVersion");
    }
    if (currentValue === null || currentValue === undefined) {
      return fail(CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE, "mapVersion");
    }
    const currentMapVersion = validateCurrentMapVersion(
      normalized.projectContext,
      normalized.draft,
      currentValue,
    );
    const mapChangeSet = buildMapChangeSet(
      normalized.projectContext,
      normalized.draft,
      normalized.mapChangeSetId,
      currentMapVersion,
    );
    try {
      return await this.dependencies.draftRepository.create({
        projectContext: normalized.projectContext,
        mapChangeSet,
      });
    } catch (error: unknown) {
      if (
        error instanceof MapChangeSetDraftRepositoryError &&
        error.code === MAP_CHANGE_SET_DRAFT_REPOSITORY_TASK_REPOSITORY_CONFLICT_CODE
      ) {
        return fail(
          CHANGE_SET_DRAFT_INGRESS_TASK_REPOSITORY_CONFLICT_CODE,
          "taskRepository",
        );
      }
      if (error instanceof MapConstraintError && error.code === MAP_VERSION_CONFLICT_CODE) {
        return fail(
          CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE,
          "mapVersion",
        );
      }
      if (error instanceof ChangeSetDraftIngressError) throw error;
      return fail(CHANGE_SET_DRAFT_INGRESS_STORE_UNAVAILABLE_CODE);
    }
  }

  async receive(value: unknown): Promise<MapChangeSetDraftRecord> {
    return this.ingest(value);
  }

  async submit(value: unknown): Promise<MapChangeSetDraftRecord> {
    return this.ingest(value);
  }

  async save(value: unknown): Promise<MapChangeSetDraftRecord> {
    return this.ingest(value);
  }
}

export function createChangeSetDraftIngress(
  dependencies: ChangeSetDraftIngressDependencies,
): ChangeSetDraftIngress {
  return new ChangeSetDraftIngress(dependencies);
}

export { ChangeSetDraftIngress as ChangeSetDraftIngestor };
export const createChangeSetDraftIngestor = createChangeSetDraftIngress;
