import {
  closeSync,
  lstatSync,
  openSync,
  realpathSync,
} from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

import {
  GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE,
  GENERIC_ANALYZER_GIT_TREE_INVALID_CODE,
  GenericAnalyzerError,
  type GenericAnalyzerAnalysisScope,
  type GenericAnalyzerChange,
  type GenericAnalyzerGitRunner,
  type GenericAnalyzerMode,
  type GenericAnalyzerUnconfirmedItem,
  type GenericAnalyzerUnsupportedFormatEntry,
  type GenericDirectoryEntry,
  type GenericFileEntry,
  type GenericGitTreeEntry,
} from "./generic-analyzer-contract.js";
import {
  defaultGenericAnalyzerGitRunner,
  MAX_BLOB_CLASSIFICATION_PREFIX_BYTES,
  compareTreeEntries,
  parseSingleLineOutput,
  readDefaultGitBlobClassifications,
  runGenericAnalyzerGit,
  type GenericGitDiff,
} from "./generic-analyzer-git.js";

export function asDirectoryEntries(
  entries: readonly GenericGitTreeEntry[],
): readonly GenericDirectoryEntry[] {
  return Object.freeze(
    entries.filter(
      (entry): entry is GenericDirectoryEntry =>
        entry.entryKind === "DIRECTORY",
    ),
  );
}

export function asFileEntries(
  entries: readonly GenericGitTreeEntry[],
): readonly GenericFileEntry[] {
  return Object.freeze(
    entries.filter(
      (entry): entry is GenericFileEntry => entry.entryKind !== "DIRECTORY",
    ),
  );
}

export function createAnalysisScope(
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
    const output = runGenericAnalyzerGit(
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

function readBlobPrefixForClassification(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  objectId: string,
  blobSize: bigint,
): Uint8Array | undefined {
  try {
    const blob = runGenericAnalyzerGit(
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

export type GenericAnalyzerMetadata = Readonly<{
  unsupportedFormats: readonly GenericAnalyzerUnsupportedFormatEntry[];
  unconfirmedItems: readonly GenericAnalyzerUnconfirmedItem[];
}>;

export function inspectGenericAnalyzerEntries(
  entries: readonly GenericGitTreeEntry[],
  repositoryRoot: string,
  runner: GenericAnalyzerGitRunner,
  checkWorktree: boolean,
): GenericAnalyzerMetadata {
  const unsupportedFormats: GenericAnalyzerUnsupportedFormatEntry[] = [];
  const unconfirmedItems: GenericAnalyzerUnconfirmedItem[] = [];
  const defaultClassifications =
    runner === defaultGenericAnalyzerGitRunner
      ? readDefaultGitBlobClassifications(repositoryRoot, entries)
      : undefined;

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

    let fileUnconfirmed = false;
    if (runner === defaultGenericAnalyzerGitRunner) {
      const classification = defaultClassifications?.get(entry.objectId);
      if (
        classification === undefined ||
        classification === "UNCONFIRMED"
      ) {
        fileUnconfirmed = true;
      }
      if (classification === "BINARY") {
        unsupportedFormats.push(
          Object.freeze({
            path: entry.path,
            format: "BINARY",
          }),
        );
      }
    } else {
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
      if (blobSize === undefined || blobPrefix === undefined) {
        fileUnconfirmed = true;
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
    if (checkWorktree && isUnreadableWorktreeFile(repositoryRoot, entry.path)) {
      fileUnconfirmed = true;
    }
    if (fileUnconfirmed) {
      unconfirmedItems.push(
        Object.freeze({
          path: entry.path,
          reason: "UNREADABLE_FILE",
        }),
      );
    }
  }

  return Object.freeze({
    unsupportedFormats: Object.freeze(unsupportedFormats),
    unconfirmedItems: Object.freeze(unconfirmedItems),
  });
}

export function createChangeProposals(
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

export function createDiffChangeProposals(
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

export function entriesForDiff(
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

function fail(code: typeof GENERIC_ANALYZER_GIT_TREE_INVALID_CODE): never {
  throw new GenericAnalyzerError(code);
}
