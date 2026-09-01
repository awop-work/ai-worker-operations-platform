import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  lstatSync,
  realpathSync,
  statSync,
} from "node:fs";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
} from "node:path";

import {
  verifyLocalRepositoryIdentity,
  type GitCommandRunner,
  type VerifiedLocalRepositoryIdentity,
} from "./repository-identity.js";
import { parseTaskId } from "@/src/shared/contracts.js";

/**
 * Task worktrees are local-only execution state. The branch and worktree
 * names are derived from opaque identities, while the selected Repository
 * Runner Binding remains the only source of Repository permission.
 */

export const TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE =
  "TASK_WORKTREE_LIFECYCLE_INPUT_INVALID" as const;
export const TASK_WORKTREE_LIFECYCLE_CONFIGURATION_INVALID_CODE =
  "TASK_WORKTREE_LIFECYCLE_CONFIGURATION_INVALID" as const;
export const TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE =
  "TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED" as const;
export const TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE =
  "TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT" as const;
export const TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE =
  "TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH" as const;
export const TASK_WORKTREE_LIFECYCLE_TASK_MISMATCH_CODE =
  "TASK_WORKTREE_LIFECYCLE_TASK_MISMATCH" as const;
export const TASK_WORKTREE_LIFECYCLE_BASE_BRANCH_MISMATCH_CODE =
  "TASK_WORKTREE_LIFECYCLE_BASE_BRANCH_MISMATCH" as const;
export const TASK_WORKTREE_LIFECYCLE_NOT_FOUND_CODE =
  "TASK_WORKTREE_LIFECYCLE_NOT_FOUND" as const;
export const TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE =
  "TASK_WORKTREE_LIFECYCLE_TERMINAL" as const;
export const TASK_WORKTREE_LIFECYCLE_STATE_CONFLICT_CODE =
  "TASK_WORKTREE_LIFECYCLE_STATE_CONFLICT" as const;
export const TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE =
  "TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH" as const;

export type TaskWorktreeLifecycleErrorCode =
  | typeof TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_CONFIGURATION_INVALID_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_TASK_MISMATCH_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_BASE_BRANCH_MISMATCH_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_NOT_FOUND_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_STATE_CONFLICT_CODE
  | typeof TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE;

const ERROR_MESSAGES: Readonly<
  Record<TaskWorktreeLifecycleErrorCode, string>
> = {
  [TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE]:
    "Task Worktree lifecycle input is invalid.",
  [TASK_WORKTREE_LIFECYCLE_CONFIGURATION_INVALID_CODE]:
    "Task Worktree lifecycle configuration is invalid.",
  [TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE]:
    "Task Worktree lifecycle Git operation failed.",
  [TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE]:
    "Task Worktree lifecycle detected a Worktree conflict.",
  [TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE]:
    "Task Worktree lifecycle Binding does not match.",
  [TASK_WORKTREE_LIFECYCLE_TASK_MISMATCH_CODE]:
    "Task Worktree lifecycle Task identity does not match.",
  [TASK_WORKTREE_LIFECYCLE_BASE_BRANCH_MISMATCH_CODE]:
    "Task Worktree lifecycle base Branch does not match.",
  [TASK_WORKTREE_LIFECYCLE_NOT_FOUND_CODE]:
    "Task Worktree lifecycle record was not found.",
  [TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE]:
    "Task Worktree lifecycle record is terminal.",
  [TASK_WORKTREE_LIFECYCLE_STATE_CONFLICT_CODE]:
    "Task Worktree lifecycle state transition is invalid.",
  [TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE]:
    "Task Worktree lifecycle Repository identity does not match.",
};

const SAFE_INPUT_FIELDS = new Set([
  "taskId",
  "binding",
  "repository",
  "localRoot",
  "worktreeRoot",
]);

/** Lifecycle errors intentionally contain no task identity or local Path. */
export class TaskWorktreeLifecycleError extends Error {
  readonly code: TaskWorktreeLifecycleErrorCode;
  readonly field?: string;

  constructor(
    code: TaskWorktreeLifecycleErrorCode,
    field?: string,
  ) {
    super(
      code === TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE &&
        field !== undefined &&
        SAFE_INPUT_FIELDS.has(field)
        ? `Invalid Task Worktree lifecycle input field: ${field}`
        : ERROR_MESSAGES[code],
    );
    this.code = code;
    this.field =
      field !== undefined && SAFE_INPUT_FIELDS.has(field) ? field : undefined;
    this.name = "TaskWorktreeLifecycleError";
  }
}

export const TASK_WORKTREE_BRANCH_PREFIX = "awop/task/" as const;
export const TASK_WORKTREE_IDENTIFIER_PREFIX = "awop-task-" as const;

export const TASK_WORKTREE_LIFECYCLE_STATUSES = [
  "ACTIVE",
  "COMPLETED",
  "CANCELED",
] as const;
export type TaskWorktreeLifecycleStatus =
  (typeof TASK_WORKTREE_LIFECYCLE_STATUSES)[number];

export const TASK_WORKTREE_DISCARD_STATUSES = [
  "NOT_TARGETED",
  "DISCARD_PENDING",
] as const;
export type TaskWorktreeDiscardStatus =
  (typeof TASK_WORKTREE_DISCARD_STATUSES)[number];

export type TaskWorktreeLifecycleInput = Readonly<{
  taskId: unknown;
  binding: unknown;
  repository: unknown;
  localRoot: unknown;
  worktreeRoot: unknown;
}>;

export type TaskWorktreeLifecycleOptions = Readonly<{
  runGit?: GitCommandRunner;
}>;

export type TaskWorktreeBindingIdentity = Readonly<{
  repositoryRunnerBindingId?: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  ownerUserId: string;
  normalizedRemote: string;
  baseBranch: string;
}>;

export type TaskWorktreeDiscardTarget = Readonly<{
  taskId: string;
  worktreeId: string;
  branchName: string;
  worktreePath: string;
}>;

export type TaskWorktreeRecord = Readonly<{
  taskId: string;
  binding: TaskWorktreeBindingIdentity;
  repositoryRunnerBindingId?: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  ownerUserId: string;
  normalizedRemote: string;
  baseBranch: string;
  worktreeId: string;
  branchName: string;
  worktreeRoot: string;
  worktreePath: string;
  baseCommit: string;
  status: TaskWorktreeLifecycleStatus;
  discardStatus: TaskWorktreeDiscardStatus;
  discardTarget: TaskWorktreeDiscardTarget | null;
  automaticDeletion: false;
  reuseCount: number;
}>;

export type TaskWorktreeHandle = TaskWorktreeRecord &
  Readonly<{
    reused: boolean;
    operation: "CREATED" | "REUSED";
  }>;

/**
 * Server and artifact boundaries receive this projection, never the local
 * Worktree record. Local roots and Worktree paths are intentionally absent.
 */
export type TaskWorktreeServerPayload = Readonly<{
  taskId: string;
  repositoryRunnerBindingId?: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  ownerUserId: string;
  normalizedRemote: string;
  baseBranch: string;
  worktreeId: string;
  branchName: string;
  baseCommit: string;
  status: TaskWorktreeLifecycleStatus;
  discardStatus: TaskWorktreeDiscardStatus;
  discardTarget: Readonly<{
    taskId: string;
    worktreeId: string;
    branchName: string;
  }> | null;
  automaticDeletion: false;
  reuseCount: number;
}>;

/**
 * A local-only capability for starting a Task process in its active Worktree.
 * The validation callback is intentionally retained with the lifecycle owner
 * so a caller cannot substitute a path after the Worktree has been prepared.
 */
export type TaskWorktreeExecutionBoundary = Readonly<{
  taskId: string;
  worktreeId: string;
  worktreePath: string;
  assertValid: () => void;
}>;

// A Symbol property would be discoverable through Reflect.ownKeys and could
// be copied onto a forged object. WeakSet membership keeps this capability
// local to the lifecycle module.
const TASK_WORKTREE_EXECUTION_BOUNDARIES = new WeakSet<object>();

const CREATE_INPUT_FIELDS = new Set([
  "taskId",
  "binding",
  "repository",
  "localRoot",
  "worktreeRoot",
]);
const LIFECYCLE_OPTIONS_FIELDS = new Set(["runGit"]);
const MAX_PATH_LENGTH = 16_384;
const GIT_COMMAND_PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
const TASK_TOKEN_LENGTH = 32;
const BINDING_TOKEN_LENGTH = 32;
const TASK_BRANCH_PREFIX = `${TASK_WORKTREE_BRANCH_PREFIX}`;
const TASK_WORKTREE_PREFIX = `${TASK_WORKTREE_IDENTIFIER_PREFIX}`;
const TASK_BRANCH_SCAN_PREFIX = TASK_BRANCH_PREFIX;

// Keep Git inspection and Worktree management independent of the parent
// process environment. In particular, credential helpers and SSH settings
// are not inherited by this command boundary.
const GIT_COMMAND_ENV = {
  NODE_ENV: "production",
  PATH: GIT_COMMAND_PATH,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
  LC_ALL: "C",
} satisfies NodeJS.ProcessEnv;

type ParsedLifecycleInput = Readonly<{
  taskId: string;
  binding: unknown;
  repository: unknown;
  localRoot: string;
  worktreeRoot: string;
}>;

type WorktreeListing = Readonly<{
  path: string;
  head: string;
  branch?: string;
  detached: boolean;
  bare: boolean;
}>;

type TargetState = Readonly<{
  exists: boolean;
  kind: "directory" | "symlink" | "other" | "missing";
  comparisonPath: string;
}>;

type DerivedTaskWorktreeIdentity = Readonly<{
  taskToken: string;
  bindingToken: string;
  worktreeId: string;
  branchName: string;
  worktreePath: string;
}>;

type FilesystemIdentity = Readonly<{
  device: bigint;
  inode: bigint;
}>;

type RepositoryFilesystemIdentity = Readonly<{
  repositoryRoot: string;
  root: FilesystemIdentity;
  gitMetadata: FilesystemIdentity;
}>;

function fail(
  code: TaskWorktreeLifecycleErrorCode,
  field?: string,
): never {
  throw new TaskWorktreeLifecycleError(code, field);
}

function isWindowsAbsolute(value: string): boolean {
  return /^[A-Za-z]:[\\/]/u.test(value) || value.startsWith("\\\\");
}

function isMissingPathError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function isTrustedMacOsPathAlias(value: string): boolean {
  if (process.platform !== "darwin") return false;
  const expectedTarget =
    value === "/tmp"
      ? "/private/tmp"
      : value === "/var"
        ? "/private/var"
        : undefined;
  if (expectedTarget === undefined) return false;
  try {
    return realpathSync(value) === expectedTarget;
  } catch {
    return false;
  }
}

/**
 * Check the lexical path components before realpath normalizes them. This
 * catches a symlink followed by `..`, which a check of the final canonical
 * path alone would otherwise lose.
 */
function assertNoSymlinkComponents(
  value: string,
  code: TaskWorktreeLifecycleErrorCode,
  field?: string,
): void {
  let current = "/";
  for (const component of value.split("/")) {
    if (component.length === 0 || component === ".") continue;
    if (component === "..") {
      current = dirname(current);
      continue;
    }

    current = join(current, component);
    try {
      if (
        lstatSync(current).isSymbolicLink() &&
        !isTrustedMacOsPathAlias(current)
      ) {
        return fail(code, field);
      }
    } catch (error: unknown) {
      if (!isMissingPathError(error)) {
        return fail(code, field);
      }
    }
  }
}

function pathIsWithin(root: string, candidate: string): boolean {
  const candidateRelative = relative(root, candidate);
  return (
    candidateRelative === "" ||
    (!candidateRelative.startsWith("../") &&
      !candidateRelative.startsWith("..\\") &&
      !isAbsolute(candidateRelative) &&
      !isWindowsAbsolute(candidateRelative))
  );
}

/** Worktree roots may not be nested in the selected Repository. */
function assertWorktreeRootBoundary(
  repositoryRoot: string,
  worktreeRoot: string,
): void {
  if (pathIsWithin(repositoryRoot, worktreeRoot)) {
    return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
  }
}

/**
 * A Worktree root must not be nested inside another Git Repository. Doing so
 * would allow a task path to become part of a Repository that was not selected
 * by the verified C0 Binding.
 */
function assertNoGitRepositoryAncestor(worktreeRoot: string): void {
  let current = worktreeRoot;
  for (;;) {
    try {
      lstatSync(join(current, ".git"));
      return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
    } catch (error: unknown) {
      if (!isMissingPathError(error)) {
        return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
      }
    }

    const parent = dirname(current);
    if (parent === current) return;
    current = parent;
  }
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

function readRecord(
  value: unknown,
  allowedFields: ReadonlySet<string>,
): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
  }

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
  }

  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
    }
  }

  return value;
}

function readRequired(
  input: Record<string, unknown>,
  field: string,
): unknown {
  if (!Object.prototype.hasOwnProperty.call(input, field)) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }
  const value = input[field];
  if (value === undefined) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }
  return value;
}

function parseAbsoluteDirectory(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    !isAbsolute(value) ||
    isWindowsAbsolute(value)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }

  assertNoSymlinkComponents(
    value,
    TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE,
    field,
  );
  try {
    const canonical = realpathSync(value);
    if (!statSync(canonical).isDirectory()) {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
    }
    assertNoSymlinkComponents(
      canonical,
      TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE,
      field,
    );
    return canonical;
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }
}

function parseTaskIdentity(value: unknown): string {
  try {
    const taskId = parseTaskId(value);
    if (/[\\/]/u.test(taskId)) {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, "taskId");
    }
    return taskId;
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, "taskId");
  }
}

function parseLifecycleInput(value: unknown): ParsedLifecycleInput {
  const input = readRecord(value, CREATE_INPUT_FIELDS);
  const taskId = parseTaskIdentity(readRequired(input, "taskId"));
  const binding = readRequired(input, "binding");
  const repository = readRequired(input, "repository");
  const localRootValue = readRequired(input, "localRoot");
  const worktreeRootValue = readRequired(input, "worktreeRoot");

  // C0 owns local Repository identity validation. This parser only validates
  // the two local directories needed by the lifecycle itself.
  const localRoot = parseAbsoluteDirectory(localRootValue, "localRoot");
  const worktreeRoot = parseAbsoluteDirectory(
    worktreeRootValue,
    "worktreeRoot",
  );
  return Object.freeze({
    taskId,
    binding,
    repository,
    localRoot,
    worktreeRoot,
  });
}

function parseLifecycleOptions(
  value: TaskWorktreeLifecycleOptions,
): GitCommandRunner | undefined {
  const input = readRecord(value, LIFECYCLE_OPTIONS_FIELDS);
  if (!Object.prototype.hasOwnProperty.call(input, "runGit")) {
    return undefined;
  }
  const runGit = input.runGit;
  if (typeof runGit !== "function") {
    return fail(TASK_WORKTREE_LIFECYCLE_CONFIGURATION_INVALID_CODE);
  }
  return runGit as GitCommandRunner;
}

function defaultGitCommand(args: readonly string[], cwd: string): string {
  let result: ReturnType<typeof spawnSync>;
  try {
    result = spawnSync("git", args, {
      cwd,
      encoding: "utf8",
      env: GIT_COMMAND_ENV,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }

  if (
    result.error !== undefined ||
    result.status !== 0 ||
    typeof result.stdout !== "string"
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  return result.stdout.trim();
}

function runGitCommand(
  runGit: GitCommandRunner,
  args: readonly string[],
  cwd: string,
): string {
  try {
    const output = runGit(args, cwd);
    if (typeof output !== "string") {
      return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
    }
    return output.trim();
  } catch (error: unknown) {
    if (error instanceof TaskWorktreeLifecycleError) {
      throw error;
    }
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
}

function parseGitAbsolutePath(value: string): string {
  if (
    value.length === 0 ||
    value.length > MAX_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    !isAbsolute(value) ||
    isWindowsAbsolute(value)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  assertNoSymlinkComponents(
    value,
    TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
  );
  try {
    const canonical = realpathSync(value);
    if (!statSync(canonical).isDirectory()) {
      return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
    }
    assertNoSymlinkComponents(
      canonical,
      TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
    );
    return canonical;
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
}

function readRepositoryRoot(
  localRoot: string,
  runGit: GitCommandRunner,
): string {
  const output = runGitCommand(
    runGit,
    ["rev-parse", "--show-toplevel"],
    localRoot,
  );
  return parseGitAbsolutePath(output);
}

function parseObjectId(value: string, code: TaskWorktreeLifecycleErrorCode): string {
  if (!/^[0-9a-f]{40,64}$/u.test(value)) {
    return fail(code);
  }
  return value;
}

function readBaseCommit(
  repositoryRoot: string,
  baseBranch: string,
  runGit: GitCommandRunner,
): string {
  const output = runGitCommand(
    runGit,
    ["rev-parse", "--verify", `refs/heads/${baseBranch}`],
    repositoryRoot,
  );
  return parseObjectId(
    output,
    TASK_WORKTREE_LIFECYCLE_BASE_BRANCH_MISMATCH_CODE,
  );
}

function comparePath(value: string): string {
  try {
    return realpathSync(value);
  } catch {
    return resolve(value);
  }
}

function canonicalizePathForAccess(
  value: string,
  code: TaskWorktreeLifecycleErrorCode,
): string {
  const missingParts: string[] = [];
  let current = value;
  for (;;) {
    try {
      const canonical = realpathSync(current);
      if (missingParts.length > 0 && !statSync(canonical).isDirectory()) {
        return fail(code);
      }
      return join(canonical, ...missingParts);
    } catch (error: unknown) {
      if (!isMissingPathError(error)) return fail(code);
      const parent = dirname(current);
      if (parent === current) return fail(code);
      missingParts.unshift(basename(current));
      current = parent;
    }
  }
}

function readFilesystemIdentity(
  value: string,
  code: TaskWorktreeLifecycleErrorCode,
): FilesystemIdentity {
  try {
    const stats = lstatSync(value, { bigint: true });
    if (stats.isSymbolicLink()) {
      return fail(code);
    }
    return Object.freeze({
      device: stats.dev,
      inode: stats.ino,
    });
  } catch (error: unknown) {
    if (error instanceof TaskWorktreeLifecycleError) throw error;
    return fail(code);
  }
}

function readRepositoryFilesystemIdentity(
  repositoryRoot: string,
): RepositoryFilesystemIdentity {
  return Object.freeze({
    repositoryRoot,
    root: readFilesystemIdentity(
      repositoryRoot,
      TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE,
    ),
    // A symlinked `.git` metadata path is not a stable repository binding.
    gitMetadata: readFilesystemIdentity(
      join(repositoryRoot, ".git"),
      TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE,
    ),
  });
}

function sameFilesystemIdentity(
  left: FilesystemIdentity,
  right: FilesystemIdentity,
): boolean {
  return left.device === right.device && left.inode === right.inode;
}

function assertFilesystemIdentityUnchanged(
  value: string,
  expected: FilesystemIdentity,
  code: TaskWorktreeLifecycleErrorCode,
): void {
  const current = readFilesystemIdentity(value, code);
  if (!sameFilesystemIdentity(current, expected)) {
    return fail(code);
  }
}

function sameRepositoryFilesystemIdentity(
  left: RepositoryFilesystemIdentity,
  right: RepositoryFilesystemIdentity,
): boolean {
  return (
    left.repositoryRoot === right.repositoryRoot &&
    sameFilesystemIdentity(left.root, right.root) &&
    sameFilesystemIdentity(left.gitMetadata, right.gitMetadata)
  );
}

function assertRepositoryIdentityUnchanged(
  repositoryRoot: string,
  expected: RepositoryFilesystemIdentity,
): void {
  const current = readRepositoryFilesystemIdentity(repositoryRoot);
  if (!sameRepositoryFilesystemIdentity(current, expected)) {
    return fail(TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE);
  }
}

function parseListedPath(value: string): string {
  if (
    value.length === 0 ||
    value.length > MAX_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    !isAbsolute(value) ||
    isWindowsAbsolute(value)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  assertNoSymlinkComponents(
    value,
    TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
  );
  return comparePath(value);
}

function finishWorktreeListing(
  current: {
    path?: string;
    head?: string;
    branch?: string;
    detached: boolean;
    bare: boolean;
  } | undefined,
  listings: WorktreeListing[],
): void {
  if (current === undefined) return;
  if (current.path === undefined || current.head === undefined) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  listings.push(
    Object.freeze({
      path: current.path,
      head: current.head,
      ...(current.branch === undefined ? {} : { branch: current.branch }),
      detached: current.detached,
      bare: current.bare,
    }),
  );
}

function parseWorktreeListings(value: string): readonly WorktreeListing[] {
  if (
    value.length === 0 ||
    value.length > MAX_PATH_LENGTH * 2 ||
    /[\u0000\u007f]/u.test(value)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }

  const listings: WorktreeListing[] = [];
  let current:
    | {
        path?: string;
        head?: string;
        branch?: string;
        detached: boolean;
        bare: boolean;
      }
    | undefined;

  for (const line of value.split("\n")) {
    if (line.length === 0) {
      finishWorktreeListing(current, listings);
      current = undefined;
      continue;
    }

    if (line.startsWith("worktree ")) {
      finishWorktreeListing(current, listings);
      current = {
        path: parseListedPath(line.slice("worktree ".length)),
        detached: false,
        bare: false,
      };
      continue;
    }

    if (current === undefined) {
      return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
    }

    if (line.startsWith("HEAD ")) {
      if (current.head !== undefined) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      current.head = parseObjectId(
        line.slice("HEAD ".length),
        TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
      );
      continue;
    }

    if (line.startsWith("branch refs/heads/")) {
      if (current.branch !== undefined || current.detached || current.bare) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      const branch = line.slice("branch refs/heads/".length);
      if (
        branch.length === 0 ||
        /[\s\u0000-\u001f\u007f]/u.test(branch) ||
        branch.includes("..") ||
        branch.includes("@{")
      ) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      current.branch = branch;
      continue;
    }

    if (line === "detached") {
      if (current.branch !== undefined || current.bare) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      current.detached = true;
      continue;
    }

    if (line === "bare") {
      if (current.branch !== undefined || current.detached) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      current.bare = true;
      continue;
    }

    // Git may append a reason to these state lines. They do not affect the
    // active Worktree identity used by this lifecycle.
    if (
      line === "locked" ||
      line.startsWith("locked ") ||
      line === "prunable" ||
      line.startsWith("prunable ")
    ) {
      continue;
    }

    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }

  finishWorktreeListing(current, listings);
  if (listings.length === 0) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  return listings;
}

function readWorktreeListings(
  repositoryRoot: string,
  runGit: GitCommandRunner,
): readonly WorktreeListing[] {
  return parseWorktreeListings(
    runGitCommand(runGit, ["worktree", "list", "--porcelain"], repositoryRoot),
  );
}

function inspectTarget(targetPath: string): TargetState {
  try {
    const stats = lstatSync(targetPath);
    if (stats.isSymbolicLink()) {
      return Object.freeze({
        exists: true,
        kind: "symlink" as const,
        comparisonPath: resolve(targetPath),
      });
    }
    if (stats.isDirectory()) {
      return Object.freeze({
        exists: true,
        kind: "directory" as const,
        comparisonPath: comparePath(targetPath),
      });
    }
    return Object.freeze({
      exists: true,
      kind: "other" as const,
      comparisonPath: resolve(targetPath),
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return Object.freeze({
        exists: false,
        kind: "missing" as const,
        comparisonPath: resolve(targetPath),
      });
    }
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, "worktreeRoot");
  }
}

function digestToken(value: string): string {
  return createHash("sha256")
    .update(value, "utf8")
    .digest("hex")
    .slice(0, TASK_TOKEN_LENGTH);
}

function bindingIdentity(
  verified: VerifiedLocalRepositoryIdentity,
): TaskWorktreeBindingIdentity {
  const identity = Object.freeze({
    ...(verified.repositoryRunnerBindingId === undefined
      ? {}
      : { repositoryRunnerBindingId: verified.repositoryRunnerBindingId }),
    projectId: verified.projectId,
    repositoryId: verified.repositoryId,
    runnerId: verified.runnerId,
    ownerUserId: verified.ownerUserId,
    normalizedRemote: verified.normalizedRemote,
    baseBranch: verified.baseBranch,
  });
  return identity;
}

function bindingFingerprint(identity: TaskWorktreeBindingIdentity): string {
  return [
    identity.repositoryRunnerBindingId ?? "",
    identity.projectId,
    identity.repositoryId,
    identity.runnerId,
    identity.ownerUserId,
    identity.normalizedRemote,
    identity.baseBranch,
  ].join("\u0000");
}

function deriveTaskWorktreeIdentity(
  taskId: string,
  identity: TaskWorktreeBindingIdentity,
  worktreeRoot: string,
): DerivedTaskWorktreeIdentity {
  const taskToken = digestToken(taskId);
  const bindingToken = digestToken(bindingFingerprint(identity)).slice(
    0,
    BINDING_TOKEN_LENGTH,
  );
  const worktreeId = `${TASK_WORKTREE_PREFIX}${taskToken}`;
  const branchName = `${TASK_BRANCH_PREFIX}${taskToken}-${bindingToken}`;
  const worktreePath = join(worktreeRoot, worktreeId);
  const rootRelativePath = relative(worktreeRoot, worktreePath);
  if (
    rootRelativePath === ".." ||
    rootRelativePath.startsWith("../") ||
    rootRelativePath.startsWith("..\\") ||
    isAbsolute(rootRelativePath) ||
    isWindowsAbsolute(rootRelativePath)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, "worktreeRoot");
  }
  return Object.freeze({
    taskToken,
    bindingToken,
    worktreeId,
    branchName,
    worktreePath,
  });
}

function sameBinding(
  left: TaskWorktreeBindingIdentity,
  right: TaskWorktreeBindingIdentity,
): boolean {
  return (
    left.repositoryRunnerBindingId === right.repositoryRunnerBindingId &&
    left.projectId === right.projectId &&
    left.repositoryId === right.repositoryId &&
    left.runnerId === right.runnerId &&
    left.ownerUserId === right.ownerUserId &&
    left.normalizedRemote === right.normalizedRemote &&
    left.baseBranch === right.baseBranch
  );
}

function makeRecord(
  taskId: string,
  identity: TaskWorktreeBindingIdentity,
  derived: DerivedTaskWorktreeIdentity,
  worktreeRoot: string,
  baseCommit: string,
  reuseCount: number,
): TaskWorktreeRecord {
  return attachSafeJson(
    {
      taskId,
      binding: identity,
      ...(identity.repositoryRunnerBindingId === undefined
        ? {}
        : { repositoryRunnerBindingId: identity.repositoryRunnerBindingId }),
      projectId: identity.projectId,
      repositoryId: identity.repositoryId,
      runnerId: identity.runnerId,
      ownerUserId: identity.ownerUserId,
      normalizedRemote: identity.normalizedRemote,
      baseBranch: identity.baseBranch,
      worktreeId: derived.worktreeId,
      branchName: derived.branchName,
      worktreeRoot,
      worktreePath: derived.worktreePath,
      baseCommit,
      status: "ACTIVE" as const,
      discardStatus: "NOT_TARGETED" as const,
      discardTarget: null,
      automaticDeletion: false as const,
      reuseCount,
    },
    (record) => toTaskWorktreeServerPayload(record as TaskWorktreeRecord),
  ) as TaskWorktreeRecord;
}

function makeHandle(
  record: TaskWorktreeRecord,
  reused: boolean,
): TaskWorktreeHandle {
  return attachSafeJson(
    {
      ...record,
      reused,
      operation: reused ? ("REUSED" as const) : ("CREATED" as const),
    },
    (handle) => toTaskWorktreeServerPayload(handle as TaskWorktreeRecord),
  ) as TaskWorktreeHandle;
}

function makeDiscardTarget(record: TaskWorktreeRecord): TaskWorktreeDiscardTarget {
  return attachSafeJson(
    {
      taskId: record.taskId,
      worktreeId: record.worktreeId,
      branchName: record.branchName,
      worktreePath: record.worktreePath,
    },
    (target) => ({
      taskId: target.taskId,
      worktreeId: target.worktreeId,
      branchName: target.branchName,
    }),
  ) as TaskWorktreeDiscardTarget;
}

/**
 * Project the local-only record at a Control Server or Artifact boundary.
 * Keep this list explicit so a future local path field cannot be serialized by
 * accident.
 */
export function toTaskWorktreeServerPayload(
  record: TaskWorktreeRecord,
): TaskWorktreeServerPayload {
  return Object.freeze({
    ...(record.repositoryRunnerBindingId === undefined
      ? {}
      : { repositoryRunnerBindingId: record.repositoryRunnerBindingId }),
    taskId: record.taskId,
    projectId: record.projectId,
    repositoryId: record.repositoryId,
    runnerId: record.runnerId,
    ownerUserId: record.ownerUserId,
    normalizedRemote: record.normalizedRemote,
    baseBranch: record.baseBranch,
    worktreeId: record.worktreeId,
    branchName: record.branchName,
    baseCommit: record.baseCommit,
    status: record.status,
    discardStatus: record.discardStatus,
    discardTarget:
      record.discardTarget === null
        ? null
        : Object.freeze({
            taskId: record.discardTarget.taskId,
            worktreeId: record.discardTarget.worktreeId,
            branchName: record.discardTarget.branchName,
          }),
    automaticDeletion: false,
    reuseCount: record.reuseCount,
  });
}

function attachSafeJson<T extends object>(
  value: T,
  serialize: (value: T) => unknown,
): T {
  Object.defineProperty(value, "toJSON", {
    configurable: false,
    enumerable: false,
    value: () => serialize(value),
    writable: false,
  });
  return Object.freeze(value);
}

function isTaskWorktreeExecutionBoundary(
  value: unknown,
): value is TaskWorktreeExecutionBoundary {
  return (
    isPlainRecord(value) &&
    typeof value.taskId === "string" &&
    typeof value.worktreeId === "string" &&
    typeof value.worktreePath === "string" &&
    typeof value.assertValid === "function" &&
    Object.isFrozen(value) &&
    TASK_WORKTREE_EXECUTION_BOUNDARIES.has(value)
  );
}

/**
 * Validate the lifecycle-issued capability before it crosses into a process
 * start boundary. A caller cannot create a mutable substitute with a new
 * Worktree path or bypass the lifecycle status check.
 */
export function assertTaskWorktreeExecutionBoundary(
  value: unknown,
): asserts value is TaskWorktreeExecutionBoundary {
  if (!isTaskWorktreeExecutionBoundary(value)) {
    return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
  }
  try {
    value.assertValid();
  } catch (error: unknown) {
    if (error instanceof TaskWorktreeLifecycleError) throw error;
    return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
  }
}

/**
 * Resolve a process-facing path through the same Worktree boundary used by
 * the lifecycle. Existing symlink components are rejected before realpath;
 * missing leaf components are allowed only below an existing Worktree
 * directory so Task commands can create new files without widening the root.
 */
export function resolveTaskWorktreePath(
  boundary: unknown,
  candidate: unknown,
): string {
  assertTaskWorktreeExecutionBoundary(boundary);
  if (
    typeof candidate !== "string" ||
    candidate.length === 0 ||
    candidate.length > MAX_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(candidate) ||
    isWindowsAbsolute(candidate)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, "worktreeRoot");
  }

  const lexicalCandidatePath = isAbsolute(candidate)
    ? candidate
    : `${boundary.worktreePath}/${candidate}`;
  assertNoSymlinkComponents(
    lexicalCandidatePath,
    TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
  );
  const candidatePath = resolve(lexicalCandidatePath);
  if (!pathIsWithin(boundary.worktreePath, candidatePath)) {
    return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
  }

  const canonicalCandidate = canonicalizePathForAccess(
    candidatePath,
    TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
  );
  assertNoSymlinkComponents(
    canonicalCandidate,
    TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
  );
  if (!pathIsWithin(boundary.worktreePath, canonicalCandidate)) {
    return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
  }
  boundary.assertValid();
  return canonicalCandidate;
}

function markTerminal(
  record: TaskWorktreeRecord,
  status: "COMPLETED" | "CANCELED",
): TaskWorktreeRecord {
  const nextRecord = {
    ...record,
    status,
    discardStatus: "DISCARD_PENDING" as const,
    discardTarget: makeDiscardTarget(record),
    automaticDeletion: false as const,
  };
  return attachSafeJson(
    nextRecord,
    (next) => toTaskWorktreeServerPayload(next as TaskWorktreeRecord),
  ) as TaskWorktreeRecord;
}

function parseTerminalTaskId(value: unknown): string {
  if (typeof value === "string") {
    return parseTaskIdentity(value);
  }
  const input = readRecord(value, new Set(["taskId"]));
  return parseTaskIdentity(readRequired(input, "taskId"));
}

function validateListedWorktree(
  entry: WorktreeListing,
  expectedBranch: string,
  expectedPath: string,
): void {
  if (
    entry.path !== expectedPath ||
    entry.branch !== expectedBranch ||
    entry.detached ||
    entry.bare
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
  }
}

function branchExists(
  repositoryRoot: string,
  branchName: string,
  runGit: GitCommandRunner,
): boolean {
  const expectedRef = `refs/heads/${branchName}`;
  const output = runGitCommand(
    runGit,
    ["for-each-ref", "--format=%(refname)", "--", expectedRef],
    repositoryRoot,
  );
  if (output.length === 0) {
    return false;
  }
  if (output !== expectedRef) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  return true;
}

function hasMatchingTaskBranch(
  listings: readonly WorktreeListing[],
  taskToken: string,
): boolean {
  const prefix = `${TASK_BRANCH_SCAN_PREFIX}${taskToken}-`;
  return listings.some(
    (entry) => entry.branch !== undefined && entry.branch.startsWith(prefix),
  );
}

/**
 * Owns the local Task Worktree lifecycle. A single instance is the retry
 * registry for the current Runner process; Git metadata also prevents a
 * second Task from taking the deterministic target path.
 */
export class TaskWorktreeLifecycle {
  private readonly runGit: GitCommandRunner;
  private readonly records = new Map<string, TaskWorktreeRecord>();
  private readonly repositoryIdentityByTask = new Map<
    string,
    RepositoryFilesystemIdentity
  >();
  private readonly repositoryIdentityByRoot = new Map<
    string,
    RepositoryFilesystemIdentity
  >();
  private readonly repositoryBindingByRoot = new Map<string, string>();

  constructor(options: TaskWorktreeLifecycleOptions = {}) {
    const configuredRunGit = parseLifecycleOptions(options);
    this.runGit = configuredRunGit ?? defaultGitCommand;
  }

  /** Create a Task Worktree or safely reuse the matching active one. */
  prepare(input: unknown): TaskWorktreeHandle {
    const parsed = parseLifecycleInput(input);
    const verified = verifyLocalRepositoryIdentity(
      {
        binding: parsed.binding,
        repository: parsed.repository,
        localRoot: parsed.localRoot,
      },
      { runGit: this.runGit },
    );
    const identity = bindingIdentity(verified);
    const derived = deriveTaskWorktreeIdentity(
      parsed.taskId,
      identity,
      parsed.worktreeRoot,
    );
    const stored = this.records.get(parsed.taskId);

    if (stored !== undefined) {
      if (!sameBinding(stored.binding, identity)) {
        return fail(TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE);
      }
      if (
        stored.worktreeRoot !== parsed.worktreeRoot ||
        stored.worktreeId !== derived.worktreeId ||
        stored.branchName !== derived.branchName
      ) {
        return fail(TASK_WORKTREE_LIFECYCLE_TASK_MISMATCH_CODE);
      }
      if (stored.status !== "ACTIVE") {
        return fail(TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE);
      }
    }

    const repositoryRoot = readRepositoryRoot(parsed.localRoot, this.runGit);
    assertWorktreeRootBoundary(repositoryRoot, parsed.worktreeRoot);
    assertNoGitRepositoryAncestor(parsed.worktreeRoot);
    const worktreeRootIdentity = readFilesystemIdentity(
      parsed.worktreeRoot,
      TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
    );
    const repositoryIdentity = readRepositoryFilesystemIdentity(repositoryRoot);
    const taskRepositoryIdentity = this.repositoryIdentityByTask.get(
      parsed.taskId,
    );
    const rootRepositoryIdentity = this.repositoryIdentityByRoot.get(
      repositoryRoot,
    );
    if (
      (taskRepositoryIdentity !== undefined &&
        !sameRepositoryFilesystemIdentity(
          taskRepositoryIdentity,
          repositoryIdentity,
        )) ||
      (rootRepositoryIdentity !== undefined &&
        !sameRepositoryFilesystemIdentity(
          rootRepositoryIdentity,
          repositoryIdentity,
        ))
    ) {
      return fail(TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE);
    }
    const repositoryBinding = bindingFingerprint(identity);
    const rootBinding = this.repositoryBindingByRoot.get(repositoryRoot);
    if (rootBinding !== undefined && rootBinding !== repositoryBinding) {
      return fail(TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE);
    }
    const baseCommit = readBaseCommit(
      repositoryRoot,
      verified.baseBranch,
      this.runGit,
    );
    assertFilesystemIdentityUnchanged(
      parsed.worktreeRoot,
      worktreeRootIdentity,
      TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
    );
    const listings = readWorktreeListings(repositoryRoot, this.runGit);
    assertFilesystemIdentityUnchanged(
      parsed.worktreeRoot,
      worktreeRootIdentity,
      TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
    );
    assertRepositoryIdentityUnchanged(repositoryRoot, repositoryIdentity);
    assertNoSymlinkComponents(
      derived.worktreePath,
      TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
    );
    const target = inspectTarget(derived.worktreePath);
    const targetEntry = listings.find(
      (entry) => entry.path === target.comparisonPath,
    );
    const expectedBranchEntry = listings.find(
      (entry) => entry.branch === derived.branchName,
    );

    if (targetEntry !== undefined) {
      if (!target.exists || target.kind !== "directory") {
        return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
      }
      validateListedWorktree(
        targetEntry,
        derived.branchName,
        target.comparisonPath,
      );
      if (
        expectedBranchEntry !== undefined &&
        expectedBranchEntry.path !== target.comparisonPath
      ) {
        return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
      }

      const record =
        stored ??
        makeRecord(
          parsed.taskId,
          identity,
          derived,
          parsed.worktreeRoot,
          targetEntry.head,
          0,
        );
      if (!sameBinding(record.binding, identity)) {
        return fail(TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE);
      }
      const updated = attachSafeJson(
        {
          ...record,
          reuseCount: record.reuseCount + 1,
        },
        (next) => toTaskWorktreeServerPayload(next as TaskWorktreeRecord),
      ) as TaskWorktreeRecord;
      this.records.set(parsed.taskId, updated);
      this.repositoryIdentityByTask.set(parsed.taskId, repositoryIdentity);
      this.repositoryIdentityByRoot.set(repositoryRoot, repositoryIdentity);
      this.repositoryBindingByRoot.set(repositoryRoot, repositoryBinding);
      return makeHandle(updated, true);
    }

    if (target.exists) {
      return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
    }
    if (stored !== undefined) {
      // A previously issued Task destination is fixed. If its Worktree
      // disappeared, never recreate it from the base and silently lose the
      // Task's local state.
      return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
    }
    if (
      expectedBranchEntry !== undefined ||
      hasMatchingTaskBranch(listings, derived.taskToken) ||
      branchExists(repositoryRoot, derived.branchName, this.runGit)
    ) {
      return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
    }

    assertRepositoryIdentityUnchanged(repositoryRoot, repositoryIdentity);
    assertNoSymlinkComponents(
      derived.worktreePath,
      TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
    );
    runGitCommand(
      this.runGit,
      [
        "worktree",
        "add",
        "-b",
        derived.branchName,
        derived.worktreePath,
        verified.baseBranch,
      ],
      repositoryRoot,
    );

    assertFilesystemIdentityUnchanged(
      parsed.worktreeRoot,
      worktreeRootIdentity,
      TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
    );
    assertRepositoryIdentityUnchanged(repositoryRoot, repositoryIdentity);
    assertNoSymlinkComponents(
      derived.worktreePath,
      TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
    );
    const createdListings = readWorktreeListings(repositoryRoot, this.runGit);
    const createdEntry = createdListings.find(
      (entry) => entry.path === comparePath(derived.worktreePath),
    );
    assertRepositoryIdentityUnchanged(repositoryRoot, repositoryIdentity);
    if (createdEntry === undefined) {
      return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
    }
    validateListedWorktree(
      createdEntry,
      derived.branchName,
      comparePath(derived.worktreePath),
    );
    if (createdEntry.head !== baseCommit) {
      return fail(TASK_WORKTREE_LIFECYCLE_BASE_BRANCH_MISMATCH_CODE);
    }

    const record = makeRecord(
      parsed.taskId,
      identity,
      derived,
      parsed.worktreeRoot,
      baseCommit,
      0,
    );
    this.records.set(parsed.taskId, record);
    this.repositoryIdentityByTask.set(parsed.taskId, repositoryIdentity);
    this.repositoryIdentityByRoot.set(repositoryRoot, repositoryIdentity);
    this.repositoryBindingByRoot.set(repositoryRoot, repositoryBinding);
    return makeHandle(record, false);
  }

  /** Alias for callers that describe the first operation as creation. */
  create(input: unknown): TaskWorktreeHandle {
    return this.prepare(input);
  }

  /** Alias used by Runner code that opens a Task execution destination. */
  open(input: unknown): TaskWorktreeHandle {
    return this.prepare(input);
  }

  /**
   * Return the active Worktree capability used by Task process isolation.
   * The capability rechecks lifecycle state and filesystem identity each time
   * it is used, while its JSON form contains only opaque identifiers.
   */
  getExecutionBoundary(taskId: unknown): TaskWorktreeExecutionBoundary {
    const parsedTaskId = parseTerminalTaskId(taskId);
    const record = this.records.get(parsedTaskId);
    if (record === undefined) {
      return fail(TASK_WORKTREE_LIFECYCLE_NOT_FOUND_CODE);
    }
    if (record.status !== "ACTIVE") {
      return fail(TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE);
    }

    const expectedPath = record.worktreePath;
    const expectedWorktreeIdentity = readFilesystemIdentity(
      expectedPath,
      TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
    );
    const assertValid = (): void => {
      const current = this.records.get(parsedTaskId);
      if (current === undefined) {
        return fail(TASK_WORKTREE_LIFECYCLE_NOT_FOUND_CODE);
      }
      if (current.status !== "ACTIVE") {
        return fail(TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE);
      }
      if (
        current.worktreeId !== record.worktreeId ||
        current.worktreePath !== expectedPath
      ) {
        return fail(TASK_WORKTREE_LIFECYCLE_TASK_MISMATCH_CODE);
      }

      assertNoSymlinkComponents(
        expectedPath,
        TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
      );
      const target = inspectTarget(expectedPath);
      if (
        !target.exists ||
        target.kind !== "directory" ||
        target.comparisonPath !== expectedPath
      ) {
        return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
      }
      assertFilesystemIdentityUnchanged(
        expectedPath,
        expectedWorktreeIdentity,
        TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
      );
    };

    assertValid();
    const boundary = {
      taskId: record.taskId,
      worktreeId: record.worktreeId,
      worktreePath: expectedPath,
      assertValid,
    };
    TASK_WORKTREE_EXECUTION_BOUNDARIES.add(boundary);
    return attachSafeJson(
      boundary,
      (boundary) => ({
        taskId: boundary.taskId,
        worktreeId: boundary.worktreeId,
      }),
    ) as TaskWorktreeExecutionBoundary;
  }

  get(taskId: unknown): TaskWorktreeRecord | null {
    const parsedTaskId = parseTerminalTaskId(taskId);
    return this.records.get(parsedTaskId) ?? null;
  }

  /** Return only server-safe metadata for a local Task Worktree. */
  getServerPayload(taskId: unknown): TaskWorktreeServerPayload | null {
    const record = this.get(taskId);
    return record === null ? null : toTaskWorktreeServerPayload(record);
  }

  /** Mark the Worktree for manual discard after successful Task completion. */
  complete(taskId: unknown): TaskWorktreeRecord {
    const parsedTaskId = parseTerminalTaskId(taskId);
    const record = this.records.get(parsedTaskId);
    if (record === undefined) {
      return fail(TASK_WORKTREE_LIFECYCLE_NOT_FOUND_CODE);
    }
    if (record.status === "CANCELED") {
      return fail(TASK_WORKTREE_LIFECYCLE_STATE_CONFLICT_CODE);
    }
    if (record.status === "COMPLETED") {
      return record;
    }
    const completed = markTerminal(record, "COMPLETED");
    this.records.set(parsedTaskId, completed);
    return completed;
  }

  /** Mark the Worktree for manual discard after Task cancellation. */
  cancel(taskId: unknown): TaskWorktreeRecord {
    const parsedTaskId = parseTerminalTaskId(taskId);
    const record = this.records.get(parsedTaskId);
    if (record === undefined) {
      return fail(TASK_WORKTREE_LIFECYCLE_NOT_FOUND_CODE);
    }
    if (record.status === "COMPLETED") {
      return fail(TASK_WORKTREE_LIFECYCLE_STATE_CONFLICT_CODE);
    }
    if (record.status === "CANCELED") {
      return record;
    }
    const canceled = markTerminal(record, "CANCELED");
    this.records.set(parsedTaskId, canceled);
    return canceled;
  }

  markCompleted(taskId: unknown): TaskWorktreeRecord {
    return this.complete(taskId);
  }

  markCanceled(taskId: unknown): TaskWorktreeRecord {
    return this.cancel(taskId);
  }

  /** Return retained local targets; this method never removes anything. */
  listDiscardTargets(): readonly TaskWorktreeDiscardTarget[] {
    const targets: TaskWorktreeDiscardTarget[] = [];
    for (const record of this.records.values()) {
      if (record.discardTarget !== null) {
        targets.push(record.discardTarget);
      }
    }
    return Object.freeze(targets);
  }
}

export function createTaskWorktreeLifecycle(
  options: TaskWorktreeLifecycleOptions = {},
): TaskWorktreeLifecycle {
  return new TaskWorktreeLifecycle(options);
}

/** Stateless convenience entry point; use the class for retry state. */
export function prepareTaskWorktree(
  input: unknown,
  options: TaskWorktreeLifecycleOptions = {},
): TaskWorktreeHandle {
  return new TaskWorktreeLifecycle(options).prepare(input);
}

export const createTaskWorktree = prepareTaskWorktree;
export const openTaskWorktree = prepareTaskWorktree;
