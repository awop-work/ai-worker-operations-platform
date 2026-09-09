import {
  parseProjectId,
  parseTaskId,
  type ProjectId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import {
  MAP_CHANGE_SET_DRAFT_APPLY_STATUS,
  MAP_CHANGE_SET_DRAFT_EVIDENCE_KIND,
  MAP_CHANGE_SET_DRAFT_EVIDENCE_SOURCE,
  MAP_CHANGE_SET_DRAFT_MAP_KIND,
  MAP_CHANGE_SET_DRAFT_SCHEMA_VERSION,
  type MapChangeSetDraft,
  type MapChangeSetDraftEdge,
  type MapChangeSetDraftNode,
  type MapChangeSetDraftUnsupportedFormat,
  type MapChangeSetDraftUnconfirmedItem,
} from "./change-set-draft.js";
import {
  normalizeRepositoryRelativePath,
  type GenericAnalyzerAnalysisScope,
  type GenericTreeEntryKind,
} from "./generic-analyzer.js";

export const BASELINE_MAP_DRAFT_SCHEMA_VERSION =
  MAP_CHANGE_SET_DRAFT_SCHEMA_VERSION;
export const BASELINE_MAP_DRAFT_MAP_KIND = MAP_CHANGE_SET_DRAFT_MAP_KIND;
export const BASELINE_MAP_DRAFT_APPLY_STATUS =
  MAP_CHANGE_SET_DRAFT_APPLY_STATUS;
export const BASELINE_MAP_DRAFT_INVALID_CODE =
  "BASELINE_MAP_DRAFT_INVALID" as const;

const ERROR_MESSAGE = "Baseline Map Draft is invalid.";

/** Errors never include caller-provided values or repository paths. */
export class BaselineMapDraftError extends Error {
  readonly code = BASELINE_MAP_DRAFT_INVALID_CODE;

  constructor(readonly field?: string) {
    super(ERROR_MESSAGE);
    this.name = "BaselineMapDraftError";
  }
}

export type BaselineMapDraftNode = Readonly<
  Omit<MapChangeSetDraftNode, "status" | "operation" | "previousPath"> & {
    status: "PROPOSED";
    operation: "ADD";
    displayName?: string | null;
    responsibility?: string | null;
    parentIdentityKey?: string | null;
  }
>;

export type BaselineMapDraftEdge = Readonly<
  Omit<MapChangeSetDraftEdge, "operation"> & {
    operation: "ADD";
  }
>;

export type BaselineMapDraft = Readonly<
  Omit<MapChangeSetDraft, "analysisMode" | "nodes" | "edges" | "taskId"> & {
    taskId: TaskId;
    analysisMode: "INITIAL";
    analysisScope: GenericAnalyzerAnalysisScope &
      Readonly<{ mode: "INITIAL"; kind: "REPOSITORY" }>;
    nodes: readonly BaselineMapDraftNode[];
    edges: readonly BaselineMapDraftEdge[];
  }
>;

function fail(field?: string): never {
  throw new BaselineMapDraftError(field);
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

function hasOwn(record: Record<string, unknown>, field: string): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(record, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

function readRequired(
  record: Record<string, unknown>,
  field: string,
): unknown {
  if (!hasOwn(record, field)) return fail(field);
  try {
    return Object.getOwnPropertyDescriptor(record, field)?.value;
  } catch {
    return fail(field);
  }
}

function readOptional(
  record: Record<string, unknown>,
  field: string,
): unknown {
  return hasOwn(record, field) ? readRequired(record, field) : undefined;
}

function assertKnownFields(
  record: Record<string, unknown>,
  fields: readonly string[],
): void {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(record);
  } catch {
    return fail();
  }
  for (const key of keys) {
    if (typeof key !== "string" || !fields.includes(key) || !hasOwn(record, key)) {
      return fail();
    }
  }
}

function parseOpaqueText(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /\s|[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(field);
  }
  return value;
}

function parseHumanText(value: unknown, field: string, maxLength = 2048): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > maxLength ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(field);
  }
  return value;
}

function parseOptionalHumanText(
  record: Record<string, unknown>,
  field: string,
): string | null | undefined {
  const value = readOptional(record, field);
  if (value === undefined) return undefined;
  return value === null ? null : parseHumanText(value, field);
}

function parseOptionalIdentity(
  record: Record<string, unknown>,
  field: string,
): string | null | undefined {
  const value = readOptional(record, field);
  if (value === undefined) return undefined;
  return value === null ? null : parseOpaqueText(value, field);
}

function parsePath(value: unknown, field: string, allowRoot = false): string {
  let path: string;
  try {
    path = normalizeRepositoryRelativePath(value);
  } catch {
    return fail(field);
  }
  if (!allowRoot && path === ".") return fail(field);
  return path;
}

function parseList(value: unknown, field: string): readonly unknown[] {
  if (!Array.isArray(value)) return fail(field);
  return value;
}

function parseProject(value: unknown): ProjectId {
  try {
    return parseProjectId(value);
  } catch {
    return fail("projectId");
  }
}

function parseTask(value: unknown): TaskId {
  try {
    return parseTaskId(value);
  } catch {
    return fail("taskId");
  }
}

function parseAddOperation(value: unknown): "ADD" {
  if (value === "ADD") return value;
  return fail("operation");
}

function parseEntryKind(value: unknown): GenericTreeEntryKind {
  if (
    value === "DIRECTORY" ||
    value === "FILE" ||
    value === "SYMLINK" ||
    value === "SUBMODULE"
  ) {
    return value;
  }
  return fail("entryKind");
}

function identityKey(nodeKind: "DIRECTORY" | "FILE", path: string): string {
  return `${nodeKind.toLowerCase()}:${path}`;
}

function parentIdentityKey(path: string): string | undefined {
  const separator = path.lastIndexOf("/");
  if (separator <= 0) return undefined;
  return identityKey("DIRECTORY", path.slice(0, separator));
}

function parseAnalysisScope(
  value: unknown,
): GenericAnalyzerAnalysisScope &
  Readonly<{ mode: "INITIAL"; kind: "REPOSITORY" }> {
  const record = isPlainRecord(value) ? value : fail("analysisScope");
  assertKnownFields(record, ["mode", "kind", "paths"]);
  if (readRequired(record, "mode") !== "INITIAL") return fail("analysisScope");
  if (readRequired(record, "kind") !== "REPOSITORY") return fail("analysisScope");
  const paths = parseList(readRequired(record, "paths"), "analysisScope.paths").map(
    (path) => parsePath(path, "analysisScope.paths"),
  );
  if (new Set(paths).size !== paths.length) {
    return fail("analysisScope.paths");
  }
  return Object.freeze({
    mode: "INITIAL",
    kind: "REPOSITORY",
    paths: Object.freeze(paths),
  });
}

function parseNode(value: unknown): BaselineMapDraftNode {
  const record = isPlainRecord(value) ? value : fail("nodes");
  assertKnownFields(record, [
    "mapKind",
    "nodeKind",
    "status",
    "identityKey",
    "path",
    "operation",
    "entryKind",
    "mode",
    "objectId",
    "displayName",
    "responsibility",
    "parentIdentityKey",
  ]);
  const mapKind = readRequired(record, "mapKind");
  const nodeKind = readRequired(record, "nodeKind");
  const status = readRequired(record, "status");
  if (mapKind !== MAP_CHANGE_SET_DRAFT_MAP_KIND || (nodeKind !== "DIRECTORY" && nodeKind !== "FILE") || status !== "PROPOSED") {
    return fail("nodes");
  }
  const path = parsePath(readRequired(record, "path"), "nodes.path");
  const expectedIdentity = identityKey(nodeKind, path);
  const parsedIdentity = parseOpaqueText(readRequired(record, "identityKey"), "nodes.identityKey");
  if (parsedIdentity !== expectedIdentity) return fail("nodes.identityKey");

  const entryKind = parseEntryKind(readRequired(record, "entryKind"));
  if (
    (nodeKind === "DIRECTORY" && entryKind !== "DIRECTORY") ||
    (nodeKind === "FILE" && entryKind === "DIRECTORY")
  ) {
    return fail("nodes.entryKind");
  }
  const mode = parseOpaqueText(readRequired(record, "mode"), "nodes.mode");
  if (!/^[0-7]{6}$/u.test(mode)) return fail("nodes.mode");
  const displayName = parseOptionalHumanText(record, "displayName");
  const responsibility = parseOptionalHumanText(record, "responsibility");
  const parentIdentity = parseOptionalIdentity(record, "parentIdentityKey");
  return Object.freeze({
    mapKind: MAP_CHANGE_SET_DRAFT_MAP_KIND,
    nodeKind,
    status: "PROPOSED",
    identityKey: parsedIdentity,
    path,
    operation: parseAddOperation(readRequired(record, "operation")),
    entryKind,
    mode,
    objectId: parseOpaqueText(readRequired(record, "objectId"), "nodes.objectId"),
    ...(displayName === undefined ? {} : { displayName }),
    ...(responsibility === undefined ? {} : { responsibility }),
    ...(parentIdentity === undefined ? {} : { parentIdentityKey: parentIdentity }),
  });
}

function parseEdge(value: unknown): BaselineMapDraftEdge {
  const record = isPlainRecord(value) ? value : fail("edges");
  assertKnownFields(record, [
    "sourceIdentityKey",
    "targetIdentityKey",
    "relationKind",
    "operation",
    "status",
  ]);
  const sourceIdentityKey = parseOpaqueText(
    readRequired(record, "sourceIdentityKey"),
    "edges.sourceIdentityKey",
  );
  const targetIdentityKey = parseOpaqueText(
    readRequired(record, "targetIdentityKey"),
    "edges.targetIdentityKey",
  );
  if (
    sourceIdentityKey === targetIdentityKey ||
    readRequired(record, "relationKind") !== "CONTAINS" ||
    readRequired(record, "status") !== MAP_CHANGE_SET_DRAFT_APPLY_STATUS
  ) {
    return fail("edges");
  }
  return Object.freeze({
    sourceIdentityKey,
    targetIdentityKey,
    relationKind: "CONTAINS",
    operation: parseAddOperation(readRequired(record, "operation")),
    status: MAP_CHANGE_SET_DRAFT_APPLY_STATUS,
  });
}

function parseUnsupportedFormats(
  value: unknown,
): readonly MapChangeSetDraftUnsupportedFormat[] {
  return Object.freeze(
    parseList(value, "unsupportedFormats").map((item) => {
      const record = isPlainRecord(item) ? item : fail("unsupportedFormats");
      assertKnownFields(record, ["path", "format"]);
      const format = readRequired(record, "format");
      if (format !== "BINARY" && format !== "SYMLINK" && format !== "SUBMODULE") {
        return fail("unsupportedFormats.format");
      }
      return Object.freeze({
        path: parsePath(readRequired(record, "path"), "unsupportedFormats.path"),
        format,
      });
    }),
  );
}

function parseUnconfirmedItems(
  value: unknown,
): readonly MapChangeSetDraftUnconfirmedItem[] {
  return Object.freeze(
    parseList(value, "unconfirmedItems").map((item) => {
      const record = isPlainRecord(item) ? item : fail("unconfirmedItems");
      assertKnownFields(record, ["path", "reason"]);
      if (readRequired(record, "reason") !== "UNREADABLE_FILE") {
        return fail("unconfirmedItems.reason");
      }
      return Object.freeze({
        path: parsePath(readRequired(record, "path"), "unconfirmedItems.path"),
        reason: "UNREADABLE_FILE" as const,
      });
    }),
  );
}

function parseCount(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fail(field);
  }
  return value;
}

function parseEvidence(value: unknown): BaselineMapDraft["evidence"] {
  const items = parseList(value, "evidence");
  if (items.length === 0) return fail("evidence");
  return Object.freeze(
    items.map((item) => {
      const record = isPlainRecord(item) ? item : fail("evidence");
      assertKnownFields(record, ["evidenceKind", "sourceKind", "summary"]);
      if (
        readRequired(record, "evidenceKind") !== MAP_CHANGE_SET_DRAFT_EVIDENCE_KIND ||
        readRequired(record, "sourceKind") !== MAP_CHANGE_SET_DRAFT_EVIDENCE_SOURCE
      ) {
        return fail("evidence");
      }
      const summaryValue = readRequired(record, "summary");
      const summary = isPlainRecord(summaryValue) ? summaryValue : fail("evidence.summary");
      assertKnownFields(summary, [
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
      ]);
      if (readRequired(summary, "analysisMode") !== "INITIAL") {
        return fail("evidence.summary.analysisMode");
      }
      const analyzerInterfaceVersion = readRequired(summary, "analyzerInterfaceVersion");
      if (
        typeof analyzerInterfaceVersion !== "number" ||
        !Number.isSafeInteger(analyzerInterfaceVersion) ||
        analyzerInterfaceVersion < 1
      ) {
        return fail("evidence.summary.analyzerInterfaceVersion");
      }
      return Object.freeze({
        evidenceKind: MAP_CHANGE_SET_DRAFT_EVIDENCE_KIND,
        sourceKind: MAP_CHANGE_SET_DRAFT_EVIDENCE_SOURCE,
        summary: Object.freeze({
          analyzerId: parseOpaqueText(readRequired(summary, "analyzerId"), "evidence.summary.analyzerId"),
          analyzerInterfaceVersion,
          analyzerVersion: parseOpaqueText(readRequired(summary, "analyzerVersion"), "evidence.summary.analyzerVersion"),
          analysisMode: "INITIAL" as const,
          baseCommitSha: parseOpaqueText(readRequired(summary, "baseCommitSha"), "evidence.summary.baseCommitSha"),
          targetCommitSha: parseOpaqueText(readRequired(summary, "targetCommitSha"), "evidence.summary.targetCommitSha"),
          gitTreeSha: parseOpaqueText(readRequired(summary, "gitTreeSha"), "evidence.summary.gitTreeSha"),
          analyzedPathCount: parseCount(readRequired(summary, "analyzedPathCount"), "evidence.summary.analyzedPathCount"),
          changeCount: parseCount(readRequired(summary, "changeCount"), "evidence.summary.changeCount"),
          unsupportedFormatCount: parseCount(readRequired(summary, "unsupportedFormatCount"), "evidence.summary.unsupportedFormatCount"),
          unconfirmedItemCount: parseCount(readRequired(summary, "unconfirmedItemCount"), "evidence.summary.unconfirmedItemCount"),
        }),
      });
    }),
  );
}

type BaselineDraftMetadata = Readonly<{
  analyzerId: string;
  analyzerInterfaceVersion: number;
  analyzerVersion: string;
  analysisMode: "INITIAL";
  baseCommitSha: string;
  targetCommitSha: string;
  gitTreeSha: string;
}>;

function validateEvidenceAndCoverage(
  analysisScope: BaselineMapDraft["analysisScope"],
  nodes: readonly BaselineMapDraftNode[],
  evidence: BaselineMapDraft["evidence"],
  unsupportedFormats: readonly MapChangeSetDraftUnsupportedFormat[],
  unconfirmedItems: readonly MapChangeSetDraftUnconfirmedItem[],
  metadata: BaselineDraftMetadata,
): void {
  const nodePaths = new Set<string>();
  const nodesByPath = new Map<string, BaselineMapDraftNode>();
  for (const node of nodes) {
    if (nodePaths.has(node.path)) return fail("nodes.path");
    nodePaths.add(node.path);
    nodesByPath.set(node.path, node);
  }

  const unconfirmedPaths = new Set<string>();
  for (const item of unconfirmedItems) {
    const node = nodesByPath.get(item.path);
    if (
      unconfirmedPaths.has(item.path) ||
      (node !== undefined &&
        (node.nodeKind !== "FILE" || node.entryKind !== "FILE"))
    ) {
      return fail("unconfirmedItems.path");
    }
    unconfirmedPaths.add(item.path);
  }

  const representedPaths = new Set([...nodePaths, ...unconfirmedPaths]);
  const scopePaths = new Set(analysisScope.paths);
  if (
    scopePaths.size !== analysisScope.paths.length ||
    representedPaths.size !== scopePaths.size ||
    [...representedPaths].some((path) => !scopePaths.has(path))
  ) {
    return fail("analysisScope.paths");
  }

  const unsupportedPaths = new Set<string>();
  for (const item of unsupportedFormats) {
    if (unsupportedPaths.has(item.path) || !representedPaths.has(item.path)) {
      return fail("unsupportedFormats.path");
    }
    const node = nodesByPath.get(item.path);
    if (
      (node === undefined &&
        (!unconfirmedPaths.has(item.path) || item.format !== "BINARY")) ||
      (node !== undefined &&
        ((item.format === "BINARY" && node.entryKind !== "FILE") ||
          (item.format === "SYMLINK" && node.entryKind !== "SYMLINK") ||
          (item.format === "SUBMODULE" && node.entryKind !== "SUBMODULE")))
    ) {
      return fail("unsupportedFormats.format");
    }
    unsupportedPaths.add(item.path);
  }

  const expectedCounts = {
    analyzedPathCount: analysisScope.paths.length,
    changeCount: representedPaths.size,
    unsupportedFormatCount: unsupportedFormats.length,
    unconfirmedItemCount: unconfirmedItems.length,
  };
  for (const item of evidence) {
    const summary = item.summary;
    if (
      summary.analyzerId !== metadata.analyzerId ||
      summary.analyzerInterfaceVersion !== metadata.analyzerInterfaceVersion ||
      summary.analyzerVersion !== metadata.analyzerVersion ||
      summary.analysisMode !== metadata.analysisMode ||
      summary.baseCommitSha !== metadata.baseCommitSha ||
      summary.targetCommitSha !== metadata.targetCommitSha ||
      summary.gitTreeSha !== metadata.gitTreeSha
    ) {
      return fail("evidence.summary");
    }
    if (
      summary.analyzedPathCount !== expectedCounts.analyzedPathCount ||
      summary.changeCount !== expectedCounts.changeCount ||
      summary.unsupportedFormatCount !== expectedCounts.unsupportedFormatCount ||
      summary.unconfirmedItemCount !== expectedCounts.unconfirmedItemCount
    ) {
      return fail("evidence.summary.counts");
    }
  }
}

function validateStructure(
  nodes: readonly BaselineMapDraftNode[],
  edges: readonly BaselineMapDraftEdge[],
): void {
  const nodesByIdentity = new Map<string, BaselineMapDraftNode>();
  for (const node of nodes) {
    if (nodesByIdentity.has(node.identityKey)) return fail("nodes.identityKey");
    nodesByIdentity.set(node.identityKey, node);
  }

  const parentEdges = new Map<string, number>();
  const edgeKeys = new Set<string>();
  for (const edge of edges) {
    const source = nodesByIdentity.get(edge.sourceIdentityKey);
    const target = nodesByIdentity.get(edge.targetIdentityKey);
    if (source === undefined || target === undefined || source.nodeKind !== "DIRECTORY") {
      return fail("edges");
    }
    if (edge.operation !== target.operation) return fail("edges.operation");
    const edgeKey = `${edge.sourceIdentityKey}\u0000${edge.targetIdentityKey}\u0000${edge.relationKind}`;
    if (edgeKeys.has(edgeKey)) return fail("edges");
    edgeKeys.add(edgeKey);
    parentEdges.set(target.identityKey, (parentEdges.get(target.identityKey) ?? 0) + 1);
    const expectedParent = parentIdentityKey(target.path);
    if (expectedParent === undefined || edge.sourceIdentityKey !== expectedParent) {
      return fail("edges.parent");
    }
  }

  for (const node of nodes) {
    const expectedParent = parentIdentityKey(node.path);
    const edgeCount = parentEdges.get(node.identityKey) ?? 0;
    if (expectedParent === undefined) {
      if (edgeCount !== 0 || (node.parentIdentityKey !== undefined && node.parentIdentityKey !== null)) {
        return fail("nodes.parentIdentityKey");
      }
    } else if (
      edgeCount !== 1 ||
      (node.parentIdentityKey !== undefined && node.parentIdentityKey !== expectedParent)
    ) {
      return fail("nodes.parentIdentityKey");
    }
  }
}

/** Parse the serialized initial-analysis Draft shape for Task-bound Baseline projection. */
export function parseBaselineMapDraft(
  value: unknown,
  expectedProjectId?: unknown,
): BaselineMapDraft {
  const record = isPlainRecord(value) ? value : fail();
  assertKnownFields(record, [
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
  ]);
  if (readRequired(record, "schemaVersion") !== BASELINE_MAP_DRAFT_SCHEMA_VERSION) {
    return fail("schemaVersion");
  }
  const projectId = parseProject(readRequired(record, "projectId"));
  if (expectedProjectId !== undefined && projectId !== parseProject(expectedProjectId)) {
    return fail("projectId");
  }
  const repositoryId = parseOpaqueText(readRequired(record, "repositoryId"), "repositoryId");
  if (
    readRequired(record, "mapKind") !== BASELINE_MAP_DRAFT_MAP_KIND ||
    readRequired(record, "applyStatus") !== BASELINE_MAP_DRAFT_APPLY_STATUS ||
    readRequired(record, "analysisMode") !== "INITIAL"
  ) {
    return fail("mapKind");
  }
  const taskId = parseTask(readRequired(record, "taskId"));
  const baseMapVersionIdValue = readOptional(record, "baseMapVersionId");
  const baseMapVersionId =
    baseMapVersionIdValue === undefined
      ? undefined
      : parseOpaqueText(baseMapVersionIdValue, "baseMapVersionId");
  const analyzerInterfaceVersion = readRequired(record, "analyzerInterfaceVersion");
  if (
    typeof analyzerInterfaceVersion !== "number" ||
    !Number.isSafeInteger(analyzerInterfaceVersion) ||
    analyzerInterfaceVersion < 1
  ) {
    return fail("analyzerInterfaceVersion");
  }
  const analysisScope = parseAnalysisScope(readRequired(record, "analysisScope"));
  const nodes = Object.freeze(
    parseList(readRequired(record, "nodes"), "nodes").map(parseNode),
  );
  const edges = Object.freeze(
    parseList(readRequired(record, "edges"), "edges").map(parseEdge),
  );
  validateStructure(nodes, edges);
  const evidence = parseEvidence(readRequired(record, "evidence"));
  const unsupportedFormats = parseUnsupportedFormats(
    readRequired(record, "unsupportedFormats"),
  );
  const unconfirmedItems = parseUnconfirmedItems(
    readRequired(record, "unconfirmedItems"),
  );
  const analyzerId = parseOpaqueText(readRequired(record, "analyzerId"), "analyzerId");
  const analyzerVersion = parseOpaqueText(
    readRequired(record, "analyzerVersion"),
    "analyzerVersion",
  );
  const analysisMode = "INITIAL" as const;
  const baseCommitSha = parseOpaqueText(readRequired(record, "baseCommitSha"), "baseCommitSha");
  const targetCommitSha = parseOpaqueText(readRequired(record, "targetCommitSha"), "targetCommitSha");
  const gitTreeSha = parseOpaqueText(readRequired(record, "gitTreeSha"), "gitTreeSha");
  if (baseCommitSha !== targetCommitSha) return fail("targetCommitSha");
  validateEvidenceAndCoverage(
    analysisScope,
    nodes,
    evidence,
    unsupportedFormats,
    unconfirmedItems,
    {
      analyzerId,
      analyzerInterfaceVersion,
      analyzerVersion,
      analysisMode,
      baseCommitSha,
      targetCommitSha,
      gitTreeSha,
    },
  );

  return Object.freeze({
    schemaVersion: BASELINE_MAP_DRAFT_SCHEMA_VERSION,
    projectId,
    repositoryId,
    taskId,
    ...(baseMapVersionId === undefined ? {} : { baseMapVersionId }),
    mapKind: BASELINE_MAP_DRAFT_MAP_KIND,
    applyStatus: BASELINE_MAP_DRAFT_APPLY_STATUS,
    analyzerId,
    analyzerInterfaceVersion,
    analyzerVersion,
    analysisMode,
    baseCommitSha,
    targetCommitSha,
    gitTreeSha,
    analysisScope,
    nodes,
    edges,
    evidence,
    unsupportedFormats,
    unconfirmedItems,
  });
}
