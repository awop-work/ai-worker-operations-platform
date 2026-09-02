import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import type {
  ProjectAuthorizationAllowed,
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
  ProjectAuthorizationSession,
} from "@/src/control-server/authorization/project-authorization.js";
import {
  AuditEventQuery,
  type AuditEventSearchRequest,
} from "@/src/control-server/audit/audit-event-query.js";
import {
  createAuditCollectionRoute,
} from "@/src/app/api/projects/[projectId]/audit/route";
import {
  createAuditItemRoute,
} from "@/src/app/api/projects/[projectId]/audit/[auditEventId]/route";
import {
  validateAuditEventAppendInput,
  type AuditEventAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";
import { AuditEventStore } from "@/src/control-server/persistence/audit-event-store.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  type ProjectId,
} from "@/src/shared/contracts.js";
import { parseProjectOperation } from "@/src/control-server/authorization/role-permissions-contract.js";

type PersistedRow = Record<string, unknown>;

const payloadDigest = `sha256:${"c".repeat(64)}`;
const projectAContext = createProjectContext("project-a");
const projectBContext = createProjectContext("project-b");

function makeRow(
  context: ReturnType<typeof createProjectContext>,
  overrides: Record<string, unknown>,
  sequence: bigint,
): PersistedRow {
  const validated = validateAuditEventAppendInput({
    auditEventId: "audit-fixture",
    projectContext: context,
    actorKind: "SYSTEM",
    actorId: "control-server",
    subjectKind: "OTHER",
    subjectId: "entity-a",
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest,
    safeMetadata: { source: "integration-fixture" },
    restoreGeneration: 0,
    createdAt: new Date("2026-09-02T00:00:00.000Z"),
    ...overrides,
  } satisfies AuditEventAppendInput);

  return {
    auditEventId: validated.auditEventId,
    projectId: validated.projectId,
    sequence,
    actorKind: validated.actorKind,
    actorId: validated.actorId,
    subjectKind: validated.subjectKind,
    subjectId: validated.subjectId,
    taskId: validated.taskId ?? null,
    executionId: validated.executionId ?? null,
    operationId: validated.operationId ?? null,
    eventKind: validated.eventKind,
    outcome: validated.outcome,
    payloadDigest: validated.payloadDigest,
    safeMetadata: validated.safeMetadata ?? null,
    restoreGeneration: BigInt(validated.restoreGeneration),
    createdAt: new Date(validated.createdAt),
    rawPayload: "raw-adapter-value-must-not-cross-the-query-boundary",
  };
}

function matchesWhere(row: PersistedRow, where: Record<string, unknown>): boolean {
  return Object.entries(where).every(([key, expected]) => {
    if (key === "createdAt") {
      if (typeof expected !== "object" || expected === null) return false;
      const createdAt = row.createdAt;
      if (!(createdAt instanceof Date)) return false;
      const range = expected as Record<string, unknown>;
      const gte = range.gte;
      const lte = range.lte;
      return (
        (gte === undefined ||
          (gte instanceof Date && createdAt.getTime() >= gte.getTime())) &&
        (lte === undefined ||
          (lte instanceof Date && createdAt.getTime() <= lte.getTime()))
      );
    }
    return row[key] === expected;
  });
}

class InMemoryAuditDatabase {
  readonly rows: PersistedRow[] = [];
  readonly findManyCalls: Array<{
    where: Record<string, unknown>;
    take: number;
  }> = [];
  readonly findUniqueCalls: Array<{
    where: {
      projectId_auditEventId: { projectId: string; auditEventId: string };
    };
  }> = [];

  readonly auditEvent = {
    findMany: async (args: {
      where: Record<string, unknown>;
      take: number;
    }): Promise<readonly PersistedRow[]> => {
      this.findManyCalls.push(args);
      return this.rows
        .filter((row) => matchesWhere(row, args.where))
        .sort((left, right) => {
          const leftDate = (left.createdAt as Date).getTime();
          const rightDate = (right.createdAt as Date).getTime();
          if (leftDate !== rightDate) return rightDate - leftDate;
          return Number((right.sequence as bigint) - (left.sequence as bigint));
        })
        .slice(0, args.take);
    },
    findUnique: async (args: {
      where: {
        projectId_auditEventId: {
          projectId: string;
          auditEventId: string;
        };
      };
    }): Promise<PersistedRow | null> => {
      this.findUniqueCalls.push(args);
      const key = args.where.projectId_auditEventId;
      return (
        this.rows.find(
          (row) =>
            row.projectId === key.projectId &&
            row.auditEventId === key.auditEventId,
        ) ?? null
      );
    },
  };

  asClient(): PrismaClient {
    return { auditEvent: this.auditEvent } as unknown as PrismaClient;
  }
}

const memberSession: ProjectAuthorizationSession = Object.freeze({
  applicationSessionId: "session-member",
  userId: "user-a",
  restoreGeneration: 0n,
  idleExpiresAt: new Date("2026-09-03T00:00:00.000Z"),
  absoluteExpiresAt: new Date("2026-09-04T00:00:00.000Z"),
});

const otherUserSession: ProjectAuthorizationSession = Object.freeze({
  ...memberSession,
  applicationSessionId: "session-other",
  userId: "user-b",
});

function allowed(
  projectId: string,
  session: ProjectAuthorizationSession,
): ProjectAuthorizationAllowed {
  const parsedProjectId: ProjectId = parseProjectId(projectId);
  return {
    outcome: "ALLOWED",
    projectContext: createProjectContext(parsedProjectId),
    projectId: parsedProjectId,
    userId: session.userId,
    roleKey: "MEMBER",
    operationKey: parseProjectOperation("PROJECT_VIEW"),
    permissionVersion: 0,
  };
}

function createAuthorizationFixtures(): Readonly<{
  authenticate: (material: string) => Promise<ProjectAuthorizationSession | null>;
  authorize: (
    input: ProjectAuthorizationRequest,
  ) => Promise<ProjectAuthorizationDecision>;
}> {
  return {
    authenticate: async (material) => {
      if (material === "member-material") return memberSession;
      if (material === "other-material") return otherUserSession;
      return null;
    },
    authorize: async (input) =>
      input.projectId === "project-a" &&
      input.session.userId === "user-a" &&
      input.operationKey === "PROJECT_VIEW"
        ? allowed("project-a", input.session)
        : { outcome: "DENIED" },
  };
}

function cookie(material: string): HeadersInit {
  return { cookie: `__awop_session=${material}` };
}

function projectContext(projectId: string): { params: Promise<{ projectId: string }> } {
  return { params: Promise.resolve({ projectId }) };
}

function itemContext(
  projectId: string,
  auditEventId: string,
): { params: Promise<{ projectId: string; auditEventId: string }> } {
  return { params: Promise.resolve({ projectId, auditEventId }) };
}

test("Project-scoped audit search retains post-body-delete metadata and uses required filters", async () => {
  const database = new InMemoryAuditDatabase();
  database.rows.push(
    makeRow(
      projectAContext,
      {
        auditEventId: "audit-artifact-deleted",
        subjectKind: "ARTIFACT",
        subjectId: "artifact-a",
        eventKind: "ARTIFACT_DELETION_SUCCEEDED",
        safeMetadata: {
          artifactId: "artifact-a",
          artifactKind: "SCREENSHOT",
          byteSize: 64,
          contentDigest: payloadDigest,
          createdByUserId: "user-a",
          createdAt: "2026-09-01T00:00:00.000Z",
          bodyState: "DELETED",
          deletedAt: "2026-09-02T00:00:00.000Z",
          deletionReason: "RETENTION_EXPIRED",
        },
      },
      1n,
    ),
    makeRow(
      projectBContext,
      { auditEventId: "audit-other-project" },
      0n,
    ),
  );
  const query = new AuditEventQuery(new AuditEventStore(database.asClient()));
  const authorization = createAuthorizationFixtures();
  const route = createAuditCollectionRoute({
    ...authorization,
    search: (input: AuditEventSearchRequest) => query.search(input),
  });

  const response = await route.GET(
    new Request(
      "https://app.test/api/projects/project-a/audit?eventKind=ARTIFACT_DELETION_SUCCEEDED&subjectKind=ARTIFACT&subjectId=artifact-a",
      { headers: cookie("member-material") },
    ),
    projectContext("project-a"),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const body = (await response.json()) as {
    events: Array<Record<string, unknown>>;
  };
  assert.equal(body.events.length, 1);
  assert.equal(body.events[0]?.eventKind, "ARTIFACT_DELETION_SUCCEEDED");
  assert.equal(
    (body.events[0]?.safeMetadata as Record<string, unknown>).bodyState,
    "DELETED",
  );
  assert.equal("rawPayload" in (body.events[0] ?? {}), false);
  assert.equal("download" in (body.events[0] ?? {}), false);
  assert.equal("export" in (body.events[0] ?? {}), false);
  assert.equal("restore" in (body.events[0] ?? {}), false);

  const where = database.findManyCalls[0]?.where;
  assert.equal(where?.projectId, "project-a");
  assert.equal(where?.eventKind, "ARTIFACT_DELETION_SUCCEEDED");
  assert.equal(where?.subjectKind, "ARTIFACT");
  assert.equal(where?.subjectId, "artifact-a");
});

test("unauthorized Project and entity reads do not reach the Audit query port", async () => {
  const database = new InMemoryAuditDatabase();
  database.rows.push(
    makeRow(projectAContext, { auditEventId: "audit-private" }, 0n),
  );
  const query = new AuditEventQuery(new AuditEventStore(database.asClient()));
  const authorization = createAuthorizationFixtures();
  const item = createAuditItemRoute({
    ...authorization,
    read: (input) => query.read(input),
  });

  const otherProjectResponse = await item.GET(
    new Request("https://app.test/api/projects/project-b/audit/audit-private", {
      headers: cookie("member-material"),
    }),
    itemContext("project-b", "audit-private"),
  );
  assert.equal(otherProjectResponse.status, 403);
  assert.equal(database.findUniqueCalls.length, 0);

  const otherUserResponse = await item.GET(
    new Request("https://app.test/api/projects/project-a/audit/audit-private", {
      headers: cookie("other-material"),
    }),
    itemContext("project-a", "audit-private"),
  );
  assert.equal(otherUserResponse.status, 403);
  assert.equal(database.findUniqueCalls.length, 0);

  const missingEntityResponse = await item.GET(
    new Request("https://app.test/api/projects/project-a/audit/not-present", {
      headers: cookie("member-material"),
    }),
    itemContext("project-a", "not-present"),
  );
  assert.equal(missingEntityResponse.status, 404);
  assert.equal(database.findUniqueCalls.length, 1);
});

test("missing or invalid authentication cannot search audit events", async () => {
  const database = new InMemoryAuditDatabase();
  database.rows.push(makeRow(projectAContext, {}, 0n));
  const query = new AuditEventQuery(new AuditEventStore(database.asClient()));
  const authorization = createAuthorizationFixtures();
  const route = createAuditCollectionRoute({
    ...authorization,
    search: (input) => query.search(input),
  });

  const response = await route.GET(
    new Request("https://app.test/api/projects/project-a/audit"),
    projectContext("project-a"),
  );
  assert.equal(response.status, 403);
  assert.equal(database.findManyCalls.length, 0);
});
