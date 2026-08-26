import type { PrismaClient } from "@prisma/client";

import type { AuthenticatedApplicationSession } from "../../auth/application-session.js";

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
 * The application-session service supplies this handle after authenticating
 * the browser session. The read model deliberately does not accept a User ID
 * from the caller; it resolves the User through the active session row.
 */
export type ProjectListSession = Readonly<
  Pick<AuthenticatedApplicationSession, "applicationSessionId">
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

function readApplicationSessionId(value: unknown): string | null {
  if (!isRecord(value)) {
    return null;
  }

  let sessionId: unknown;
  try {
    sessionId = value.applicationSessionId;
  } catch {
    return null;
  }

  return isOpaqueIdentifier(sessionId) ? sessionId : null;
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
  constructor(private readonly client: PrismaClient) {}

  async list(input: ProjectListRequest): Promise<readonly ProjectListItem[]> {
    const sessionId = readApplicationSessionId(readSession(input));
    const projectFilter = readProjectFilter(input);
    if (sessionId === null || projectFilter === null) {
      return EMPTY_PROJECT_LIST;
    }

    const session = await this.client.applicationSession.findFirst({
      where: {
        applicationSessionId: sessionId,
        status: "ACTIVE",
      },
      select: {
        userId: true,
      },
    });
    if (session === null) {
      return EMPTY_PROJECT_LIST;
    }
    if (!isOpaqueIdentifier(session.userId)) {
      return failInvariant();
    }

    const memberships = await this.client.membership.findMany({
      where: {
        userId: session.userId,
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
  }
}

export function createProjectListReadModel(
  client: PrismaClient,
): ProjectListReadModel {
  return new ProjectListReadModel(client);
}
