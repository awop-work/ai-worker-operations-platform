import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import {
  isAbsolute,
  relative,
  resolve,
} from "node:path";

/**
 * The Local Runner only accepts a server-approved Repository Runner Binding.
 * Repository metadata is passed separately because the S0 binding read model
 * owns permission state while the Project Repository record owns remote and
 * base-branch metadata.
 */

export const LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE =
  "LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID" as const;
export const LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE =
  "LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID" as const;
export const LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE =
  "LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID" as const;
export const LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE =
  "LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED" as const;
export const LOCAL_REPOSITORY_IDENTITY_BRANCH_INVALID_CODE =
  "LOCAL_REPOSITORY_IDENTITY_BRANCH_INVALID" as const;
export const LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE =
  "LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING" as const;
export const LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE =
  "LOCAL_REPOSITORY_IDENTITY_MISMATCH" as const;
export const LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE =
  "LOCAL_REPOSITORY_IDENTITY_PATH_INVALID" as const;
export const LOCAL_REPOSITORY_IDENTITY_PATH_OUTSIDE_REPOSITORY_CODE =
  "LOCAL_REPOSITORY_IDENTITY_PATH_OUTSIDE_REPOSITORY" as const;

export type LocalRepositoryIdentityErrorCode =
  | typeof LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE
  | typeof LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE
  | typeof LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE
  | typeof LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE
  | typeof LOCAL_REPOSITORY_IDENTITY_BRANCH_INVALID_CODE
  | typeof LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE
  | typeof LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE
  | typeof LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE
  | typeof LOCAL_REPOSITORY_IDENTITY_PATH_OUTSIDE_REPOSITORY_CODE;

const ERROR_MESSAGES: Readonly<
  Record<LocalRepositoryIdentityErrorCode, string>
> = {
  [LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE]:
    "Local Repository Identity input is invalid.",
  [LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE]:
    "Local Repository Identity binding is invalid.",
  [LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE]:
    "Local Repository Identity remote is invalid.",
  [LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE]:
    "Local Repository Identity Git inspection failed.",
  [LOCAL_REPOSITORY_IDENTITY_BRANCH_INVALID_CODE]:
    "Local Repository Identity base branch is invalid.",
  [LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE]:
    "Local Repository Identity base branch is unavailable.",
  [LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE]:
    "Local Repository Identity does not match the approved binding.",
  [LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE]:
    "Repository relative Path is invalid.",
  [LOCAL_REPOSITORY_IDENTITY_PATH_OUTSIDE_REPOSITORY_CODE]:
    "Repository relative Path is outside the Repository.",
};

/** Errors intentionally contain no caller-provided value or local path. */
export class LocalRepositoryIdentityError extends Error {
  constructor(readonly code: LocalRepositoryIdentityErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "LocalRepositoryIdentityError";
  }
}

export type LocalRepositoryIdentityBinding = Readonly<{
  repositoryRunnerBindingId?: unknown;
  projectId: unknown;
  repositoryId: unknown;
  runnerId: unknown;
  ownerUserId: unknown;
  authorizedByUserId: unknown;
  status: unknown;
  repositoryStatus: unknown;
  runnerStatus: unknown;
  runnerBindingStatus: unknown;
}>;

export type LocalRepositoryMetadata = Readonly<{
  projectId: unknown;
  repositoryId: unknown;
  normalizedIdentifier?: unknown;
  normalizedRemote?: unknown;
  baseBranch: unknown;
  status: unknown;
}>;

export type LocalRepositoryIdentityVerificationInput = Readonly<{
  binding: unknown;
  repository: unknown;
  localRoot: unknown;
}>;

export type VerifiedLocalRepositoryIdentity = Readonly<{
  repositoryRunnerBindingId?: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  ownerUserId: string;
  normalizedRemote: string;
  baseBranch: string;
}>;

export type LocalGitRepositoryIdentity = Readonly<{
  normalizedRemote: string;
}>;

export type GitCommandRunner = (
  args: readonly string[],
  cwd: string,
) => string;

export type LocalRepositoryIdentityOptions = Readonly<{
  runGit?: GitCommandRunner;
}>;

const BINDING_FIELDS = new Set([
  "repositoryRunnerBindingId",
  "projectId",
  "repositoryId",
  "runnerId",
  "ownerUserId",
  "authorizedByUserId",
  "status",
  "projectVersion",
  "repositoryStatus",
  "repositoryVersion",
  "runnerStatus",
  "runnerVersion",
  "runnerBindingStatus",
  "runnerBindingVersion",
  "ownerVersion",
  "version",
  "authorizedAt",
  "createdAt",
  "updatedAt",
]);

const REPOSITORY_FIELDS = new Set([
  "repositoryId",
  "projectId",
  "normalizedIdentifier",
  "normalizedRemote",
  "baseBranch",
  "currentCommitSha",
  "status",
  "createdByUserId",
  "version",
  "createdAt",
  "updatedAt",
  "disabledAt",
]);

const VERIFICATION_FIELDS = new Set(["binding", "repository", "localRoot"]);

const SAFE_IDENTIFIER_PATTERN = /^[^\s\u0000-\u001f\u007f\\/]+$/u;
const MAX_IDENTIFIER_LENGTH = 512;
const MAX_REMOTE_LENGTH = 2_048;
const MAX_LOCAL_PATH_LENGTH = 16_384;
const MAX_RELATIVE_PATH_LENGTH = 16_384;
const GIT_COMMAND_PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
// Keep the runtime value as the fixed Git inspection allowlist. NODE_ENV is
// fixed because Next's global ProcessEnv augmentation requires it.
const GIT_INSPECTION_ENV = {
  NODE_ENV: "production",
  PATH: GIT_COMMAND_PATH,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
  LC_ALL: "C",
} satisfies NodeJS.ProcessEnv;

type ParsedBinding = Readonly<{
  repositoryRunnerBindingId?: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  ownerUserId: string;
}>;

type ParsedRepository = Readonly<{
  projectId: string;
  repositoryId: string;
  normalizedRemote: string;
  baseBranch: string;
}>;

type ParsedVerificationInput = Readonly<{
  binding: ParsedBinding;
  repository: ParsedRepository;
  localRoot: string;
}>;

type ParsedRemote = Readonly<{
  host: string;
  path: string;
}>;

function fail(code: LocalRepositoryIdentityErrorCode): never {
  throw new LocalRepositoryIdentityError(code);
}

function isWindowsAbsolute(value: string): boolean {
  return /^[A-Za-z]:[\\/]/u.test(value) || value.startsWith("\\\\");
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
  code: LocalRepositoryIdentityErrorCode,
): Record<string, unknown> {
  if (!isPlainRecord(value)) return fail(code);

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail(code);
  }

  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      return fail(code);
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return fail(code);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(code);
    }
  }

  return value;
}

function readRequired(
  input: Record<string, unknown>,
  field: string,
  code: LocalRepositoryIdentityErrorCode,
): unknown {
  if (!Object.prototype.hasOwnProperty.call(input, field)) return fail(code);
  const value = input[field];
  if (value === undefined) return fail(code);
  return value;
}

function readOptional(
  input: Record<string, unknown>,
  field: string,
  code: LocalRepositoryIdentityErrorCode,
): { present: boolean; value?: unknown } {
  if (!Object.prototype.hasOwnProperty.call(input, field)) {
    return { present: false };
  }
  const value = input[field];
  if (value === undefined) return fail(code);
  return { present: true, value };
}

function parseIdentifier(
  value: unknown,
  code: LocalRepositoryIdentityErrorCode,
): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_IDENTIFIER_LENGTH ||
    value !== value.trim() ||
    !SAFE_IDENTIFIER_PATTERN.test(value)
  ) {
    return fail(code);
  }
  return value;
}

function parseStatus(
  value: unknown,
  expected: string,
  code: LocalRepositoryIdentityErrorCode,
): void {
  if (value !== expected) return fail(code);
}

function parseBinding(value: unknown): ParsedBinding {
  const input = readRecord(
    value,
    BINDING_FIELDS,
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  const projectId = parseIdentifier(
    readRequired(
      input,
      "projectId",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  const repositoryId = parseIdentifier(
    readRequired(
      input,
      "repositoryId",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  const runnerId = parseIdentifier(
    readRequired(
      input,
      "runnerId",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  const ownerUserId = parseIdentifier(
    readRequired(
      input,
      "ownerUserId",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  const authorizedByUserId = parseIdentifier(
    readRequired(
      input,
      "authorizedByUserId",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );

  parseStatus(
    readRequired(
      input,
      "status",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    "ALLOWED",
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  parseStatus(
    readRequired(
      input,
      "repositoryStatus",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    "ACTIVE",
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  const runnerStatus = readRequired(
    input,
    "runnerStatus",
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  if (
    runnerStatus !== "PAUSED" &&
    runnerStatus !== "AVAILABLE" &&
    runnerStatus !== "OFFLINE"
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE);
  }
  parseStatus(
    readRequired(
      input,
      "runnerBindingStatus",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    "ACTIVE",
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );

  if (authorizedByUserId !== ownerUserId) {
    return fail(LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE);
  }

  const bindingId = readOptional(
    input,
    "repositoryRunnerBindingId",
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  return Object.freeze({
    ...(bindingId.present
      ? {
          repositoryRunnerBindingId: parseIdentifier(
            bindingId.value,
            LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
          ),
        }
      : {}),
    projectId,
    repositoryId,
    runnerId,
    ownerUserId,
  });
}

function parseRepository(value: unknown): ParsedRepository {
  const input = readRecord(
    value,
    REPOSITORY_FIELDS,
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  const projectId = parseIdentifier(
    readRequired(
      input,
      "projectId",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  const repositoryId = parseIdentifier(
    readRequired(
      input,
      "repositoryId",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  parseStatus(
    readRequired(
      input,
      "status",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
    "ACTIVE",
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );

  const identifierField = readOptional(
    input,
    "normalizedIdentifier",
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  const remoteField = readOptional(
    input,
    "normalizedRemote",
    LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
  );
  if (!identifierField.present && !remoteField.present) {
    return fail(LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE);
  }

  const normalizedIdentifier = identifierField.present
    ? normalizeRepositoryRemote(identifierField.value)
    : undefined;
  const normalizedRemote = remoteField.present
    ? normalizeRepositoryRemote(remoteField.value)
    : undefined;
  if (
    normalizedIdentifier !== undefined &&
    normalizedRemote !== undefined &&
    normalizedIdentifier !== normalizedRemote
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE);
  }

  const baseBranch = parseBranch(
    readRequired(
      input,
      "baseBranch",
      LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE,
    ),
  );
  let canonicalRemote: string;
  if (normalizedIdentifier !== undefined) {
    canonicalRemote = normalizedIdentifier;
  } else if (normalizedRemote !== undefined) {
    canonicalRemote = normalizedRemote;
  } else {
    return fail(LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE);
  }
  return Object.freeze({
    projectId,
    repositoryId,
    normalizedRemote: canonicalRemote,
    baseBranch,
  });
}

function parseLocalRoot(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_LOCAL_PATH_LENGTH ||
    !isAbsolute(value) ||
    isWindowsAbsolute(value)
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE);
  }
  try {
    // Existence is checked with realpath, while the lexical spelling is
    // retained for relative conversion so a `/tmp` symlink cannot make an
    // in-repository candidate appear outside its selected root.
    realpathSync(value);
    return resolve(value);
  } catch {
    return fail(LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE);
  }
}

function parseVerificationInput(value: unknown): ParsedVerificationInput {
  const input = readRecord(
    value,
    VERIFICATION_FIELDS,
    LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE,
  );
  const binding = parseBinding(
    readRequired(
      input,
      "binding",
      LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE,
    ),
  );
  const repository = parseRepository(
    readRequired(
      input,
      "repository",
      LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE,
    ),
  );
  const localRoot = parseLocalRoot(
    readRequired(
      input,
      "localRoot",
      LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE,
    ),
  );
  if (
    binding.projectId !== repository.projectId ||
    binding.repositoryId !== repository.repositoryId
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_BINDING_INVALID_CODE);
  }
  return Object.freeze({ binding, repository, localRoot });
}

function parseBranch(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_IDENTIFIER_LENGTH ||
    value !== value.trim() ||
    /[\s\u0000-\u001f\u007f~^:?*[\\]/u.test(value) ||
    value.startsWith("/") ||
    value.endsWith("/") ||
    value.endsWith(".") ||
    value.includes("..") ||
    value.includes("@{") ||
    value === "@" ||
    value.split("/").some((part) => part === "." || part === "..")
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_BRANCH_INVALID_CODE);
  }
  return value;
}

function parseRemoteText(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_REMOTE_LENGTH ||
    value !== value.trim() ||
    /[\s\u0000-\u001f\u007f\\]/u.test(value)
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }
  return value;
}

function parseRemotePath(value: string): string {
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }
  const withoutLeadingSlashes = decoded.replace(/^\/+/, "");
  const withoutTrailingSlashes = withoutLeadingSlashes.replace(/\/+$/u, "");
  const withoutGitSuffix = withoutTrailingSlashes.replace(/\.git$/iu, "");
  const parts = withoutGitSuffix.split("/");
  if (
    parts.length < 2 ||
    parts.some(
      (part) =>
        part.length === 0 ||
        part === "." ||
        part === ".." ||
        /[\s\u0000-\u001f\u007f\\]/u.test(part),
    )
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }
  return parts.join("/");
}

function parseRemoteUrl(value: string): ParsedRemote | undefined {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }

  if (
    (url.protocol !== "http:" &&
      url.protocol !== "https:" &&
      url.protocol !== "ssh:") ||
    (url.protocol === "ssh:"
      ? url.username !== "" && url.username !== "git"
      : url.username !== "") ||
    url.password !== "" ||
    url.search !== "" ||
    url.hash !== "" ||
    url.hostname === ""
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }

  const path = parseRemotePath(url.pathname);
  return {
    host: url.host.toLowerCase(),
    path,
  };
}

function parseScpRemote(value: string): ParsedRemote | undefined {
  const match = /^([^@/:]+)@([^/:]+):(.+)$/u.exec(value);
  if (match === null) return undefined;
  if (match[1] !== "git") {
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }
  const host = match[2].toLowerCase();
  if (host.length === 0) {
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }
  return { host, path: parseRemotePath(match[3]) };
}

function parseBareRepositoryIdentifier(value: string): ParsedRemote {
  if (value.startsWith("/") || value.startsWith("~")) {
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }
  const parts = value.split("/");
  if (parts.length < 2) {
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }

  const first = parts[0];
  const isHostQualified =
    first.includes(".") ||
    first.includes(":") ||
    first === "localhost" ||
    first.startsWith("[");
  if (isHostQualified) {
    if (parts.length < 3 || first.length === 0) {
      return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
    }
    return {
      host: first.toLowerCase(),
      path: parseRemotePath(parts.slice(1).join("/")),
    };
  }
  return {
    host: "github.com",
    path: parseRemotePath(value),
  };
}

function canonicalRemote(parsed: ParsedRemote): string {
  const path = parsed.host === "github.com" ? parsed.path.toLowerCase() : parsed.path;
  return parsed.host === "github.com" ? path : `${parsed.host}/${path}`;
}

function normalizeGitOrigin(value: unknown): string {
  const text = parseRemoteText(value);
  const parsed = parseRemoteUrl(text) ?? parseScpRemote(text);
  if (parsed === undefined) {
    // A bare value such as `owner/repository` can be a relative local Git
    // remote. It is valid as a server identifier but never as Git origin.
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }
  return canonicalRemote(parsed);
}

/**
 * Normalize the server's repository identifier and Git's origin URL to one
 * comparison value. GitHub keeps the server's conventional `owner/repo`
 * representation; other hosts retain their host to prevent cross-host
 * repository substitution.
 */
export function normalizeRepositoryRemote(value: unknown): string {
  const text = parseRemoteText(value);
  const parsed =
    parseRemoteUrl(text) ?? parseScpRemote(text) ?? parseBareRepositoryIdentifier(text);
  return canonicalRemote(parsed);
}

function defaultGitCommand(args: readonly string[], cwd: string): string {
  let result: ReturnType<typeof spawnSync>;
  try {
    result = spawnSync("git", args, {
      cwd,
      encoding: "utf8",
      env: GIT_INSPECTION_ENV,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return fail(LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE);
  }

  if (result.error !== undefined || result.status !== 0) {
    return fail(LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE);
  }
  if (typeof result.stdout !== "string") {
    return fail(LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE);
  }
  return result.stdout.trim();
}

function parseGitTopLevel(value: string): string {
  if (
    value.length === 0 ||
    value.length > MAX_LOCAL_PATH_LENGTH ||
    !isAbsolute(value) ||
    isWindowsAbsolute(value)
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE);
  }
  try {
    return realpathSync(value);
  } catch {
    return fail(LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE);
  }
}

function readOriginRemote(
  repositoryRoot: string,
  runGit: GitCommandRunner,
): string {
  let output: string;
  try {
    output = runGit(["remote", "get-url", "--all", "origin"], repositoryRoot);
  } catch (error: unknown) {
    if (error instanceof LocalRepositoryIdentityError) throw error;
    return fail(LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE);
  }
  if (typeof output !== "string") {
    return fail(LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE);
  }
  const remotes = output
    .split("\n")
    .map((remote) => remote.trim())
    .filter((remote) => remote.length > 0);
  if (remotes.length !== 1) {
    return fail(LOCAL_REPOSITORY_IDENTITY_REMOTE_INVALID_CODE);
  }
  return normalizeGitOrigin(remotes[0]);
}

function assertBaseBranch(
  repositoryRoot: string,
  baseBranch: string,
  runGit: GitCommandRunner,
): void {
  try {
    runGit(
      ["show-ref", "--verify", "--quiet", "--", `refs/heads/${baseBranch}`],
      repositoryRoot,
    );
  } catch (error: unknown) {
    if (error instanceof LocalRepositoryIdentityError) {
      if (error.code === LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE) {
        return fail(LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE);
      }
      throw error;
    }
    return fail(LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE);
  }
}

/** Read only safe Git identity data; the local root is never returned. */
export function readLocalGitRepositoryIdentity(
  localRoot: unknown,
  options: LocalRepositoryIdentityOptions = {},
): LocalGitRepositoryIdentity {
  const root = parseLocalRoot(localRoot);
  readRecord(
    options,
    new Set(["runGit"]),
    LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE,
  );
  const runGit = options.runGit ?? defaultGitCommand;

  let repositoryRoot: string;
  try {
    repositoryRoot = parseGitTopLevel(
      runGit(["rev-parse", "--show-toplevel"], root).trim(),
    );
  } catch (error: unknown) {
    if (error instanceof LocalRepositoryIdentityError) throw error;
    return fail(LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE);
  }
  return Object.freeze({
    normalizedRemote: readOriginRemote(repositoryRoot, runGit),
  });
}

/**
 * Verify a selected local Repository against the server-approved binding and
 * return only stable server-safe identity. The absolute local root is used as
 * a Git cwd but is never part of the result or an error message.
 */
export function verifyLocalRepositoryIdentity(
  input: unknown,
  options: LocalRepositoryIdentityOptions = {},
): VerifiedLocalRepositoryIdentity {
  const parsed = parseVerificationInput(input);
  readRecord(
    options,
    new Set(["runGit"]),
    LOCAL_REPOSITORY_IDENTITY_INPUT_INVALID_CODE,
  );
  const runGit = options.runGit ?? defaultGitCommand;

  let repositoryRoot: string;
  try {
    repositoryRoot = parseGitTopLevel(
      runGit(["rev-parse", "--show-toplevel"], parsed.localRoot).trim(),
    );
  } catch (error: unknown) {
    if (error instanceof LocalRepositoryIdentityError) throw error;
    return fail(LOCAL_REPOSITORY_IDENTITY_GIT_COMMAND_FAILED_CODE);
  }

  const actualRemote = readOriginRemote(repositoryRoot, runGit);
  if (actualRemote !== parsed.repository.normalizedRemote) {
    return fail(LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE);
  }
  assertBaseBranch(repositoryRoot, parsed.repository.baseBranch, runGit);

  return Object.freeze({
    ...(parsed.binding.repositoryRunnerBindingId === undefined
      ? {}
      : {
          repositoryRunnerBindingId:
            parsed.binding.repositoryRunnerBindingId,
        }),
    projectId: parsed.binding.projectId,
    repositoryId: parsed.binding.repositoryId,
    runnerId: parsed.binding.runnerId,
    ownerUserId: parsed.binding.ownerUserId,
    normalizedRemote: actualRemote,
    baseBranch: parsed.repository.baseBranch,
  });
}

/**
 * Convert an existing local path to a normalized Repository-relative path.
 * This is a lexical boundary; symlink resolution belongs to the C2 safety
 * integration and is deliberately not hidden here.
 */
export function toRepositoryRelativePath(
  repositoryRoot: unknown,
  localPath: unknown,
): string {
  const root = parseLocalRoot(repositoryRoot);
  if (
    typeof localPath !== "string" ||
    localPath.length === 0 ||
    localPath.length > MAX_LOCAL_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(localPath) ||
    !isAbsolute(localPath) ||
    isWindowsAbsolute(localPath)
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE);
  }

  let candidateRelative: string;
  try {
    candidateRelative = relative(root, resolve(localPath));
  } catch {
    return fail(LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE);
  }
  if (
    candidateRelative === ".." ||
    candidateRelative.startsWith("../") ||
    candidateRelative.startsWith("..\\") ||
    isAbsolute(candidateRelative) ||
    isWindowsAbsolute(candidateRelative)
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_PATH_OUTSIDE_REPOSITORY_CODE);
  }

  const normalized = candidateRelative.split("\\").join("/");
  if (
    normalized.length > MAX_RELATIVE_PATH_LENGTH ||
    normalized.split("/").some((part) => part === "..")
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE);
  }
  return normalized.length === 0 ? "." : normalized;
}

/** Parse a server-facing Repository-relative path without accepting escapes. */
export function normalizeRepositoryRelativePath(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_RELATIVE_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE);
  }
  const normalized = value.replaceAll("\\", "/");
  const parts = normalized.split("/");
  if (
    normalized.startsWith("/") ||
    isWindowsAbsolute(value) ||
    parts.some((part) => part === ".." || part === "")
  ) {
    return fail(LOCAL_REPOSITORY_IDENTITY_PATH_INVALID_CODE);
  }
  const canonicalParts = parts.filter((part) => part !== ".");
  return canonicalParts.length === 0 ? "." : canonicalParts.join("/");
}

/** Alias used by callers that name the operation as validation. */
export const validateLocalRepositoryIdentity =
  verifyLocalRepositoryIdentity;

/** Alias matching the repository's shorter Git identity terminology. */
export const readRepositoryIdentity = readLocalGitRepositoryIdentity;
