/** Version shared by every analyzer implementation. */
export const ANALYZER_INTERFACE_VERSION = 1 as const;
export const GENERIC_ANALYZER_ID = "generic" as const;
export const GENERIC_ANALYZER_VERSION = "1.0.0" as const;
export const GENERIC_ANALYZER_INTERFACE_VERSION =
  ANALYZER_INTERFACE_VERSION;

export const GENERIC_ANALYZER_INPUT_INVALID_CODE =
  "GENERIC_ANALYZER_INPUT_INVALID" as const;
export const GENERIC_ANALYZER_CONFIGURATION_INVALID_CODE =
  "GENERIC_ANALYZER_CONFIGURATION_INVALID" as const;
export const GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE =
  "GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID" as const;
export const GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE =
  "GENERIC_ANALYZER_GIT_COMMAND_FAILED" as const;
export const GENERIC_ANALYZER_GIT_TREE_INVALID_CODE =
  "GENERIC_ANALYZER_GIT_TREE_INVALID" as const;
export const GENERIC_ANALYZER_PATH_INVALID_CODE =
  "GENERIC_ANALYZER_PATH_INVALID" as const;

export type GenericAnalyzerErrorCode =
  | typeof GENERIC_ANALYZER_INPUT_INVALID_CODE
  | typeof GENERIC_ANALYZER_CONFIGURATION_INVALID_CODE
  | typeof GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE
  | typeof GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE
  | typeof GENERIC_ANALYZER_GIT_TREE_INVALID_CODE
  | typeof GENERIC_ANALYZER_PATH_INVALID_CODE;

const ERROR_MESSAGES: Readonly<Record<GenericAnalyzerErrorCode, string>> = {
  [GENERIC_ANALYZER_INPUT_INVALID_CODE]:
    "Generic Analyzer input is invalid.",
  [GENERIC_ANALYZER_CONFIGURATION_INVALID_CODE]:
    "Generic Analyzer configuration is invalid.",
  [GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE]:
    "Generic Analyzer Repository root is invalid.",
  [GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE]:
    "Generic Analyzer Git operation failed.",
  [GENERIC_ANALYZER_GIT_TREE_INVALID_CODE]:
    "Generic Analyzer Git tree is invalid.",
  [GENERIC_ANALYZER_PATH_INVALID_CODE]:
    "Generic Analyzer Repository relative Path is invalid.",
};

/** Errors never contain caller-provided values or local paths. */
export class GenericAnalyzerError extends Error {
  constructor(readonly code: GenericAnalyzerErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "GenericAnalyzerError";
  }
}

export type AnalyzerDescriptor = Readonly<{
  analyzerId: string;
  interfaceVersion: number;
  analyzerVersion: string;
}>;

/** Common contract implemented by the generic and future analyzers. */
export interface Analyzer<Result = unknown> {
  readonly analyzerId: string;
  readonly interfaceVersion: number;
  readonly analyzerVersion: string;
  analyze(input: unknown): Result;
}

export type GenericAnalyzerInput = Readonly<{
  repositoryRoot: unknown;
  baseCommitSha?: unknown;
  analysisMode?: unknown;
  targetCommitSha?: unknown;
}>;

export type GenericAnalyzerGitRunner = (
  args: readonly string[],
  cwd: string,
) => string;

export type GenericAnalyzerOptions = Readonly<{
  runGit?: GenericAnalyzerGitRunner;
}>;

export type GenericTreeEntryKind =
  | "DIRECTORY"
  | "FILE"
  | "SYMLINK"
  | "SUBMODULE";

export type GenericGitTreeEntry = Readonly<{
  path: string;
  mode: string;
  objectId: string;
  entryKind: GenericTreeEntryKind;
}>;

export type GenericDirectoryEntry = Readonly<
  GenericGitTreeEntry & {
    entryKind: "DIRECTORY";
  }
>;

export type GenericFileEntry = Readonly<
  GenericGitTreeEntry & {
    entryKind: "FILE" | "SYMLINK" | "SUBMODULE";
  }
>;

export type GenericAnalyzerUnsupportedFormat =
  | "BINARY"
  | "SYMLINK"
  | "SUBMODULE";

export type GenericAnalyzerUnsupportedFormatEntry = Readonly<{
  path: string;
  format: GenericAnalyzerUnsupportedFormat;
}>;

export type GenericAnalyzerUnconfirmedReason = "UNREADABLE_FILE";

export type GenericAnalyzerUnconfirmedItem = Readonly<{
  path: string;
  reason: GenericAnalyzerUnconfirmedReason;
}>;

export type GenericAnalyzerAnalysisScope = Readonly<{
  mode: GenericAnalyzerMode;
  kind: "REPOSITORY" | "CHANGED_PATHS";
  paths: readonly string[];
}>;

export type GenericAnalyzerChange = Readonly<{
  path: string;
  changeKind: "DIRECTORY" | "FILE";
  operation: "ADD" | "MODIFY" | "DELETE" | "RENAME";
  entryKind: GenericTreeEntryKind;
  mode: string;
  objectId: string;
  previousPath?: string;
}>;

export type GenericAnalyzerMode = "INITIAL" | "INCREMENTAL";

export type GenericGitTree = Readonly<{
  commitSha: string;
  treeSha: string;
  entries: readonly GenericGitTreeEntry[];
}>;

export type GenericAnalyzerResult = Readonly<{
  analyzerId: typeof GENERIC_ANALYZER_ID;
  interfaceVersion: typeof ANALYZER_INTERFACE_VERSION;
  analyzerVersion: typeof GENERIC_ANALYZER_VERSION;
  analysisMode: GenericAnalyzerMode;
  analysisScope: GenericAnalyzerAnalysisScope;
  baseCommitSha: string;
  targetCommitSha: string;
  gitTreeSha: string;
  gitTree: GenericGitTree;
  directories: readonly GenericDirectoryEntry[];
  files: readonly GenericFileEntry[];
  unsupportedFormats: readonly GenericAnalyzerUnsupportedFormatEntry[];
  unconfirmedItems: readonly GenericAnalyzerUnconfirmedItem[];
  changeProposals: readonly GenericAnalyzerChange[];
}>;

export interface GenericAnalyzer
  extends Analyzer<GenericAnalyzerResult>, AnalyzerDescriptor {
  readonly analyzerId: typeof GENERIC_ANALYZER_ID;
  readonly interfaceVersion: typeof ANALYZER_INTERFACE_VERSION;
  readonly analyzerVersion: typeof GENERIC_ANALYZER_VERSION;
}
