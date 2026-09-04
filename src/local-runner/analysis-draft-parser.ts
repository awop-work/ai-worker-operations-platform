import { isAbsolute } from "node:path";

import type {
  MapChangeSetDraft,
  MapChangeSetDraftContext,
  MapChangeSetDraftEdge,
  MapChangeSetDraftEvidence,
  MapChangeSetDraftNode,
  MapChangeSetDraftUnconfirmedItem,
  MapChangeSetDraftUnsupportedFormat,
} from "@/src/control-server/analysis/change-set-draft.js";
import {
  normalizeRepositoryRelativePath,
  toRepositoryRelativePath,
} from "./repository-identity.js";
import {
  parseProjectId,
  parseTaskId,
} from "@/src/shared/contracts.js";
import {
  ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE,
  ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE,
  ANALYZER_DRAFT_TRANSPORT_SCHEMA_VERSION,
  type AnalyzerDraftTransportField,
} from "./analysis-draft-transport.js";
import {
  assertKnownFields,
  fail,
  hasOwnDataProperty,
  isPlainRecord,
  optionalField,
  parseOpaqueText,
  readDataProperty,
  requireField,
} from "./analysis-draft-input.js";

type ParsedAnalyzerChange = Readonly<{
  path: string;
  changeKind: "DIRECTORY" | "FILE";
  operation: "ADD" | "MODIFY" | "DELETE" | "RENAME";
  entryKind: "DIRECTORY" | "FILE" | "SYMLINK" | "SUBMODULE";
  mode: string;
  objectId: string;
  previousPath?: string;
}>;

type ParsedAnalyzerTreeEntry = Readonly<{
  path: string;
  mode: string;
  objectId: string;
  entryKind: ParsedAnalyzerChange["entryKind"];
}>;

type ParsedAnalyzerGitTree = Readonly<{
  commitSha: string;
  treeSha: string;
  entries: readonly ParsedAnalyzerTreeEntry[];
}>;

type ParsedAnalyzerResult = Readonly<{
  analyzerId: string;
  interfaceVersion: number;
  analyzerVersion: string;
  analysisMode: "INITIAL" | "INCREMENTAL";
  analysisScope: Readonly<{
    mode: "INITIAL" | "INCREMENTAL";
    kind: "REPOSITORY" | "CHANGED_PATHS";
    paths: readonly string[];
  }>;
  baseCommitSha: string;
  targetCommitSha: string;
  gitTreeSha: string;
  unsupportedFormats: readonly MapChangeSetDraftUnsupportedFormat[];
  unconfirmedItems: readonly MapChangeSetDraftUnconfirmedItem[];
  changeProposals: readonly ParsedAnalyzerChange[];
  gitTree?: ParsedAnalyzerGitTree;
  directories?: readonly ParsedAnalyzerTreeEntry[];
  files?: readonly ParsedAnalyzerTreeEntry[];
}>;

type ParsedInput = Readonly<{
  analyzerResult: unknown;
  context: MapChangeSetDraftContext;
  repositoryRoot?: unknown;
}>;

const ANALYZER_RESULT_FIELDS = [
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
] as const;

const CONTEXT_FIELDS = [
  "projectId",
  "repositoryId",
  "taskId",
  "baseMapVersionId",
  "repositoryRoot",
] as const;

const WRAPPER_FIELDS = [
  "analyzerResult",
  "result",
  ...CONTEXT_FIELDS,
] as const;

function parseSha(value: unknown): string {
  const parsed = parseOpaqueText(value, "analyzerResult");
  if (!/^[0-9a-f]{40,64}$/iu.test(parsed)) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  return parsed.toLowerCase();
}

function isWindowsAbsolute(value: string): boolean {
  return /^[A-Za-z]:[\\/]/u.test(value) || value.startsWith("\\\\");
}

function parsePath(value: unknown, repositoryRoot: unknown): string {
  if (typeof value !== "string") {
    return fail(ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE, "path");
  }

  let candidate = value;
  if (isAbsolute(value) || isWindowsAbsolute(value)) {
    if (repositoryRoot === undefined) {
      return fail(ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE, "repositoryRoot");
    }
    try {
      candidate = toRepositoryRelativePath(repositoryRoot, value);
    } catch {
      return fail(ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE, "path");
    }
  }

  try {
    const normalized = normalizeRepositoryRelativePath(candidate);
    if (normalized === ".") {
      return fail(ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE, "path");
    }
    return normalized;
  } catch {
    return fail(ANALYZER_DRAFT_TRANSPORT_PATH_INVALID_CODE, "path");
  }
}

function parseList(
  value: unknown,
  field: AnalyzerDraftTransportField,
): readonly unknown[] {
  if (!Array.isArray(value)) return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, field);
  return value;
}

function parseOperation(value: unknown): ParsedAnalyzerChange["operation"] {
  if (
    value === "ADD" ||
    value === "MODIFY" ||
    value === "DELETE" ||
    value === "RENAME"
  ) {
    return value;
  }
  return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
}

function parseEntryKind(value: unknown): ParsedAnalyzerChange["entryKind"] {
  if (
    value === "DIRECTORY" ||
    value === "FILE" ||
    value === "SYMLINK" ||
    value === "SUBMODULE"
  ) {
    return value;
  }
  return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
}

function parseAnalysisScope(
  value: unknown,
  repositoryRoot: unknown,
): ParsedAnalyzerResult["analysisScope"] {
  if (!isPlainRecord(value)) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  assertKnownFields(
    value,
    ["mode", "kind", "paths"],
    ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  );
  const mode = requireField(value, "mode", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE);
  const kind = requireField(value, "kind", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE);
  if (mode !== "INITIAL" && mode !== "INCREMENTAL") {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  if (kind !== "REPOSITORY" && kind !== "CHANGED_PATHS") {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  const paths = parseList(
    requireField(value, "paths", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    "analyzerResult",
  ).map((path) => parsePath(path, repositoryRoot));
  return Object.freeze({
    mode,
    kind,
    paths: Object.freeze(paths),
  });
}

function parseUnconfirmedItems(
  value: unknown,
  repositoryRoot: unknown,
): readonly MapChangeSetDraftUnconfirmedItem[] {
  const parsed = parseList(value, "analyzerResult").map((item) => {
    if (!isPlainRecord(item)) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    assertKnownFields(
      item,
      ["path", "reason"],
      ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
    );
    const reason = requireField(item, "reason", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE);
    if (reason !== "UNREADABLE_FILE") {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    return Object.freeze({
      path: parsePath(
        requireField(item, "path", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
        repositoryRoot,
      ),
      reason,
    });
  });
  return Object.freeze(parsed);
}

function parseUnsupportedFormats(
  value: unknown,
  repositoryRoot: unknown,
): readonly MapChangeSetDraftUnsupportedFormat[] {
  const parsed = parseList(value, "analyzerResult").map((item) => {
    if (!isPlainRecord(item)) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    assertKnownFields(
      item,
      ["path", "format"],
      ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
    );
    const format = requireField(item, "format", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE);
    if (format !== "BINARY" && format !== "SYMLINK" && format !== "SUBMODULE") {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    return Object.freeze({
      path: parsePath(
        requireField(item, "path", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
        repositoryRoot,
      ),
      format,
    });
  });
  return Object.freeze(parsed);
}

function parseChanges(
  value: unknown,
  repositoryRoot: unknown,
): readonly ParsedAnalyzerChange[] {
  const parsed = parseList(value, "analyzerResult").map((change) => {
    if (!isPlainRecord(change)) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    assertKnownFields(
      change,
      ["path", "changeKind", "operation", "entryKind", "mode", "objectId", "previousPath"],
      ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
    );
    const changeKind = requireField(change, "changeKind", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE);
    if (changeKind !== "DIRECTORY" && changeKind !== "FILE") {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    const entryKind = parseEntryKind(
      requireField(change, "entryKind", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    );
    if (
      (changeKind === "DIRECTORY" && entryKind !== "DIRECTORY") ||
      (changeKind === "FILE" && entryKind === "DIRECTORY")
    ) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    const mode = parseOpaqueText(
      requireField(change, "mode", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
      "analyzerResult",
    );
    if (!/^[0-7]{6}$/u.test(mode)) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    const previousPath = optionalField(
      change,
      "previousPath",
    );
    return Object.freeze({
      path: parsePath(
        requireField(change, "path", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
        repositoryRoot,
      ),
      changeKind,
      operation: parseOperation(
        requireField(change, "operation", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
      ),
      entryKind,
      mode,
      objectId: parseSha(
        requireField(change, "objectId", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
      ),
      ...(previousPath === undefined
        ? {}
        : { previousPath: parsePath(previousPath, repositoryRoot) }),
    });
  });
  return Object.freeze(parsed);
}

function parseTreeEntry(
  value: unknown,
  repositoryRoot: unknown,
): ParsedAnalyzerTreeEntry {
  if (!isPlainRecord(value)) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  assertKnownFields(
    value,
    ["path", "mode", "objectId", "entryKind"],
    ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  );
  const mode = parseOpaqueText(
    requireField(value, "mode", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    "analyzerResult",
  );
  if (!/^[0-7]{6}$/u.test(mode)) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  return Object.freeze({
    path: parsePath(
      requireField(value, "path", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
      repositoryRoot,
    ),
    mode,
    objectId: parseSha(
      requireField(value, "objectId", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    ),
    entryKind: parseEntryKind(
      requireField(value, "entryKind", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    ),
  });
}

function parseTreeEntries(
  value: unknown,
  repositoryRoot: unknown,
): readonly ParsedAnalyzerTreeEntry[] {
  return Object.freeze(
    parseList(value, "analyzerResult").map((entry) =>
      parseTreeEntry(entry, repositoryRoot),
    ),
  );
}

function parseGitTree(
  value: unknown,
  repositoryRoot: unknown,
): ParsedAnalyzerGitTree {
  if (!isPlainRecord(value)) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  assertKnownFields(
    value,
    ["commitSha", "treeSha", "entries"],
    ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  );
  return Object.freeze({
    commitSha: parseSha(
      requireField(value, "commitSha", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    ),
    treeSha: parseSha(
      requireField(value, "treeSha", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    ),
    entries: parseTreeEntries(
      requireField(value, "entries", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
      repositoryRoot,
    ),
  });
}

function treeEntryKey(entry: ParsedAnalyzerTreeEntry): string {
  return `${entry.path}\u0000${entry.mode}\u0000${entry.objectId}\u0000${entry.entryKind}`;
}

function uniqueTreeEntries(
  entries: readonly ParsedAnalyzerTreeEntry[],
): ReadonlyMap<string, ParsedAnalyzerTreeEntry> {
  const byPath = new Map<string, ParsedAnalyzerTreeEntry>();
  for (const entry of entries) {
    if (byPath.has(entry.path)) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    byPath.set(entry.path, entry);
  }
  return byPath;
}

function assertSameTreeEntrySet(
  expected: readonly ParsedAnalyzerTreeEntry[],
  actual: readonly ParsedAnalyzerTreeEntry[],
): void {
  const expectedKeys = new Set(expected.map(treeEntryKey));
  const actualKeys = new Set(actual.map(treeEntryKey));
  if (
    expectedKeys.size !== expected.length ||
    actualKeys.size !== actual.length ||
    expectedKeys.size !== actualKeys.size ||
    [...expectedKeys].some((key) => !actualKeys.has(key))
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
}

function assertInitialAnalyzerCoverage(result: ParsedAnalyzerResult): void {
  if (
    result.analysisScope.kind !== "REPOSITORY" ||
    result.gitTree === undefined ||
    result.directories === undefined ||
    result.files === undefined
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  const { gitTree, directories, files } = result;
  if (
    result.baseCommitSha !== result.targetCommitSha ||
    gitTree.commitSha !== result.targetCommitSha ||
    gitTree.treeSha !== result.gitTreeSha
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }

  const treeByPath = uniqueTreeEntries(gitTree.entries);
  const scopePaths = new Set(result.analysisScope.paths);
  if (
    scopePaths.size !== result.analysisScope.paths.length ||
    scopePaths.size !== treeByPath.size ||
    [...scopePaths].some((path) => !treeByPath.has(path)) ||
    [...treeByPath.keys()].some((path) => !scopePaths.has(path))
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }

  for (const entry of directories) {
    if (entry.entryKind !== "DIRECTORY") {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
  }
  for (const entry of files) {
    if (entry.entryKind === "DIRECTORY") {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
  }
  uniqueTreeEntries(directories);
  uniqueTreeEntries(files);
  uniqueTreeEntries([...directories, ...files]);
  assertSameTreeEntrySet(gitTree.entries, [...directories, ...files]);

  const changesByPath = new Map<string, ParsedAnalyzerChange>();
  for (const change of result.changeProposals) {
    if (changesByPath.has(change.path)) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    const treeEntry = treeByPath.get(change.path);
    if (
      treeEntry === undefined ||
      change.operation !== "ADD" ||
      change.previousPath !== undefined ||
      change.mode !== treeEntry.mode ||
      change.objectId !== treeEntry.objectId ||
      change.entryKind !== treeEntry.entryKind ||
      (change.changeKind === "DIRECTORY") !== (treeEntry.entryKind === "DIRECTORY")
    ) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    changesByPath.set(change.path, change);
  }
  if (
    changesByPath.size !== treeByPath.size ||
    [...treeByPath.keys()].some((path) => !changesByPath.has(path))
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }

  const unsupportedPaths = new Set<string>();
  for (const item of result.unsupportedFormats) {
    if (unsupportedPaths.has(item.path)) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    const treeEntry = treeByPath.get(item.path);
    if (
      treeEntry === undefined ||
      (item.format === "SYMLINK" && treeEntry.entryKind !== "SYMLINK") ||
      (item.format === "SUBMODULE" && treeEntry.entryKind !== "SUBMODULE") ||
      (item.format === "BINARY" && treeEntry.entryKind !== "FILE")
    ) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    unsupportedPaths.add(item.path);
  }

  const unconfirmedPaths = new Set<string>();
  for (const item of result.unconfirmedItems) {
    if (
      unconfirmedPaths.has(item.path) ||
      treeByPath.get(item.path)?.entryKind !== "FILE"
    ) {
      return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
    }
    unconfirmedPaths.add(item.path);
  }
}

function parseAnalyzerResult(
  value: unknown,
  repositoryRoot: unknown,
): ParsedAnalyzerResult {
  if (!isPlainRecord(value)) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  assertKnownFields(
    value,
    ANALYZER_RESULT_FIELDS,
    ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  );
  const analyzerId = parseOpaqueText(
    requireField(value, "analyzerId", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    "analyzerResult",
  );
  const interfaceVersion = requireField(
    value,
    "interfaceVersion",
    ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE,
  );
  if (
    typeof interfaceVersion !== "number" ||
    !Number.isSafeInteger(interfaceVersion) ||
    interfaceVersion < 1
  ) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  const analyzerVersion = parseOpaqueText(
    requireField(value, "analyzerVersion", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    "analyzerResult",
  );
  const analysisMode = requireField(
    value,
    "analysisMode",
    ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE,
  );
  if (analysisMode !== "INITIAL" && analysisMode !== "INCREMENTAL") {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  const analysisScope = parseAnalysisScope(
    requireField(value, "analysisScope", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    repositoryRoot,
  );
  if (analysisScope.mode !== analysisMode) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }

  const baseCommitSha = parseSha(
    requireField(value, "baseCommitSha", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
  );
  const targetCommitSha = parseSha(
    requireField(value, "targetCommitSha", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
  );
  const gitTreeSha = parseSha(
    requireField(value, "gitTreeSha", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
  );

  // These fields are required by the existing Analyzer contract but are
  // intentionally not copied into the wire Draft. They may contain local
  // tree entries; the explicit projection below drops them.
  const gitTreeValue = requireField(value, "gitTree", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE);
  const directoriesValue = requireField(value, "directories", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE);
  const filesValue = requireField(value, "files", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE);

  const unsupportedFormats = parseUnsupportedFormats(
    requireField(value, "unsupportedFormats", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    repositoryRoot,
  );
  const unconfirmedItems = parseUnconfirmedItems(
    requireField(value, "unconfirmedItems", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    repositoryRoot,
  );
  const changeProposals = parseChanges(
    requireField(value, "changeProposals", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    repositoryRoot,
  );
  const parsed = Object.freeze({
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
    ...(analysisMode === "INITIAL"
      ? {
          gitTree: parseGitTree(gitTreeValue, repositoryRoot),
          directories: parseTreeEntries(directoriesValue, repositoryRoot),
          files: parseTreeEntries(filesValue, repositoryRoot),
        }
      : {}),
  });
  if (analysisMode === "INITIAL") {
    assertInitialAnalyzerCoverage(parsed);
  }

  return parsed;
}

function parseContext(value: unknown): ParsedInput["context"] & { repositoryRoot?: unknown } {
  if (!isPlainRecord(value)) return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "context");
  assertKnownFields(
    value,
    CONTEXT_FIELDS,
    ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  );
  const projectId = parseProjectId(
    requireField(value, "projectId", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
  );
  const repositoryId = parseOpaqueText(
    requireField(value, "repositoryId", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    "context",
  );
  const taskIdValue = optionalField(
    value,
    "taskId",
  );
  const baseMapVersionId = optionalField(
    value,
    "baseMapVersionId",
  );
  const repositoryRoot = optionalField(
    value,
    "repositoryRoot",
  );
  const taskId =
    taskIdValue === undefined ? undefined : parseTaskId(taskIdValue);
  const parsedBaseMapVersionId =
    baseMapVersionId === undefined
      ? undefined
      : parseOpaqueText(baseMapVersionId, "context");
  return Object.freeze({
    projectId,
    repositoryId,
    ...(taskId === undefined ? {} : { taskId }),
    ...(parsedBaseMapVersionId === undefined
      ? {}
      : { baseMapVersionId: parsedBaseMapVersionId }),
    ...(repositoryRoot === undefined ? {} : { repositoryRoot }),
  });
}

function parseInput(first: unknown, second: unknown): ParsedInput {
  if (second !== undefined) {
    const context = parseContext(second);
    return Object.freeze({
      analyzerResult: first,
      context,
      ...(context.repositoryRoot === undefined
        ? {}
        : { repositoryRoot: context.repositoryRoot }),
    });
  }
  if (!isPlainRecord(first)) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "input");
  }
  assertKnownFields(
    first,
    WRAPPER_FIELDS,
    ANALYZER_DRAFT_TRANSPORT_ALLOWLIST_VIOLATION_CODE,
  );
  const hasAnalyzerResult = hasOwnDataProperty(first, "analyzerResult");
  const hasResult = hasOwnDataProperty(first, "result");
  if (hasAnalyzerResult === hasResult) {
    return fail(ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE, "analyzerResult");
  }
  const analyzerResult = readDataProperty(
    first,
    hasAnalyzerResult ? "analyzerResult" : "result",
  );
  const contextRecord: Record<string, unknown> = {
    projectId: requireField(first, "projectId", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    repositoryId: requireField(first, "repositoryId", ANALYZER_DRAFT_TRANSPORT_INPUT_INVALID_CODE),
    ...(hasOwnDataProperty(first, "taskId")
      ? { taskId: readDataProperty(first, "taskId") }
      : {}),
    ...(hasOwnDataProperty(first, "baseMapVersionId")
      ? { baseMapVersionId: readDataProperty(first, "baseMapVersionId") }
      : {}),
    ...(hasOwnDataProperty(first, "repositoryRoot")
      ? { repositoryRoot: readDataProperty(first, "repositoryRoot") }
      : {}),
  };
  return parseInput(analyzerResult, contextRecord);
}

function identityKey(nodeKind: "DIRECTORY" | "FILE", path: string): string {
  return `${nodeKind.toLowerCase()}:${path}`;
}

function parentPath(path: string): string | undefined {
  const separator = path.lastIndexOf("/");
  return separator <= 0 ? undefined : path.slice(0, separator);
}

function createNodes(
  changes: readonly ParsedAnalyzerChange[],
  unconfirmedItems: readonly MapChangeSetDraftUnconfirmedItem[],
): readonly MapChangeSetDraftNode[] {
  const unconfirmedPaths = new Set(unconfirmedItems.map((item) => item.path));
  return Object.freeze(
    changes
      .filter((change) => !unconfirmedPaths.has(change.path))
      .map((change) =>
        Object.freeze({
          mapKind: "REPOSITORY_CODE_GRAPH" as const,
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
      ),
  );
}

function createEdges(
  nodes: readonly MapChangeSetDraftNode[],
): readonly MapChangeSetDraftEdge[] {
  return Object.freeze(
    nodes.flatMap((node) => {
      const parent = parentPath(node.path);
      if (parent === undefined) return [];
      return [
        Object.freeze({
          sourceIdentityKey: identityKey("DIRECTORY", parent),
          targetIdentityKey: node.identityKey,
          relationKind: "CONTAINS" as const,
          operation: node.operation,
          status: "PROPOSED" as const,
        }),
      ];
    }),
  );
}

function createEvidence(
  result: ParsedAnalyzerResult,
): readonly MapChangeSetDraftEvidence[] {
  return Object.freeze([
    Object.freeze({
      evidenceKind: "ANALYZER_RESULT" as const,
      sourceKind: "GENERIC_ANALYZER" as const,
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

/** Convert a local Analyzer result to the explicit, safe Draft allowlist. */
export function createAnalyzerDraftTransportPayload(
  first: unknown,
  second?: unknown,
): MapChangeSetDraft {
  const input = parseInput(first, second);
  const result = parseAnalyzerResult(input.analyzerResult, input.repositoryRoot);
  const nodes = createNodes(result.changeProposals, result.unconfirmedItems);
  return Object.freeze({
    schemaVersion: ANALYZER_DRAFT_TRANSPORT_SCHEMA_VERSION,
    projectId: parseProjectId(input.context.projectId),
    repositoryId: parseOpaqueText(input.context.repositoryId, "context"),
    ...(input.context.taskId === undefined
      ? {}
      : { taskId: parseTaskId(input.context.taskId) }),
    ...(input.context.baseMapVersionId === undefined
      ? {}
      : {
          baseMapVersionId: parseOpaqueText(
            input.context.baseMapVersionId,
            "context",
          ),
        }),
    mapKind: "REPOSITORY_CODE_GRAPH" as const,
    applyStatus: "PROPOSED" as const,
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
    unsupportedFormats: result.unsupportedFormats,
    unconfirmedItems: result.unconfirmedItems,
  });
}

export const buildAnalyzerDraftTransportPayload =
  createAnalyzerDraftTransportPayload;
export const serializeAnalyzerResultForTransport =
  createAnalyzerDraftTransportPayload;
export const createAnalyzerDraftPayload = createAnalyzerDraftTransportPayload;
