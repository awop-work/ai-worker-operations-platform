import type { Prisma, PrismaClient } from "@prisma/client";

import {
  assertProjectRolePermissionProjectScope,
  parseProjectOperation,
  parseProjectRole,
  type ProjectOperation,
  type ProjectRole,
  type ProjectRolePermissionRecord,
} from "@/src/control-server/authorization/role-permissions-contract.js";
import {
  projectScopeWhere,
  type ProjectContext,
} from "./project-context.js";

export const ROLE_PERMISSION_REPOSITORY_INPUT_INVALID_CODE =
  "ROLE_PERMISSION_REPOSITORY_INPUT_INVALID" as const;
export const ROLE_PERMISSION_REPOSITORY_INVARIANT_VIOLATION_CODE =
  "ROLE_PERMISSION_REPOSITORY_INVARIANT_VIOLATION" as const;

export type RolePermissionRepositoryErrorCode =
  | typeof ROLE_PERMISSION_REPOSITORY_INPUT_INVALID_CODE
  | typeof ROLE_PERMISSION_REPOSITORY_INVARIANT_VIOLATION_CODE;

export type RolePermissionRepositoryField =
  | "projectContext"
  | "roleKey"
  | "operationKey";

export class RolePermissionRepositoryError extends Error {
  constructor(
    readonly code: RolePermissionRepositoryErrorCode,
    readonly field?: RolePermissionRepositoryField,
  ) {
    const message =
      code === ROLE_PERMISSION_REPOSITORY_INPUT_INVALID_CODE &&
      field !== undefined
        ? `Invalid role permission repository input field: ${field}`
        : code === ROLE_PERMISSION_REPOSITORY_INVARIANT_VIOLATION_CODE
          ? "Role permission persistence invariant violated."
          : "Invalid role permission repository input.";
    super(message);
    this.name = "RolePermissionRepositoryError";
  }
}

export type RolePermissionReadInput = Readonly<{
  /** A server-issued ProjectContext; a raw Project ID is not accepted here. */
  projectContext: unknown;
  roleKey: unknown;
  operationKey: unknown;
}>;

/**
 * The authorization boundary depends on this narrow read port rather than on
 * a generic policy or persistence abstraction. Missing rows are represented
 * by null so callers can return the same denied decision as a disabled row.
 */
export interface RolePermissionReadPort {
  read(
    input: RolePermissionReadInput,
  ): Promise<ProjectRolePermissionRecord | null>;
}

const READ_INPUT_FIELDS = [
  "projectContext",
  "roleKey",
  "operationKey",
] as const;

const PERMISSION_SELECT = {
  projectId: true,
  roleKey: true,
  operationKey: true,
  enabled: true,
  version: true,
} as const satisfies Prisma.ProjectRolePermissionSelect;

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

function failInput(field?: RolePermissionRepositoryField): never {
  throw new RolePermissionRepositoryError(
    ROLE_PERMISSION_REPOSITORY_INPUT_INVALID_CODE,
    field,
  );
}

function failInvariant(): never {
  throw new RolePermissionRepositoryError(
    ROLE_PERMISSION_REPOSITORY_INVARIANT_VIOLATION_CODE,
  );
}

/** Reject extra fields and accessors before crossing the persistence boundary. */
function readInput(value: unknown): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    return failInput();
  }

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return failInput();
  }

  if (
    fields.length !== READ_INPUT_FIELDS.length ||
    fields.some(
      (field) =>
        typeof field !== "string" || !READ_INPUT_FIELDS.includes(field as never),
    )
  ) {
    return failInput();
  }

  for (const field of READ_INPUT_FIELDS) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return failInput();
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return failInput(field);
    }
  }

  return value;
}

function requireInputField(
  input: Record<string, unknown>,
  field: RolePermissionRepositoryField,
): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(input, field);
  } catch {
    return failInput(field);
  }
  if (
    descriptor === undefined ||
    !("value" in descriptor) ||
    descriptor.value === undefined
  ) {
    return failInput(field);
  }
  return descriptor.value;
}

type PreparedRead = Readonly<{
  projectContext: ProjectContext;
  roleKey: ProjectRole;
  operationKey: ProjectOperation;
}>;

function prepareReadInput(value: unknown): PreparedRead {
  const input = readInput(value);
  return Object.freeze({
    projectContext: requireInputField(input, "projectContext") as ProjectContext,
    roleKey: parseProjectRole(requireInputField(input, "roleKey")),
    operationKey: parseProjectOperation(
      requireInputField(input, "operationKey"),
    ),
  });
}

function readPermissionRecord(
  expectedProjectId: string,
  expectedRole: ProjectRole,
  expectedOperation: ProjectOperation,
  value: unknown,
): ProjectRolePermissionRecord {
  let record: ProjectRolePermissionRecord;
  try {
    record = assertProjectRolePermissionProjectScope(
      expectedProjectId,
      value,
    );
  } catch {
    return failInvariant();
  }

  if (
    record.roleKey !== expectedRole ||
    record.operationKey !== expectedOperation
  ) {
    return failInvariant();
  }

  return record;
}

/** Read one Project-scoped Role/Permission row without mutation or seeding. */
export class RolePermissionRepository implements RolePermissionReadPort {
  constructor(private readonly client: PrismaClient) {}

  async read(
    input: RolePermissionReadInput,
  ): Promise<ProjectRolePermissionRecord | null> {
    const prepared = prepareReadInput(input);
    const scope = projectScopeWhere(prepared.projectContext);

    let row: unknown;
    try {
      row = await this.client.projectRolePermission.findUnique({
        where: {
          projectId_roleKey_operationKey: {
            projectId: scope.projectId,
            roleKey: prepared.roleKey,
            operationKey: prepared.operationKey,
          },
        },
        select: PERMISSION_SELECT,
      });
    } catch {
      return failInvariant();
    }

    if (row === null) {
      return null;
    }

    return readPermissionRecord(
      scope.projectId,
      prepared.roleKey,
      prepared.operationKey,
      row,
    );
  }
}

export function createRolePermissionRepository(
  client: PrismaClient,
): RolePermissionRepository {
  return new RolePermissionRepository(client);
}
