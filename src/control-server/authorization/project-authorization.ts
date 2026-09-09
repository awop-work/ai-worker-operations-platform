import type { Prisma, PrismaClient } from "@prisma/client";

import type { AuthenticatedApplicationSession } from "@/src/auth/application-session";
import {
  parseProjectId,
  type ProjectId,
} from "@/src/awop-protocol/contracts";
import {
  assertProjectRolePermissionProjectScope,
  parseProjectOperation,
  parseProjectRole,
  type ProjectOperation,
  type ProjectRole,
  type ProjectRolePermissionRecord,
} from "@/src/control-server/authorization/role-permissions-contract";
import {
  createProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context";
import {
  createRolePermissionRepository,
  type RolePermissionReadPort,
} from "@/src/control-server/persistence/role-permission-repository";

export const PROJECT_AUTHORIZATION_ALLOWED_OUTCOME = "ALLOWED" as const;
export const PROJECT_AUTHORIZATION_DENIED_OUTCOME = "DENIED" as const;

export const PROJECT_AUTHORIZATION_INVARIANT_VIOLATION_CODE =
  "PROJECT_AUTHORIZATION_INVARIANT_VIOLATION" as const;

export class ProjectAuthorizationError extends Error {
  readonly code = PROJECT_AUTHORIZATION_INVARIANT_VIOLATION_CODE;

  constructor() {
    super("Project authorization invariant violated.");
    this.name = "ProjectAuthorizationError";
  }
}

export type ProjectAuthorizationSession = Readonly<
  Pick<
    AuthenticatedApplicationSession,
    | "applicationSessionId"
    | "userId"
    | "restoreGeneration"
    | "idleExpiresAt"
    | "absoluteExpiresAt"
  >
>;

export type ProjectAuthorizationRequest = Readonly<{
  /** The Application Session projection returned by the auth boundary. */
  session: ProjectAuthorizationSession;
  /** A target selector; it is checked against server-side Membership. */
  projectId: unknown;
  operationKey: unknown;
}>;

export type ProjectAuthorizationDenied = Readonly<{
  outcome: typeof PROJECT_AUTHORIZATION_DENIED_OUTCOME;
}>;

export type ProjectAuthorizationAllowed = Readonly<{
  outcome: typeof PROJECT_AUTHORIZATION_ALLOWED_OUTCOME;
  projectContext: ProjectContext;
  projectId: ProjectId;
  userId: string;
  roleKey: ProjectRole;
  operationKey: ProjectOperation;
  permissionVersion: number;
}>;

export type ProjectAuthorizationDecision =
  | ProjectAuthorizationDenied
  | ProjectAuthorizationAllowed;

export type ProjectAuthorizationOptions = Readonly<{
  now?: () => Date;
}>;

const DENIED_DECISION: ProjectAuthorizationDenied = Object.freeze({
  outcome: PROJECT_AUTHORIZATION_DENIED_OUTCOME,
});

const REQUEST_FIELDS = ["session", "projectId", "operationKey"] as const;
const SESSION_FIELDS = [
  "applicationSessionId",
  "userId",
  "restoreGeneration",
  "idleExpiresAt",
  "absoluteExpiresAt",
] as const;
const SESSION_ATTRIBUTE_FIELDS = [
  "userId",
  "restoreGeneration",
  "idleExpiresAt",
  "absoluteExpiresAt",
] as const;

const SESSION_SELECT = {
  userId: true,
  restoreGeneration: true,
  idleExpiresAt: true,
  absoluteExpiresAt: true,
} as const satisfies Prisma.ApplicationSessionSelect;

const MEMBERSHIP_SELECT = {
  projectId: true,
  userId: true,
  roleKey: true,
  status: true,
  leftAt: true,
  project: {
    select: {
      projectId: true,
    },
  },
} as const satisfies Prisma.MembershipSelect;

type SessionAttributes = Readonly<{
  userId: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}>;

type PreparedRequest = Readonly<{
  session: ProjectAuthorizationSession;
  projectId: ProjectId;
  operationKey: ProjectOperation;
}>;

type MembershipSnapshot = Readonly<{
  projectId: ProjectId;
  userId: string;
  roleKey: ProjectRole;
}>;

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

function isOpaqueIdentifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

function readTimestamp(value: unknown): Date | null {
  if (!(value instanceof Date)) {
    return null;
  }

  try {
    const timestamp = Date.prototype.getTime.call(value);
    return Number.isFinite(timestamp) ? new Date(timestamp) : null;
  } catch {
    return null;
  }
}

function readDataProperty(
  value: Record<string, unknown>,
  field: string,
): unknown | undefined {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasExpectedDataProperties(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  for (const field of fields) {
    if (!Object.prototype.hasOwnProperty.call(value, field)) {
      return false;
    }
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return false;
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return false;
    }
  }

  return keys.every(
    (key) => typeof key === "string" || typeof key === "symbol",
  );
}

function readSessionAttributes(value: unknown): SessionAttributes | null {
  if (!isPlainRecord(value)) {
    return null;
  }
  if (!hasExpectedDataProperties(value, SESSION_ATTRIBUTE_FIELDS)) {
    return null;
  }

  const userId = readDataProperty(value, "userId");
  const restoreGeneration = readDataProperty(value, "restoreGeneration");
  const idleExpiresAt = readTimestamp(
    readDataProperty(value, "idleExpiresAt"),
  );
  const absoluteExpiresAt = readTimestamp(
    readDataProperty(value, "absoluteExpiresAt"),
  );
  if (
    !isOpaqueIdentifier(userId) ||
    typeof restoreGeneration !== "bigint" ||
    restoreGeneration < 0n ||
    idleExpiresAt === null ||
    absoluteExpiresAt === null ||
    idleExpiresAt.getTime() > absoluteExpiresAt.getTime()
  ) {
    return null;
  }

  return Object.freeze({
    userId,
    restoreGeneration,
    idleExpiresAt,
    absoluteExpiresAt,
  });
}

function readAuthenticatedSession(
  value: unknown,
): ProjectAuthorizationSession | null {
  if (!isPlainRecord(value)) {
    return null;
  }
  if (!hasExpectedDataProperties(value, SESSION_FIELDS)) {
    return null;
  }

  const applicationSessionId = readDataProperty(value, "applicationSessionId");
  if (!isOpaqueIdentifier(applicationSessionId)) {
    return null;
  }

  const attributes = readSessionAttributes(value);
  if (attributes === null) {
    return null;
  }

  return Object.freeze({
    applicationSessionId,
    userId: attributes.userId,
    restoreGeneration: attributes.restoreGeneration,
    idleExpiresAt: attributes.idleExpiresAt,
    absoluteExpiresAt: attributes.absoluteExpiresAt,
  });
}

function readCurrentGeneration(value: unknown): bigint | null {
  if (!isPlainRecord(value)) {
    return null;
  }
  const generation = readDataProperty(value, "generation");
  return typeof generation === "bigint" && generation >= 0n
    ? generation
    : null;
}

function readMembership(value: unknown): MembershipSnapshot | null {
  if (!isPlainRecord(value)) {
    return null;
  }

  const projectId = readDataProperty(value, "projectId");
  const userId = readDataProperty(value, "userId");
  const roleKey = readDataProperty(value, "roleKey");
  const status = readDataProperty(value, "status");
  const leftAt = readDataProperty(value, "leftAt");
  const project = readDataProperty(value, "project");
  if (!isPlainRecord(project) || leftAt !== null || status !== "ACTIVE") {
    return null;
  }

  let parsedProjectId: ProjectId;
  let relationProjectId: ProjectId;
  let parsedRole: ProjectRole;
  try {
    parsedProjectId = parseProjectId(projectId);
    relationProjectId = parseProjectId(readDataProperty(project, "projectId"));
    parsedRole = parseProjectRole(roleKey);
  } catch {
    return null;
  }

  if (
    parsedProjectId !== relationProjectId ||
    !isOpaqueIdentifier(userId)
  ) {
    return null;
  }

  return Object.freeze({
    projectId: parsedProjectId,
    userId,
    roleKey: parsedRole,
  });
}

function prepareRequest(value: unknown): PreparedRequest | null {
  if (!isPlainRecord(value)) {
    return null;
  }

  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return null;
  }
  if (
    keys.length !== REQUEST_FIELDS.length ||
    keys.some(
      (key) =>
        typeof key !== "string" ||
        !REQUEST_FIELDS.some((field) => field === key),
    )
  ) {
    return null;
  }
  for (const field of REQUEST_FIELDS) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return null;
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return null;
    }
  }

  const session = readAuthenticatedSession(readDataProperty(value, "session"));
  let projectId: ProjectId;
  let operationKey: ProjectOperation;
  try {
    projectId = parseProjectId(readDataProperty(value, "projectId"));
    operationKey = parseProjectOperation(
      readDataProperty(value, "operationKey"),
    );
  } catch {
    return null;
  }
  if (session === null) {
    return null;
  }

  return Object.freeze({ session, projectId, operationKey });
}

function failInvariant(): never {
  throw new ProjectAuthorizationError();
}

function sameSessionAttributes(
  left: ProjectAuthorizationSession,
  right: SessionAttributes,
): boolean {
  return (
    left.userId === right.userId &&
    left.restoreGeneration === right.restoreGeneration &&
    left.idleExpiresAt.getTime() === right.idleExpiresAt.getTime() &&
    left.absoluteExpiresAt.getTime() === right.absoluteExpiresAt.getTime()
  );
}

function checkedPermission(
  projectId: ProjectId,
  roleKey: ProjectRole,
  operationKey: ProjectOperation,
  value: ProjectRolePermissionRecord,
): ProjectRolePermissionRecord | null {
  let permission: ProjectRolePermissionRecord;
  try {
    permission = assertProjectRolePermissionProjectScope(projectId, value);
  } catch {
    return null;
  }
  if (
    permission.roleKey !== roleKey ||
    permission.operationKey !== operationKey
  ) {
    return null;
  }
  return permission;
}

/**
 * Server-side Project authorization read. The target Project ID is only a
 * selector; authorization comes from the canonical Session, Membership, and
 * ProjectRolePermission rows resolved in this boundary.
 */
export class ProjectAuthorization {
  private readonly now: () => Date;

  constructor(
    private readonly client: PrismaClient,
    private readonly rolePermissionRepository: RolePermissionReadPort =
      createRolePermissionRepository(client),
    options: ProjectAuthorizationOptions = {},
  ) {
    this.now = options.now ?? (() => new Date());
  }

  async authorize(
    input: ProjectAuthorizationRequest,
  ): Promise<ProjectAuthorizationDecision> {
    const prepared = prepareRequest(input);
    if (prepared === null) {
      return DENIED_DECISION;
    }

    try {
      const now = readTimestamp(this.now());
      if (now === null) {
        return failInvariant();
      }

      const sessionRow = await this.client.applicationSession.findFirst({
        where: {
          applicationSessionId: prepared.session.applicationSessionId,
          status: "ACTIVE",
        },
        select: SESSION_SELECT,
      });
      if (sessionRow === null) {
        return DENIED_DECISION;
      }

      const canonicalSession = readSessionAttributes(sessionRow);
      if (
        canonicalSession === null ||
        !sameSessionAttributes(prepared.session, canonicalSession)
      ) {
        return canonicalSession === null ? failInvariant() : DENIED_DECISION;
      }

      const currentGenerationRow =
        await this.client.restoreGeneration.findFirst({
          where: { isCurrent: true },
          select: { generation: true },
        });
      const currentGeneration = readCurrentGeneration(currentGenerationRow);
      if (
        currentGeneration === null ||
        currentGeneration !== canonicalSession.restoreGeneration
      ) {
        return DENIED_DECISION;
      }

      if (
        now.getTime() >= canonicalSession.idleExpiresAt.getTime() ||
        now.getTime() >= canonicalSession.absoluteExpiresAt.getTime()
      ) {
        return DENIED_DECISION;
      }

      const membershipRow = await this.client.membership.findFirst({
        where: {
          projectId: prepared.projectId,
          userId: canonicalSession.userId,
          status: "ACTIVE",
          leftAt: null,
        },
        select: MEMBERSHIP_SELECT,
      });
      if (membershipRow === null) {
        return DENIED_DECISION;
      }

      const membership = readMembership(membershipRow);
      if (
        membership === null ||
        membership.projectId !== prepared.projectId ||
        membership.userId !== canonicalSession.userId
      ) {
        return DENIED_DECISION;
      }

      const projectContext = createProjectContext(prepared.projectId);
      const permission = await this.rolePermissionRepository.read({
        projectContext,
        roleKey: membership.roleKey,
        operationKey: prepared.operationKey,
      });
      if (permission === null) {
        return DENIED_DECISION;
      }

      const checked = checkedPermission(
        prepared.projectId,
        membership.roleKey,
        prepared.operationKey,
        permission,
      );
      if (checked === null || !checked.enabled) {
        return DENIED_DECISION;
      }

      return Object.freeze({
        outcome: PROJECT_AUTHORIZATION_ALLOWED_OUTCOME,
        projectContext,
        projectId: prepared.projectId,
        userId: canonicalSession.userId,
        roleKey: membership.roleKey,
        operationKey: prepared.operationKey,
        permissionVersion: checked.version,
      });
    } catch (error: unknown) {
      if (error instanceof ProjectAuthorizationError) {
        throw error;
      }
      return failInvariant();
    }
  }
}

export function createProjectAuthorization(
  client: PrismaClient,
  rolePermissionRepository: RolePermissionReadPort =
    createRolePermissionRepository(client),
  options: ProjectAuthorizationOptions = {},
): ProjectAuthorization {
  return new ProjectAuthorization(client, rolePermissionRepository, options);
}
