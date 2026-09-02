import {
  parseProjectId,
  parseTaskId,
  type ProjectId,
  type TaskId,
} from "@/src/shared/contracts.js";
import {
  normalizeRepositoryRelativePath,
  type GenericAnalyzerAnalysisScope,
  type GenericAnalyzerChange,
  type GenericAnalyzerResult,
  type GenericAnalyzerUnconfirmedItem,
  type GenericAnalyzerUnsupportedFormatEntry,
  type GenericTreeEntryKind,
} from "./generic-analyzer.js";

export const MAP_CHANGE_SET_DRAFT_SCHEMA_VERSION = 1 as const;
export const MAP_CHANGE_SET_DRAFT_MAP_KIND = "REPOSITORY_CODE_GRAPH" as const;
export const MAP_CHANGE_SET_DRAFT_APPLY_STATUS = "PROPOSED" as const;
export const MAP_CHANGE_SET_DRAFT_EVIDENCE_KIND = "ANALYZER_RESULT" as const;
export const MAP_CHANGE_SET_DRAFT_EVIDENCE_SOURCE = "GENERIC_ANALYZER" as const;

export const CHANGE_SET_DRAFT_INPUT_INVALID_CODE =
  "CHANGE_SET_DRAFT_INPUT_INVALID" as const;
export const CHANGE_SET_DRAFT_RESULT_INVALID_CODE =
  "CHANGE_SET_DRAFT_RESULT_INVALID" as const;

export type ChangeSetDraftErrorCode =
  | typeof CHANGE_SET_DRAFT_INPUT_INVALID_CODE
  | typeof CHANGE_SET_DRAFT_RESULT_INVALID_CODE;

const ERROR_MESSAGES: Readonly<Record<ChangeSetDraftErrorCode, string>> = {
  [CHANGE_SET_DRAFT_INPUT_INVALID_CODE]: "Change Set Draft input is invalid.",
  [CHANGE_SET_DRAFT_RESULT_INVALID_CODE]:
    "Analyzer result cannot be converted to a Change Set Draft.",
};

/** Errors deliberately do not include caller-provided values or local paths. */
export class ChangeSetDraftError extends Error {
  constructor(
    readonly code: ChangeSetDraftErrorCode,
    readonly field?: string,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ChangeSetDraftError";
  }
}

export type MapChangeSetDraftContext = Readonly<{
  projectId: unknown;
  repositoryId: unknown;
  taskId?: unknown;
  baseMapVersionId?: unknown;
}>;

export type MapChangeSetDraftNode = Readonly<{
  mapKind: typeof MAP_CHANGE_SET_DRAFT_MAP_KIND;
  nodeKind: "DIRECTORY" | "FILE";
  status: "PROPOSED";
  identityKey: string;
  path: string;
  operation: GenericAnalyzerChange["operation"];
  entryKind: GenericTreeEntryKind;
  mode: string;
  objectId: string;
  previousPath?: string;
}>;

export type MapChangeSetDraftEdge = Readonly<{
  sourceIdentityKey: string;
  targetIdentityKey: string;
  relationKind: "CONTAINS";
  operation: GenericAnalyzerChange["operation"];
  status: typeof MAP_CHANGE_SET_DRAFT_APPLY_STATUS;
}>;

export type MapChangeSetDraftEvidence = Readonly<{
  evidenceKind: typeof MAP_CHANGE_SET_DRAFT_EVIDENCE_KIND;
  sourceKind: typeof MAP_CHANGE_SET_DRAFT_EVIDENCE_SOURCE;
  summary: Readonly<{
    analyzerId: string;
    analyzerInterfaceVersion: number;
    analyzerVersion: string;
    analysisMode: GenericAnalyzerResult["analysisMode"];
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
  reason: GenericAnalyzerUnconfirmedItem["reason"];
}>;

export type MapChangeSetDraftUnsupportedFormat = Readonly<{
  path: string;
  format: GenericAnalyzerUnsupportedFormatEntry["format"];
}>;

/**
 * A non-persistent proposal. It contains only repository metadata and
 * structure; it has no operation that can mutate a Baseline Map.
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
  analysisMode: GenericAnalyzerResult["analysisMode"];
  baseCommitSha: string;
  targetCommitSha: string;
  gitTreeSha: string;
  analysisScope: GenericAnalyzerAnalysisScope;
  nodes: readonly MapChangeSetDraftNode[];
  edges: readonly MapChangeSetDraftEdge[];
  evidence: readonly MapChangeSetDraftEvidence[];
  unsupportedFormats: readonly MapChangeSetDraftUnsupportedFormat[];
  unconfirmedItems: readonly MapChangeSetDraftUnconfirmedItem[];
}>;

type DraftInput = Readonly<{
  analyzerResult: unknown;
  context: ParsedMapChangeSetDraftContext;
}>;

type ParsedAnalyzerResult = Readonly<{
  analyzerId: string;
  interfaceVersion: number;
  analyzerVersion: string;
  analysisMode: "INITIAL" | "INCREMENTAL";
  analysisScope: GenericAnalyzerAnalysisScope;
  baseCommitSha: string;
  targetCommitSha: string;
  gitTreeSha: string;
  unsupportedFormats: readonly MapChangeSetDraftUnsupportedFormat[];
  unconfirmedItems: readonly MapChangeSetDraftUnconfirmedItem[];
  changeProposals: readonly GenericAnalyzerChange[];
}>;

type ParsedMapChangeSetDraftContext = Readonly<{
  projectId: ProjectId;
  repositoryId: string;
  taskId?: TaskId;
  baseMapVersionId?: string;
}>;

function fail(
  code: ChangeSetDraftErrorCode,
  field?: string,
): never {
  throw new ChangeSetDraftError(code, field);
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
  return Object.prototype.hasOwnProperty.call(record, field);
}

function readField(
  record: Record<string, unknown>,
  field: string,
  code: ChangeSetDraftErrorCode,
): unknown {
  if (!hasOwn(record, field)) return fail(code, field);
  try {
    const descriptor = Object.getOwnPropertyDescriptor(record, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(code, field);
    }
    return descriptor.value;
  } catch {
    return fail(code, field);
  }
}

function readOptionalField(
  record: Record<string, unknown>,
  field: string,
  code: ChangeSetDraftErrorCode,
): unknown {
  return hasOwn(record, field) ? readField(record, field, code) : undefined;
}

function assertKnownFields(
  record: Record<string, unknown>,
  fields: readonly string[],
  code: ChangeSetDraftErrorCode,
): void {
  let ownKeys: readonly PropertyKey[];
  try {
    ownKeys = Reflect.ownKeys(record);
  } catch {
    return fail(code);
  }
  for (const key of ownKeys) {
    if (typeof key !== "string" || !fields.includes(key)) {
      return fail(code);
    }
    readField(record, key, code);
  }
}

function parseOpaqueText(
  value: unknown,
  code: ChangeSetDraftErrorCode,
  field: string,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 512 ||
    value !== value.trim() ||
    /[\u0000-\u001f\u007f\s]/u.test(value)
  ) {
    return fail(code, field);
  }
  return value;
}

function parseSha(
  value: unknown,
  code: ChangeSetDraftErrorCode,
  field: string,
): string {
  const text = parseOpaqueText(value, code, field);
  if (!/^[0-9a-f]{40,64}$/iu.test(text)) return fail(code, field);
  return text.toLowerCase();
}

function parsePath(value: unknown, code: ChangeSetDraftErrorCode): string {
  let path: string;
  try {
    path = normalizeRepositoryRelativePath(value);
  } catch {
    return fail(code, "path");
  }
  if (path === ".") return fail(code, "path");
  return path;
}

function parseList(value: unknown, field: string): readonly unknown[] {
  if (!Array.isArray(value)) return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, field);
  return value;
}

function parseOperation(value: unknown): GenericAnalyzerChange["operation"] {
  if (
    value === "ADD" ||
    value === "MODIFY" ||
    value === "DELETE" ||
    value === "RENAME"
  ) {
    return value;
  }
  return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "operation");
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
  return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "entryKind");
}

function parseAnalysisScope(value: unknown): GenericAnalyzerAnalysisScope {
  const record = isPlainRecord(value)
    ? value
    : fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "analysisScope");
  assertKnownFields(record, ["mode", "kind", "paths"], CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
  const mode = readField(record, "mode", CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
  const kind = readField(record, "kind", CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
  if (mode !== "INITIAL" && mode !== "INCREMENTAL") {
    return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "analysisScope");
  }
  if (kind !== "REPOSITORY" && kind !== "CHANGED_PATHS") {
    return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "analysisScope");
  }
  const paths = parseList(
    readField(record, "paths", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
    "analysisScope.paths",
  ).map((path) => parsePath(path, CHANGE_SET_DRAFT_RESULT_INVALID_CODE));
  return Object.freeze({ mode, kind, paths: Object.freeze(paths) });
}

function parseUnconfirmedItems(
  value: unknown,
): readonly MapChangeSetDraftUnconfirmedItem[] {
  const items = parseList(value, "unconfirmedItems");
  const parsed = items.map((item) => {
    const record = isPlainRecord(item)
      ? item
      : fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "unconfirmedItems");
    assertKnownFields(record, ["path", "reason"], CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
    const reason = readField(record, "reason", CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
    if (reason !== "UNREADABLE_FILE") {
      return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "unconfirmedItems");
    }
    return Object.freeze({
      path: parsePath(
        readField(record, "path", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
        CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
      ),
      reason,
    });
  });
  return Object.freeze(parsed);
}

function parseUnsupportedFormats(
  value: unknown,
): readonly MapChangeSetDraftUnsupportedFormat[] {
  const items = parseList(value, "unsupportedFormats");
  const parsed = items.map((item) => {
    const record = isPlainRecord(item)
      ? item
      : fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "unsupportedFormats");
    assertKnownFields(record, ["path", "format"], CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
    const format = readField(record, "format", CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
    if (format !== "BINARY" && format !== "SYMLINK" && format !== "SUBMODULE") {
      return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "unsupportedFormats");
    }
    return Object.freeze({
      path: parsePath(
        readField(record, "path", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
        CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
      ),
      format,
    });
  });
  return Object.freeze(parsed);
}

function parseChanges(value: unknown): readonly GenericAnalyzerChange[] {
  const changes = parseList(value, "changeProposals");
  const parsed = changes.map((change) => {
    const record = isPlainRecord(change)
      ? change
      : fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "changeProposals");
    assertKnownFields(
      record,
      ["path", "changeKind", "operation", "entryKind", "mode", "objectId", "previousPath"],
      CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
    );
    const changeKind = readField(record, "changeKind", CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
    if (changeKind !== "DIRECTORY" && changeKind !== "FILE") {
      return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "changeKind");
    }
    const entryKind = parseEntryKind(
      readField(record, "entryKind", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
    );
    if (
      (changeKind === "DIRECTORY" && entryKind !== "DIRECTORY") ||
      (changeKind === "FILE" && entryKind === "DIRECTORY")
    ) {
      return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "entryKind");
    }
    const mode = parseOpaqueText(
      readField(record, "mode", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
      CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
      "mode",
    );
    if (!/^[0-7]{6}$/u.test(mode)) return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "mode");
    const previousPathValue = readOptionalField(
      record,
      "previousPath",
      CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
    );
    return Object.freeze({
      path: parsePath(
        readField(record, "path", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
        CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
      ),
      changeKind,
      operation: parseOperation(
        readField(record, "operation", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
      ),
      entryKind,
      mode,
      objectId: parseSha(
        readField(record, "objectId", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
        CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
        "objectId",
      ),
      ...(previousPathValue === undefined
        ? {}
        : {
            previousPath: parsePath(
              previousPathValue,
              CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
            ),
          }),
    } satisfies GenericAnalyzerChange);
  });
  return Object.freeze(parsed);
}

function parseAnalyzerResult(value: unknown): ParsedAnalyzerResult {
  const record = isPlainRecord(value)
    ? value
    : fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "analyzerResult");
  assertKnownFields(
    record,
    [
      "analyzerId",
      "interfaceVersion",
      "analyzerVersion",
      "analysisMode",
      "analysisScope",
      "baseCommitSha",
      "targetCommitSha",
      "gitTreeSha",
      "gitTree",
      "directories",
      "files",
      "unsupportedFormats",
      "unconfirmedItems",
      "changeProposals",
    ],
    CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
  );
  const analyzerId = parseOpaqueText(
    readField(record, "analyzerId", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
    CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
    "analyzerId",
  );
  const interfaceVersion = readField(
    record,
    "interfaceVersion",
    CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
  );
  if (typeof interfaceVersion !== "number" || !Number.isSafeInteger(interfaceVersion) || interfaceVersion < 1) {
    return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "interfaceVersion");
  }
  const analyzerVersion = parseOpaqueText(
    readField(record, "analyzerVersion", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
    CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
    "analyzerVersion",
  );
  const analysisMode = readField(record, "analysisMode", CHANGE_SET_DRAFT_RESULT_INVALID_CODE);
  if (analysisMode !== "INITIAL" && analysisMode !== "INCREMENTAL") {
    return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "analysisMode");
  }
  const analysisScope = parseAnalysisScope(
    readField(record, "analysisScope", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
  );
  if (analysisScope.mode !== analysisMode) {
    return fail(CHANGE_SET_DRAFT_RESULT_INVALID_CODE, "analysisScope");
  }
  const baseCommitSha = parseSha(
    readField(record, "baseCommitSha", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
    CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
    "baseCommitSha",
  );
  const targetCommitSha = parseSha(
    readField(record, "targetCommitSha", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
    CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
    "targetCommitSha",
  );
  const gitTreeSha = parseSha(
    readField(record, "gitTreeSha", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
    CHANGE_SET_DRAFT_RESULT_INVALID_CODE,
    "gitTreeSha",
  );
  const unconfirmedItems = parseUnconfirmedItems(
    readField(record, "unconfirmedItems", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
  );
  const unsupportedFormats = parseUnsupportedFormats(
    readField(record, "unsupportedFormats", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
  );
  const changeProposals = parseChanges(
    readField(record, "changeProposals", CHANGE_SET_DRAFT_RESULT_INVALID_CODE),
  );
  return Object.freeze({
    analyzerId,
    interfaceVersion,
    analyzerVersion,
    analysisMode,
    analysisScope,
    baseCommitSha,
    targetCommitSha,
    gitTreeSha,
    unsupportedFormats,
    unconfirmedItems,
    changeProposals,
  });
}

function parseContext(value: unknown): ParsedMapChangeSetDraftContext {
  const record = isPlainRecord(value)
    ? value
    : fail(CHANGE_SET_DRAFT_INPUT_INVALID_CODE, "context");
  assertKnownFields(
    record,
    ["projectId", "repositoryId", "taskId", "baseMapVersionId"],
    CHANGE_SET_DRAFT_INPUT_INVALID_CODE,
  );
  const projectIdValue = readField(record, "projectId", CHANGE_SET_DRAFT_INPUT_INVALID_CODE);
  try {
    parseProjectId(projectIdValue);
  } catch {
    return fail(CHANGE_SET_DRAFT_INPUT_INVALID_CODE, "projectId");
  }
  const repositoryId = parseOpaqueText(
    readField(record, "repositoryId", CHANGE_SET_DRAFT_INPUT_INVALID_CODE),
    CHANGE_SET_DRAFT_INPUT_INVALID_CODE,
    "repositoryId",
  );
  const taskIdValue = readOptionalField(record, "taskId", CHANGE_SET_DRAFT_INPUT_INVALID_CODE);
  if (taskIdValue !== undefined) {
    try {
      parseTaskId(taskIdValue);
    } catch {
      return fail(CHANGE_SET_DRAFT_INPUT_INVALID_CODE, "taskId");
    }
  }
  const baseMapVersionIdValue = readOptionalField(
    record,
    "baseMapVersionId",
    CHANGE_SET_DRAFT_INPUT_INVALID_CODE,
  );
  const baseMapVersionId =
    baseMapVersionIdValue === undefined
      ? undefined
      : parseOpaqueText(
          baseMapVersionIdValue,
          CHANGE_SET_DRAFT_INPUT_INVALID_CODE,
          "baseMapVersionId",
        );
  return {
    projectId: parseProjectId(projectIdValue),
    repositoryId,
    ...(taskIdValue === undefined ? {} : { taskId: parseTaskId(taskIdValue) }),
    ...(baseMapVersionId === undefined ? {} : { baseMapVersionId }),
  };
}

function parseDraftInput(first: unknown, second: unknown): DraftInput {
  if (second !== undefined) {
    return {
      analyzerResult: first,
      context: parseContext(second),
    };
  }
  if (!isPlainRecord(first)) return fail(CHANGE_SET_DRAFT_INPUT_INVALID_CODE, "input");
  assertKnownFields(
    first,
    ["analyzerResult", "result", "projectId", "repositoryId", "taskId", "baseMapVersionId"],
    CHANGE_SET_DRAFT_INPUT_INVALID_CODE,
  );
  const analyzerResult = hasOwn(first, "analyzerResult")
    ? readField(first, "analyzerResult", CHANGE_SET_DRAFT_INPUT_INVALID_CODE)
    : readField(first, "result", CHANGE_SET_DRAFT_INPUT_INVALID_CODE);
  const contextRecord: Record<string, unknown> = {
    projectId: readField(first, "projectId", CHANGE_SET_DRAFT_INPUT_INVALID_CODE),
    repositoryId: readField(first, "repositoryId", CHANGE_SET_DRAFT_INPUT_INVALID_CODE),
    ...(hasOwn(first, "taskId")
      ? { taskId: readField(first, "taskId", CHANGE_SET_DRAFT_INPUT_INVALID_CODE) }
      : {}),
    ...(hasOwn(first, "baseMapVersionId")
      ? {
          baseMapVersionId: readField(
            first,
            "baseMapVersionId",
            CHANGE_SET_DRAFT_INPUT_INVALID_CODE,
          ),
        }
      : {}),
  };
  return {
    analyzerResult,
    context: parseContext(contextRecord),
  };
}

function identityKey(nodeKind: "DIRECTORY" | "FILE", path: string): string {
  return `${nodeKind.toLowerCase()}:${path}`;
}

function isUnconfirmedPath(
  path: string,
  items: readonly MapChangeSetDraftUnconfirmedItem[],
): boolean {
  return items.some((item) => item.path === path);
}

function parentPath(path: string): string | undefined {
  const separator = path.lastIndexOf("/");
  return separator <= 0 ? undefined : path.slice(0, separator);
}

function createNodes(
  changes: readonly GenericAnalyzerChange[],
  unconfirmedItems: readonly MapChangeSetDraftUnconfirmedItem[],
): readonly MapChangeSetDraftNode[] {
  const nodes = changes
    .filter((change) => !isUnconfirmedPath(change.path, unconfirmedItems))
    .map((change) =>
      Object.freeze({
        mapKind: MAP_CHANGE_SET_DRAFT_MAP_KIND,
        nodeKind: change.changeKind,
        status: "PROPOSED" as const,
        identityKey: identityKey(change.changeKind, change.path),
        path: change.path,
        operation: change.operation,
        entryKind: change.entryKind,
        mode: change.mode,
        objectId: change.objectId,
        ...(change.previousPath === undefined
          ? {}
          : { previousPath: change.previousPath }),
      }),
    );
  return Object.freeze(nodes);
}

function createEdges(
  nodes: readonly MapChangeSetDraftNode[],
): readonly MapChangeSetDraftEdge[] {
  const edges = nodes.flatMap((node) => {
    const parent = parentPath(node.path);
    if (parent === undefined) return [];
    return [
      Object.freeze({
        sourceIdentityKey: identityKey("DIRECTORY", parent),
        targetIdentityKey: node.identityKey,
        relationKind: "CONTAINS" as const,
        operation: node.operation,
        status: MAP_CHANGE_SET_DRAFT_APPLY_STATUS,
      }),
    ];
  });
  return Object.freeze(edges);
}

function createEvidence(
  result: ParsedAnalyzerResult,
): readonly MapChangeSetDraftEvidence[] {
  return Object.freeze([
    Object.freeze({
      evidenceKind: MAP_CHANGE_SET_DRAFT_EVIDENCE_KIND,
      sourceKind: MAP_CHANGE_SET_DRAFT_EVIDENCE_SOURCE,
      summary: Object.freeze({
        analyzerId: result.analyzerId,
        analyzerInterfaceVersion: result.interfaceVersion,
        analyzerVersion: result.analyzerVersion,
        analysisMode: result.analysisMode,
        baseCommitSha: result.baseCommitSha,
        targetCommitSha: result.targetCommitSha,
        gitTreeSha: result.gitTreeSha,
        analyzedPathCount: result.analysisScope.paths.length,
        changeCount: result.changeProposals.length,
        unsupportedFormatCount: result.unsupportedFormats.length,
        unconfirmedItemCount: result.unconfirmedItems.length,
      }),
    }),
  ]);
}

/** Convert an Analyzer result into an immutable, non-persistent Draft. */
export function createMapChangeSetDraft(
  first: unknown,
  second?: unknown,
): MapChangeSetDraft {
  const input = parseDraftInput(first, second);
  const result = parseAnalyzerResult(input.analyzerResult);
  const unconfirmedItems = result.unconfirmedItems.map((item) =>
    Object.freeze({ path: item.path, reason: item.reason }),
  );
  const nodes = createNodes(result.changeProposals, unconfirmedItems);
  return Object.freeze({
    schemaVersion: MAP_CHANGE_SET_DRAFT_SCHEMA_VERSION,
    projectId: input.context.projectId,
    repositoryId: input.context.repositoryId,
    ...(input.context.taskId === undefined ? {} : { taskId: input.context.taskId }),
    ...(input.context.baseMapVersionId === undefined
      ? {}
      : { baseMapVersionId: input.context.baseMapVersionId }),
    mapKind: MAP_CHANGE_SET_DRAFT_MAP_KIND,
    applyStatus: MAP_CHANGE_SET_DRAFT_APPLY_STATUS,
    analyzerId: result.analyzerId,
    analyzerInterfaceVersion: result.interfaceVersion,
    analyzerVersion: result.analyzerVersion,
    analysisMode: result.analysisMode,
    baseCommitSha: result.baseCommitSha,
    targetCommitSha: result.targetCommitSha,
    gitTreeSha: result.gitTreeSha,
    analysisScope: result.analysisScope,
    nodes,
    edges: createEdges(nodes),
    evidence: createEvidence(result),
    unsupportedFormats: Object.freeze(
      result.unsupportedFormats.map((item) =>
        Object.freeze({ path: item.path, format: item.format }),
      ),
    ),
    unconfirmedItems: Object.freeze(unconfirmedItems),
  });
}

export const analyzerResultToChangeSetDraft = createMapChangeSetDraft;
export const convertAnalyzerResultToChangeSetDraft = createMapChangeSetDraft;
export const toMapChangeSetDraft = createMapChangeSetDraft;
export const createChangeSetDraft = createMapChangeSetDraft;
export const buildMapChangeSetDraft = createMapChangeSetDraft;
