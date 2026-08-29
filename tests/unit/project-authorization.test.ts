import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import {
  ProjectAuthorization,
  ProjectAuthorizationError,
  type ProjectAuthorizationRequest,
  type ProjectAuthorizationSession,
} from "../../src/control-server/authorization/project-authorization.js";
import {
  RolePermissionRepository,
  RolePermissionRepositoryError,
} from "../../src/control-server/persistence/role-permission-repository.js";
import {
  createProjectContext,
  isProjectContext,
} from "../../src/control-server/persistence/project-context.js";

type SessionSeed = Readonly<{
  userId: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
  status: string;
}>;

type MembershipSeed = Readonly<{
  projectId: string;
  projectRelationId?: string;
  userId: string;
  roleKey: string;
  status: string;
  leftAt: Date | null;
}>;

type PermissionSeed = Readonly<{
  projectId: string;
  roleKey: string;
  operationKey: string;
  enabled: boolean;
  version: number;
}>;

type PermissionQuery = Readonly<{
  where: Readonly<{
    projectId_roleKey_operationKey: Readonly<{
      projectId: string;
      roleKey: string;
      operationKey: string;
    }>;
  }>;
  select: unknown;
}>;

function permissionKey(
  projectId: string,
  roleKey: string,
  operationKey: string,
): string {
  return `${projectId}\u0000${roleKey}\u0000${operationKey}`;
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

/** A narrow Prisma double that records the exact predicates used by D1. */
class FakeAuthorizationDatabase {
  readonly sessions = new Map<string, SessionSeed>();
  readonly memberships: MembershipSeed[] = [];
  readonly permissions = new Map<string, PermissionSeed>();
  currentGeneration = 0n;
  failure: Error | undefined;
  readonly permissionQueries: PermissionQuery[] = [];
  membershipQueryCount = 0;

  readonly applicationSession = {
    findFirst: async (query: {
      where: Readonly<Record<string, unknown>>;
    }): Promise<Record<string, unknown> | null> => {
      if (this.failure !== undefined) throw this.failure;
      const id = query.where.applicationSessionId;
      const status = query.where.status;
      if (typeof id !== "string" || typeof status !== "string") return null;
      const row = this.sessions.get(id);
      if (row === undefined || row.status !== status) return null;
      return {
        userId: row.userId,
        restoreGeneration: row.restoreGeneration,
        idleExpiresAt: cloneDate(row.idleExpiresAt),
        absoluteExpiresAt: cloneDate(row.absoluteExpiresAt),
      };
    },
  };

  readonly restoreGeneration = {
    findFirst: async (): Promise<{ generation: bigint } | null> => {
      if (this.failure !== undefined) throw this.failure;
      return { generation: this.currentGeneration };
    },
  };

  readonly membership = {
    findFirst: async (query: {
      where: Readonly<Record<string, unknown>>;
    }): Promise<Record<string, unknown> | null> => {
      if (this.failure !== undefined) throw this.failure;
      this.membershipQueryCount += 1;
      const { projectId, userId, status, leftAt } = query.where;
      const row = this.memberships.find(
        (candidate) =>
          candidate.projectId === projectId &&
          candidate.userId === userId &&
          candidate.status === status &&
          candidate.leftAt === leftAt,
      );
      if (row === undefined) return null;
      return {
        projectId: row.projectId,
        userId: row.userId,
        roleKey: row.roleKey,
        status: row.status,
        leftAt: row.leftAt === null ? null : cloneDate(row.leftAt),
        project: { projectId: row.projectRelationId ?? row.projectId },
      };
    },
  };

  readonly projectRolePermission = {
    findUnique: async (query: PermissionQuery): Promise<Record<string, unknown> | null> => {
      if (this.failure !== undefined) throw this.failure;
      this.permissionQueries.push(query);
      const key = query.where.projectId_roleKey_operationKey;
      const row = this.permissions.get(
        permissionKey(key.projectId, key.roleKey, key.operationKey),
      );
      return row === undefined
        ? null
        : {
            projectId: row.projectId,
            roleKey: row.roleKey,
            operationKey: row.operationKey,
            enabled: row.enabled,
            version: row.version,
          };
    },
  };

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}

const NOW = new Date("2026-08-28T00:00:00.000Z");
const IDLE_EXPIRY = new Date("2026-08-28T01:00:00.000Z");
const ABSOLUTE_EXPIRY = new Date("2026-08-29T00:00:00.000Z");

function session(
  applicationSessionId = "session-1",
  userId = "user-1",
  overrides: Partial<ProjectAuthorizationSession> = {},
): ProjectAuthorizationSession {
  return {
    applicationSessionId,
    userId,
    restoreGeneration: 0n,
    idleExpiresAt: cloneDate(IDLE_EXPIRY),
    absoluteExpiresAt: cloneDate(ABSOLUTE_EXPIRY),
    ...overrides,
  };
}

function sessionSeed(
  userId = "user-1",
  overrides: Partial<SessionSeed> = {},
): SessionSeed {
  return {
    userId,
    restoreGeneration: 0n,
    idleExpiresAt: cloneDate(IDLE_EXPIRY),
    absoluteExpiresAt: cloneDate(ABSOLUTE_EXPIRY),
    status: "ACTIVE",
    ...overrides,
  };
}

function request(
  projectId: unknown,
  operationKey: unknown,
  authenticated = session(),
): ProjectAuthorizationRequest {
  return { session: authenticated, projectId, operationKey };
}

function addPermission(
  database: FakeAuthorizationDatabase,
  projectId: string,
  roleKey: string,
  operationKey: string,
  enabled: boolean,
  version = 0,
): void {
  database.permissions.set(permissionKey(projectId, roleKey, operationKey), {
    projectId,
    roleKey,
    operationKey,
    enabled,
    version,
  });
}

function authorization(
  database: FakeAuthorizationDatabase,
  now = NOW,
): ProjectAuthorization {
  return new ProjectAuthorization(
    database.asPrismaClient(),
    new RolePermissionRepository(database.asPrismaClient()),
    { now: () => cloneDate(now) },
  );
}

test("resolves server-side role and isolates the same User across Projects", async () => {
  const database = new FakeAuthorizationDatabase();
  database.sessions.set("session-1", sessionSeed());
  database.memberships.push(
    {
      projectId: "project-a",
      userId: "user-1",
      roleKey: "PROJECT_ADMIN",
      status: "ACTIVE",
      leftAt: null,
    },
    {
      projectId: "project-b",
      userId: "user-1",
      roleKey: "VIEWER",
      status: "ACTIVE",
      leftAt: null,
    },
    {
      projectId: "project-c",
      userId: "user-1",
      roleKey: "MEMBER",
      status: "ACTIVE",
      leftAt: null,
    },
  );
  addPermission(database, "project-a", "PROJECT_ADMIN", "PROJECT_SETTINGS_MANAGE", true);
  addPermission(database, "project-b", "VIEWER", "PROJECT_SETTINGS_MANAGE", false);
  addPermission(database, "project-b", "VIEWER", "TASK_VIEW", true, 2);
  addPermission(database, "project-c", "MEMBER", "REQUEST_CREATE", true);

  const model = authorization(database);
  const projectA = await model.authorize(
    request("project-a", "PROJECT_SETTINGS_MANAGE"),
  );
  assert.equal(projectA.outcome, "ALLOWED");
  if (projectA.outcome === "ALLOWED") {
    assert.equal(projectA.projectId, "project-a");
    assert.equal(projectA.userId, "user-1");
    assert.equal(projectA.roleKey, "PROJECT_ADMIN");
    assert.equal(projectA.permissionVersion, 0);
    assert.equal(isProjectContext(projectA.projectContext), true);
  }

  assert.deepEqual(
    await model.authorize(request("project-b", "PROJECT_SETTINGS_MANAGE")),
    { outcome: "DENIED" },
  );
  const projectBRead = await model.authorize(request("project-b", "TASK_VIEW"));
  assert.equal(projectBRead.outcome, "ALLOWED");
  if (projectBRead.outcome === "ALLOWED") {
    assert.equal(projectBRead.roleKey, "VIEWER");
    assert.equal(projectBRead.permissionVersion, 2);
  }
  const projectC = await model.authorize(request("project-c", "REQUEST_CREATE"));
  assert.equal(projectC.outcome, "ALLOWED");
  if (projectC.outcome === "ALLOWED") {
    assert.equal(projectC.roleKey, "MEMBER");
  }
  assert.deepEqual(
    database.permissionQueries.map(
      (query) => query.where.projectId_roleKey_operationKey,
    ),
    [
      { projectId: "project-a", roleKey: "PROJECT_ADMIN", operationKey: "PROJECT_SETTINGS_MANAGE" },
      { projectId: "project-b", roleKey: "VIEWER", operationKey: "PROJECT_SETTINGS_MANAGE" },
      { projectId: "project-b", roleKey: "VIEWER", operationKey: "TASK_VIEW" },
      { projectId: "project-c", roleKey: "MEMBER", operationKey: "REQUEST_CREATE" },
    ],
  );
});

test("denies session identity, expiry, and restore-generation mismatches before Membership", async () => {
  const database = new FakeAuthorizationDatabase();
  database.sessions.set("session-1", sessionSeed("canonical-user"));
  database.sessions.set(
    "session-expired",
    sessionSeed("canonical-user", {
      idleExpiresAt: new Date("2026-08-28T00:00:00.000Z"),
    }),
  );
  database.sessions.set("session-stale", sessionSeed("canonical-user"));
  database.memberships.push({
    projectId: "project-a",
    userId: "canonical-user",
    roleKey: "PROJECT_ADMIN",
    status: "ACTIVE",
    leftAt: null,
  });
  addPermission(database, "project-a", "PROJECT_ADMIN", "PROJECT_VIEW", true);
  const model = authorization(database);

  assert.deepEqual(
    await model.authorize(
      request("project-a", "PROJECT_VIEW", session("session-1", "spoofed-user")),
    ),
    { outcome: "DENIED" },
  );
  assert.equal(database.membershipQueryCount, 0);

  assert.deepEqual(
    await model.authorize(
      request(
        "project-a",
        "PROJECT_VIEW",
        session("session-expired", "canonical-user", {
          idleExpiresAt: new Date("2026-08-28T00:00:00.000Z"),
        }),
      ),
    ),
    { outcome: "DENIED" },
  );
  assert.equal(database.membershipQueryCount, 0);

  database.currentGeneration = 1n;
  assert.deepEqual(
    await model.authorize(
      request("project-a", "PROJECT_VIEW", session("session-stale", "canonical-user")),
    ),
    { outcome: "DENIED" },
  );
  assert.equal(database.membershipQueryCount, 0);
});

test("denies non-members, LEFT, REVOKED, and Project relation mismatches uniformly", async () => {
  const database = new FakeAuthorizationDatabase();
  database.sessions.set("session-1", sessionSeed());
  database.memberships.push(
    {
      projectId: "project-left",
      userId: "user-1",
      roleKey: "PROJECT_ADMIN",
      status: "LEFT",
      leftAt: new Date("2026-08-27T00:00:00.000Z"),
    },
    {
      projectId: "project-revoked",
      userId: "user-1",
      roleKey: "PROJECT_ADMIN",
      status: "REVOKED",
      leftAt: new Date("2026-08-27T00:00:00.000Z"),
    },
    {
      projectId: "project-other-user",
      userId: "user-2",
      roleKey: "PROJECT_ADMIN",
      status: "ACTIVE",
      leftAt: null,
    },
    {
      projectId: "project-relation-mismatch",
      projectRelationId: "project-other",
      userId: "user-1",
      roleKey: "PROJECT_ADMIN",
      status: "ACTIVE",
      leftAt: null,
    },
    {
      projectId: "project-unknown-role",
      userId: "user-1",
      roleKey: "UNKNOWN_ROLE",
      status: "ACTIVE",
      leftAt: null,
    },
  );
  const model = authorization(database);
  for (const projectId of [
    "project-left",
    "project-revoked",
    "project-other-user",
    "project-relation-mismatch",
    "project-unknown-role",
    "project-missing",
  ]) {
    assert.deepEqual(
      await model.authorize(request(projectId, "PROJECT_VIEW")),
      { outcome: "DENIED" },
    );
  }
  assert.equal(database.permissionQueries.length, 0);
});

test("unknown operations and client-supplied role fields cannot reach authorization lookups", async () => {
  const database = new FakeAuthorizationDatabase();
  database.sessions.set("session-1", sessionSeed());
  const model = authorization(database);

  assert.deepEqual(
    await model.authorize(request("project-a", "UNKNOWN_OPERATION")),
    { outcome: "DENIED" },
  );
  assert.equal(database.membershipQueryCount, 0);

  const roleSpoof = {
    ...request("project-a", "PROJECT_VIEW"),
    roleKey: "PROJECT_ADMIN",
  } as unknown as ProjectAuthorizationRequest;
  assert.deepEqual(await model.authorize(roleSpoof), { outcome: "DENIED" });
  assert.equal(database.membershipQueryCount, 0);
});

test("missing and disabled Permissions are denied without a default-role fallback", async () => {
  const database = new FakeAuthorizationDatabase();
  database.sessions.set("session-1", sessionSeed());
  database.memberships.push({
    projectId: "project-a",
    userId: "user-1",
    roleKey: "VIEWER",
    status: "ACTIVE",
    leftAt: null,
  });
  addPermission(database, "project-a", "VIEWER", "PROJECT_SETTINGS_MANAGE", false);
  const model = authorization(database);

  assert.deepEqual(
    await model.authorize(request("project-a", "PROJECT_SETTINGS_MANAGE")),
    { outcome: "DENIED" },
  );
  assert.deepEqual(
    await model.authorize(request("project-a", "TASK_EXECUTE")),
    { outcome: "DENIED" },
  );
});

test("RolePermissionRepository requires a server ProjectContext and enforces returned scope", async () => {
  const database = new FakeAuthorizationDatabase();
  const repository = new RolePermissionRepository(database.asPrismaClient());
  await assert.rejects(
    () =>
      repository.read({
        projectContext: { projectId: "project-a" },
        roleKey: "PROJECT_ADMIN",
        operationKey: "PROJECT_VIEW",
      }),
    /Project scope is unavailable\./u,
  );
  assert.equal(database.permissionQueries.length, 0);

  database.permissions.set(
    permissionKey("project-a", "PROJECT_ADMIN", "PROJECT_VIEW"),
    {
      projectId: "project-b",
      roleKey: "PROJECT_ADMIN",
      operationKey: "PROJECT_VIEW",
      enabled: true,
      version: 0,
    },
  );
  const context = createProjectContext("project-a");
  await assert.rejects(
    () =>
      repository.read({
        projectContext: context,
        roleKey: "PROJECT_ADMIN",
        operationKey: "PROJECT_VIEW",
      }),
    (error: unknown) => {
      assert.ok(error instanceof RolePermissionRepositoryError);
      assert.equal(error.message, "Role permission persistence invariant violated.");
      return true;
    },
  );
});

test("normalizes persistence failures without leaking database details", async () => {
  const database = new FakeAuthorizationDatabase();
  database.sessions.set("session-1", sessionSeed());
  database.failure = new Error("database detail must not escape");

  await assert.rejects(
    () => authorization(database).authorize(request("project-a", "PROJECT_VIEW")),
    (error: unknown) => {
      assert.ok(error instanceof ProjectAuthorizationError);
      assert.equal(error.message, "Project authorization invariant violated.");
      assert.equal(error.message.includes("database detail"), false);
      return true;
    },
  );
});
