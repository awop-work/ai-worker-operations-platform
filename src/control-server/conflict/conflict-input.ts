import {
  parseProjectId,
  parseTaskId,
  type ProjectId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import {
  MAP_KINDS,
  type MapKind,
} from "@/src/control-server/persistence/map-constraints.js";

export const CONFLICT_INPUT_SCHEMA_VERSION = 1 as const;
export const CONFLICT_INPUT_HASH_PREFIX = "sha256:" as const;

export const CONFLICT_INPUT_MISSING_FIELD_CODE = "MISSING_FIELD" as const;
export const CONFLICT_INPUT_INVALID_FIELD_CODE = "INVALID_FIELD" as const;
export const CONFLICT_INPUT_PROJECT_SCOPE_CODE =
  "PROJECT_SCOPE_VIOLATION" as const;
export const CONFLICT_INPUT_HASH_UNAVAILABLE_CODE =
  "HASH_UNAVAILABLE" as const;
export const CONFLICT_INPUT_REFERENCE_INTEGRITY_CODE =
  "REFERENCE_INTEGRITY_VIOLATION" as const;

export type ConflictInputErrorCode =
  | typeof CONFLICT_INPUT_MISSING_FIELD_CODE
  | typeof CONFLICT_INPUT_INVALID_FIELD_CODE
  | typeof CONFLICT_INPUT_PROJECT_SCOPE_CODE
  | typeof CONFLICT_INPUT_HASH_UNAVAILABLE_CODE
  | typeof CONFLICT_INPUT_REFERENCE_INTEGRITY_CODE;

export type ConflictInputField =
  | "schemaVersion"
  | "projectId"
  | "repositories"
  | "repositoryId"
  | "baseCommitSha"
  | "taskContractVersion"
  | "taskId"
  | "contractVersionId"
  | "versionNumber"
  | "taskImpacts"
  | "taskImpactId"
  | "mapNodeId"
  | "mapKind"
  | "nodeKind"
  | "identityKey"
  | "accessMode"
  | "operation"
  | "beforeState"
  | "afterState"
  | "mapVersions"
  | "mapVersionId"
  | "analysisScopes"
  | "mode"
  | "kind"
  | "paths"
  | "evidenceRefs"
  | "evidenceId"
  | "revision"
  | "relatedTasks"
  | "dependencies"
  | "dependencyTaskId"
  | "queue"
  | "claims"
  | "claimId"
  | "reservations"
  | "reservationId"
  | "sourceDigest";

const ERROR_MESSAGES: Readonly<Record<ConflictInputErrorCode, string>> = {
  [CONFLICT_INPUT_MISSING_FIELD_CODE]: "Conflict input field is missing.",
  [CONFLICT_INPUT_INVALID_FIELD_CODE]: "Conflict input field is invalid.",
  [CONFLICT_INPUT_PROJECT_SCOPE_CODE]: "Conflict input project scope is invalid.",
  [CONFLICT_INPUT_HASH_UNAVAILABLE_CODE]: "Conflict input hash is unavailable.",
  [CONFLICT_INPUT_REFERENCE_INTEGRITY_CODE]:
    "Conflict input references are inconsistent.",
};

/** Validation errors never include untrusted IDs, paths, or state values. */
export class ConflictInputValidationError extends Error {
  constructor(
    readonly code: ConflictInputErrorCode,
    readonly field?: ConflictInputField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ConflictInputValidationError";
  }
}

export type ConflictRepositoryVersion = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  baseCommitSha: string;
  revision?: number;
}>;

export type ConflictTaskContractVersion = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  contractVersionId: string;
  versionNumber: number;
}>;

export type ConflictTaskImpact = Readonly<{
  projectId: ProjectId;
  taskImpactId: string;
  taskId: TaskId;
  repositoryId: string;
  mapNodeId: string;
  /** Canonical MapNode fields are present on DB-backed Snapshot inputs. */
  mapKind?: MapKind;
  nodeKind?: string;
  identityKey?: string;
  accessMode: "READ" | "WRITE";
  operation: string;
  beforeState: JsonValue;
  afterState: JsonValue;
}>;

export type ConflictMapVersion = Readonly<{
  projectId: ProjectId;
  mapVersionId: string;
  repositoryId: string;
  versionNumber: number;
  sourceDigest?: string;
}>;

export type ConflictAnalysisScope = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  mode: "INITIAL" | "INCREMENTAL";
  kind: "REPOSITORY" | "CHANGED_PATHS";
  paths: readonly string[];
}>;

export type ConflictEvidenceReference = Readonly<{
  projectId: ProjectId;
  evidenceId: string;
  revision?: number;
}>;

export type ConflictRelatedTask = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  contractVersionId: string;
  versionNumber: number;
  revision: number;
}>;

export type ConflictTaskDependency = Readonly<{
  projectId: ProjectId;
  taskId: TaskId;
  dependencyTaskId: TaskId;
  revision: number;
}>;

export type ConflictQueueRevision = Readonly<{
  projectId: ProjectId;
  revision: number;
}>;

export type ConflictClaimRevision = Readonly<{
  projectId: ProjectId;
  claimId: string;
  taskId: TaskId;
  revision: number;
}>;

export type ConflictReservationRevision = Readonly<{
  projectId: ProjectId;
  reservationId: string;
  taskId: TaskId;
  revision: number;
}>;

export type JsonPrimitive = null | boolean | number | string;
export type JsonValue =
  | JsonPrimitive
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

/**
 * The complete, already-versioned input used by a Conflict Decision.
 * Every nested reference repeats projectId so a later persistence reader can
 * validate the composite project boundary without relying on ambient state.
 */
export type ConflictInput = Readonly<{
  schemaVersion: typeof CONFLICT_INPUT_SCHEMA_VERSION;
  projectId: ProjectId;
  repositories: readonly ConflictRepositoryVersion[];
  taskContractVersion: ConflictTaskContractVersion;
  taskImpacts: readonly ConflictTaskImpact[];
  mapVersions: readonly ConflictMapVersion[];
  analysisScopes: readonly ConflictAnalysisScope[];
  evidenceRefs: readonly ConflictEvidenceReference[];
  relatedTasks: readonly ConflictRelatedTask[];
  dependencies: readonly ConflictTaskDependency[];
  queue: ConflictQueueRevision;
  claims: readonly ConflictClaimRevision[];
  reservations: readonly ConflictReservationRevision[];
}>;

export type ConflictInputHash = string & { readonly __conflictInputHash: unique symbol };
export type ConflictDecisionId = string & {
  readonly __conflictDecisionId: unique symbol;
};

export type ConflictDecisionIdentity = Readonly<{
  conflictDecisionId: ConflictDecisionId;
  inputHash: ConflictInputHash;
}>;

type InputRecord = Record<string, unknown>;

function fail(
  code: ConflictInputErrorCode = CONFLICT_INPUT_INVALID_FIELD_CODE,
  field?: ConflictInputField,
): never {
  throw new ConflictInputValidationError(code, field);
}

function isRecord(value: unknown): value is InputRecord {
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

function hasOwn(record: InputRecord, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, field);
}

function requireRecord(value: unknown, field?: ConflictInputField): InputRecord {
  return isRecord(value) ? value : fail(INVALID_FIELD_CODE, field);
}

const INVALID_FIELD_CODE = CONFLICT_INPUT_INVALID_FIELD_CODE;

function requireField(
  record: InputRecord,
  field: ConflictInputField,
): unknown {
  if (!hasOwn(record, field)) {
    return fail(CONFLICT_INPUT_MISSING_FIELD_CODE, field);
  }
  return record[field];
}

function assertKnownFields(
  record: InputRecord,
  fields: readonly ConflictInputField[],
): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(record);
  } catch {
    return fail();
  }

  for (const key of keys) {
    if (typeof key !== "string" || !fields.includes(key as ConflictInputField)) {
      return fail();
    }
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(record, key);
    } catch {
      return fail();
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail();
    }
  }
}

function parseOpaque(value: unknown, field: ConflictInputField): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(INVALID_FIELD_CODE, field);
  }
  return value;
}

function parsePositiveCollection<T>(
  value: unknown,
  field: ConflictInputField,
  parseItem: (item: unknown) => T,
): readonly T[] {
  if (!Array.isArray(value) || value.length === 0) {
    return fail(INVALID_FIELD_CODE, field);
  }
  const result = parseArrayItems(value, field, parseItem);
  assertUniqueCanonicalItems(result, field);
  return Object.freeze(result);
}

function parseCollection<T>(
  value: unknown,
  field: ConflictInputField,
  parseItem: (item: unknown) => T,
): readonly T[] {
  if (!Array.isArray(value)) {
    return fail(INVALID_FIELD_CODE, field);
  }
  const result = parseArrayItems(value, field, parseItem);
  assertUniqueCanonicalItems(result, field);
  return Object.freeze(result);
}

function parseArrayItems<T>(
  value: readonly unknown[],
  field: ConflictInputField,
  parseItem: (item: unknown) => T,
): T[] {
  const result: T[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (!hasOwn(value as unknown as InputRecord, String(index))) {
      return fail(INVALID_FIELD_CODE, field);
    }
    result.push(parseItem(value[index]));
  }
  return result;
}

function parseInteger(value: unknown, field: ConflictInputField): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) {
    return fail(INVALID_FIELD_CODE, field);
  }
  return value as number;
}

function parseProject(value: unknown): ProjectId {
  try {
    return parseProjectId(value);
  } catch {
    return fail(INVALID_FIELD_CODE, "projectId");
  }
}

function parseScopedProject(
  value: unknown,
  projectId: ProjectId,
): ProjectId {
  const nestedProjectId = parseProject(value);
  if (nestedProjectId !== projectId) {
    return fail(CONFLICT_INPUT_PROJECT_SCOPE_CODE, "projectId");
  }
  return nestedProjectId;
}

function parseTask(value: unknown, field: ConflictInputField): TaskId {
  try {
    return parseTaskId(value);
  } catch {
    return fail(INVALID_FIELD_CODE, field);
  }
}

function parseMapKind(value: unknown): MapKind {
  const mapKind = MAP_KINDS.find((candidate) => candidate === value);
  return mapKind === undefined ? fail(INVALID_FIELD_CODE, "mapKind") : mapKind;
}

function parseStringList(value: unknown, field: ConflictInputField): readonly string[] {
  if (!Array.isArray(value)) {
    return fail(INVALID_FIELD_CODE, field);
  }
  const paths = parseArrayItems(value, field, (item) => parseOpaque(item, field));
  assertUniqueCanonicalItems(paths, field);
  return Object.freeze(paths);
}

function parseJsonValue(value: unknown, field: ConflictInputField): JsonValue {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fail(INVALID_FIELD_CODE, field);
  }
  if (Array.isArray(value)) {
    const parsed = parseArrayItems(value, field, (item) => parseJsonValue(item, field));
    return Object.freeze(parsed);
  }
  if (!isRecord(value)) {
    return fail(INVALID_FIELD_CODE, field);
  }
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return fail(INVALID_FIELD_CODE, field);
  }
  const entries: [string, JsonValue][] = [];
  for (const key of keys) {
    if (typeof key !== "string" || key.length === 0 || /[\u0000-\u001f\u007f]/u.test(key)) {
      return fail(INVALID_FIELD_CODE, field);
    }
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      return fail(INVALID_FIELD_CODE, field);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(INVALID_FIELD_CODE, field);
    }
    entries.push([key, parseJsonValue(descriptor.value, field)]);
  }
  entries.sort(([left], [right]) => left.localeCompare(right));
  return Object.freeze(Object.fromEntries(entries));
}

function parseRepository(
  value: unknown,
  projectId: ProjectId,
): ConflictRepositoryVersion {
  const record = requireRecord(value, "repositories");
  assertKnownFields(record, ["projectId", "repositoryId", "baseCommitSha", "revision"]);
  const parsed: ConflictRepositoryVersion = {
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    repositoryId: parseOpaque(requireField(record, "repositoryId"), "repositoryId"),
    baseCommitSha: parseOpaque(requireField(record, "baseCommitSha"), "baseCommitSha"),
    ...(hasOwn(record, "revision")
      ? { revision: parseInteger(record.revision, "revision") }
      : {}),
  };
  return Object.freeze(parsed);
}

function parseTaskContractVersion(
  value: unknown,
  projectId: ProjectId,
): ConflictTaskContractVersion {
  const record = requireRecord(value, "taskContractVersion");
  assertKnownFields(record, ["projectId", "taskId", "contractVersionId", "versionNumber"]);
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    taskId: parseTask(requireField(record, "taskId"), "taskId"),
    contractVersionId: parseOpaque(requireField(record, "contractVersionId"), "contractVersionId"),
    versionNumber: parseInteger(requireField(record, "versionNumber"), "versionNumber"),
  });
}

function parseTaskImpact(value: unknown, projectId: ProjectId): ConflictTaskImpact {
  const record = requireRecord(value, "taskImpacts");
  assertKnownFields(record, [
    "projectId", "taskImpactId", "taskId", "repositoryId", "mapNodeId",
    "mapKind", "nodeKind", "identityKey",
    "accessMode", "operation", "beforeState", "afterState",
  ]);
  const accessMode = requireField(record, "accessMode");
  if (accessMode !== "READ" && accessMode !== "WRITE") {
    return fail(INVALID_FIELD_CODE, "accessMode");
  }
  const canonicalTargetFields = ["mapKind", "nodeKind", "identityKey"] as const;
  const hasCanonicalTarget = canonicalTargetFields.some((field) => hasOwn(record, field));
  if (hasCanonicalTarget) {
    for (const field of canonicalTargetFields) {
      if (!hasOwn(record, field)) return fail(CONFLICT_INPUT_MISSING_FIELD_CODE, field);
    }
  }
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    taskImpactId: parseOpaque(requireField(record, "taskImpactId"), "taskImpactId"),
    taskId: parseTask(requireField(record, "taskId"), "taskId"),
    repositoryId: parseOpaque(requireField(record, "repositoryId"), "repositoryId"),
    mapNodeId: parseOpaque(requireField(record, "mapNodeId"), "mapNodeId"),
    ...(hasCanonicalTarget
      ? {
          mapKind: parseMapKind(requireField(record, "mapKind")),
          nodeKind: parseOpaque(requireField(record, "nodeKind"), "nodeKind"),
          identityKey: parseOpaque(requireField(record, "identityKey"), "identityKey"),
        }
      : {}),
    accessMode,
    operation: parseOpaque(requireField(record, "operation"), "operation"),
    beforeState: parseJsonValue(requireField(record, "beforeState"), "beforeState"),
    afterState: parseJsonValue(requireField(record, "afterState"), "afterState"),
  });
}

function parseMapVersion(value: unknown, projectId: ProjectId): ConflictMapVersion {
  const record = requireRecord(value, "mapVersions");
  assertKnownFields(record, ["projectId", "mapVersionId", "repositoryId", "versionNumber", "sourceDigest"]);
  const sourceDigest = hasOwn(record, "sourceDigest")
    ? parseOpaque(record.sourceDigest, "sourceDigest")
    : undefined;
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    mapVersionId: parseOpaque(requireField(record, "mapVersionId"), "mapVersionId"),
    repositoryId: parseOpaque(requireField(record, "repositoryId"), "repositoryId"),
    versionNumber: parseInteger(requireField(record, "versionNumber"), "versionNumber"),
    ...(sourceDigest === undefined ? {} : { sourceDigest }),
  });
}

function parseAnalysisScope(value: unknown, projectId: ProjectId): ConflictAnalysisScope {
  const record = requireRecord(value, "analysisScopes");
  assertKnownFields(record, ["projectId", "repositoryId", "mode", "kind", "paths"]);
  const mode = requireField(record, "mode");
  const kind = requireField(record, "kind");
  if (mode !== "INITIAL" && mode !== "INCREMENTAL") return fail(INVALID_FIELD_CODE, "mode");
  if (kind !== "REPOSITORY" && kind !== "CHANGED_PATHS") return fail(INVALID_FIELD_CODE, "kind");
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    repositoryId: parseOpaque(requireField(record, "repositoryId"), "repositoryId"),
    mode,
    kind,
    paths: parseStringList(requireField(record, "paths"), "paths"),
  });
}

function parseEvidence(value: unknown, projectId: ProjectId): ConflictEvidenceReference {
  const record = requireRecord(value, "evidenceRefs");
  assertKnownFields(record, ["projectId", "evidenceId", "revision"]);
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    evidenceId: parseOpaque(requireField(record, "evidenceId"), "evidenceId"),
    ...(hasOwn(record, "revision") ? { revision: parseInteger(record.revision, "revision") } : {}),
  });
}

function parseRelatedTask(value: unknown, projectId: ProjectId): ConflictRelatedTask {
  const record = requireRecord(value, "relatedTasks");
  assertKnownFields(record, ["projectId", "taskId", "contractVersionId", "versionNumber", "revision"]);
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    taskId: parseTask(requireField(record, "taskId"), "taskId"),
    contractVersionId: parseOpaque(requireField(record, "contractVersionId"), "contractVersionId"),
    versionNumber: parseInteger(requireField(record, "versionNumber"), "versionNumber"),
    revision: parseInteger(requireField(record, "revision"), "revision"),
  });
}

function parseDependency(value: unknown, projectId: ProjectId): ConflictTaskDependency {
  const record = requireRecord(value, "dependencies");
  assertKnownFields(record, ["projectId", "taskId", "dependencyTaskId", "revision"]);
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    taskId: parseTask(requireField(record, "taskId"), "taskId"),
    dependencyTaskId: parseTask(requireField(record, "dependencyTaskId"), "dependencyTaskId"),
    revision: parseInteger(requireField(record, "revision"), "revision"),
  });
}

function parseQueue(value: unknown, projectId: ProjectId): ConflictQueueRevision {
  const record = requireRecord(value, "queue");
  assertKnownFields(record, ["projectId", "revision"]);
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    revision: parseInteger(requireField(record, "revision"), "revision"),
  });
}

function parseClaim(value: unknown, projectId: ProjectId): ConflictClaimRevision {
  const record = requireRecord(value, "claims");
  assertKnownFields(record, ["projectId", "claimId", "taskId", "revision"]);
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    claimId: parseOpaque(requireField(record, "claimId"), "claimId"),
    taskId: parseTask(requireField(record, "taskId"), "taskId"),
    revision: parseInteger(requireField(record, "revision"), "revision"),
  });
}

function parseReservation(value: unknown, projectId: ProjectId): ConflictReservationRevision {
  const record = requireRecord(value, "reservations");
  assertKnownFields(record, ["projectId", "reservationId", "taskId", "revision"]);
  return Object.freeze({
    projectId: parseScopedProject(requireField(record, "projectId"), projectId),
    reservationId: parseOpaque(requireField(record, "reservationId"), "reservationId"),
    taskId: parseTask(requireField(record, "taskId"), "taskId"),
    revision: parseInteger(requireField(record, "revision"), "revision"),
  });
}

function canonicalizeValue(value: JsonValue, sortArrays = true): string {
  if (value === null) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return JSON.stringify(value);
  if (Array.isArray(value)) {
    const items = value.map((item) => canonicalizeValue(item, sortArrays));
    if (sortArrays) items.sort();
    return `[${items.join(",")}]`;
  }
  const entries = Object.entries(value)
    .map(([key, item]) => [
      key,
      canonicalizeValue(item, key !== "beforeState" && key !== "afterState"),
    ] as const)
    .sort(([left], [right]) => left.localeCompare(right));
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${item}`).join(",")}}`;
}

/**
 * Return a stable JSON representation with sorted object keys and collection
 * arrays. Before/after JSON state arrays retain their semantic order.
 */
export function canonicalizeConflictInput(value: ConflictInput): string {
  return canonicalizeValue(value as unknown as JsonValue);
}

function assertUniqueCanonicalItems<T>(items: readonly T[], field: ConflictInputField): void {
  const seen = new Set<string>();
  for (const item of items) {
    const canonical = canonicalizeValue(item as unknown as JsonValue);
    if (seen.has(canonical)) return fail(INVALID_FIELD_CODE, field);
    seen.add(canonical);
  }
}

function failReferenceIntegrity(field: ConflictInputField): never {
  return fail(CONFLICT_INPUT_REFERENCE_INTEGRITY_CODE, field);
}

/**
 * Validate relationships that are expressible by the ConflictInput contract.
 * Database-backed existence and lifecycle checks remain in the Snapshot gate.
 */
function assertConflictInputRelationships(input: ConflictInput): void {
  const repositoryIds = new Set(input.repositories.map((item) => item.repositoryId));
  const contextTaskIds = new Set([
    input.taskContractVersion.taskId,
    ...input.relatedTasks.map((item) => item.taskId),
  ]);
  const mapVersionRepositories = new Set<string>();

  for (const item of input.mapVersions) {
    if (!repositoryIds.has(item.repositoryId)) {
      return failReferenceIntegrity("repositoryId");
    }
    mapVersionRepositories.add(item.repositoryId);
  }

  for (const item of input.taskImpacts) {
    if (!repositoryIds.has(item.repositoryId)) {
      return failReferenceIntegrity("repositoryId");
    }
    if (!contextTaskIds.has(item.taskId)) {
      return failReferenceIntegrity("taskId");
    }
    if (!mapVersionRepositories.has(item.repositoryId)) {
      return failReferenceIntegrity("mapVersions");
    }
  }

  for (const item of input.analysisScopes) {
    if (!repositoryIds.has(item.repositoryId)) {
      return failReferenceIntegrity("repositoryId");
    }
  }

  for (const item of input.dependencies) {
    if (!contextTaskIds.has(item.taskId) || !contextTaskIds.has(item.dependencyTaskId)) {
      return failReferenceIntegrity("dependencyTaskId");
    }
  }
}

/** Validate untrusted JSON and return a deeply immutable, project-scoped input. */
export function validateConflictInput(value: unknown): ConflictInput {
  const record = requireRecord(value);
  assertKnownFields(record, [
    "schemaVersion", "projectId", "repositories", "taskContractVersion", "taskImpacts",
    "mapVersions", "analysisScopes", "evidenceRefs", "relatedTasks", "dependencies",
    "queue", "claims", "reservations",
  ]);
  const schemaVersion = requireField(record, "schemaVersion");
  if (schemaVersion !== CONFLICT_INPUT_SCHEMA_VERSION) return fail(INVALID_FIELD_CODE, "schemaVersion");
  const projectId = parseProject(requireField(record, "projectId"));
  const result: ConflictInput = Object.freeze({
    schemaVersion: CONFLICT_INPUT_SCHEMA_VERSION,
    projectId,
    repositories: parsePositiveCollection(requireField(record, "repositories"), "repositories", (item) => parseRepository(item, projectId)),
    taskContractVersion: parseTaskContractVersion(requireField(record, "taskContractVersion"), projectId),
    taskImpacts: parsePositiveCollection(requireField(record, "taskImpacts"), "taskImpacts", (item) => parseTaskImpact(item, projectId)),
    mapVersions: parsePositiveCollection(requireField(record, "mapVersions"), "mapVersions", (item) => parseMapVersion(item, projectId)),
    analysisScopes: parsePositiveCollection(requireField(record, "analysisScopes"), "analysisScopes", (item) => parseAnalysisScope(item, projectId)),
    evidenceRefs: parseCollection(requireField(record, "evidenceRefs"), "evidenceRefs", (item) => parseEvidence(item, projectId)),
    relatedTasks: parseCollection(requireField(record, "relatedTasks"), "relatedTasks", (item) => parseRelatedTask(item, projectId)),
    dependencies: parseCollection(requireField(record, "dependencies"), "dependencies", (item) => parseDependency(item, projectId)),
    queue: parseQueue(requireField(record, "queue"), projectId),
    claims: parseCollection(requireField(record, "claims"), "claims", (item) => parseClaim(item, projectId)),
    reservations: parseCollection(requireField(record, "reservations"), "reservations", (item) => parseReservation(item, projectId)),
  });
  assertConflictInputRelationships(result);
  return result;
}

/**
 * Validate a complete Conflict input before it can be hashed or passed to a
 * Decision. This is the C2 in-memory gate; the Snapshot gate additionally
 * verifies that every referenced database row still exists in this Project.
 */
export function validateConflictInputScope(value: unknown): ConflictInput {
  return validateConflictInput(value);
}

export const validateConflictInputIntegrity = validateConflictInputScope;

export const parseConflictInput = validateConflictInputScope;
export const createConflictInput = validateConflictInputScope;

export function isConflictInput(value: unknown): value is ConflictInput {
  try {
    validateConflictInputScope(value);
    return true;
  } catch (error: unknown) {
    if (error instanceof ConflictInputValidationError) return false;
    return false;
  }
}

async function hashCanonical(canonical: string): Promise<ConflictInputHash> {
  const subtleCrypto = globalThis.crypto?.subtle;
  if (subtleCrypto === undefined) {
    throw new ConflictInputValidationError(CONFLICT_INPUT_HASH_UNAVAILABLE_CODE);
  }
  try {
    const digest = await subtleCrypto.digest("SHA-256", new TextEncoder().encode(canonical));
    const hexadecimalDigest = Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    return `${CONFLICT_INPUT_HASH_PREFIX}${hexadecimalDigest}` as ConflictInputHash;
  } catch {
    throw new ConflictInputValidationError(CONFLICT_INPUT_HASH_UNAVAILABLE_CODE);
  }
}

/** Hash only the canonical validated input, never the caller's insertion order. */
export async function computeConflictInputHash(value: unknown): Promise<ConflictInputHash> {
  const input = validateConflictInputScope(value);
  return hashCanonical(canonicalizeConflictInput(input));
}

export const hashConflictInput = computeConflictInputHash;

/**
 * Derive a traceable Decision identity from the immutable input hash. The
 * Decision ID is deterministic within the schema version and carries no raw
 * project, repository, path, or state data.
 */
export async function createConflictDecisionIdentity(
  value: unknown,
): Promise<ConflictDecisionIdentity> {
  const inputHash = await computeConflictInputHash(value);
  return Object.freeze({
    inputHash,
    conflictDecisionId: `conflict-decision:${inputHash}` as ConflictDecisionId,
  });
}

export async function createConflictDecisionId(value: unknown): Promise<ConflictDecisionId> {
  const identity = await createConflictDecisionIdentity(value);
  return identity.conflictDecisionId;
}
