import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import {
  ProjectListReadModelError,
  ProjectListReadModel,
  type ProjectListRequest,
  type ProjectListSession,
} from "../../src/control-server/persistence/project-list-read-model.js";

type SessionSeed = Readonly<{
  userId: string;
  status: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}>;

type MembershipSeed = Readonly<{
  userId: string;
  projectId: string;
  name: string;
  status: string;
  leftAt: Date | null;
}>;

type SessionQuery = Readonly<{
  where: Readonly<{
    applicationSessionId: string;
    status: string;
  }>;
  select: Readonly<{
    userId: true;
    restoreGeneration: true;
    idleExpiresAt: true;
    absoluteExpiresAt: true;
  }>;
}>;

type SessionLookup = Readonly<{
  userId: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}>;

type RestoreGenerationQuery = Readonly<{
  where: Readonly<{ isCurrent: true }>;
  select: Readonly<{ generation: true }>;
}>;

type MembershipQuery = Readonly<{
  where: Readonly<Record<string, unknown>>;
  orderBy: Readonly<Record<string, unknown>>;
  select: unknown;
}>;

class FakeProjectListDatabase {
  readonly sessions = new Map<string, SessionSeed>();
  readonly memberships: MembershipSeed[] = [];
  currentGeneration: bigint | null = 0n;
  failure: Error | undefined;
  sessionQuery: SessionQuery | undefined;
  restoreGenerationQuery: RestoreGenerationQuery | undefined;
  membershipQuery: MembershipQuery | undefined;
  readonly callOrder: string[] = [];

  readonly applicationSession = {
    findFirst: async (query: SessionQuery): Promise<SessionLookup | null> => {
      this.callOrder.push("session");
      this.sessionQuery = query;
      if (this.failure !== undefined) {
        throw this.failure;
      }
      const session = this.sessions.get(query.where.applicationSessionId);
      if (session === undefined || session.status !== query.where.status) {
        return null;
      }

      return {
        userId: session.userId,
        restoreGeneration: session.restoreGeneration,
        idleExpiresAt: new Date(session.idleExpiresAt.getTime()),
        absoluteExpiresAt: new Date(session.absoluteExpiresAt.getTime()),
      };
    },
  };

  readonly restoreGeneration = {
    findFirst: async (
      query: RestoreGenerationQuery,
    ): Promise<{ generation: bigint } | null> => {
      this.callOrder.push("restore-generation");
      this.restoreGenerationQuery = query;
      if (this.failure !== undefined) {
        throw this.failure;
      }
      return this.currentGeneration === null
        ? null
        : { generation: this.currentGeneration };
    },
  };

  readonly membership = {
    findMany: async (query: MembershipQuery): Promise<
      Array<{ project: { projectId: string; name: string } }>
    > => {
      this.callOrder.push("membership");
      this.membershipQuery = query;
      if (this.failure !== undefined) {
        throw this.failure;
      }
      const userId = query.where.userId;
      const status = query.where.status;
      const leftAt = query.where.leftAt;
      const projectId = query.where.projectId;

      return this.memberships
        .filter(
          (membership) =>
            membership.userId === userId &&
            membership.status === status &&
            membership.leftAt === leftAt &&
            (projectId === undefined || membership.projectId === projectId),
        )
        .sort((left, right) => left.projectId.localeCompare(right.projectId))
        .map((membership) => ({
          project: {
            projectId: membership.projectId,
            name: membership.name,
          },
        }));
    },
  };
}

function readModel(
  database: FakeProjectListDatabase,
  now = new Date("2026-08-27T02:00:00.000Z"),
): ProjectListReadModel {
  return new ProjectListReadModel(
    database as unknown as PrismaClient,
    { now: () => new Date(now.getTime()) },
  );
}

function authenticatedSession(
  applicationSessionId: string,
  userId = "user-1",
  overrides: Partial<ProjectListSession> = {},
): ProjectListSession {
  return {
    applicationSessionId,
    userId,
    restoreGeneration: 0n,
    idleExpiresAt: new Date("2026-08-27T03:00:00.000Z"),
    absoluteExpiresAt: new Date("2026-08-28T02:00:00.000Z"),
    ...overrides,
  };
}

function sessionSeed(
  userId = "user-1",
  status = "ACTIVE",
  overrides: Partial<ProjectListSession> = {},
): SessionSeed {
  const session = authenticatedSession("unused", userId, overrides);
  return { ...session, status };
}

function request(
  applicationSessionId: string,
  projectId?: unknown,
  sessionOverrides: Partial<ProjectListSession> = {},
): ProjectListRequest {
  return {
    session: authenticatedSession(
      applicationSessionId,
      "user-1",
      sessionOverrides,
    ),
    ...(projectId === undefined ? {} : { projectId }),
  };
}

function clearQueries(database: FakeProjectListDatabase): void {
  database.sessionQuery = undefined;
  database.restoreGenerationQuery = undefined;
  database.membershipQuery = undefined;
  database.callOrder.length = 0;
}

test("returns only active memberships for the canonical session User", async () => {
  const database = new FakeProjectListDatabase();
  database.sessions.set("session-1", sessionSeed());
  database.memberships.push(
    {
      userId: "user-1",
      projectId: "project-active-a",
      name: "Project A",
      status: "ACTIVE",
      leftAt: null,
    },
    {
      userId: "user-1",
      projectId: "project-active-b",
      name: "Project B",
      status: "ACTIVE",
      leftAt: null,
    },
    {
      userId: "user-1",
      projectId: "project-left",
      name: "Left Project",
      status: "LEFT",
      leftAt: new Date("2026-08-27T00:00:00.000Z"),
    },
    {
      userId: "user-1",
      projectId: "project-revoked",
      name: "Revoked Project",
      status: "REVOKED",
      leftAt: new Date("2026-08-27T00:00:00.000Z"),
    },
    {
      userId: "user-2",
      projectId: "project-other-user",
      name: "Other User Project",
      status: "ACTIVE",
      leftAt: null,
    },
  );

  const result = await readModel(database).list(request("session-1"));

  assert.deepEqual(result, [
    { projectId: "project-active-a", name: "Project A" },
    { projectId: "project-active-b", name: "Project B" },
  ]);
  assert.deepEqual(database.sessionQuery?.where, {
    applicationSessionId: "session-1",
    status: "ACTIVE",
  });
  assert.deepEqual(database.sessionQuery?.select, {
    userId: true,
    restoreGeneration: true,
    idleExpiresAt: true,
    absoluteExpiresAt: true,
  });
  assert.deepEqual(database.membershipQuery?.where, {
    userId: "user-1",
    status: "ACTIVE",
    leftAt: null,
  });
  assert.deepEqual(database.membershipQuery?.select, {
    project: { select: { projectId: true, name: true } },
  });
  assert.deepEqual(database.restoreGenerationQuery, {
    where: { isCurrent: true },
    select: { generation: true },
  });
  assert.deepEqual(database.callOrder, [
    "session",
    "restore-generation",
    "membership",
  ]);
  assert.deepEqual(Object.keys(result[0] ?? {}), ["projectId", "name"]);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result[0]), true);
});

test("rejects an authenticated Session whose User differs from the canonical row", async () => {
  const database = new FakeProjectListDatabase();
  database.sessions.set("session-1", sessionSeed("canonical-user"));
  database.memberships.push({
    userId: "canonical-user",
    projectId: "canonical-project",
    name: "Canonical Project",
    status: "ACTIVE",
    leftAt: null,
  });
  database.memberships.push({
    userId: "spoofed-user",
    projectId: "spoofed-project",
    name: "Spoofed Project",
    status: "ACTIVE",
    leftAt: null,
  });

  const result = await readModel(database).list({
    session: authenticatedSession("session-1", "spoofed-user"),
  });

  assert.deepEqual(result, []);
  assert.equal(database.membershipQuery, undefined);
});

test("treats an unjoined Project ID as an empty result without an existence lookup", async () => {
  const database = new FakeProjectListDatabase();
  database.sessions.set("session-1", sessionSeed());
  database.memberships.push({
    userId: "user-1",
    projectId: "project-joined",
    name: "Joined Project",
    status: "ACTIVE",
    leftAt: null,
  });

  const model = readModel(database);
  const result = await model.list(request("session-1", "project-unjoined"));

  assert.deepEqual(result, []);
  assert.deepEqual(database.membershipQuery?.where, {
    userId: "user-1",
    status: "ACTIVE",
    leftAt: null,
    projectId: "project-unjoined",
  });
});

test("returns the same empty shape for an invalid filter or inactive Session", async () => {
  const database = new FakeProjectListDatabase();
  database.sessions.set("session-revoked", sessionSeed("user-1", "REVOKED"));
  database.memberships.push({
    userId: "user-1",
    projectId: "project-joined",
    name: "Joined Project",
    status: "ACTIVE",
    leftAt: null,
  });

  const model = readModel(database);
  assert.deepEqual(
    await model.list(request("session-revoked")),
    [],
  );
  assert.equal(database.membershipQuery, undefined);

  assert.deepEqual(
    await model.list(request("session-revoked", "project with whitespace")),
    [],
  );
  assert.equal(database.membershipQuery, undefined);
});

test("does not accept an Application Session ID without authenticated attributes", async () => {
  const database = new FakeProjectListDatabase();
  database.sessions.set("session-1", sessionSeed());
  database.memberships.push({
    userId: "user-1",
    projectId: "project-joined",
    name: "Joined Project",
    status: "ACTIVE",
    leftAt: null,
  });

  const result = await readModel(database).list({
    session: { applicationSessionId: "session-1" } as unknown as ProjectListSession,
  });

  assert.deepEqual(result, []);
  assert.equal(database.sessionQuery, undefined);
  assert.equal(database.membershipQuery, undefined);
});

test("rejects expired and stale-generation Sessions before Membership lookup", async () => {
  const database = new FakeProjectListDatabase();
  database.sessions.set("idle-expired", sessionSeed());
  database.sessions.set(
    "absolute-expired",
    sessionSeed("user-1", "ACTIVE", {
      idleExpiresAt: new Date("2026-08-28T01:00:00.000Z"),
      absoluteExpiresAt: new Date("2026-08-28T02:00:00.000Z"),
    }),
  );
  database.sessions.set("stale-generation", sessionSeed());
  database.memberships.push({
    userId: "user-1",
    projectId: "project-joined",
    name: "Joined Project",
    status: "ACTIVE",
    leftAt: null,
  });

  assert.deepEqual(
    await readModel(database, new Date("2026-08-27T03:00:00.000Z")).list(
      request("idle-expired"),
    ),
    [],
  );
  assert.equal(database.membershipQuery, undefined);

  clearQueries(database);
  assert.deepEqual(
    await readModel(database, new Date("2026-08-28T02:00:00.000Z")).list(
      request("absolute-expired", undefined, {
        idleExpiresAt: new Date("2026-08-28T01:00:00.000Z"),
        absoluteExpiresAt: new Date("2026-08-28T02:00:00.000Z"),
      }),
    ),
    [],
  );
  assert.equal(database.membershipQuery, undefined);

  clearQueries(database);
  database.currentGeneration = 1n;
  assert.deepEqual(
    await readModel(database).list(request("stale-generation")),
    [],
  );
  assert.deepEqual(database.callOrder, ["session", "restore-generation"]);
  assert.equal(database.membershipQuery, undefined);
});

test("normalizes database failures at the read-model boundary", async () => {
  const database = new FakeProjectListDatabase();
  database.failure = new Error();

  await assert.rejects(
    () => readModel(database).list(request("session-1")),
    (error: unknown) => {
      assert.ok(error instanceof ProjectListReadModelError);
      assert.equal(error.message, "Project list read model invariant violated.");
      return true;
    },
  );
  assert.equal(database.membershipQuery, undefined);
});

test("rejects malformed session handles with the same empty result", async () => {
  const database = new FakeProjectListDatabase();
  const model = readModel(database);

  assert.deepEqual(
    await model.list({
      session: { applicationSessionId: " " } as ProjectListSession,
    }),
    [],
  );
  assert.equal(database.sessionQuery, undefined);
  assert.deepEqual(
    await model.list({
      session: authenticatedSession("unknown-session"),
    }),
    [],
  );
  assert.equal(database.membershipQuery, undefined);
});
