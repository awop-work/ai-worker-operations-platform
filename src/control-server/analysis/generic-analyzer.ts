import { spawnSync } from "node:child_process";
import {
  closeSync,
  lstatSync,
  openSync,
  realpathSync,
} from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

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

const MAX_REPOSITORY_ROOT_LENGTH = 16_384;
const MAX_REVISION_LENGTH = 512;
const MAX_TREE_ENTRY_LENGTH = 16_384;
const MAX_GIT_OUTPUT_BYTES = 64 * 1024 * 1024;
const MAX_BLOB_CLASSIFICATION_PREFIX_BYTES = 8 * 1024;
const GIT_COMMAND_PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
const GIT_ENV = {
  NODE_ENV: "production",
  PATH: GIT_COMMAND_PATH,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
  LC_ALL: "C",
} satisfies NodeJS.ProcessEnv;

const ANALYZER_INPUT_FIELDS = new Set([
  "repositoryRoot",
  "baseCommitSha",
  "analysisMode",
  "targetCommitSha",
]);

function fail(code: GenericAnalyzerErrorCode): never {
  throw new GenericAnalyzerError(code);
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

function readOwnProperty(
  value: Record<string, unknown>,
  field: string,
): { present: boolean; value?: unknown } {
  try {
    if (!Object.prototype.hasOwnProperty.call(value, field)) {
      return { present: false };
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
    }
    return { present: true, value: descriptor.value };
  } catch {
    return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
  }
}

function parseInput(value: unknown): {
  repositoryRoot: unknown;
  baseCommitSha?: unknown;
  analysisMode?: unknown;
  targetCommitSha?: unknown;
} {
  if (!isPlainRecord(value)) return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
  }
  for (const field of fields) {
    if (typeof field !== "string" || !ANALYZER_INPUT_FIELDS.has(field)) {
      return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
    }
    const descriptor = readOwnProperty(value, field);
    if (!descriptor.present) return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
    if (field === "baseCommitSha" && descriptor.value === undefined) {
      return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
    }
  }

  const repositoryRoot = readOwnProperty(value, "repositoryRoot");
  if (!repositoryRoot.present || repositoryRoot.value === undefined) {
    return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
  }
  const baseCommitSha = readOwnProperty(value, "baseCommitSha");
  const analysisMode = readOwnProperty(value, "analysisMode");
  const targetCommitSha = readOwnProperty(value, "targetCommitSha");
  return {
    repositoryRoot: repositoryRoot.value,
    ...(baseCommitSha.present ? { baseCommitSha: baseCommitSha.value } : {}),
    ...(analysisMode.present ? { analysisMode: analysisMode.value } : {}),
    ...(targetCommitSha.present
      ? { targetCommitSha: targetCommitSha.value }
      : {}),
  };
}

function isWindowsAbsolute(value: string): boolean {
  return /^[A-Za-z]:[\\/]/u.test(value) || value.startsWith("\\\\");
}

function parseAbsolutePath(value: unknown, code: GenericAnalyzerErrorCode): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_REPOSITORY_ROOT_LENGTH ||
    value.includes("\u0000") ||
    !isAbsolute(value) ||
    isWindowsAbsolute(value)
  ) {
    return fail(code);
  }
  return value;
}

function parseRepositoryRoot(value: unknown): string {
  const root = parseAbsolutePath(
    value,
    GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE,
  );
  try {
    const canonicalRoot = realpathSync(root);
    if (!lstatSync(canonicalRoot).isDirectory()) {
      return fail(GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE);
    }
    return canonicalRoot;
  } catch {
    return fail(GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE);
  }
}

/** Normalize a repository-relative path to slash-separated, root-based form. */
export function normalizeRepositoryRelativePath(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    return fail(GENERIC_ANALYZER_PATH_INVALID_CODE);
  }
  if (value.includes("\u0000")) {
    return fail(GENERIC_ANALYZER_PATH_INVALID_CODE);
  }
  if (
    value.startsWith("/") ||
    value.startsWith("\\") ||
    isWindowsAbsolute(value)
  ) {
    return fail(GENERIC_ANALYZER_PATH_INVALID_CODE);
  }

  const normalizedSegments: string[] = [];
  for (const segment of value.replaceAll("\\", "/").split("/")) {
    if (segment.length === 0 || segment === ".") continue;
    if (segment === "..") {
      if (normalizedSegments.length === 0) {
        return fail(GENERIC_ANALYZER_PATH_INVALID_CODE);
      }
      normalizedSegments.pop();
      continue;
    }
    normalizedSegments.push(segment);
  }
  return normalizedSegments.length === 0
    ? "."
    : normalizedSegments.join("/");
}

/** Convert a local absolute path to the same safe relative representation. */
export function toRepositoryRelativePath(
  repositoryRoot: unknown,
  candidatePath: unknown,
): string {
  const root = parseAbsolutePath(
    repositoryRoot,
    GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE,
  );
  const candidate = parseAbsolutePath(
    candidatePath,
    GENERIC_ANALYZER_PATH_INVALID_CODE,
  );
  const relativePath = relative(resolve(root), resolve(candidate));
  if (
    relativePath === "" ||
    relativePath === "."
  ) {
    return ".";
  }
  if (relativePath === ".." || relativePath.startsWith(`..${"/"}`)) {
    return fail(GENERIC_ANALYZER_PATH_INVALID_CODE);
  }
  return normalizeRepositoryRelativePath(relativePath);
}

function parseRevision(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_REVISION_LENGTH ||
    value !== value.trim() ||
    value.includes("\u0000") ||
    /[\u0001-\u001f\u007f\s]/u.test(value)
  ) {
    return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
  }
  return value;
}

function parseAnalysisMode(value: unknown): GenericAnalyzerMode {
  if (value === undefined) return "INITIAL";
  if (value === "INITIAL" || value === "INCREMENTAL") return value;
  return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
}

function parseOptions(value: GenericAnalyzerOptions): GenericAnalyzerGitRunner {
  if (!isPlainRecord(value)) {
    return fail(GENERIC_ANALYZER_CONFIGURATION_INVALID_CODE);
  }
  const fields = Reflect.ownKeys(value);
  if (
    fields.some(
      (field) => typeof field !== "string" || field !== "runGit",
    )
  ) {
    return fail(GENERIC_ANALYZER_CONFIGURATION_INVALID_CODE);
  }
  const runGit = readOwnProperty(value, "runGit");
  if (!runGit.present || runGit.value === undefined) {
    return defaultGitRunner;
  }
  if (typeof runGit.value !== "function") {
    return fail(GENERIC_ANALYZER_CONFIGURATION_INVALID_CODE);
  }
  return runGit.value as GenericAnalyzerGitRunner;
}

function defaultGitRunner(args: readonly string[], cwd: string): string {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: GIT_ENV,
    // Tree and diff output can be larger than Node's default, but must still
    // have a finite process boundary. Blob classification uses the bounded
    // pipe below so it does not route the whole Blob through this string
    // buffer.
    maxBuffer: MAX_GIT_OUTPUT_BYTES,
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (
    result.error !== undefined ||
    result.status !== 0 ||
    typeof result.stdout !== "string"
  ) {
    return fail(GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE);
  }
  return result.stdout;
}

function runGit(
  runner: GenericAnalyzerGitRunner,
  args: readonly string[],
  cwd: string,
): string {
  try {
    const output = runner(args, cwd);
    if (typeof output !== "string") {
      return fail(GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE);
    }
    return output;
  } catch (error) {
    if (error instanceof GenericAnalyzerError) throw error;
    return fail(GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE);
  }
}

function parseSingleLineOutput(
  output: string,
  code: GenericAnalyzerErrorCode,
): string {
  const value = output.trim();
  if (value.length === 0 || value.includes("\u0000") || value.includes("\n")) {
    return fail(code);
  }
  return value;
}

function parseObjectId(value: string, code: GenericAnalyzerErrorCode): string {
  if (!/^[0-9a-f]{40,64}$/iu.test(value)) return fail(code);
  return value.toLowerCase();
}

function parseGitRepositoryRoot(output: string): string {
  const root = parseSingleLineOutput(
    output,
    GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE,
  );
  try {
    return realpathSync(parseAbsolutePath(
      root,
      GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE,
    ));
  } catch {
    return fail(GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE);
  }
}

function parseTreeEntry(record: string): GenericGitTreeEntry {
  if (record.length > MAX_TREE_ENTRY_LENGTH) {
    return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
  }
  const separator = record.indexOf("\t");
  if (separator <= 0 || separator === record.length - 1) {
    return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
  }
  const metadata = record.slice(0, separator).split(/\s+/u);
  if (metadata.length !== 3) {
    return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
  }
  const [mode, type, objectId] = metadata;
  if (!/^[0-7]{6}$/u.test(mode)) {
    return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
  }
  const normalizedObjectId = parseObjectId(
    objectId,
    GENERIC_ANALYZER_GIT_TREE_INVALID_CODE,
  );
  const path = normalizeRepositoryRelativePath(record.slice(separator + 1));
  if (path === ".") {
    return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
  }

  let entryKind: GenericTreeEntryKind;
  if (type === "tree") {
    entryKind = "DIRECTORY";
  } else if (type === "blob") {
    entryKind = mode === "120000" ? "SYMLINK" : "FILE";
  } else if (type === "commit" && mode === "160000") {
    entryKind = "SUBMODULE";
  } else {
    return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
  }

  return Object.freeze({
    path,
    mode,
    objectId: normalizedObjectId,
    entryKind,
  });
}

function parseGitTree(output: string): readonly GenericGitTreeEntry[] {
  const entries: GenericGitTreeEntry[] = [];
  for (const record of output.split("\u0000")) {
    if (record.length === 0) continue;
    entries.push(parseTreeEntry(record));
  }
  entries.sort(compareTreeEntries);
  return Object.freeze(entries);
}

type GenericGitDiff = Readonly<{
  operation: "ADD" | "MODIFY" | "DELETE" | "RENAME";
  path: string;
  previousPath?: string;
}>;

function parseGitDiff(output: string): readonly GenericGitDiff[] {
  const fields = output.split("\u0000");
  const changes: GenericGitDiff[] = [];
  let index = 0;

  while (index < fields.length) {
    const status = fields[index];
    index += 1;
    if (status === undefined || status.length === 0) break;

    const oldPath = fields[index];
    index += 1;
    if (oldPath === undefined || oldPath.length === 0) {
      return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
    }

    let operation: GenericGitDiff["operation"];
    let path = oldPath;
    let previousPath: string | undefined;
    switch (status[0]) {
      case "A":
        operation = "ADD";
        break;
      case "M":
        operation = "MODIFY";
        break;
      case "D":
        operation = "DELETE";
        break;
      case "R": {
        operation = "RENAME";
        const newPath = fields[index];
        index += 1;
        if (newPath === undefined || newPath.length === 0) {
          return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
        }
        previousPath = normalizeRepositoryRelativePath(oldPath);
        path = newPath;
        break;
      }
      default:
        return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
    }

    const normalizedPath = normalizeRepositoryRelativePath(path);
    if (normalizedPath === ".") {
      return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
    }
    changes.push(
      Object.freeze({
        operation,
        path: normalizedPath,
        ...(previousPath === undefined ? {} : { previousPath }),
      }),
    );
  }

  changes.sort(compareGitDiffs);
  return Object.freeze(changes);
}

function compareGitDiffs(left: GenericGitDiff, right: GenericGitDiff): number {
  if (left.path < right.path) return -1;
  if (left.path > right.path) return 1;
  if (left.operation < right.operation) return -1;
  if (left.operation > right.operation) return 1;
  return (left.previousPath ?? "") < (right.previousPath ?? "")
    ? -1
    : (left.previousPath ?? "") > (right.previousPath ?? "")
      ? 1
      : 0;
}

function compareTreeEntries(
  left: GenericGitTreeEntry,
  right: GenericGitTreeEntry,
): number {
  if (left.path < right.path) return -1;
  if (left.path > right.path) return 1;
  if (left.entryKind < right.entryKind) return -1;
  if (left.entryKind > right.entryKind) return 1;
  return left.objectId < right.objectId
    ? -1
    : left.objectId > right.objectId
      ? 1
      : 0;
}

function asDirectoryEntries(
  entries: readonly GenericGitTreeEntry[],
): readonly GenericDirectoryEntry[] {
  return Object.freeze(
    entries.filter(
      (entry): entry is GenericDirectoryEntry =>
        entry.entryKind === "DIRECTORY",
    ),
  );
}

function asFileEntries(
  entries: readonly GenericGitTreeEntry[],
): readonly GenericFileEntry[] {
  return Object.freeze(
    entries.filter(
      (entry): entry is GenericFileEntry => entry.entryKind !== "DIRECTORY",
    ),
  );
}

function createAnalysisScope(
  mode: GenericAnalyzerMode,
  entries: readonly GenericGitTreeEntry[],
): GenericAnalyzerAnalysisScope {
  return Object.freeze({
    mode,
    kind: mode === "INITIAL" ? "REPOSITORY" : "CHANGED_PATHS",
    paths: Object.freeze(entries.map((entry) => entry.path)),
  });
}

function isMissingWorktreePath(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }
  return error.code === "ENOENT";
}

function isPathWithinRepository(
  repositoryRoot: string,
  candidatePath: string,
): boolean {
  const relativePath = relative(repositoryRoot, candidatePath);
  return (
    relativePath === "" ||
    (!isAbsolute(relativePath) &&
      relativePath !== ".." &&
      !relativePath.startsWith(`..${"/"}`))
  );
}

/**
 * Check the checked-out worktree without following an entry symlink. A file
 * absent from the worktree is not an unreadable file: analysis is anchored to
 * the requested Git tree and the checkout may intentionally be elsewhere.
 */
function isUnreadableWorktreeFile(
  repositoryRoot: string,
  repositoryRelativePath: string,
): boolean {
  const localPath = resolve(repositoryRoot, repositoryRelativePath);
  let stats: ReturnType<typeof lstatSync>;
  try {
    stats = lstatSync(localPath);
  } catch (error) {
    return !isMissingWorktreePath(error);
  }
  if (!stats.isFile()) return true;

  try {
    const canonicalPath = realpathSync(localPath);
    if (!isPathWithinRepository(repositoryRoot, canonicalPath)) return true;
    const descriptor = openSync(localPath, "r");
    closeSync(descriptor);
    return false;
  } catch {
    return true;
  }
}

function readBlobSize(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  objectId: string,
): bigint | undefined {
  try {
    const output = runGit(
      runner,
      ["cat-file", "-s", objectId],
      repositoryRoot,
    );
    const value = parseSingleLineOutput(
      output,
      GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE,
    );
    if (!/^\d+$/u.test(value)) return undefined;
    return BigInt(value);
  } catch (error) {
    if (
      error instanceof GenericAnalyzerError &&
      error.code === GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE
    ) {
      return undefined;
    }
    throw error;
  }
}

/**
 * Read only the bounded classification prefix from a Git Blob.
 *
 * The default Git runner pipes Blob output through a fixed `head -c` bound
 * instead of a child-process string buffer. A large Blob is therefore never
 * materialized in memory or written in full by the analyzer. Injected runners
 * are retained for deterministic unit tests and are sliced before
 * classification.
 */
function readDefaultGitBlobPrefix(
  repositoryRoot: string,
  objectId: string,
  blobSize: bigint,
): Uint8Array | undefined {
  try {
    const prefixLength =
      blobSize > BigInt(MAX_BLOB_CLASSIFICATION_PREFIX_BYTES)
        ? MAX_BLOB_CLASSIFICATION_PREFIX_BYTES
        : Number(blobSize);
    const result = spawnSync(
      "/bin/sh",
      [
        "-c",
        'git cat-file blob "$1" | head -c "$2"',
        "awop-generic-analyzer",
        objectId,
        String(prefixLength),
      ],
      {
        cwd: repositoryRoot,
        env: GIT_ENV,
        encoding: "buffer",
        // The pipe terminates the Blob at the bounded prefix. Keep stderr
        // bounded for the same failure-safe process boundary used by tree
        // and diff commands.
        maxBuffer: MAX_GIT_OUTPUT_BYTES,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    if (
      result.error !== undefined ||
      result.status !== 0 ||
      !Buffer.isBuffer(result.stdout)
    ) {
      return undefined;
    }
    return result.stdout;
  } catch {
    return undefined;
  }
}

function readBlobPrefixForClassification(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  objectId: string,
  blobSize: bigint,
): Uint8Array | undefined {
  if (runner === defaultGitRunner) {
    return readDefaultGitBlobPrefix(repositoryRoot, objectId, blobSize);
  }

  try {
    const blob = runGit(
      runner,
      ["cat-file", "blob", objectId],
      repositoryRoot,
    );
    const prefixLength =
      blobSize > BigInt(MAX_BLOB_CLASSIFICATION_PREFIX_BYTES)
        ? MAX_BLOB_CLASSIFICATION_PREFIX_BYTES
        : Number(blobSize);
    return Buffer.from(
      blob.slice(0, prefixLength),
      "utf8",
    ).subarray(0, prefixLength);
  } catch (error) {
    if (
      error instanceof GenericAnalyzerError &&
      error.code === GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE
    ) {
      return undefined;
    }
    throw error;
  }
}

type GenericAnalyzerMetadata = Readonly<{
  unsupportedFormats: readonly GenericAnalyzerUnsupportedFormatEntry[];
  unconfirmedItems: readonly GenericAnalyzerUnconfirmedItem[];
}>;

function inspectEntries(
  entries: readonly GenericGitTreeEntry[],
  repositoryRoot: string,
  runner: GenericAnalyzerGitRunner,
): GenericAnalyzerMetadata {
  const unsupportedFormats: GenericAnalyzerUnsupportedFormatEntry[] = [];
  const unconfirmedItems: GenericAnalyzerUnconfirmedItem[] = [];

  for (const entry of entries) {
    if (entry.entryKind === "DIRECTORY") continue;

    if (entry.entryKind === "SYMLINK" || entry.entryKind === "SUBMODULE") {
      unsupportedFormats.push(
        Object.freeze({
          path: entry.path,
          format: entry.entryKind,
        }),
      );
      continue;
    }

    const blobSize = readBlobSize(
      runner,
      repositoryRoot,
      entry.objectId,
    );
    const blobPrefix =
      blobSize === undefined
        ? undefined
        : readBlobPrefixForClassification(
            runner,
            repositoryRoot,
            entry.objectId,
            blobSize,
          );
    if (
      blobSize === undefined ||
      blobPrefix === undefined ||
      isUnreadableWorktreeFile(repositoryRoot, entry.path)
    ) {
      unconfirmedItems.push(
        Object.freeze({
          path: entry.path,
          reason: "UNREADABLE_FILE",
        }),
      );
    }
    if (blobPrefix !== undefined && blobPrefix.includes(0)) {
      unsupportedFormats.push(
        Object.freeze({
          path: entry.path,
          format: "BINARY",
        }),
      );
    }
  }

  return Object.freeze({
    unsupportedFormats: Object.freeze(unsupportedFormats),
    unconfirmedItems: Object.freeze(unconfirmedItems),
  });
}

function createChangeProposals(
  entries: readonly GenericGitTreeEntry[],
): readonly GenericAnalyzerChange[] {
  const proposals = entries.map((entry) =>
    Object.freeze({
      path: entry.path,
      changeKind: entry.entryKind === "DIRECTORY" ? "DIRECTORY" : "FILE",
      operation: "ADD",
      entryKind: entry.entryKind,
      mode: entry.mode,
      objectId: entry.objectId,
    } satisfies GenericAnalyzerChange),
  );
  return Object.freeze(proposals);
}

function createDiffChangeProposals(
  changes: readonly GenericGitDiff[],
  baseEntries: readonly GenericGitTreeEntry[],
  targetEntries: readonly GenericGitTreeEntry[],
): readonly GenericAnalyzerChange[] {
  const baseByPath = new Map(baseEntries.map((entry) => [entry.path, entry]));
  const targetByPath = new Map(targetEntries.map((entry) => [entry.path, entry]));

  const proposals = changes.map((change) => {
    const entry =
      change.operation === "DELETE"
        ? baseByPath.get(change.path)
        : targetByPath.get(change.path);
    if (entry === undefined) {
      return fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
    }
    return Object.freeze({
      path: change.path,
      changeKind: entry.entryKind === "DIRECTORY" ? "DIRECTORY" : "FILE",
      operation: change.operation,
      entryKind: entry.entryKind,
      mode: entry.mode,
      objectId: entry.objectId,
      ...(change.previousPath === undefined
        ? {}
        : { previousPath: change.previousPath }),
    } satisfies GenericAnalyzerChange);
  });
  return Object.freeze(proposals);
}

function entriesForDiff(
  changes: readonly GenericGitDiff[],
  baseEntries: readonly GenericGitTreeEntry[],
  targetEntries: readonly GenericGitTreeEntry[],
): readonly GenericGitTreeEntry[] {
  const baseByPath = new Map(baseEntries.map((entry) => [entry.path, entry]));
  const targetByPath = new Map(targetEntries.map((entry) => [entry.path, entry]));
  const entries = changes.map((change) => {
    const entry =
      change.operation === "DELETE"
        ? baseByPath.get(change.path)
        : targetByPath.get(change.path);
    return entry ?? fail(GENERIC_ANALYZER_GIT_TREE_INVALID_CODE);
  });
  entries.sort(compareTreeEntries);
  return Object.freeze(entries);
}

function resolveCommitSha(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  revision: string,
): string {
  return parseObjectId(
    parseSingleLineOutput(
      runGit(
        runner,
        [
          "rev-parse",
          "--verify",
          "--end-of-options",
          `${revision}^{commit}`,
        ],
        repositoryRoot,
      ),
      GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE,
    ),
    GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE,
  );
}

function resolveTreeSha(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  commitSha: string,
): string {
  return parseObjectId(
    parseSingleLineOutput(
      runGit(
        runner,
        [
          "rev-parse",
          "--verify",
          "--end-of-options",
          `${commitSha}^{tree}`,
        ],
        repositoryRoot,
      ),
      GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE,
    ),
    GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE,
  );
}

function readGitTree(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  commitSha: string,
): readonly GenericGitTreeEntry[] {
  return parseGitTree(
    runGit(
      runner,
      ["ls-tree", "-z", "-r", "-t", "--full-tree", commitSha],
      repositoryRoot,
    ),
  );
}

function analyzeWithRunner(
  input: unknown,
  runner: GenericAnalyzerGitRunner,
): GenericAnalyzerResult {
  const parsedInput = parseInput(input);
  const repositoryRoot = parseRepositoryRoot(parsedInput.repositoryRoot);

  const gitRoot = parseGitRepositoryRoot(
    runGit(runner, ["rev-parse", "--show-toplevel"], repositoryRoot),
  );
  if (gitRoot !== repositoryRoot) {
    return fail(GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE);
  }

  const analysisMode = parseAnalysisMode(parsedInput.analysisMode);
  if (
    analysisMode === "INCREMENTAL" &&
    parsedInput.baseCommitSha === undefined
  ) {
    return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
  }
  const baseRevision =
    parsedInput.baseCommitSha === undefined
      ? "HEAD"
      : parseRevision(parsedInput.baseCommitSha);
  const baseCommitSha = resolveCommitSha(
    runner,
    repositoryRoot,
    baseRevision,
  );

  if (analysisMode === "INITIAL") {
    const gitTreeSha = resolveTreeSha(runner, repositoryRoot, baseCommitSha);
    const entries = readGitTree(runner, repositoryRoot, baseCommitSha);
    const directories = asDirectoryEntries(entries);
    const files = asFileEntries(entries);
    const metadata = inspectEntries(entries, repositoryRoot, runner);
    const gitTree = Object.freeze({
      commitSha: baseCommitSha,
      treeSha: gitTreeSha,
      entries,
    });

    return Object.freeze({
      analyzerId: GENERIC_ANALYZER_ID,
      interfaceVersion: ANALYZER_INTERFACE_VERSION,
      analyzerVersion: GENERIC_ANALYZER_VERSION,
      analysisMode,
      analysisScope: createAnalysisScope(analysisMode, entries),
      baseCommitSha,
      targetCommitSha: baseCommitSha,
      gitTreeSha,
      gitTree,
      directories,
      files,
      unsupportedFormats: metadata.unsupportedFormats,
      unconfirmedItems: metadata.unconfirmedItems,
      changeProposals: createChangeProposals(entries),
    });
  }

  const targetRevision =
    parsedInput.targetCommitSha === undefined
      ? "HEAD"
      : parseRevision(parsedInput.targetCommitSha);
  const targetCommitSha = resolveCommitSha(
    runner,
    repositoryRoot,
    targetRevision,
  );
  const gitTreeSha = resolveTreeSha(runner, repositoryRoot, targetCommitSha);
  const baseEntries = readGitTree(runner, repositoryRoot, baseCommitSha);
  const entries = readGitTree(runner, repositoryRoot, targetCommitSha);
  const changes = parseGitDiff(
    runGit(
      runner,
      [
        "diff",
        "--name-status",
        "-z",
        "--find-renames",
        "--no-ext-diff",
        "--no-textconv",
        baseCommitSha,
        targetCommitSha,
        "--",
      ],
      repositoryRoot,
    ),
  );
  const analyzedEntries = entriesForDiff(changes, baseEntries, entries);
  const directories = asDirectoryEntries(analyzedEntries);
  const files = asFileEntries(analyzedEntries);
  const metadata = inspectEntries(analyzedEntries, repositoryRoot, runner);
  const gitTree = Object.freeze({
    commitSha: targetCommitSha,
    treeSha: gitTreeSha,
    entries,
  });

  return Object.freeze({
    analyzerId: GENERIC_ANALYZER_ID,
    interfaceVersion: ANALYZER_INTERFACE_VERSION,
    analyzerVersion: GENERIC_ANALYZER_VERSION,
    analysisMode,
    analysisScope: createAnalysisScope(analysisMode, analyzedEntries),
    baseCommitSha,
    targetCommitSha,
    gitTreeSha,
    gitTree,
    directories,
    files,
    unsupportedFormats: metadata.unsupportedFormats,
    unconfirmedItems: metadata.unconfirmedItems,
    changeProposals: createDiffChangeProposals(changes, baseEntries, entries),
  });
}

export function analyzeGenericRepository(
  input: unknown,
  options: GenericAnalyzerOptions = {},
): GenericAnalyzerResult {
  return analyzeWithRunner(input, parseOptions(options));
}

export const analyzeRepository = analyzeGenericRepository;

export function createGenericAnalyzer(
  options: GenericAnalyzerOptions = {},
): GenericAnalyzer {
  const runner = parseOptions(options);
  return Object.freeze({
    analyzerId: GENERIC_ANALYZER_ID,
    interfaceVersion: ANALYZER_INTERFACE_VERSION,
    analyzerVersion: GENERIC_ANALYZER_VERSION,
    analyze: (input: unknown): GenericAnalyzerResult =>
      analyzeWithRunner(input, runner),
  });
}
