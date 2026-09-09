import assert from "node:assert/strict";
import test from "node:test";

import {
  BrowserProjectScopeAuthorization,
  createBrowserProjectScopeAuthorization,
  type BrowserProjectScopeRequest,
} from "@/src/control-server/authorization/project-scope-browser.js";
import type { AuthenticatedApplicationSession } from "@/src/auth/application-session.js";
import type {
  ProjectAuthorizationAllowed,
  ProjectAuthorizationDecision,
  ProjectAuthorizationRequest,
} from "@/src/control-server/authorization/project-authorization.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import { createProjectId } from "@/src/awop-protocol/contracts";
import { parseProjectOperation } from "@/src/control-server/authorization/role-permissions-contract.js";

const SESSION: AuthenticatedApplicationSession = Object.freeze({
  applicationSessionId: "session-1",
  userId: "user-a",
  restoreGeneration: 3n,
  issuedAt: new Date("2026-08-30T00:00:00.000Z"),
  lastActivityAt: new Date("2026-08-30T00:00:00.000Z"),
  idleExpiresAt: new Date("2026-08-30T01:00:00.000Z"),
  absoluteExpiresAt: new Date("2026-08-31T00:00:00.000Z"),
  version: 0,
});

function request(
  overrides: Partial<BrowserProjectScopeRequest> = {},
): BrowserProjectScopeRequest {
  return {
    session: SESSION,
    projectId: "project-a",
    operationKey: "TASK_VIEW",
    record: { projectId: "project-a", taskId: "task-a" },
    ...overrides,
  };
}

function untrustedRequest(overrides: Record<string, unknown>): unknown {
  return { ...request(), ...overrides };
}

function allowed(
  projectId: string,
  userId = "user-a",
  operationKey = "TASK_VIEW",
): ProjectAuthorizationAllowed {
  return {
    outcome: "ALLOWED",
    projectContext: createProjectContext(projectId),
    projectId: createProjectId(projectId),
    userId,
    roleKey: "MEMBER",
    operationKey: parseProjectOperation(operationKey),
    permissionVersion: 0,
  };
}

class FakeAuthorization {
  readonly calls: ProjectAuthorizationRequest[] = [];
  decision: ProjectAuthorizationDecision = allowed("project-a");

  async authorize(
    input: ProjectAuthorizationRequest,
  ): Promise<ProjectAuthorizationDecision> {
    this.calls.push(input);
    if (input.session.restoreGeneration !== SESSION.restoreGeneration) {
      return { outcome: "DENIED" };
    }
    return this.decision;
  }
}

type BrowserSessionRow = Readonly<{
  userId: string;
  restoreGeneration: bigint;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
  status: string;
}>;

type BrowserMembershipRow = Readonly<{
  projectId: string;
  userId: string;
  roleKey: string;
  status: string;
  leftAt: Date | null;
}>;

type BrowserPermissionRow = Readonly<{
  projectId: string;
  roleKey: string;
  operationKey: string;
  enabled: boolean;
  version: number;
}>;

function browserPermissionKey(
  projectId: string,
  roleKey: string,
  operationKey: string,
): string {
  return `${projectId}\u0000${roleKey}\u0000${operationKey}`;
}

/** A narrow persistence double that exercises the real server authorization read. */
class BrowserAuthorizationDatabase {
  readonly sessions = new Map<string, BrowserSessionRow>();
  readonly memberships = new Map<string, BrowserMembershipRow>();
  readonly permissions = new Map<string, BrowserPermissionRow>();
  currentGeneration = 3n;

  readonly applicationSession = {
    findFirst: async (query: {
      where: Readonly<Record<string, unknown>>;
    }): Promise<Record<string, unknown> | null> => {
      const sessionId = query.where.applicationSessionId;
      const status = query.where.status;
      if (typeof sessionId !== "string" || typeof status !== "string") {
        return null;
      }
      const row = this.sessions.get(sessionId);
      return row === undefined || row.status !== status
        ? null
        : {
            userId: row.userId,
            restoreGeneration: row.restoreGeneration,
            idleExpiresAt: new Date(row.idleExpiresAt),
            absoluteExpiresAt: new Date(row.absoluteExpiresAt),
          };
    },
  };

  readonly restoreGeneration = {
    findFirst: async (): Promise<{ generation: bigint }> => ({
      generation: this.currentGeneration,
    }),
  };

  readonly membership = {
    findFirst: async (query: {
      where: Readonly<Record<string, unknown>>;
    }): Promise<Record<string, unknown> | null> => {
      const projectId = query.where.projectId;
      const userId = query.where.userId;
      const status = query.where.status;
      const leftAt = query.where.leftAt;
      if (
        typeof projectId !== "string" ||
        typeof userId !== "string" ||
        typeof status !== "string" ||
        leftAt !== null
      ) {
        return null;
      }
      const row = this.memberships.get(projectId);
      return row === undefined ||
        row.userId !== userId ||
        row.status !== status ||
        row.leftAt !== null
        ? null
        : {
            projectId: row.projectId,
            userId: row.userId,
            roleKey: row.roleKey,
            status: row.status,
            leftAt: null,
            project: { projectId: row.projectId },
          };
    },
  };

  readonly projectRolePermission = {
    findUnique: async (query: {
      where: {
        projectId_roleKey_operationKey: {
          projectId: string;
          roleKey: string;
          operationKey: string;
        };
      };
    }): Promise<Record<string, unknown> | null> => {
      const key = query.where.projectId_roleKey_operationKey;
      const row = this.permissions.get(
        browserPermissionKey(key.projectId, key.roleKey, key.operationKey),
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

  asPrismaClient(): import("@prisma/client").PrismaClient {
    return this as unknown as import("@prisma/client").PrismaClient;
  }
}

const SERVER_NOW = new Date("2026-08-30T00:00:00.000Z");
const SERVER_IDLE_EXPIRY = new Date("2026-08-30T01:00:00.000Z");
const SERVER_ABSOLUTE_EXPIRY = new Date("2026-08-31T00:00:00.000Z");

function seedBrowserAuthorizationDatabase(): BrowserAuthorizationDatabase {
  const database = new BrowserAuthorizationDatabase();
  database.sessions.set("session-1", {
    userId: "user-a",
    restoreGeneration: 3n,
    idleExpiresAt: SERVER_IDLE_EXPIRY,
    absoluteExpiresAt: SERVER_ABSOLUTE_EXPIRY,
    status: "ACTIVE",
  });
  database.memberships.set("project-a", {
    projectId: "project-a",
    userId: "user-a",
    roleKey: "PROJECT_ADMIN",
    status: "ACTIVE",
    leftAt: null,
  });
  database.memberships.set("project-b", {
    projectId: "project-b",
    userId: "user-a",
    roleKey: "VIEWER",
    status: "ACTIVE",
    leftAt: null,
  });
  database.permissions.set(
    browserPermissionKey("project-a", "PROJECT_ADMIN", "TASK_EXECUTE"),
    {
      projectId: "project-a",
      roleKey: "PROJECT_ADMIN",
      operationKey: "TASK_EXECUTE",
      enabled: true,
      version: 1,
    },
  );
  database.permissions.set(
    browserPermissionKey("project-b", "VIEWER", "TASK_EXECUTE"),
    {
      projectId: "project-b",
      roleKey: "VIEWER",
      operationKey: "TASK_EXECUTE",
      enabled: false,
      version: 2,
    },
  );
  database.permissions.set(
    browserPermissionKey("project-b", "VIEWER", "TASK_VIEW"),
    {
      projectId: "project-b",
      roleKey: "VIEWER",
      operationKey: "TASK_VIEW",
      enabled: true,
      version: 3,
    },
  );
  return database;
}

test("connects the server-verified Browser User and Project result to D0", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  const decision = await scope.authorize(request());

  assert.equal(decision.outcome, "ALLOWED");
  if (decision.outcome !== "ALLOWED") return;
  assert.equal(decision.principal.actorKind, "USER");
  assert.equal(decision.principal.actorId, "user-a");
  assert.equal(decision.projectContext.projectId, "project-a");
  assert.equal(decision.operationKey, "TASK_VIEW");
  assert.equal(decision.recordProjectId, "project-a");
  assert.equal(decision.restoreGeneration, 3);
  assert.deepEqual(authorization.calls, [
    {
      session: {
        applicationSessionId: SESSION.applicationSessionId,
        userId: SESSION.userId,
        restoreGeneration: SESSION.restoreGeneration,
        idleExpiresAt: SESSION.idleExpiresAt,
        absoluteExpiresAt: SESSION.absoluteExpiresAt,
      },
      projectId: "project-a",
      operationKey: "TASK_VIEW",
    },
  ]);
});

test("accepts a canonical AuthenticatedApplicationSession and reaches ALLOWED", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  const decision = await scope.authorize(request({ session: SESSION }));

  assert.deepEqual(decision, {
    outcome: "ALLOWED",
    principal: { actorKind: "USER", actorId: "user-a" },
    projectContext: createProjectContext("project-a"),
    operationKey: "TASK_VIEW",
    recordProjectId: "project-a",
    restoreGeneration: 3,
  });
  assert.equal(authorization.calls.length, 1);
});

test("rejects a legacy Session projection at the Browser boundary", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  const decision = await scope.authorize(
    {
      ...request(),
      session: {
        applicationSessionId: SESSION.applicationSessionId,
        userId: SESSION.userId,
        restoreGeneration: SESSION.restoreGeneration,
        idleExpiresAt: SESSION.idleExpiresAt,
        absoluteExpiresAt: SESSION.absoluteExpiresAt,
      },
    },
  );

  assert.deepEqual(decision, { outcome: "DENIED" });
  assert.equal(authorization.calls.length, 0);
});

test("re-reads Session, Membership, Role, and Permission server-side per Project", async () => {
  const database = seedBrowserAuthorizationDatabase();
  const scope = createBrowserProjectScopeAuthorization(
    database.asPrismaClient(),
    undefined,
    { now: () => SERVER_NOW },
  );
  const authenticatedRequest = (projectId: string, operationKey: string) =>
    request({
      projectId,
      operationKey,
      record: { projectId, taskId: `${projectId}-task` },
    });

  const projectA = await scope.authorize(
    authenticatedRequest("project-a", "TASK_EXECUTE"),
  );
  const projectB = await scope.authorize(
    authenticatedRequest("project-b", "TASK_EXECUTE"),
  );
  const unknownProject = await scope.authorize(
    authenticatedRequest("project-c", "TASK_EXECUTE"),
  );

  assert.equal(projectA.outcome, "ALLOWED");
  assert.deepEqual(projectB, { outcome: "DENIED" });
  assert.deepEqual(unknownProject, { outcome: "DENIED" });

  database.memberships.set("project-b", {
    projectId: "project-b",
    userId: "user-a",
    roleKey: "VIEWER",
    status: "LEFT",
    leftAt: new Date("2026-08-29T00:00:00.000Z"),
  });
  assert.deepEqual(
    await scope.authorize(authenticatedRequest("project-b", "TASK_VIEW")),
    { outcome: "DENIED" },
  );

  database.memberships.set("project-b", {
    projectId: "project-b",
    userId: "user-a",
    roleKey: "VIEWER",
    status: "REVOKED",
    leftAt: null,
  });
  assert.deepEqual(
    await scope.authorize(authenticatedRequest("project-b", "TASK_VIEW")),
    { outcome: "DENIED" },
  );

  const sessionRow = database.sessions.get("session-1");
  assert.ok(sessionRow);
  database.sessions.set("session-1", {
    ...sessionRow,
    idleExpiresAt: SERVER_NOW,
  });
  assert.deepEqual(
    await scope.authorize(authenticatedRequest("project-a", "TASK_EXECUTE")),
    { outcome: "DENIED" },
  );

  database.sessions.set("session-1", sessionRow);
  database.sessions.set("session-1", { ...sessionRow, status: "EXPIRED" });
  assert.deepEqual(
    await scope.authorize(authenticatedRequest("project-a", "TASK_EXECUTE")),
    { outcome: "DENIED" },
  );

  database.sessions.set("session-1", { ...sessionRow, status: "ACTIVE" });
  database.currentGeneration = 2n;
  assert.deepEqual(
    await scope.authorize(authenticatedRequest("project-a", "TASK_EXECUTE")),
    { outcome: "DENIED" },
  );

  database.currentGeneration = 3n;
  assert.deepEqual(
    await scope.authorize(
      authenticatedRequest("project-a", "UNKNOWN_OPERATION"),
    ),
    { outcome: "DENIED" },
  );
  assert.deepEqual(
    await scope.authorize(
      request({
        projectId: "project-a",
        operationKey: "TASK_EXECUTE",
        record: { projectId: "project-b", taskId: "project-b-task" },
      }),
    ),
    { outcome: "DENIED" },
  );
});

test("keeps Project A and B authorization independent and returns D0's denied shape", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  const projectA = await scope.authorize(request());
  authorization.decision = { outcome: "DENIED" };
  const projectB = await scope.authorize(
    request({
      projectId: "project-b",
      record: { projectId: "project-b", taskId: "task-b" },
    }),
  );

  assert.equal(projectA.outcome, "ALLOWED");
  assert.deepEqual(projectB, { outcome: "DENIED" });
});

test("rejects record crossing, unknown operation, stale generation, and invalid session without disclosure", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  const denied = [
    await scope.authorize(
      request({ record: { projectId: "project-b", taskId: "task-b" } }),
    ),
    await scope.authorize(request({ operationKey: "UNKNOWN_OPERATION" })),
    await scope.authorize(
      request({ session: { ...SESSION, restoreGeneration: 2n } }),
    ),
    await scope.authorize(
      request({ session: { ...SESSION, userId: " user-a" } }),
    ),
    await scope.authorize(
      untrustedRequest({ session: { ...SESSION, version: Number.NaN } }),
    ),
  ];

  for (const decision of denied) {
    assert.deepEqual(decision, { outcome: "DENIED" });
  }
});

test("does not trust a mismatched authorization result or client-created Project Context", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  authorization.decision = allowed("project-b");
  assert.deepEqual(await scope.authorize(request()), { outcome: "DENIED" });

  authorization.decision = {
    ...allowed("project-a"),
    projectContext: { projectId: "project-a" },
  } as ProjectAuthorizationDecision;
  assert.deepEqual(await scope.authorize(request()), { outcome: "DENIED" });
});

test("rejects an inconsistent server authorization result and backend failure identically", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  authorization.decision = allowed("project-a", "user-b");
  assert.deepEqual(await scope.authorize(request()), { outcome: "DENIED" });

  const failingScope = new BrowserProjectScopeAuthorization({
    authorize: async () => {
      throw new Error("backend failure");
    },
  });
  assert.deepEqual(await failingScope.authorize(request()), {
    outcome: "DENIED",
  });
});

test("requires the exact Browser request shape and never sends a client role to authorization", async () => {
  const authorization = new FakeAuthorization();
  const scope = new BrowserProjectScopeAuthorization(authorization);

  assert.deepEqual(
    await scope.authorize({ ...request(), roleKey: "PROJECT_ADMIN" }),
    { outcome: "DENIED" },
  );
  assert.equal(authorization.calls.length, 0);
});
