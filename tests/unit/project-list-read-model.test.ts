import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import {
  ProjectListReadModel,
  type ProjectListRequest,
} from "../../src/control-server/persistence/project-list-read-model.js";

type SessionSeed = Readonly<{
  userId: string;
  status: string;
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
  select: Readonly<{ userId: true }>;
}>;

type MembershipQuery = Readonly<{
  where: Readonly<Record<string, unknown>>;
  orderBy: Readonly<Record<string, unknown>>;
  select: unknown;
}>;

class FakeProjectListDatabase {
  readonly sessions = new Map<string, SessionSeed>();
  readonly memberships: MembershipSeed[] = [];
  sessionQuery: SessionQuery | undefined;
  membershipQuery: MembershipQuery | undefined;

  readonly applicationSession = {
    findFirst: async (query: SessionQuery): Promise<{ userId: string } | null> => {
      this.sessionQuery = query;
      const session = this.sessions.get(query.where.applicationSessionId);
      if (session === undefined || session.status !== query.where.status) {
        return null;
      }

      return { userId: session.userId };
    },
  };

  readonly membership = {
    findMany: async (query: MembershipQuery): Promise<
      Array<{ project: { projectId: string; name: string } }>
    > => {
      this.membershipQuery = query;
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
): ProjectListReadModel {
  return new ProjectListReadModel(
    database as unknown as PrismaClient,
  );
}

function request(
  applicationSessionId: string,
  projectId?: unknown,
): ProjectListRequest {
  return {
    session: { applicationSessionId },
    ...(projectId === undefined ? {} : { projectId }),
  };
}

test("returns only active memberships for the canonical session User", async () => {
  const database = new FakeProjectListDatabase();
  database.sessions.set("session-1", { userId: "user-1", status: "ACTIVE" });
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
  assert.deepEqual(database.membershipQuery?.where, {
    userId: "user-1",
    status: "ACTIVE",
    leftAt: null,
  });
  assert.deepEqual(database.membershipQuery?.select, {
    project: { select: { projectId: true, name: true } },
  });
  assert.deepEqual(Object.keys(result[0] ?? {}), ["projectId", "name"]);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result[0]), true);
});

test("ignores a caller-supplied User ID and resolves the User from Session", async () => {
  const database = new FakeProjectListDatabase();
  database.sessions.set("session-1", {
    userId: "canonical-user",
    status: "ACTIVE",
  });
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

  const spoofedSession = Object.freeze({
    applicationSessionId: "session-1",
    userId: "spoofed-user",
  });
  const result = await readModel(database).list({ session: spoofedSession });

  assert.deepEqual(result, [
    { projectId: "canonical-project", name: "Canonical Project" },
  ]);
  assert.equal(database.membershipQuery?.where.userId, "canonical-user");
});

test("treats an unjoined Project ID as an empty result without an existence lookup", async () => {
  const database = new FakeProjectListDatabase();
  database.sessions.set("session-1", { userId: "user-1", status: "ACTIVE" });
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
  database.sessions.set("session-revoked", {
    userId: "user-1",
    status: "REVOKED",
  });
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

test("rejects malformed session handles with the same empty result", async () => {
  const database = new FakeProjectListDatabase();
  const model = readModel(database);

  assert.deepEqual(
    await model.list({ session: { applicationSessionId: " " } }),
    [],
  );
  assert.equal(database.sessionQuery, undefined);
  assert.deepEqual(
    await model.list({ session: { applicationSessionId: "unknown-session" } }),
    [],
  );
  assert.equal(database.membershipQuery, undefined);
});
