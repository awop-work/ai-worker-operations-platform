import { lstatSync, realpathSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

import {
  GENERIC_ANALYZER_CONFIGURATION_INVALID_CODE,
  GENERIC_ANALYZER_INPUT_INVALID_CODE,
  GENERIC_ANALYZER_PATH_INVALID_CODE,
  GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE,
  GenericAnalyzerError,
  type GenericAnalyzerErrorCode,
  type GenericAnalyzerGitRunner,
  type GenericAnalyzerMode,
  type GenericAnalyzerOptions,
} from "./generic-analyzer-contract.js";

const MAX_REPOSITORY_ROOT_LENGTH = 16_384;
const MAX_REVISION_LENGTH = 512;
const ANALYZER_INPUT_FIELDS = new Set([
  "repositoryRoot",
  "baseCommitSha",
  "analysisMode",
  "targetCommitSha",
]);

type PropertyValue = Readonly<{
  present: boolean;
  value?: unknown;
}>;

export type ParsedGenericAnalyzerInput = Readonly<{
  repositoryRoot: unknown;
  baseCommitSha?: unknown;
  analysisMode?: unknown;
  targetCommitSha?: unknown;
}>;

function fail(code: GenericAnalyzerErrorCode): never {
  throw new GenericAnalyzerError(code);
}

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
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
): PropertyValue {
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

export function parseGenericAnalyzerInput(
  value: unknown,
): ParsedGenericAnalyzerInput {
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

export function parseAbsolutePath(
  value: unknown,
  code: GenericAnalyzerErrorCode,
): string {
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

export function parseRepositoryRoot(value: unknown): string {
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
  if (relativePath === "" || relativePath === ".") {
    return ".";
  }
  if (relativePath === ".." || relativePath.startsWith(`..${"/"}`)) {
    return fail(GENERIC_ANALYZER_PATH_INVALID_CODE);
  }
  return normalizeRepositoryRelativePath(relativePath);
}

export function parseRevision(value: unknown): string {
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

export function parseAnalysisMode(value: unknown): GenericAnalyzerMode {
  if (value === undefined) return "INITIAL";
  if (value === "INITIAL" || value === "INCREMENTAL") return value;
  return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
}

export function parseGenericAnalyzerOptions(
  value: GenericAnalyzerOptions,
  defaultRunner: GenericAnalyzerGitRunner,
): GenericAnalyzerGitRunner {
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
    return defaultRunner;
  }
  if (typeof runGit.value !== "function") {
    return fail(GENERIC_ANALYZER_CONFIGURATION_INVALID_CODE);
  }
  return runGit.value as GenericAnalyzerGitRunner;
}
