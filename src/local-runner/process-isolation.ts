import {
  assertTaskWorktreeExecutionBoundary,
  resolveTaskWorktreePath,
  type TaskWorktreeExecutionBoundary,
} from "./task-worktree-lifecycle.js";

/** Stable, value-free error codes for the Task process isolation boundary. */
export const PROCESS_ISOLATION_INPUT_INVALID_CODE =
  "PROCESS_ISOLATION_INPUT_INVALID" as const;
export const PROCESS_ISOLATION_POLICY_INVALID_CODE =
  "PROCESS_ISOLATION_POLICY_INVALID" as const;
export const PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE =
  "PROCESS_ISOLATION_ENVIRONMENT_INVALID" as const;
export const PROCESS_ISOLATION_ENVIRONMENT_KEY_DENIED_CODE =
  "PROCESS_ISOLATION_ENVIRONMENT_KEY_DENIED" as const;
export const PROCESS_ISOLATION_WORKTREE_INVALID_CODE =
  "PROCESS_ISOLATION_WORKTREE_INVALID" as const;
export const PROCESS_ISOLATION_PATH_INVALID_CODE =
  "PROCESS_ISOLATION_PATH_INVALID" as const;

export type ProcessIsolationErrorCode =
  | typeof PROCESS_ISOLATION_INPUT_INVALID_CODE
  | typeof PROCESS_ISOLATION_POLICY_INVALID_CODE
  | typeof PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE
  | typeof PROCESS_ISOLATION_ENVIRONMENT_KEY_DENIED_CODE
  | typeof PROCESS_ISOLATION_WORKTREE_INVALID_CODE
  | typeof PROCESS_ISOLATION_PATH_INVALID_CODE;

const ERROR_MESSAGES: Readonly<
  Record<ProcessIsolationErrorCode, string>
> = {
  [PROCESS_ISOLATION_INPUT_INVALID_CODE]:
    "Task process isolation input is invalid.",
  [PROCESS_ISOLATION_POLICY_INVALID_CODE]:
    "Task process isolation policy is invalid.",
  [PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE]:
    "Task process environment is invalid.",
  [PROCESS_ISOLATION_ENVIRONMENT_KEY_DENIED_CODE]:
    "Task process environment key is not allowed.",
  [PROCESS_ISOLATION_WORKTREE_INVALID_CODE]:
    "Task process Worktree boundary is invalid.",
  [PROCESS_ISOLATION_PATH_INVALID_CODE]:
    "Task process Path is outside the Worktree boundary.",
};

/** Errors never include an environment value, credential, or local Path. */
export class ProcessIsolationError extends Error {
  constructor(readonly code: ProcessIsolationErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "ProcessIsolationError";
  }
}

export type TaskProcessEnvironment = NodeJS.ProcessEnv;

export type TaskProcessEnvironmentBoundaryResult =
  | Readonly<{
      status: "SAFE";
      reason: "credential-keys-absent";
    }>
  | Readonly<{
      status: "RELEASE_BLOCKER";
      reason: "invalid-environment" | "credential-key-exposed";
      exposedKeys?: readonly string[];
    }>;

export type TaskProcessIsolationPolicy = Readonly<{
  taskId: string;
  worktreeId: string;
  cwd: string;
  environment: TaskProcessEnvironment;
  pathBoundary: "TASK_WORKTREE_ONLY";
  credentialBoundary: "EXPLICIT_ENVIRONMENT_ONLY";
  descendantBoundary: "INHERIT_CWD_AND_ENVIRONMENT";
  resolvePath: (candidate: unknown) => string;
  assertValid: () => void;
}>;

export type CreateTaskProcessIsolationInput = Readonly<{
  worktree: unknown;
  sourceEnvironment: unknown;
  allowedEnvironmentKeys?: readonly unknown[];
}>;

const POLICY_INPUT_FIELDS = new Set([
  "worktree",
  "sourceEnvironment",
  "allowedEnvironmentKeys",
]);
// A Symbol property can be copied after Reflect.ownKeys inspection. A
// module-private WeakSet prevents callers from forging an isolation policy.
const TASK_PROCESS_ISOLATION_POLICIES = new WeakSet<object>();
const ENVIRONMENT_KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/u;
const MAX_ENVIRONMENT_KEY_LENGTH = 256;
const MAX_ENVIRONMENT_VALUE_LENGTH = 65_536;
const FIXED_ENVIRONMENT: Readonly<Record<string, string>> = Object.freeze({
  NODE_ENV: "production",
  PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
  LC_ALL: "C",
});

/**
 * These keys can expose Runner/Git/SSH credentials or redirect a tool to a
 * user-owned credential/configuration path. They are denied even when a
 * caller attempts to place them in the explicit allowlist.
 */
const DENIED_EXACT_KEYS = new Set([
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_SESSION_TOKEN",
  "AWS_PROFILE",
  "AWS_CONFIG_FILE",
  "AWS_SHARED_CREDENTIALS_FILE",
  "AZURE_CLIENT_ID",
  "AZURE_CLIENT_SECRET",
  "AZURE_TENANT_ID",
  "AZURE_CONFIG_DIR",
  "DOCKER_CONFIG",
  "GH_TOKEN",
  "GITHUB_TOKEN",
  "GITHUB_ENTERPRISE_TOKEN",
  "GH_ENTERPRISE_TOKEN",
  "GOOGLE_APPLICATION_CREDENTIALS",
  "GIT_ASKPASS",
  "GIT_CONFIG_COUNT",
  "GIT_CONFIG_KEY_0",
  "GIT_CONFIG_SYSTEM",
  "GIT_CONFIG_VALUE_0",
  "HOME",
  "KUBECONFIG",
  "NPM_CONFIG_USERCONFIG",
  "NPM_TOKEN",
  "NODE_AUTH_TOKEN",
  "NODE_OPTIONS",
  "NODE_PATH",
  "PATH",
  "SSH_AUTH_SOCK",
  "SSH_AGENT_PID",
  "AWOP_DEVICE_CREDENTIAL",
  "AWOP_RUNNER_DEVICE_CREDENTIAL",
  "CONTROL_SERVER_TOKEN",
  "DEVICE_CREDENTIAL",
  "RUNNER_DEVICE_CREDENTIAL",
  "RUNNER_TOKEN",
  "USERPROFILE",
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
]);

const DENIED_PREFIXES = [
  "GIT_",
  "SSH_",
  "DYLD_",
  "LD_",
] as const;
const DENIED_NAME_PATTERNS = [
  /(?:^|_)(?:CREDENTIAL|PASSWORD|PASSPHRASE|SECRET|PRIVATE_KEY)(?:_|$)/u,
  /(?:^|_)(?:ACCESS|REFRESH|SESSION|BEARER)_TOKEN(?:_|$)/u,
  /(?:^|_)(?:OTHER_)?REPOSITORY(?:_ROOT)?_?PATH(?:_|$)/u,
  /(?:^|_)(?:LOCAL_ROOT|WORKTREE_ROOT)(?:_?PATH)?(?:_|$)/u,
] as const;

function fail(code: ProcessIsolationErrorCode): never {
  throw new ProcessIsolationError(code);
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

function isEnvironmentObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRecord(
  value: unknown,
  allowedFields: ReadonlySet<string>,
): Record<string, unknown> {
  if (!isPlainRecord(value)) return fail(PROCESS_ISOLATION_INPUT_INVALID_CODE);

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail(PROCESS_ISOLATION_INPUT_INVALID_CODE);
  }
  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      return fail(PROCESS_ISOLATION_INPUT_INVALID_CODE);
    }
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return fail(PROCESS_ISOLATION_INPUT_INVALID_CODE);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(PROCESS_ISOLATION_INPUT_INVALID_CODE);
    }
  }
  return value;
}

function readRequired(
  input: Record<string, unknown>,
  field: string,
): unknown {
  if (!Object.prototype.hasOwnProperty.call(input, field)) {
    return fail(PROCESS_ISOLATION_INPUT_INVALID_CODE);
  }
  const value = input[field];
  if (value === undefined) return fail(PROCESS_ISOLATION_INPUT_INVALID_CODE);
  return value;
}

function isDeniedEnvironmentKey(key: string): boolean {
  const normalizedKey = key.toUpperCase();
  return (
    DENIED_EXACT_KEYS.has(normalizedKey) ||
    DENIED_PREFIXES.some((prefix) => normalizedKey.startsWith(prefix)) ||
    DENIED_NAME_PATTERNS.some((pattern) => pattern.test(normalizedKey))
  );
}

/** Public for tests and policy probes; it exposes names only, never values. */
export function isCredentialEnvironmentKey(key: unknown): boolean {
  return typeof key === "string" && isDeniedEnvironmentKey(key);
}

function parseEnvironmentKey(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_ENVIRONMENT_KEY_LENGTH ||
    !ENVIRONMENT_KEY_PATTERN.test(value) ||
    value === "__proto__" ||
    value === "constructor" ||
    value === "prototype" ||
    value === "toJSON"
  ) {
    return fail(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE);
  }
  if (isDeniedEnvironmentKey(value) || value === "PATH") {
    return fail(PROCESS_ISOLATION_ENVIRONMENT_KEY_DENIED_CODE);
  }
  return value;
}

function parseAllowedEnvironmentKeys(
  value: unknown,
): readonly string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    return fail(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE);
  }

  const keys: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const key = parseEnvironmentKey(item);
    if (seen.has(key)) return fail(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE);
    seen.add(key);
    keys.push(key);
  }
  return keys;
}

function readEnvironmentValue(
  source: Record<string, unknown>,
  key: string,
): { present: boolean; value?: string } {
  let present: boolean;
  try {
    present = Object.prototype.hasOwnProperty.call(source, key);
  } catch {
    return fail(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE);
  }
  if (!present) return { present: false };

  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(source, key);
  } catch {
    return fail(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE);
  }
  if (descriptor === undefined || !("value" in descriptor)) {
    return fail(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE);
  }
  const value = descriptor.value;
  if (
    typeof value !== "string" ||
    value.length > MAX_ENVIRONMENT_VALUE_LENGTH ||
    /[\u0000\u0001-\u001f\u007f]/u.test(value)
  ) {
    return fail(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE);
  }
  return { present: true, value };
}

function attachEnvironmentSafeJson(
  environment: TaskProcessEnvironment,
): TaskProcessEnvironment {
  Object.defineProperty(environment, "toJSON", {
    configurable: false,
    enumerable: false,
    value: () => ({ keys: Object.keys(environment).sort() }),
    writable: false,
  });
  return Object.freeze(environment);
}

/**
 * Build a child environment from an explicit allowlist. No spread of
 * process.env is performed, and PATH/Git configuration are fixed to values
 * that cannot point the child at the Runner Owner's configuration.
 */
export function buildTaskProcessEnvironment(
  sourceEnvironment: unknown,
  allowedEnvironmentKeys: readonly unknown[] = [],
): TaskProcessEnvironment {
  if (!isEnvironmentObject(sourceEnvironment)) {
    return fail(PROCESS_ISOLATION_ENVIRONMENT_INVALID_CODE);
  }
  const keys = parseAllowedEnvironmentKeys(allowedEnvironmentKeys);
  const environment: TaskProcessEnvironment = {
    ...FIXED_ENVIRONMENT,
    NODE_ENV: "production",
  };

  for (const key of keys) {
    const selected = readEnvironmentValue(sourceEnvironment, key);
    if (selected.present && selected.value !== undefined) {
      environment[key] = selected.value;
    }
  }
  return attachEnvironmentSafeJson(environment);
}

function isSafeFixedEnvironmentEntry(
  key: string,
  value: unknown,
): boolean {
  return (
    Object.prototype.hasOwnProperty.call(FIXED_ENVIRONMENT, key) &&
    value === FIXED_ENVIRONMENT[key]
  );
}

/** Inspect a child environment without returning any values. */
export function inspectTaskProcessEnvironment(
  environment: unknown,
): TaskProcessEnvironmentBoundaryResult {
  if (!isPlainRecord(environment)) {
    return { status: "RELEASE_BLOCKER", reason: "invalid-environment" };
  }

  const exposedKeys: string[] = [];
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(environment);
  } catch {
    return { status: "RELEASE_BLOCKER", reason: "invalid-environment" };
  }
  for (const key of keys) {
    if (typeof key !== "string") {
      return { status: "RELEASE_BLOCKER", reason: "invalid-environment" };
    }
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(environment, key);
    } catch {
      return { status: "RELEASE_BLOCKER", reason: "invalid-environment" };
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return { status: "RELEASE_BLOCKER", reason: "invalid-environment" };
    }
    if (
      key === "toJSON" &&
      descriptor.enumerable === false &&
      typeof descriptor.value === "function"
    ) {
      continue;
    }
    if (
      typeof descriptor.value !== "string" ||
      descriptor.value.length > MAX_ENVIRONMENT_VALUE_LENGTH ||
      /[\u0000\u0001-\u001f\u007f]/u.test(descriptor.value)
    ) {
      return { status: "RELEASE_BLOCKER", reason: "invalid-environment" };
    }
    if (
      isDeniedEnvironmentKey(key) &&
      !isSafeFixedEnvironmentEntry(key, descriptor.value)
    ) {
      exposedKeys.push(key);
    }
  }
  return exposedKeys.length === 0
    ? { status: "SAFE", reason: "credential-keys-absent" }
    : {
        status: "RELEASE_BLOCKER",
        reason: "credential-key-exposed",
        exposedKeys: Object.freeze(exposedKeys.sort()),
      };
}

function parseWorktreeBoundary(
  value: unknown,
): TaskWorktreeExecutionBoundary {
  try {
    assertTaskWorktreeExecutionBoundary(value);
    return value;
  } catch (error: unknown) {
    if (error instanceof ProcessIsolationError) throw error;
    return fail(PROCESS_ISOLATION_WORKTREE_INVALID_CODE);
  }
}

function attachPolicySafeJson(
  policy: TaskProcessIsolationPolicy,
): TaskProcessIsolationPolicy {
  Object.defineProperty(policy, "toJSON", {
    configurable: false,
    enumerable: false,
    value: () => ({
      taskId: policy.taskId,
      worktreeId: policy.worktreeId,
      pathBoundary: policy.pathBoundary,
      credentialBoundary: policy.credentialBoundary,
      descendantBoundary: policy.descendantBoundary,
      environmentKeys: Object.keys(policy.environment).sort(),
    }),
    writable: false,
  });
  return Object.freeze(policy);
}

/** Validate the immutable spawn context without invoking its side effects. */
export function assertTaskProcessIsolationPolicy(
  value: unknown,
): asserts value is TaskProcessIsolationPolicy {
  if (
    !isPlainRecord(value) ||
    !Object.isFrozen(value) ||
    !TASK_PROCESS_ISOLATION_POLICIES.has(value)
  ) {
    return fail(PROCESS_ISOLATION_POLICY_INVALID_CODE);
  }
  if (
    typeof value.taskId !== "string" ||
    typeof value.worktreeId !== "string" ||
    typeof value.cwd !== "string" ||
    !isPlainRecord(value.environment) ||
    !Object.isFrozen(value.environment) ||
    value.pathBoundary !== "TASK_WORKTREE_ONLY" ||
    value.credentialBoundary !== "EXPLICIT_ENVIRONMENT_ONLY" ||
    value.descendantBoundary !== "INHERIT_CWD_AND_ENVIRONMENT" ||
    typeof value.resolvePath !== "function" ||
    typeof value.assertValid !== "function"
  ) {
    return fail(PROCESS_ISOLATION_POLICY_INVALID_CODE);
  }
  const environmentCheck = inspectTaskProcessEnvironment(value.environment);
  if (environmentCheck.status !== "SAFE") {
    return fail(PROCESS_ISOLATION_POLICY_INVALID_CODE);
  }
}

/**
 * Create the only process context accepted by the isolated process-group
 * start boundary. The Worktree capability owns cwd and path revalidation;
 * this module owns only the environment projection and composition.
 */
export function createTaskProcessIsolationPolicy(
  input: unknown,
): TaskProcessIsolationPolicy {
  const parsed = readRecord(input, POLICY_INPUT_FIELDS);
  const worktree = parseWorktreeBoundary(readRequired(parsed, "worktree"));
  const sourceEnvironment = readRequired(parsed, "sourceEnvironment");
  const allowedEnvironmentKeys = Object.prototype.hasOwnProperty.call(
    parsed,
    "allowedEnvironmentKeys",
  )
    ? parsed.allowedEnvironmentKeys
    : [];
  const environment = buildTaskProcessEnvironment(
    sourceEnvironment,
    allowedEnvironmentKeys as readonly unknown[],
  );

  const assertValid = (): void => {
    try {
      assertTaskWorktreeExecutionBoundary(worktree);
    } catch (error: unknown) {
      if (error instanceof ProcessIsolationError) throw error;
      return fail(PROCESS_ISOLATION_WORKTREE_INVALID_CODE);
    }
    const check = inspectTaskProcessEnvironment(environment);
    if (check.status !== "SAFE") {
      return fail(PROCESS_ISOLATION_POLICY_INVALID_CODE);
    }
  };
  const resolvePath = (candidate: unknown): string => {
    assertValid();
    try {
      return resolveTaskWorktreePath(worktree, candidate);
    } catch (error: unknown) {
      if (error instanceof ProcessIsolationError) throw error;
      return fail(PROCESS_ISOLATION_PATH_INVALID_CODE);
    }
  };

  assertValid();
  const policy = {
    taskId: worktree.taskId,
    worktreeId: worktree.worktreeId,
    cwd: worktree.worktreePath,
    environment,
    pathBoundary: "TASK_WORKTREE_ONLY" as const,
    credentialBoundary: "EXPLICIT_ENVIRONMENT_ONLY" as const,
    descendantBoundary: "INHERIT_CWD_AND_ENVIRONMENT" as const,
    resolvePath,
    assertValid,
  } satisfies TaskProcessIsolationPolicy;
  TASK_PROCESS_ISOLATION_POLICIES.add(policy);
  return attachPolicySafeJson(policy);
}

/** Resolve a candidate using the policy's lifecycle-owned Worktree boundary. */
export function resolveTaskProcessPath(
  policy: unknown,
  candidate: unknown,
): string {
  assertTaskProcessIsolationPolicy(policy);
  try {
    return policy.resolvePath(candidate);
  } catch (error: unknown) {
    if (error instanceof ProcessIsolationError) throw error;
    return fail(PROCESS_ISOLATION_PATH_INVALID_CODE);
  }
}
