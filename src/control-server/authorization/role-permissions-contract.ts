import {
  parseProjectId,
  type ProjectId,
} from "@/src/awop-protocol/contracts";

/**
 * The D0 catalog is intentionally finite.  Adding a role or operation is a
 * contract change, not an arbitrary value accepted by the persistence layer.
 */
export const PROJECT_ROLES = [
  "PROJECT_ADMIN",
  "MEMBER",
  "VIEWER",
] as const;

export type ProjectRole = (typeof PROJECT_ROLES)[number];

export const PROJECT_OPERATIONS = [
  "PROJECT_VIEW",
  "PROJECT_SETTINGS_MANAGE",
  "MEMBERSHIP_MANAGE",
  "ROLE_PERMISSION_MANAGE",
  "REQUEST_CREATE",
  "TASK_VIEW",
  "TASK_RECEIVE",
  "TASK_EXECUTE",
] as const;

export type ProjectOperation = (typeof PROJECT_OPERATIONS)[number];

export const PROJECT_ADMIN_SAFETY_FLOOR_OPERATIONS = [
  "PROJECT_VIEW",
  "PROJECT_SETTINGS_MANAGE",
  "MEMBERSHIP_MANAGE",
  "ROLE_PERMISSION_MANAGE",
] as const satisfies readonly ProjectOperation[];

export type ProjectPermissionSet = Readonly<
  Record<ProjectOperation, boolean>
>;

export type ProjectPermissionMatrix = Readonly<
  Record<ProjectRole, ProjectPermissionSet>
>;

export const DEFAULT_PROJECT_PERMISSION_MATRIX: ProjectPermissionMatrix =
  Object.freeze({
    PROJECT_ADMIN: Object.freeze({
      PROJECT_VIEW: true,
      PROJECT_SETTINGS_MANAGE: true,
      MEMBERSHIP_MANAGE: true,
      ROLE_PERMISSION_MANAGE: true,
      REQUEST_CREATE: true,
      TASK_VIEW: true,
      TASK_RECEIVE: true,
      TASK_EXECUTE: true,
    }),
    MEMBER: Object.freeze({
      PROJECT_VIEW: true,
      PROJECT_SETTINGS_MANAGE: false,
      MEMBERSHIP_MANAGE: false,
      ROLE_PERMISSION_MANAGE: false,
      REQUEST_CREATE: true,
      TASK_VIEW: true,
      TASK_RECEIVE: true,
      TASK_EXECUTE: true,
    }),
    VIEWER: Object.freeze({
      PROJECT_VIEW: true,
      PROJECT_SETTINGS_MANAGE: false,
      MEMBERSHIP_MANAGE: false,
      ROLE_PERMISSION_MANAGE: false,
      REQUEST_CREATE: false,
      TASK_VIEW: true,
      TASK_RECEIVE: false,
      TASK_EXECUTE: false,
    }),
  });

function enabledOperationsForRole(
  role: ProjectRole,
): readonly ProjectOperation[] {
  return Object.freeze(
    PROJECT_OPERATIONS.filter((operation) =>
      DEFAULT_PROJECT_PERMISSION_MATRIX[role][operation],
    ),
  );
}

/** Seed shape used by the existing-Project backfill and later Project create transaction. */
export const DEFAULT_PROJECT_ROLE_OPERATIONS: Readonly<
  Record<ProjectRole, readonly ProjectOperation[]>
> = Object.freeze({
  PROJECT_ADMIN: enabledOperationsForRole("PROJECT_ADMIN"),
  MEMBER: enabledOperationsForRole("MEMBER"),
  VIEWER: enabledOperationsForRole("VIEWER"),
});

export const ROLE_PERMISSION_INPUT_INVALID_CODE =
  "ROLE_PERMISSION_INPUT_INVALID" as const;
export const ROLE_PERMISSION_PROJECT_SCOPE_VIOLATION_CODE =
  "ROLE_PERMISSION_PROJECT_SCOPE_VIOLATION" as const;
export const ROLE_PERMISSION_SAFETY_FLOOR_VIOLATION_CODE =
  "ROLE_PERMISSION_SAFETY_FLOOR_VIOLATION" as const;

export type RolePermissionContractErrorCode =
  | typeof ROLE_PERMISSION_INPUT_INVALID_CODE
  | typeof ROLE_PERMISSION_PROJECT_SCOPE_VIOLATION_CODE
  | typeof ROLE_PERMISSION_SAFETY_FLOOR_VIOLATION_CODE;

export type RolePermissionContractField =
  | "projectId"
  | "roleKey"
  | "operationKey"
  | "permissions"
  | "version"
  | "projectAdminCount";

const ERROR_MESSAGES: Readonly<
  Record<RolePermissionContractErrorCode, string>
> = {
  [ROLE_PERMISSION_INPUT_INVALID_CODE]: "Invalid role permission input.",
  [ROLE_PERMISSION_PROJECT_SCOPE_VIOLATION_CODE]:
    "Role permission project scope rejected.",
  [ROLE_PERMISSION_SAFETY_FLOOR_VIOLATION_CODE]:
    "Project Admin safety floor rejected.",
};

export class RolePermissionContractError extends Error {
  constructor(
    readonly code: RolePermissionContractErrorCode =
      ROLE_PERMISSION_INPUT_INVALID_CODE,
    readonly field?: RolePermissionContractField,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "RolePermissionContractError";
  }
}

function failInput(field?: RolePermissionContractField): never {
  throw new RolePermissionContractError(
    ROLE_PERMISSION_INPUT_INVALID_CODE,
    field,
  );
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

function hasOwn(record: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

/** Reject extra keys and accessors at this trust boundary. */
function hasExactValueKeys(
  record: Record<string, unknown>,
  expectedKeys: readonly string[],
): boolean {
  try {
    const keys = Reflect.ownKeys(record);
    if (
      keys.length !== expectedKeys.length ||
      keys.some(
        (key) => typeof key !== "string" || !expectedKeys.includes(key),
      )
    ) {
      return false;
    }

    for (const key of expectedKeys) {
      if (!hasOwn(record, key)) return false;
      const descriptor = Object.getOwnPropertyDescriptor(record, key);
      if (descriptor === undefined || !("value" in descriptor)) {
        return false;
      }
    }
  } catch {
    return false;
  }

  return true;
}

export function isProjectRole(value: unknown): value is ProjectRole {
  return (
    typeof value === "string" &&
    PROJECT_ROLES.some((role) => role === value)
  );
}

export function parseProjectRole(value: unknown): ProjectRole {
  if (!isProjectRole(value)) return failInput("roleKey");
  return value;
}

export function isProjectOperation(
  value: unknown,
): value is ProjectOperation {
  return (
    typeof value === "string" &&
    PROJECT_OPERATIONS.some((operation) => operation === value)
  );
}

export function parseProjectOperation(value: unknown): ProjectOperation {
  if (!isProjectOperation(value)) return failInput("operationKey");
  return value;
}

export function isProjectPermissionVersion(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

export function parseProjectPermissionVersion(value: unknown): number {
  if (!isProjectPermissionVersion(value)) return failInput("version");
  return value;
}

export function isActiveProjectAdminCount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

export function parseActiveProjectAdminCount(value: unknown): number {
  if (!isActiveProjectAdminCount(value)) return failInput("projectAdminCount");
  return value;
}

export type ProjectRolePermissionRecord = Readonly<{
  projectId: ProjectId;
  roleKey: ProjectRole;
  operationKey: ProjectOperation;
  enabled: boolean;
  version: number;
}>;

const PROJECT_ROLE_PERMISSION_RECORD_FIELDS = [
  "projectId",
  "roleKey",
  "operationKey",
  "enabled",
  "version",
] as const;

export function parseProjectRolePermissionRecord(
  value: unknown,
): ProjectRolePermissionRecord {
  if (
    !isPlainRecord(value) ||
    !hasExactValueKeys(value, PROJECT_ROLE_PERMISSION_RECORD_FIELDS)
  ) {
    return failInput("permissions");
  }

  let projectId: ProjectId;
  try {
    projectId = parseProjectId(value.projectId);
  } catch {
    return failInput("projectId");
  }

  const roleKey = parseProjectRole(value.roleKey);
  const operationKey = parseProjectOperation(value.operationKey);
  if (typeof value.enabled !== "boolean") return failInput("permissions");
  const version = parseProjectPermissionVersion(value.version);

  return Object.freeze({
    projectId,
    roleKey,
    operationKey,
    enabled: value.enabled,
    version,
  });
}

export function assertProjectPermissionProjectScope(
  expectedProjectId: unknown,
  actualProjectId: unknown,
): ProjectId {
  let expected: ProjectId;
  let actual: ProjectId;
  try {
    expected = parseProjectId(expectedProjectId);
    actual = parseProjectId(actualProjectId);
  } catch {
    return failInput("projectId");
  }

  if (expected !== actual) {
    throw new RolePermissionContractError(
      ROLE_PERMISSION_PROJECT_SCOPE_VIOLATION_CODE,
      "projectId",
    );
  }

  return actual;
}

export function assertProjectRolePermissionProjectScope(
  expectedProjectId: unknown,
  value: unknown,
): ProjectRolePermissionRecord {
  const record = parseProjectRolePermissionRecord(value);
  assertProjectPermissionProjectScope(expectedProjectId, record.projectId);
  return record;
}

export function isProjectPermissionSet(
  value: unknown,
): value is ProjectPermissionSet {
  if (
    !isPlainRecord(value) ||
    !hasExactValueKeys(value, PROJECT_OPERATIONS)
  ) {
    return false;
  }

  try {
    return PROJECT_OPERATIONS.every(
      (operation) => typeof value[operation] === "boolean",
    );
  } catch {
    return false;
  }
}

export function isProjectPermissionMatrix(
  value: unknown,
): value is ProjectPermissionMatrix {
  if (
    !isPlainRecord(value) ||
    !hasExactValueKeys(value, PROJECT_ROLES)
  ) {
    return false;
  }

  try {
    return PROJECT_ROLES.every((role) =>
      isProjectPermissionSet(value[role]),
    );
  } catch {
    return false;
  }
}

function clonePermissionSet(value: ProjectPermissionSet): ProjectPermissionSet {
  return Object.freeze({ ...value });
}

export function parseProjectPermissionMatrix(
  value: unknown,
): ProjectPermissionMatrix {
  if (!isProjectPermissionMatrix(value)) return failInput("permissions");

  try {
    return Object.freeze({
      PROJECT_ADMIN: clonePermissionSet(value.PROJECT_ADMIN),
      MEMBER: clonePermissionSet(value.MEMBER),
      VIEWER: clonePermissionSet(value.VIEWER),
    });
  } catch {
    return failInput("permissions");
  }
}

export function hasProjectAdminSafetyFloor(value: unknown): boolean {
  if (!isProjectPermissionMatrix(value)) return false;

  return PROJECT_ADMIN_SAFETY_FLOOR_OPERATIONS.every(
    (operation) => value.PROJECT_ADMIN[operation],
  );
}

export function assertProjectAdminSafetyFloor(
  value: unknown,
): ProjectPermissionMatrix {
  const matrix = parseProjectPermissionMatrix(value);
  if (!hasProjectAdminSafetyFloor(matrix)) {
    throw new RolePermissionContractError(
      ROLE_PERMISSION_SAFETY_FLOOR_VIOLATION_CODE,
    );
  }
  return matrix;
}

export const PROJECT_PERMISSION_ACCEPTED_OUTCOME = "ACCEPTED" as const;
export const PROJECT_PERMISSION_REJECT_NO_SIDE_EFFECT_OUTCOME =
  "REJECT_NO_SIDE_EFFECT" as const;
export const PROJECT_ADMIN_SAFETY_FLOOR_REJECTION =
  "ADMIN_SAFETY_FLOOR" as const;
export const PROJECT_ADMIN_REQUIRED_REJECTION =
  "NO_ACTIVE_PROJECT_ADMIN" as const;

export type ProjectPermissionChangeDecision =
  | Readonly<{
      outcome: typeof PROJECT_PERMISSION_ACCEPTED_OUTCOME;
      permissions: ProjectPermissionMatrix;
    }>
  | Readonly<{
      outcome: typeof PROJECT_PERMISSION_REJECT_NO_SIDE_EFFECT_OUTCOME;
      reason:
        | typeof PROJECT_ADMIN_SAFETY_FLOOR_REJECTION
        | typeof PROJECT_ADMIN_REQUIRED_REJECTION;
    }>;

/**
 * D2 calls this with the post-change active-admin count before opening a
 * persistence mutation. The rejection result carries no write callback or
 * transaction, so a missing Admin or a lost management floor is rejected
 * with no side effect.
 */
export function evaluateProjectAdminSafety(
  activeProjectAdminCount: unknown,
  value: unknown,
): ProjectPermissionChangeDecision {
  const activeAdminCount = parseActiveProjectAdminCount(
    activeProjectAdminCount,
  );
  const permissions = parseProjectPermissionMatrix(value);
  if (activeAdminCount < 1) {
    return {
      outcome: PROJECT_PERMISSION_REJECT_NO_SIDE_EFFECT_OUTCOME,
      reason: PROJECT_ADMIN_REQUIRED_REJECTION,
    };
  }

  if (!hasProjectAdminSafetyFloor(permissions)) {
    return {
      outcome: PROJECT_PERMISSION_REJECT_NO_SIDE_EFFECT_OUTCOME,
      reason: PROJECT_ADMIN_SAFETY_FLOOR_REJECTION,
    };
  }

  return {
    outcome: PROJECT_PERMISSION_ACCEPTED_OUTCOME,
    permissions,
  };
}

/** Evaluate a standard-role permission change when an active Admin remains. */
export function evaluateProjectAdminPermissionChange(
  value: unknown,
): ProjectPermissionChangeDecision {
  return evaluateProjectAdminSafety(1, value);
}

export function defaultProjectPermissions(
  role: unknown,
): ProjectPermissionSet {
  return DEFAULT_PROJECT_PERMISSION_MATRIX[parseProjectRole(role)];
}

export function defaultProjectOperations(
  role: unknown,
): readonly ProjectOperation[] {
  return DEFAULT_PROJECT_ROLE_OPERATIONS[parseProjectRole(role)];
}
