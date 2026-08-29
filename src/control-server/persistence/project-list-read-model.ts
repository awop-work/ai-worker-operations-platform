import type { PrismaClient } from "@prisma/client";

import type { AuthenticatedApplicationSession } from "@/src/auth/application-session.js";

export const PROJECT_LIST_READ_MODEL_INVARIANT_VIOLATION_CODE =
  "PROJECT_LIST_READ_MODEL_INVARIANT_VIOLATION" as const;

export class ProjectListReadModelError extends Error {
  readonly code = PROJECT_LIST_READ_MODEL_INVARIANT_VIOLATION_CODE;

  constructor() {
    super("Project list read model invariant violated.");
    this.name = "ProjectListReadModelError";
  }
}

/**
 * The application-session service supplies this authenticated projection after
 * authenticating the browser session. The read model verifies its identity and
 * validity attributes against the active session row before resolving the
 * canonical User for Membership lookup.
 */
export type ProjectListSession = Readonly<
  Pick<
    AuthenticatedApplicationSession,
    | "applicationSessionId"
    | "userId"
    | "restoreGeneration"
    | "idleExpiresAt"
    | "absoluteExpiresAt"
  >
>;

export type ProjectListRequest = Readonly<{
  session: ProjectListSession;
  /** An optional client filter; it is never used as an authorization key. */
  projectId?: unknown;
}>;

export type ProjectListItem = Readonly<{
  projectId: string;
  name: string;
}>;

const EMPTY_PROJECT_LIST: readonly ProjectListItem[] = Object.freeze([]);

export type ProjectListReadModelOptions = Readonly<{
  now?: () => Date;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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

function readRestoreGeneration(value: unknown): bigint | null {
  return typeof value === "bigint" && value >= 0n ? value : null;
}

function readAuthenticatedSession(value: unknown): ProjectListSession | null {
  if (!isRecord(value)) {
    return null;
  }

  let applicationSessionId: unknown;
  let userId: unknown;
  let restoreGeneration: unknown;
  let idleExpiresAt: unknown;
  let absoluteExpiresAt: unknown;
  try {
    applicationSessionId = value.applicationSessionId;
    userId = value.userId;
    restoreGeneration = value.restoreGeneration;
    idleExpiresAt = value.idleExpiresAt;
    absoluteExpiresAt = value.absoluteExpiresAt;
  } catch {
    return null;
  }

  const validRestoreGeneration = readRestoreGeneration(restoreGeneration);
  const validIdleExpiresAt = readTimestamp(idleExpiresAt);
  const validAbsoluteExpiresAt = readTimestamp(absoluteExpiresAt);
  if (
    !isOpaqueIdentifier(applicationSessionId) ||
    !isOpaqueIdentifier(userId) ||
    validRestoreGeneration === null ||
    validIdleExpiresAt === null ||
    validAbsoluteExpiresAt === null ||
    validIdleExpiresAt.getTime() > validAbsoluteExpiresAt.getTime()
  ) {
    return null;
  }

  return Object.freeze({
    applicationSessionId,
    userId,
    restoreGeneration: validRestoreGeneration,
    idleExpiresAt: validIdleExpiresAt,
    absoluteExpiresAt: validAbsoluteExpiresAt,
  });
}

function readSession(value: unknown): unknown {
  if (!isRecord(value)) {
    return undefined;
  }

  try {
    return value.session;
  } catch {
    return undefined;
  }
}

/**
 * Invalid or absent client filters have the same safe result as a
 * non-member. No Project lookup is performed before the Membership query.
 */
function readProjectFilter(value: unknown): string | undefined | null {
  if (!isRecord(value)) {
    return null;
  }

  let hasProjectId: boolean;
  let projectId: unknown;
  try {
    hasProjectId = Object.prototype.hasOwnProperty.call(value, "projectId");
    projectId = value.projectId;
  } catch {
    return null;
  }

  if (!hasProjectId || projectId === undefined) {
    return undefined;
  }

  return isOpaqueIdentifier(projectId) ? projectId : null;
}

function failInvariant(): never {
  throw new ProjectListReadModelError();
}

type ProjectListSessionSnapshot = Readonly<{
  userId: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}>;

function readSessionSnapshot(value: unknown): ProjectListSessionSnapshot | null {
  if (!isRecord(value)) {
    return null;
  }

  let userId: unknown;
  let restoreGeneration: unknown;
  let idleExpiresAt: unknown;
  let absoluteExpiresAt: unknown;
  try {
    userId = value.userId;
    restoreGeneration = value.restoreGeneration;
    idleExpiresAt = value.idleExpiresAt;
    absoluteExpiresAt = value.absoluteExpiresAt;
  } catch {
    return null;
  }

  const validIdleExpiresAt = readTimestamp(idleExpiresAt);
  const validAbsoluteExpiresAt = readTimestamp(absoluteExpiresAt);
  const validRestoreGeneration = readRestoreGeneration(restoreGeneration);
  if (
    !isOpaqueIdentifier(userId) ||
    validRestoreGeneration === null ||
    validIdleExpiresAt === null ||
    validAbsoluteExpiresAt === null ||
    validIdleExpiresAt.getTime() > validAbsoluteExpiresAt.getTime()
  ) {
    return null;
  }

  return {
    userId,
    restoreGeneration: validRestoreGeneration,
    idleExpiresAt: validIdleExpiresAt,
    absoluteExpiresAt: validAbsoluteExpiresAt,
  };
}

function toProjectListItem(value: unknown): ProjectListItem {
  if (!isRecord(value)) {
    return failInvariant();
  }

  let projectId: unknown;
  let name: unknown;
  try {
    projectId = value.projectId;
    name = value.name;
  } catch {
    return failInvariant();
  }

  if (!isOpaqueIdentifier(projectId) || typeof name !== "string" || name.length === 0) {
    return failInvariant();
  }

  return Object.freeze({ projectId, name });
}

/**
 * Project list read model backed by the canonical Application Session,
 * Membership, and Project records. Only the Project ID and display name are
 * selected, so membership audit fields and secret-bearing data cannot enter
 * this response shape.
 */
export class ProjectListReadModel {
  private readonly now: () => Date;

  constructor(
    private readonly client: PrismaClient,
    options: ProjectListReadModelOptions = {},
  ) {
    this.now = options.now ?? (() => new Date());
  }

  async list(input: ProjectListRequest): Promise<readonly ProjectListItem[]> {
    const authenticatedSession = readAuthenticatedSession(readSession(input));
    const projectFilter = readProjectFilter(input);
    if (authenticatedSession === null || projectFilter === null) {
      return EMPTY_PROJECT_LIST;
    }

    try {
      const session = await this.client.applicationSession.findFirst({
        where: {
          applicationSessionId: authenticatedSession.applicationSessionId,
          status: "ACTIVE",
        },
        select: {
          userId: true,
          restoreGeneration: true,
          idleExpiresAt: true,
          absoluteExpiresAt: true,
        },
      });
      if (session === null) {
        return EMPTY_PROJECT_LIST;
      }

      const sessionSnapshot = readSessionSnapshot(session);
      if (sessionSnapshot === null) {
        return failInvariant();
      }
      if (
        sessionSnapshot.userId !== authenticatedSession.userId ||
        sessionSnapshot.restoreGeneration !== authenticatedSession.restoreGeneration ||
        sessionSnapshot.idleExpiresAt.getTime() !== authenticatedSession.idleExpiresAt.getTime() ||
        sessionSnapshot.absoluteExpiresAt.getTime() !== authenticatedSession.absoluteExpiresAt.getTime()
      ) {
        return EMPTY_PROJECT_LIST;
      }

      const currentGeneration = await this.client.restoreGeneration.findFirst({
        where: { isCurrent: true },
        select: { generation: true },
      });
      const currentGenerationValue =
        currentGeneration === null
          ? null
          : readRestoreGeneration(currentGeneration.generation);
      if (
        currentGenerationValue === null ||
        currentGenerationValue !== sessionSnapshot.restoreGeneration
      ) {
        return EMPTY_PROJECT_LIST;
      }

      const now = readTimestamp(this.now());
      if (
        now === null ||
        now.getTime() >= sessionSnapshot.idleExpiresAt.getTime() ||
        now.getTime() >= sessionSnapshot.absoluteExpiresAt.getTime()
      ) {
        return now === null ? failInvariant() : EMPTY_PROJECT_LIST;
      }

      const memberships = await this.client.membership.findMany({
        where: {
          userId: sessionSnapshot.userId,
          status: "ACTIVE",
          leftAt: null,
          ...(projectFilter === undefined ? {} : { projectId: projectFilter }),
        },
        orderBy: {
          projectId: "asc",
        },
        select: {
          project: {
            select: {
              projectId: true,
              name: true,
            },
          },
        },
      });

      const seenProjectIds = new Set<string>();
      const projects: ProjectListItem[] = [];
      for (const membership of memberships) {
        const project = toProjectListItem(membership.project);
        if (seenProjectIds.has(project.projectId)) {
          continue;
        }
        seenProjectIds.add(project.projectId);
        projects.push(project);
      }

      return Object.freeze(projects);
    } catch (error: unknown) {
      if (error instanceof ProjectListReadModelError) {
        throw error;
      }

      throw new ProjectListReadModelError();
    }
  }
}

export function createProjectListReadModel(
  client: PrismaClient,
  options: ProjectListReadModelOptions = {},
): ProjectListReadModel {
  return new ProjectListReadModel(client, options);
}
