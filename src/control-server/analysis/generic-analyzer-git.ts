import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";

import {
  GENERIC_ANALYZER_GIT_COMMAND_FAILED_CODE,
  GENERIC_ANALYZER_GIT_TREE_INVALID_CODE,
  GenericAnalyzerError,
  GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE,
  type GenericAnalyzerErrorCode,
  type GenericAnalyzerGitRunner,
  type GenericGitTreeEntry,
  type GenericTreeEntryKind,
} from "./generic-analyzer-contract.js";
import {
  normalizeRepositoryRelativePath,
  parseAbsolutePath,
} from "./generic-analyzer-input.js";

const MAX_TREE_ENTRY_LENGTH = 16_384;
const MAX_GIT_OUTPUT_BYTES = 64 * 1024 * 1024;
export const MAX_BLOB_CLASSIFICATION_PREFIX_BYTES = 8 * 1024;
const GIT_COMMAND_PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
const GIT_ENV = {
  NODE_ENV: "production",
  PATH: GIT_COMMAND_PATH,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
  LC_ALL: "C",
} satisfies NodeJS.ProcessEnv;

type GenericGitBlobClassification = "BINARY" | "TEXT" | "UNCONFIRMED";

/**
 * The helper consumes Git's batch stream without materializing Blob contents.
 * Object IDs are supplied on stdin, one per line, and only fixed status values
 * are written to stdout. The parent process therefore has a bounded output
 * regardless of the size or count of the requested Blobs.
 */
const GIT_BATCH_CLASSIFICATION_SCRIPT = String.raw`
const { spawn } = require("node:child_process");

const MAX_PREFIX = ${MAX_BLOB_CLASSIFICATION_PREFIX_BYTES};
const inputChunks = [];
process.stdin.on("data", (chunk) => inputChunks.push(chunk));
process.stdin.on("end", () => {
  const requested = Buffer.concat(inputChunks)
    .toString("ascii")
    .split("\n")
    .filter((value) => value.length > 0);
  const git = spawn("git", ["cat-file", "--batch"], {
    cwd: process.cwd(),
    env: process.env,
    stdio: ["pipe", "pipe", "ignore"],
  });
  const statuses = [];
  let buffer = Buffer.alloc(0);
  let requestIndex = 0;
  let state = { kind: "HEADER" };
  let failed = false;

  const fail = () => {
    if (failed) return;
    failed = true;
    git.kill();
    process.exitCode = 1;
  };

  const consume = () => {
    while (!failed) {
      if (state.kind === "HEADER") {
        const newline = buffer.indexOf(10);
        if (newline < 0) return;
        const header = buffer.subarray(0, newline).toString("ascii");
        buffer = buffer.subarray(newline + 1);
        const fields = header.split(" ");
        const expectedObjectId = requested[requestIndex];
        if (expectedObjectId === undefined) {
          fail();
          return;
        }
        if (
          fields.length === 2 &&
          fields[0] === expectedObjectId &&
          fields[1] === "missing"
        ) {
          statuses.push("UNCONFIRMED");
          requestIndex += 1;
          continue;
        }
        if (
          fields.length !== 3 ||
          fields[0] !== expectedObjectId ||
          fields[1] !== "blob" ||
          !/^\d+$/.test(fields[2])
        ) {
          fail();
          return;
        }
        const size = BigInt(fields[2]);
        state = {
          kind: "CONTENT",
          remaining: size,
          prefixRemaining: size < BigInt(MAX_PREFIX) ? size : BigInt(MAX_PREFIX),
          binary: false,
        };
      }

      if (state.kind !== "CONTENT") continue;
      if (state.remaining > 0n) {
        if (buffer.length === 0) return;
        const chunkLength =
          state.remaining > BigInt(buffer.length)
            ? buffer.length
            : Number(state.remaining);
        const prefixLength =
          state.prefixRemaining > BigInt(chunkLength)
            ? chunkLength
            : Number(state.prefixRemaining);
        if (
          prefixLength > 0 &&
          buffer.subarray(0, prefixLength).includes(0)
        ) {
          state.binary = true;
        }
        state.remaining -= BigInt(chunkLength);
        state.prefixRemaining -= BigInt(prefixLength);
        buffer = buffer.subarray(chunkLength);
        if (state.remaining > 0n) continue;
      }

      if (buffer.length === 0) return;
      if (buffer[0] !== 10) {
        fail();
        return;
      }
      buffer = buffer.subarray(1);
      statuses.push(state.binary ? "BINARY" : "TEXT");
      requestIndex += 1;
      state = { kind: "HEADER" };
    }
  };

  git.stdout.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    consume();
  });
  git.stdout.on("end", () => {
    consume();
    if (
      !failed &&
      (requestIndex !== requested.length ||
        state.kind !== "HEADER" ||
        buffer.length !== 0)
    ) {
      fail();
    }
  });
  git.on("error", fail);
  git.on("close", (code) => {
    if (
      failed ||
      code !== 0 ||
      requestIndex !== requested.length ||
      statuses.length !== requested.length
    ) {
      process.exitCode = 1;
      return;
    }
    process.stdout.write(statuses.join("\n") + "\n");
  });
  git.stdin.end(requested.join("\n") + "\n");
});
`;

function fail(code: GenericAnalyzerErrorCode): never {
  throw new GenericAnalyzerError(code);
}

export function defaultGenericAnalyzerGitRunner(
  args: readonly string[],
  cwd: string,
): string {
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

export function runGenericAnalyzerGit(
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

export function parseSingleLineOutput(
  output: string,
  code: GenericAnalyzerErrorCode,
): string {
  const value = output.trim();
  if (value.length === 0 || value.includes("\u0000") || value.includes("\n")) {
    return fail(code);
  }
  return value;
}

export function parseObjectId(
  value: string,
  code: GenericAnalyzerErrorCode,
): string {
  if (!/^[0-9a-f]{40,64}$/iu.test(value)) return fail(code);
  return value.toLowerCase();
}

export function parseGitRepositoryRoot(output: string): string {
  const root = parseSingleLineOutput(
    output,
    GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE,
  );
  try {
    return realpathSync(
      parseAbsolutePath(
        root,
        GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE,
      ),
    );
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

export function compareTreeEntries(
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

function parseGitTree(output: string): readonly GenericGitTreeEntry[] {
  const entries: GenericGitTreeEntry[] = [];
  for (const record of output.split("\u0000")) {
    if (record.length === 0) continue;
    entries.push(parseTreeEntry(record));
  }
  entries.sort(compareTreeEntries);
  return Object.freeze(entries);
}

export type GenericGitDiff = Readonly<{
  operation: "ADD" | "MODIFY" | "DELETE" | "RENAME";
  path: string;
  previousPath?: string;
}>;

export function parseGitDiff(output: string): readonly GenericGitDiff[] {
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
      case "T":
        // Git reports a mode/type change separately from content changes.
        // Keep it as a modification proposal and classify the target tree
        // entry below (for example, a regular file becoming a symlink).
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

  changes.sort((left, right) => {
    if (left.path < right.path) return -1;
    if (left.path > right.path) return 1;
    if (left.operation < right.operation) return -1;
    if (left.operation > right.operation) return 1;
    return (left.previousPath ?? "") < (right.previousPath ?? "")
      ? -1
      : (left.previousPath ?? "") > (right.previousPath ?? "")
        ? 1
        : 0;
  });
  return Object.freeze(changes);
}

function isGenericGitBlobClassification(
  value: string,
): value is GenericGitBlobClassification {
  return value === "BINARY" || value === "TEXT" || value === "UNCONFIRMED";
}

/**
 * Classify all regular-file objects through one bounded streaming batch.
 * Duplicate object IDs are requested once because Git trees commonly share
 * identical Blobs across paths.
 */
export function readDefaultGitBlobClassifications(
  repositoryRoot: string,
  entries: readonly GenericGitTreeEntry[],
): ReadonlyMap<string, GenericGitBlobClassification> | undefined {
  const objectIds = [
    ...new Set(
      entries
        .filter((entry) => entry.entryKind === "FILE")
        .map((entry) => entry.objectId),
    ),
  ];
  if (objectIds.length === 0) return new Map();

  const request = `${objectIds.join("\n")}\n`;
  if (Buffer.byteLength(request, "ascii") > MAX_GIT_OUTPUT_BYTES) {
    return undefined;
  }

  let result: ReturnType<typeof spawnSync>;
  try {
    result = spawnSync(
      process.execPath,
      ["-e", GIT_BATCH_CLASSIFICATION_SCRIPT],
      {
        cwd: repositoryRoot,
        env: GIT_ENV,
        input: request,
        encoding: "utf8",
        maxBuffer: MAX_GIT_OUTPUT_BYTES,
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
  } catch {
    return undefined;
  }
  if (
    result.error !== undefined ||
    result.status !== 0 ||
    typeof result.stdout !== "string" ||
    !result.stdout.endsWith("\n")
  ) {
    return undefined;
  }

  const statuses = result.stdout.slice(0, -1).split("\n");
  if (statuses.length !== objectIds.length) {
    return undefined;
  }

  const classifications = new Map<
    string,
    GenericGitBlobClassification
  >();
  for (const [index, objectId] of objectIds.entries()) {
    const status = statuses[index];
    if (status === undefined || !isGenericGitBlobClassification(status)) {
      return undefined;
    }
    classifications.set(objectId, status);
  }
  return classifications;
}

export function resolveCommitSha(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  revision: string,
): string {
  return parseObjectId(
    parseSingleLineOutput(
      runGenericAnalyzerGit(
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

export function resolveOptionalCommitSha(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  revision: string,
): string | undefined {
  try {
    return resolveCommitSha(runner, repositoryRoot, revision);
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

export function resolveTreeSha(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  commitSha: string,
): string {
  return parseObjectId(
    parseSingleLineOutput(
      runGenericAnalyzerGit(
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

export function readGenericGitTree(
  runner: GenericAnalyzerGitRunner,
  repositoryRoot: string,
  commitSha: string,
): readonly GenericGitTreeEntry[] {
  return parseGitTree(
    runGenericAnalyzerGit(
      runner,
      ["ls-tree", "-z", "-r", "-t", "--full-tree", commitSha],
      repositoryRoot,
    ),
  );
}
