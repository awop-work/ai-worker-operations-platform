import type { PrismaClient } from "@prisma/client";

import type { AuthenticatedApplicationSession } from "@/src/auth/application-session.js";
import {
  createProjectAuthorization,
  type ProjectAuthorization,
  type ProjectAuthorizationAllowed,
  type ProjectAuthorizationDecision,
  type ProjectAuthorizationOptions,
} from "./project-authorization.js";
import {
  authorizeProjectScope,
  createProjectScopePrincipal,
  PROJECT_SCOPE_DENIED_OUTCOME,
  type ProjectScopeDecision,
} from "./project-scope.js";
import { isProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  parseRestoreGeneration,
  type ProjectId,
  type RestoreGeneration,
} from "@/src/awop-protocol/contracts";
import {
  parseProjectOperation,
  type ProjectOperation,
} from "./role-permissions-contract.js";
import type { RolePermissionReadPort } from "@/src/control-server/persistence/role-permission-repository.js";

export type BrowserProjectScopeRequest = Readonly<{
  /** The complete, authentication-boundary session projection. */
  session: AuthenticatedApplicationSession;
  /** A selector only; membership and permission are resolved server-side. */
  projectId: unknown;
  operationKey: unknown;
  record: unknown;
}>;

export type BrowserProjectScopeAuthorizationPort = Pick<
  ProjectAuthorization,
  "authorize"
>;

const DENIED_DECISION: ProjectScopeDecision = Object.freeze({
  outcome: PROJECT_SCOPE_DENIED_OUTCOME,
});

const SESSION_FIELDS = [
  "applicationSessionId",
  "userId",
  "restoreGeneration",
  "issuedAt",
  "lastActivityAt",
  "idleExpiresAt",
  "absoluteExpiresAt",
  "version",
] as const;

const REQUEST_FIELDS = [
  "session",
  "projectId",
  "operationKey",
  "record",
] as const;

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

function hasExactDataProperties(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  if (
    keys.length !== fields.length ||
    keys.some((key) => typeof key !== "string" || !fields.includes(key))
  ) {
    return false;
  }

  return fields.every((field) => {
    try {
      const descriptor = Object.getOwnPropertyDescriptor(value, field);
      return descriptor !== undefined && "value" in descriptor;
    } catch {
      return false;
    }
  });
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
  if (!(value instanceof Date)) return null;

  try {
    const timestamp = Date.prototype.getTime.call(value);
    return Number.isFinite(timestamp) ? new Date(timestamp) : null;
  } catch {
    return null;
  }
}

function readSession(value: unknown): AuthenticatedApplicationSession | null {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, SESSION_FIELDS)) {
    return null;
  }

  const applicationSessionId = readDataProperty(value, "applicationSessionId");
  const userId = readDataProperty(value, "userId");
  const restoreGeneration = readDataProperty(value, "restoreGeneration");
  const issuedAt = readTimestamp(readDataProperty(value, "issuedAt"));
  const lastActivityAt = readTimestamp(
    readDataProperty(value, "lastActivityAt"),
  );
  const idleExpiresAt = readTimestamp(
    readDataProperty(value, "idleExpiresAt"),
  );
  const absoluteExpiresAt = readTimestamp(
    readDataProperty(value, "absoluteExpiresAt"),
  );
  const version = readDataProperty(value, "version");

  if (
    !isOpaqueIdentifier(applicationSessionId) ||
    !isOpaqueIdentifier(userId) ||
    typeof restoreGeneration !== "bigint" ||
    restoreGeneration < 0n ||
    issuedAt === null ||
    lastActivityAt === null ||
    idleExpiresAt === null ||
    absoluteExpiresAt === null ||
    idleExpiresAt.getTime() > absoluteExpiresAt.getTime() ||
    typeof version !== "number" ||
    !Number.isSafeInteger(version) ||
    version < 0
  ) {
    return null;
  }

  return Object.freeze({
    applicationSessionId,
    userId,
    restoreGeneration,
    issuedAt,
    lastActivityAt,
    idleExpiresAt,
    absoluteExpiresAt,
    version,
  });
}

function readRequest(value: unknown): BrowserProjectScopeRequest | null {
  if (!isPlainRecord(value) || !hasExactDataProperties(value, REQUEST_FIELDS)) {
    return null;
  }

  const session = readSession(readDataProperty(value, "session"));
  return session === null
    ? null
    : {
        session,
        projectId: readDataProperty(value, "projectId"),
        operationKey: readDataProperty(value, "operationKey"),
        record: readDataProperty(value, "record"),
      };
}

function restoreGenerationAsD0Value(
  value: bigint,
): RestoreGeneration | null {
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) return null;

  try {
    return parseRestoreGeneration(Number(value));
  } catch {
    return null;
  }
}

type AllowedAuthorization = Readonly<
  Pick<
    ProjectAuthorizationAllowed,
    "projectContext" | "projectId" | "userId" | "operationKey"
  >
>;

function readAllowedAuthorization(
  value: ProjectAuthorizationDecision,
): AllowedAuthorization | null {
  if (
    !isPlainRecord(value) ||
    readDataProperty(value, "outcome") !== "ALLOWED"
  ) {
    return null;
  }

  const projectContext = readDataProperty(value, "projectContext");
  const projectIdValue = readDataProperty(value, "projectId");
  const userId = readDataProperty(value, "userId");
  const operationKeyValue = readDataProperty(value, "operationKey");

  let projectId: ProjectId;
  let operationKey: ProjectOperation;
  try {
    projectId = parseProjectId(projectIdValue);
    operationKey = parseProjectOperation(operationKeyValue);
  } catch {
    return null;
  }

  if (
    !isPlainRecord(projectContext) ||
    !isProjectContext(projectContext) ||
    !isOpaqueIdentifier(userId) ||
    !Object.prototype.hasOwnProperty.call(projectContext, "projectId") ||
    projectContext.projectId !== projectId
  ) {
    return null;
  }

  return Object.freeze({
    projectContext,
    projectId,
    userId,
    operationKey,
  });
}

/**
 * Browser Project Scope entrypoint. ProjectAuthorization performs the
 * server-side Session, Membership, and Role/Permission reread; this adapter
 * then feeds only that verified result into the shared D0 decision contract.
 */
export class BrowserProjectScopeAuthorization {
  constructor(
    private readonly authorization: BrowserProjectScopeAuthorizationPort,
  ) {}

  async authorize(value: unknown): Promise<ProjectScopeDecision> {
    const request = readRequest(value);
    if (request === null) return DENIED_DECISION;

    let authorization: ProjectAuthorizationDecision;
    try {
      authorization = await this.authorization.authorize({
        session: {
          applicationSessionId: request.session.applicationSessionId,
          userId: request.session.userId,
          restoreGeneration: request.session.restoreGeneration,
          idleExpiresAt: request.session.idleExpiresAt,
          absoluteExpiresAt: request.session.absoluteExpiresAt,
        },
        projectId: request.projectId,
        operationKey: request.operationKey,
      });
    } catch {
      return DENIED_DECISION;
    }
    const allowedAuthorization = readAllowedAuthorization(authorization);
    if (
      allowedAuthorization === null ||
      allowedAuthorization.userId !== request.session.userId ||
      allowedAuthorization.projectId !== parseProjectIdOrNull(request.projectId) ||
      allowedAuthorization.operationKey !==
        parseProjectOperationOrNull(request.operationKey)
    ) {
      return DENIED_DECISION;
    }

    const restoreGeneration = restoreGenerationAsD0Value(
      request.session.restoreGeneration,
    );
    if (restoreGeneration === null) return DENIED_DECISION;

    let principal: ReturnType<typeof createProjectScopePrincipal>;
    try {
      principal = createProjectScopePrincipal({
        actorKind: "USER",
        actorId: allowedAuthorization.userId,
      });
    } catch {
      return DENIED_DECISION;
    }

    return authorizeProjectScope({
      principal,
      projectContext: allowedAuthorization.projectContext,
      operationKey: allowedAuthorization.operationKey,
      record: request.record,
      restoreGeneration,
      currentRestoreGeneration: restoreGeneration,
    });
  }
}

function parseProjectIdOrNull(value: unknown): ProjectId | null {
  try {
    return parseProjectId(value);
  } catch {
    return null;
  }
}

function parseProjectOperationOrNull(value: unknown): ProjectOperation | null {
  try {
    return parseProjectOperation(value);
  } catch {
    return null;
  }
}

export function createBrowserProjectScopeAuthorization(
  client: PrismaClient,
  rolePermissionRepository?: RolePermissionReadPort,
  options: ProjectAuthorizationOptions = {},
): BrowserProjectScopeAuthorization {
  return new BrowserProjectScopeAuthorization(
    createProjectAuthorization(client, rolePermissionRepository, options),
  );
}

export { BrowserProjectScopeAuthorization as BrowserProjectScope };
export const createBrowserProjectScope =
  createBrowserProjectScopeAuthorization;
